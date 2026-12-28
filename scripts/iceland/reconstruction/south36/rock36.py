"""Small relightable 3D Gaussian fits in the southern survey.

Measure *relative* brightness on dry rock and turf. No global colour from
black and white negatives, no fabricated views. All matrices in native
pixel-centre coordinates. The two test images are used for resection and
pair geometry but not as optimisation targets. This is a cross-view check,
not independently measured topography.
"""
import sys
import json
import warnings
import os
from pathlib import Path
import numpy as np
import cv2 as cv
import rasterio as rio

from parallax import PAIRS, base, W, H, F
from check_film import grid
from orient import project

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from splat import render, write_ply

REGIONS = dict(crown=(-1402,-1170,256,300), foot=(-762,-1130,244,300),
               fore=(-356,-479,324,360),ravine=(-681,-764,324,368),braes=(28,-626,324,376))
TEST = {'7725','3391'}
cv.setNumThreads(3)
cv.ocl.setUseOpenCL(False)


def projections(folder):
    stats = json.loads((folder/'film-check.json').read_text())
    for key in ('parallax','d26','m16'):
        files = PAIRS[key]
        proj,_,rot,_,shift,x,y=base(files,folder)
        a,b,c = json.loads((folder/(key+'.json')).read_text())['vertical']
        # Undo the vertical rectification of the second scan, as in plane().
        warp = proj[1][:,:3]@rot.T@np.array([[1,0,x-shift],[0,1,y],[0,0,F]])
        tilt = np.array([[1.,0,0],[a/W,1+b/H,c-.5*(a+b)],[0,0,1]])
        proj[1] = warp@tilt@np.linalg.inv(warp)@proj[1]
        st = stats[key]
        R = np.asarray(st['linear'])
        mid = np.asarray(st['origin'])
        move = mid-R@mid+st['shift']
        inverse = np.linalg.inv(np.vstack((np.column_stack((R,move)),[0,0,0,1.])))
        for name,P in zip(files,proj):
            yield name,P@inverse


def normalize(x):
    return x/np.maximum(1.e-9,np.linalg.norm(x,axis=-1,keepdims=True))


def surface(f,region,step):
    e,n,w,h = REGIONS[region]
    data = np.load(f/'agreement.npz')
    z = data['baseline']-64.7704+data['correction']
    x,y = np.meshgrid(np.arange(e-w/2,e+w/2,step)+step*.5,np.arange(n+h/2,n-h/2,-step)-step*.5)
    pos=np.stack((x,y,grid(z,x,y)),axis=-1)
    dv,du=np.gradient(pos,axis=(0,1))
    normal=normalize(np.cross(dv,du))
    return pos,normal,grid(data['support'],x,y)


def signal(a,ppm):
    # Remove slow, date-specific exposure and sun shading. Report soft
    # masks separately so a clipped powder field is never taken for rock.
    x=a.astype('f4')
    blur=lambda y,r:cv.GaussianBlur(y,(0,0),ppm*r)
    hi = blur(x,.32)-blur(x,6.4)
    dev = np.sqrt(blur(hi*hi,7.3)+125.)
    weight=np.clip((blur(x,1.2)-8)/30,0,1)*np.clip((245.-blur(x,1.2))/44,0,1)
    weight*=np.clip((dev-11.22)*1.05,0,1)
    return np.clip(.5+.143*hi/dev,.044,.956),weight


def remap(a,xy):
    return cv.remap(a,xy.astype('f4')-.5,None,cv.INTER_LINEAR,borderMode=cv.BORDER_CONSTANT)


def observe(folder,name,p,xyz,normal):
    uv = project(p,xyz)
    x0,y0 = np.floor(np.min(uv,axis=(0,1))).astype(int)-64
    x1,y1 = np.ceil(np.max(uv,axis=(0,1))).astype(int)+64
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',rio.errors.NotGeoreferencedWarning)
        with rio.open(folder/(name+'.tif')) as src:
            assert 0<x0<x1<src.width and 0<y0<y1<src.height
            a=src.read(1,window=((y0,y1),(x0,x1)))
    center=-np.linalg.solve(p[:,:3],p[:,3])
    dot=(normal*normalize(center-xyz)).sum(-1)
    p[:2] -= np.array([[x0],[y0]])*p[2:]
    ppm = np.median(np.linalg.norm(np.diff(uv,axis=1),axis=-1))/np.median(np.diff(xyz[:,:,0],axis=1))
    t,w = signal(a,ppm)
    return dict(id=name,P=p,x=t,mask=w,cos=dot,ppm=float(ppm))


def register(obs,xyz,anchor):
    # One 2D translation for an entire camera. Estimate it against the
    # fixed 1991 reference chart. No elastic patch alignment.
    p=obs['P']
    uv = project(p,xyz)
    b = remap(obs['x'],uv)-.5
    mask = (obs['cos']>.59)&(remap(obs['mask'],uv)>.25)
    def corr(a,b,q):
        if q.sum()<200:return None
        return round(float(np.corrcoef(a[q],b[q])[0,1]),4)
    prior = corr(anchor,b,mask)
    # A horizontal shift of the projected signal moves the principal point.
    margin=18
    q = cv.matchTemplate((b*mask).astype('f4'),anchor[margin:-margin,margin:-margin],cv.TM_CCORR_NORMED)
    _,peak,_,(i,j) = cv.minMaxLoc(q)
    if peak>.067 and 0<i<2*margin and 0<j<2*margin:
        sub=lambda a,b,c:.5*(c-a)/max(1.e-6,2*b-a-c)
        di,dj=i+sub(*q[j,i-1:i+2])-margin,j+sub(*q[j-1:j+2,i])-margin
        du=np.median(np.diff(uv,axis=1).reshape(-1,2),axis=0)
        dv=np.median(np.diff(uv,axis=0).reshape(-1,2),axis=0)
        shift=du*di+dv*dj
        p[:2]+=shift[:,None]*p[2:]
    else:shift=np.zeros(2)
    uv=project(p,xyz)
    wm=remap(obs['mask'],uv)*np.clip((obs['cos']-.18)*2.2,0,1)
    obs['values']=remap(obs['x'],uv)
    obs['w']=wm
    post=corr(anchor,obs['values']-.5,wm>.39)
    obs['check']=dict(shift_px=shift.round(3).tolist(),prior=prior,after=post,usable=int((wm>.39).sum()))
    print(obs['id'],obs['check'],flush=True)


def prepare(f,region,pitch=.85):
    pos,normal,w = surface(f,region,pitch)
    # Fixed chart is the same 1991 1 m ortho used by orient.py.
    from orient import reference
    if not (f/'chart.npy').exists():
        _,img,*_=reference(f)
        np.save(f/'chart.npy',img)
    img = np.load(f/'chart.npy')
    x,n = pos[:,:,:2].transpose(2,0,1)
    u,v = x+2000,-n
    l,t,r,b = int(u.min())-44,int(v.min())-44,int(u.max())+44,int(v.max())+44
    chart=remap(signal(img[t:b,l:r],1.)[0],np.stack([u-l,v-t],axis=-1))-.5
    shots=[]
    for name,p in projections(f):
        obs=observe(f,name,p,pos,normal)
        register(obs,pos,chart)
        shots.append(obs)
    return pos,normal,w,chart,shots


def initial(xyz,normal,support,observations):
    # Establish the covariance in the tangent plane of the 2 m DSM, then
    # release its scales, colour, alpha and position in the actual cameras.
    train=[q for q in observations if q['id'] not in TEST]
    weights=np.stack([q['w'] for q in train])
    values=np.stack([q['values'] for q in train])
    slope=normal[:,:,2]
    valid=(weights.sum(0)>1.71)&(slope>.48)&(support>.15)
    z=xyz[:,:,2]
    valid &= np.isfinite(slope)&(z>39)&(z<840)
    # One vote per exposure per pixel, suppress deep shadows and snow.
    brightness=np.sum(weights*values,axis=0)/np.maximum(weights.sum(0),.1)
    orient=normal[valid]
    east=normalize(np.gradient(xyz,axis=1)[valid])
    north=normalize(np.cross(orient,east))
    axes=np.stack([east,north,orient],axis=1)
    points=np.empty((len(axes),16),dtype='f4')
    points[:,:3]=xyz[valid]
    points[:,3:6]=brightness[valid,None]
    points[:,6]=.769
    scales=np.tile([.567,.567,.113],(len(points),1))
    scales[:,:2]*=np.sqrt(1./np.maximum(orient[:,2:],.5))
    points[:,7:]=(axes*scales[:,:,None]).reshape(-1,9)
    return valid,points


def picture(s,frame,back,target=False):
    return render(s,frame['P'],back.shape[1],back.shape[0],back,
        frame['target'] if target else None,threads=2,lowpass=.14,limit=14)


def optimize(start,observations,chart,steps):
    obj=start.copy()
    train=[q for q in observations if q['id'] not in TEST]
    # Position, scalar radiance, opacity, three local standard deviations.
    axes=start[:,7:].reshape(-1,3,3)
    lengths=np.linalg.norm(axes,axis=2)
    vectors=axes/lengths[:,:,None]
    state=np.column_stack([start[:,:3],start[:,3],start[:,6],lengths])
    base=state.copy()
    vel=np.zeros_like(state)
    var=np.zeros_like(state)
    lr=np.array([.031,.031,.054,.033,.024,.021,.021,.009],dtype='f4')
    lo=base-np.array([.265,.265,.442,.36,.49,.211,.211,.062])
    hi=base+np.array([.265,.265,.442,.36,.20,.262,.262,.21])
    lo[:,3]=.015
    hi[:,3]=.985
    for q in observations:
        q['background']=np.full((*q['x'].shape,3),.5,'f4')
        q['target']=np.repeat(q['x'][:,:,None],4,axis=2)
        q['target'][:,:,3]=q['mask']
        q['initial']=picture(obj,q,q['background'])
    def summary(samples):
        stats={}
        for q in observations:
            test=picture(samples,q,q['background'])
            u=q['initial']
            fixed=(u[:,:,3]>.745)&(q['mask']>.68)
            ref=q['x'][fixed]
            def score(image):
                l=image[:,:,0][fixed]
                return [round(float(np.mean(abs(l-ref))),6),round(float(np.corrcoef(l,ref)[0,1]),5)]
            stats[q['id']]=dict(test=q['id'] in TEST,count=len(ref),
                    baseline=score(q['ortho']),initial=score(u),final=score(test))
        return stats
    baseline=start.copy()
    baseline[:,3:6]=chart[:,None]+.5
    for q in observations:
        q['ortho']=picture(baseline,q,q['background'])
    for it in range(1,steps+1):
        g=np.zeros_like(state)
        for q in train:
            _,grad=picture(obj,q,q['background'],True)
            step=np.column_stack([grad[:,:3],grad[:,3:6].sum(1),grad[:,6],
                   np.sum(grad[:,7:].reshape(-1,3,3)*vectors,axis=2)])
            g+=step*(1./q['ppm']**2)
        g+=.018*(state-base)
        vel*=.84
        vel+=.16*g
        var*=.973
        var+=.027*g*g
        rate=lr*(1.-.90*(it/steps)**1.3)*np.sqrt(1.-.973**it)/(1.-.84**it)
        state-=rate*vel/(np.sqrt(var)+1e-6)
        np.clip(state,lo,hi,out=state)
        obj[:,:3]=state[:,:3]
        obj[:,3:6]=state[:,3:4]
        obj[:,6]=state[:,4]
        obj[:,7:]=(vectors*state[:,5:,None]).reshape(len(obj),9)
        if it in (1,8,16,steps):
            print('iteration',it,'std',round(float(obj[:,3].std()),4),flush=True)
    assert np.isfinite(obj).all()
    return obj,summary(obj)


def fit(f,region):
    pos,normal,w,chart,shots=prepare(f,region)
    valid,start=initial(pos,normal,w,shots)
    print('Gaussians',len(start),flush=True)
    steps=int(os.environ.get('GS_STEPS',26))
    fitted,stats=optimize(start,shots,chart[valid],steps)
    info=dict(centres=len(start),steps=steps,train=[q['id'] for q in shots if q['id'] not in TEST],
              check=sorted(TEST),stats=stats,alignment={q['id']:q['check'] for q in shots})
    for i,v in stats.items():print(i,v,flush=True)
    np.savez_compressed(f/(region+'-gs.npz'),splats=fitted,valid=valid,base=start)
    write_ply(f/(region+'-gs.ply'),fitted)
    (f/(region+'-gs.json')).write_text(json.dumps(info,indent=2)+'\n')


if __name__=='__main__':
    folder=Path(sys.argv[1])
    os.environ['SPLAT_SO']=str(folder.resolve()/'project.so')
    for region in (sys.argv[2:] or REGIONS):
        print(region,flush=True)
        fit(folder,region)
