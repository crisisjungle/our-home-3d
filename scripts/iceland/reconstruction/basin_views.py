"""Lower basin resection from multi-season image tracks.

The local scale and datum are inherited from the original downstream pair.
#83 and #84 are the anchors. Only static landmarks are useful for resection.
The validation groups are blocks of the first camera, not new photographs.
"""
import json,cv2
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.optimize import least_squares
from geo import decompose
from tie import camera
from basin_match import DIR,IMAGES
from alcove_views import sam,rays,single,screen,score

@lru_cache(None)
def dims(k):
    with Image.open(IMAGES[k][0])as img:
        return np.array(img.size)

def from_view(k):
    folder=Path(__file__).resolve().parent.parent/'compare'
    sensors=k==23
    key='Waitblock' if sensors else ('bank' if k in (83,84,68)else 'fall')+str(k)
    src=folder/('sensors.json'if sensors else 'views.json')
    q=json.loads(src.read_text())[key][0]
    v=np.array(q[3:6])-q[:3]
    f=(dims(k)[1] if sensors else dims(k)[0]*9/16)*.5/np.tan(np.radians(q[6]/2))
    shift=dims(k)*np.array(q[8:10]) if len(q)>=10 else np.zeros(2)
    return np.r_[q[:3],np.arctan2(v[0],v[1]),np.arctan2(v[2],np.linalg.norm(v[:2])),-q[7],f,shift]

def P(k,p=None):
    if p is None:p=from_view(k)
    return camera(p[:7],dims(k)+2*p[7:9])

def radial(k,p,uv,inverse=False):
    if len(p)<11:return uv
    w,h=dims(k)
    c=np.array([w,h])*.5
    r=uv-c
    x=r
    for _ in range(5 if inverse else 1):
        r2=np.sum(x*x,axis=-1,keepdims=True)*(2/w)**2
        scale=1.+r2*(p[9]+p[10]*r2)
        x=r/scale if inverse else r*scale
    return x+c

@lru_cache(11)
def obs(a,b,name='band'):
    fn=DIR/f'{name}-{a}-{b}.npz'
    if fn.exists():
        d=np.load(fn)
        return np.c_[d['xy'],d['certainty'],d['fb']]
    fn=DIR/f'{name}-{b}-{a}.npz'
    if fn.exists():return obs(b,a,name)[:,[2,3,0,1,4,5]]
    return np.empty((0,6),np.float32)

def observations(a,b,c=.45,fb=.78,group='band'):
    q=obs(a,b,group)
    return q[(q[:,4]>c)&(q[:,5]<fb)].astype('d')

def candidate(q,k):
    w,h=dims(k)
    x=448*(q[:,0]/w)
    y=448*((q[:,1]-h/2)/w)+126
    if k==23:return (y>64)&(y<190)&(x<412)
    if k==114:return (y>166)&(x>147)
    if k==105:return (y>114)&(x<225)
    return np.ones(len(x),bool)

def held(q):
    x,y=np.floor(q[:,:2]/167).astype(int).T
    return (x*7+y*3+2)%11<2

def cloud(a=83,b=84,group='band',c=.38):
    q=observations(a,b,c,.84,group)
    A,B=P(a),P(b)
    q=q[np.abs(sam(q,A,B))<2.2]
    x=rays(q,A,B)
    valid=(x[:,0]>-16)&(x[:,0]<78)&(x[:,1]>-18)&(x[:,1]<37)&(x[:,2]>.96)&(x[:,2]<26)
    return q[valid],x[valid]

def tracks(k,names=('band','core','ledge'),step=13):
    # Require a 3-view cycle and a bounded near-neighbour radius in each
    # source. The same feature may be visible in more than one crop.
    joined=[]
    for name in names:
        if len(obs(83,84,name))==0:continue
        a,b=[observations(i,k,.21,.99,name)for i in (83,84)]
        if len(a)<10 or len(b)<10:continue
        q,x=cloud(group=name)
        da,ia=cKDTree(a[:,:2]).query(q[:,:2])
        db,ib=cKDTree(b[:,:2]).query(q[:,2:4])
        ma,mb=a[ia,2:4],b[ib,2:4]
        gap=np.linalg.norm(ma-mb,axis=1)
        use=(np.maximum(da,db)<4.4)&(gap<dims(k)[0]*.00176)&candidate(ma,k)
        sure=np.minimum(a[ia,4],b[ib,4])-.025*gap
        joined.append(np.c_[q[:,:4],sure,np.maximum(da,db),x,.5*(ma+mb)][use])
    if not joined:raise ValueError(f'no tracks for {k}')
    return single(np.concatenate(joined),step)

def basic(k,q):
    # A broad focal length search, only to initialise a new camera.
    w,h=dims(k)
    xyz=q[:,6:9].copy()
    uv=q[:,9:11].copy()
    high=0;best=None
    cv2.setRNGSeed(11939)
    for f in np.geomspace(w*.36,w*2.21,30):
        K=np.array([[f,0,w/2],[0,f,h/2],[0,0,1.]])
        ok,v,t,ids=cv2.solvePnPRansac(xyz,uv,K,None,reprojectionError=w*.0025,iterationsCount=800,confidence=.998,flags=cv2.SOLVEPNP_EPNP)
        if not ok:continue
        R=cv2.Rodrigues(v)[0]
        guess=np.r_[(-R.T@t).ravel(),decompose(R),f,0.,0.]
        if len(ids)>high:
            high=len(ids)
            best=guess
    if best is None:raise ValueError(f'cannot initialise camera {k}')
    return best

def fit(k,names=('band','core','ledge')):
    q=tracks(k,names)
    val=held(q)
    def err(p):
        return radial(k,p,screen(P(k,p),q[:,6:9]))-q[:,9:11]
    w=dims(k)[0]
    initial=from_view(k)if k in(23,35,68,137)else basic(k,q[~val])
    initial=p=np.r_[initial,0.,0.]
    sigma=np.r_[3,3,2,.13,.13,.05,.06*w,.009*w,.009*w]
    if k in (68,35,137,23):sigma*=.35
    sigma=np.r_[sigma,.014,.009]
    # Repeated measurements from adjacent pixels do not justify a
    # subpixel intrinsic prior. Give the calibration a fixed weight.
    def fun(p):
        return np.r_[err(p)[~val].ravel(),(p-initial)/sigma*np.sqrt((~val).sum())*.21]
    for s in (12.,3.,1.35):
        p=least_squares(fun,p,x_scale='jac',loss='cauchy',f_scale=s*w/4600,
            bounds=(np.r_[np.full(9,-np.inf),-.071,-.039],np.r_[np.full(9,np.inf),.071,.039])).x
    drift=score(np.linalg.norm(err(initial)[val],axis=1))
    after=score(np.linalg.norm(err(p)[val],axis=1))
    return p,dict(initial=initial.tolist(),n_fit=int((~val).sum()),validation_before=drift,validation_after=after)

def solve(names=('band','core','ledge')):
    out={k:dict(p=from_view(k).tolist())for k in(83,84)}
    # 105 does not have enough parallax and support outside the leftmost
    # pillar to constrain the lens. Keep it as a visual reference only.
    for k in (35,68,137,23,106,114):
        try:
            p,report=fit(k,names)
            print(k,report['n_fit'],np.round(p,3),report['validation_before']['absolute_q50_q90'],report['validation_after']['absolute_q50_q90'],flush=True)
            out[k]=dict(p=p.tolist(),**report)
        except ValueError as exc:print(k,str(exc),flush=True)
    (DIR/'rig.json').write_text(json.dumps(out,indent=1)+'\n')
    return out
if __name__=='__main__':solve()

