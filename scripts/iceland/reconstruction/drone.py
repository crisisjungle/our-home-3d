"""Recover short-range relief and photographically coherent terrain bands.

Sweep in metres along the ray of a central aerial camera. Fronto-parallel
patches are always draped over the ground, so a candidate at distance d is
the same physical point in all views. Weighted pairwise ZNCC eliminates most
exposure changes. A sixth frame checks the sweep, but contributes neither
pairs nor colour. The SfM poses themselves use all frames.
"""
import json,sys
from pathlib import Path
import numpy as np
import cv2
from geo import Ground
from depth import centre,depth,frontal,visibility
from albedo import ramp
from PIL import Image

SHOTS=['caio_027','caio_013','caio_001','caio2_001','caio2_018','caio_023']
REGION=(-194,602,391,1551,.5)
FOLDER=Path('work/sfm')
def blur(x,r):
    return cv2.GaussianBlur(x,(0,0),r)
def box(x):
    return cv2.boxFilter(x,-1,(11,11))
def ray(P,xyz):
    v=centre(P)-xyz
    return v/np.linalg.norm(v,axis=2,keepdims=True)
def remap(im,x,y):
    return cv2.remap(im,x-.5,y-.5,cv2.INTER_LINEAR)
def grey(f):
    pic=cv2.imread(f)
    return cv2.cvtColor(pic,cv2.COLOR_BGR2GRAY).astype(np.float32)
def product(A,B):
    return (A*B).sum(-1)
def grid():
    w,e,s,n,step=REGION
    return Ground().points(w+step/2,e,s+step/2,n,step)[::-1].copy().astype(np.float32)

def cameras(G,N):
    shots=json.loads((FOLDER/'hd.json').read_text())
    cams=[]
    for key in SHOTS:
        entry=next(i for i in shots if i['name']==key)
        im=grey(entry['file'])
        h,w=im.shape
        M=np.array(entry['M'],np.float32)
        Z=depth(G,M,w,h)
        wt,x,y=visibility(G,N,M,Z,epsilon=12.,edge=108.)
        f=remap(im,x,y)
        valid=(Z<8000.)&(im>7)&(im<101)
        dist=cv2.distanceTransform(valid.astype('uint8'),cv2.DIST_L2,3)
        wt=ramp(.015,.59,wt)*ramp(11.,59.,remap(dist,x,y))
        sig=(np.log(im+7.)-np.log(blur(im,26.)+7.))*60.
        q=G@M[:,:3].T+M[:,3]
        print(key,'visible',round(float(np.mean(wt>.1)),3),flush=True)
        cams.append((M,q,sig,wt,entry['file']))
    return cams

def sample(cam,q,field=None):
    return remap(cam[2] if field is None else field,q[:,:,0]/q[:,:,2],q[:,:,1]/q[:,:,2])

def score(cams,translations,offset,check=False):
    values=[]
    for cam,move in zip(cams,translations):
        f=sample(cam,cam[1]+offset*move)
        mu=box(f)
        inv=1./np.sqrt(np.maximum(.0,box(f*f)-mu*mu)+.38)
        values.append((f,mu,inv))
    result=np.zeros_like(values[0][0])
    denom=np.zeros_like(result)
    for i,(a,m,s) in enumerate(values):
        for j,(b,n,t) in enumerate(values[:i]):
            if check and i!=len(values)-1:continue
            wt=cams[i][3]*cams[j][3]
            result+=wt*((box(a*b)-m*n)*(s*t))
            denom+=wt
    return result/np.maximum(.001,denom),denom

def sweep(G,N):
    cams=cameras(G,N)
    R=ray(cams[1][0],G)
    trans=[R@M[:,:3].T for M,*_ in cams]
    # The overall pose uncertainty amounts to a large fraction of the
    # near-foreground parallax. Use smaller depth steps in the foreground.
    fac=np.clip(np.linalg.norm(G-centre(cams[1][0]),axis=-1)*.0009,.32,1.45).astype(np.float32)
    moves=[t*fac[:,:,None] for t in trans]
    levels=np.arange(-12.,12.01,.75,dtype=np.float32)
    volume=np.empty((len(levels),*G.shape[:2]),np.float32)
    for j,v in enumerate(levels):
        volume[j],weight=score(cams[:-1],moves[:-1],v)
        if j%8==0:print('sweep',j,round(float(volume[j].mean()),4),flush=True)
    r=np.argmax(volume,axis=0)
    b=np.clip(r,1,len(levels)-2)
    get=lambda i:np.take_along_axis(volume,i[None],axis=0)[0]
    prev,peak,nxt=get(b-1),get(b),get(b+1)
    dx=np.clip((nxt-prev)/np.maximum(2*(2*peak-prev-nxt),.0001),-.5,.5)
    off=levels[b]+.75*dx
    for i in range(-3,4):np.put_along_axis(volume,np.clip(r+i,0,len(levels)-1)[None],-1.,axis=0)
    margin=peak-np.max(volume,axis=0)
    del volume
    med=cv2.medianBlur(off,5)
    good=(r==b)&(weight>.26)
    wt=ramp(.456,.80,peak)*ramp(.021,.145,margin)*np.exp(-((off-med)/2.6)**2)*good
    w=blur(wt,1.6)
    avg=blur(off*wt,1.6)/np.maximum(w,.015)
    use=avg*ramp(.018,.333,w)
    along=product(N,R)
    z=use*fac*along/np.maximum(.235,N[:,:,2])
    a,known=score(cams,moves,0,True)
    v,_=score(cams,moves,use[:,:,None],True)
    validate=(known>.28)&(G[:,:,2]>25)&(w>.23)
    stats=[]
    for low,high in [(25,124),(124,243),(243,360),(360,510),(25,510)]:
        m=validate&(G[:,:,2]>low)&(G[:,:,2]<=high)
        if m.any():
            row=dict(z=[low,high],samples=int(m.sum()),mean_before=float(a[m].mean()),mean_after=float(v[m].mean()),
                dz_quartiles=np.percentile(z[m],[5,25,50,75,95]).tolist())
            print(row,flush=True)
            stats.append(row)
    Image.fromarray(np.uint8(255*np.clip(w,0.,1.))).save(FOLDER/'confidence.png')
    Image.fromarray(np.uint8(255*np.clip(.5+z*.085,0.,1.))).save(FOLDER/'relief.png')
    (FOLDER/'stereo.json').write_text(json.dumps(dict(fit=SHOTS[:-1],check=SHOTS[-1],scores=stats),indent=2)+'\n')
    np.savez_compressed(FOLDER/'stereo.npz',distance=use*fac,delta=z,weight=w,visibility=weight)

def diffuse(G,N):
    data=np.load(FOLDER/'stereo.npz')
    cams=cameras(G,N)[:-1]
    ray0=ray(cams[1][0],G)
    V=ray0*data['distance'][:,:,None]
    total=np.zeros(G.shape[:2]+(4,),np.float32)
    # Keep an edge from repeated frames only if camera incidence, focal
    # density and Z visibility support it; otherwise use the orthophotos.
    for cam in cams:
        M,q,_,wt,name=cam
        query=q+V@M[:,:3].T
        im=cv2.imread(name).astype('f')
        b,g,r=im.transpose(2,0,1)
        gray=(.21*b+.5*g+.29*r)
        log=np.log(7.+gray)
        a=blur(log,2.2)
        c=blur(log,14.5)
        e=blur(log,66.)
        detail=(log-a)*1.75+(a-c)*1.12+(c-e)*.81
        mineral=1.-ramp(.31,.54,(r-b)/(r+9.))
        low=np.tanh((c-3.62)*2.)
        density=1.e3/np.maximum(query[:,:,2],100.)
        dot=product(N,ray(M,G))
        quality=wt*ramp(.045,.51,dot)
        weight=(quality*np.minimum(2.7,density))**1.92
        total[:,:,0]+=weight
        total[:,:,1]+=weight*sample(cam,query,detail)
        total[:,:,2]+=weight*sample(cam,query,mineral)
        total[:,:,3]+=weight*sample(cam,query,low)
    A=total[:,:,1:]/np.maximum(total[:,:,:1],.003)
    confidence=ramp(.0,.56,blur(total[:,:,0],3.))
    confidence*=.71+.29*ramp(.014,.36,data['weight'])
    A[:,:,0]=np.tanh(2.74*A[:,:,0]+A[:,:,2]*.128)
    result=np.dstack((A[:,:,:2],confidence))
    np.save(FOLDER/'detail.npy',result)
    Image.fromarray(np.uint8(np.clip(result[:,:,0]*127+128,0,255))).save(FOLDER/'survey.jpg',quality=95)

if __name__=='__main__':
    cv2.setNumThreads(5)
    G=grid()
    N=frontal(G)
    if 'reuse' not in sys.argv:sweep(G,N)
    diffuse(G,N)

