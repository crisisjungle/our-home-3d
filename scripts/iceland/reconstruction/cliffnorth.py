"""Oblique image stereo on the exposed northern basalt.

The sea-level views in June 2018 see parts of the scarp the vertical
negatives miss. Compare locally whitened patches along rays. Reject sky
and self-occlusion, then enforce a reverse range match from the other boat
position. Heights are not trustworthy where a ray grazes the surface.
"""
import json,sys
from pathlib import Path
import cv2,numpy as np
from geo import Ground
from depth import depth,centre,backproject,frontal,visibility
from albedo import terrain_poses,ramp
from northern import NORTH,box,blur,local
from scipy.ndimage import median_filter

WINDOW={78:(1392,1362,2810,2158),94:(1192,1170,3032,2316),93:(774,1094,2070,1956)}
def view(k):
    d=next(d for d in terrain_poses()+json.loads(Path(__file__).with_name('validation-cameras.json').read_text()) if d['id']==k)
    im=cv2.imread(d['file'])
    if k==94:
        # The correspondence width is limited by the near boat camera.
        im=cv2.resize(cv2.imread(f'refs/native/{k}.jpg'),im.shape[1::-1],interpolation=cv2.INTER_AREA)
    x,y,r,b=WINDOW[k]
    M=np.array(d['P'])
    M[:2]-=M[2]*np.array([[x],[y]])
    return M,im[y:b,x:r].astype('f')

def normal(im):
    a=im[:,:,0]*.23+im[:,:,1]*.59+im[:,:,2]*.18
    b=blur(a,1.46)-blur(a,25.)
    return b/np.sqrt(blur(b*b,12.)+.8)

def sample(im,Q,dy):
    uv=Q[:,:,:2]/Q[:,:,2:]-np.float32(.5)
    return cv2.remap(im,uv,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=dy)

def search(k,j):
    cv2.setNumThreads(4)
    G=Ground().points(-460,850,900,2480,1.).astype('f')
    M,left=view(k)
    C,right=view(j)
    Z=depth(G,M,*left.shape[1::-1])
    foreign=depth(G,C,*right.shape[1::-1])
    X=backproject(M,Z).astype('f')
    valid=(Z<8000.)&(X[:,:,1]>1660.)&(X[:,:,1]<2220.)&(X[:,:,2]>92.)&(X[:,:,2]<449.)
    I,J=np.where(valid)
    t,b,l,r=I.min()-6,I.max()+6,J.min()-6,J.max()+6
    index=np.s_[max(t,0):b,max(l,0):r]
    u0=normal(left)[index].copy()
    u1=normal(right)
    X=X[index].copy()
    valid=valid[index].copy()
    Z=Z[index].copy()
    origin=centre(M).astype('f')
    ray=(X-origin)/Z[:,:,None]
    source=X@C[:,:3].T+C[:,3]
    v=sample(foreign,source.astype('f'),0)
    valid&=np.abs(v-source[:,:,2])<14.
    for D,Q in [(Z,Z),(foreign,v)]:
        cloud=cv2.distanceTransform((D<8000.).astype('u1'),cv2.DIST_L2,3)
        edge=cloud if D is Z else sample(cloud,source.astype('f'),0)
        valid&=edge>10.
    advance=(ray@C[:,:3].T).astype('f')
    source=source.astype('f')
    source[~valid]=[.1,.1,1.]
    advance[~valid]=0
    offsets=np.arange(-38.,38.01,1.,dtype='f')
    # Use different support widths for the two fields of view, with
    # similar extents on the basalt outcrops.
    stack=np.zeros((len(offsets),*u0.shape),np.float16)
    win=37 if k==94 else 27
    mu=box(u0,win)
    dev=np.sqrt(np.maximum(.003,box(u0*u0,win)-mu*mu)+.028)
    for i,t in enumerate(offsets):
        a=sample(u1,source+advance*t,0)
        mean=box(a,win)
        stand=np.sqrt(np.maximum(.003,box(a*a,win)-mean*mean)+.028)
        stack[i]=(box(u0*a,win)-mu*mean)/(dev*stand)
    winner=np.argmax(stack,0)
    best=np.clip(winner,1,len(offsets)-2)
    read=lambda i:np.take_along_axis(stack,i[None],axis=0)[0].astype('f')
    lo,w,hi=(read(best+i) for i in (-1,0,1))
    pos=offsets[best]+np.clip(.5*(hi-lo)/np.maximum(2*w-hi-lo,.001),-.5,.5)
    for i in range(-8,9):
        np.put_along_axis(stack,(winner+i).clip(0,len(offsets)-1)[None],-1.,axis=0)
    diff=w-np.max(stack,0)
    stable=np.abs(median_filter(pos,size=5)-pos)
    conf=ramp(.49,.93,w)*ramp(.022,.164,diff)*ramp(3.1,.36,stable)
    conf*=(best==winner)&valid&(box(valid.astype('f'),win)>.91)
    print(k,j,'valid',int(valid.sum()),'NCC',int((conf>.14).sum()),'offset',np.percentile(pos[conf>.14],[10,50,90]),flush=True)
    whole=np.zeros(left.shape[:2]+(4,),'f')
    whole[index]=np.concatenate((X+pos[:,:,None]*ray,conf[:,:,None]),axis=2)
    np.savez_compressed(NORTH/f'from{k}.npz',map=whole,M=M)

def match():
    l,r=(np.load(NORTH/f'from{k}.npz') for k in [94,78])
    q=l['map']
    visible=q[:,:,3]>.095
    p=q[visible][:,:3]
    C=r['M']
    V=p@C[:,:3].T+C[:,3]
    reverse=r['map']
    near=np.concatenate([sample(reverse,v.astype('f')[:,None,:],0)[:,0] for v in np.array_split(V,1+len(V)//24000)])
    err=np.linalg.norm(p-near[:,:3],axis=-1)
    wt=np.sqrt(q[visible,3]*near[:,3])*ramp(4.5,.65,err)
    use=wt>.11
    xyz=p[use]*.5+near[use,:3]*.5
    ref=Ground()
    delta=xyz[:,2]-ref.height(*xyz[:,:2].T)
    print('Mutual support',len(xyz),'round trip',np.percentile(err[use],[10,50,90]).round(3),'vertical difference',np.percentile(delta,[10,50,90]).round(3))
    np.savez_compressed(NORTH/'north-stereo.npz',points=xyz,conf=wt[use],err=err[use],delta=delta)
def coverage(left,front,z):
    return ramp(1802.,1942.,front)*ramp(86.,141.,z)*ramp(395.,321.,z)*ramp(536.,478.,left)*ramp(-31.,72.,left)*ramp(2140.,2116.,front)

def support(g,shape,x,y):
    d=np.load(NORTH/'north-stereo.npz')
    e,n,h=d['points'].T
    a,b=e-x,y-n
    i,j=np.rint(a).astype(int),np.rint(b).astype(int)
    z=h-g.height(e,n)
    w=d['conf']*ramp(2.9,.5,d['err'])*ramp(14.,6.9,abs(z))
    ok=(w>.09)&(j>1)&(j<shape[0]-2)&(i>1)&(i<shape[1]-2)
    # Measure the local deviation from the two-metre baseline only
    # among nearby, mutually compatible rays. Steep cliff edges are a
    # poor heightfield parameterization. Downweight isolated folds.
    def accumulate(k):
        v=np.zeros(shape,'f')
        np.add.at(v,(j[ok],i[ok]),k[ok])
        return v
    score=accumulate(w)
    mean=accumulate(w*z)/np.maximum(score,.01)
    ref,strength=local(mean,np.minimum(score,1.),2.77)
    robust=ramp(4.6,.85,abs(mean-ref))
    m=np.minimum(1.,score)*robust
    dz,v=local(mean,m,1.22)
    coverage=ramp(.017,.41,v)
    print('north stereo',int(ok.sum()),'usable correspondences',int((score>0).sum()),'occupied cells')
    return .69*dz+.31*ref,coverage

def bench(grid):
    import base64,zlib
    from terraces import grain
    G=grid.points(-50.,533.,1780.,2141.,1)[::-1].copy().astype('f')
    E,N,Z=G.transpose(2,0,1)
    obs,weight=support(grid,Z.shape,-50.,2140.)
    H=Z+np.clip(.77*obs*weight,-6.32,5.52)
    # Heights and interruptions read from June 2018 frame 94 by
    # ray/terrain intersection, with the east side higher in the view.
    # Widths, eroded edges and smaller cracks are interpolated.
    rows=[(177.7,5.7,92.,399.),(188.,8.5,385.,495.),
          (202.,7.9,113.,436.),(213.6,4.5,178.,438.),
          (231.9,9.7,108.,449.),(254.4,6.9,151.,403.),
          (269.,4.1,161.,225.),(291.,4.5,119.,326.),
          (303.4,6.9,134.,360.),(322.5,10.,154.,355.),
          (352.,7.4,171.,333.)]
    wave=grain(Z.shape,3.6,912)
    weather=grain(Z.shape,9.8,110)
    chips=grain(Z.shape,.78,397)
    level=blur(H,1.11)
    hue=.26*chips+.52*wave+.53*weather
    slope=np.hypot(*np.gradient(blur(H,3.)))
    delta=np.zeros_like(Z)
    for i,(mid,width,west,east) in enumerate(rows):
        incline=np.clip((E-218)*(.024 if mid<280 else .013),-2.6,7.4)
        axis=mid+incline+hue*.81+.43*np.sin(.072*E+.29*N+1.3*i)
        strength=ramp(west-10.,west+12.,E)*ramp(east+10.,east-15.,E)
        # The central runnels miss the ledge in different places.
        if 211.<mid<260.:
            gap=282.+(mid-218)*.43+weather*3.1
            strength*=ramp(7.,26.,abs(E-gap))
        shape=level-axis
        exposure=.76+.14*weather+.15*wave
        core=shape/np.sqrt(shape*shape+(.097*width+.07)**2)
        lips=np.exp(-.91*(shape/width)**2)*np.clip(exposure,.24,1.12)
        delta+=.49*strength*width*lips*core
    w=coverage(E,N,Z)
    shift=.24*(level-H)+ramp(.26,.92,slope)*(delta*(1.-.18*weight)+.136*chips)
    change=(H-Z+shift)*w
    unit=.08
    a=np.rint(change/unit)
    assert abs(a).max()<=127 and not any(b.any() for b in [a[0],a[-1],a[:,0],a[:,-1]])
    buf=base64.b64encode(zlib.compress(a.astype('i1').tobytes(),9)).decode()
    print('northern beds',np.count_nonzero(a),np.round([change.min(),change.max()],2))
    return dict(kind='north',parent=5,pitch=1,e=-50,n=2140,nx=a.shape[1],ny=a.shape[0],unit=unit,offsets=buf)

if __name__=='__main__':
    for k in sys.argv[1:]:
        if k=='94':search(94,78)
        elif k=='78':search(78,94)
        elif k=='match':match()
