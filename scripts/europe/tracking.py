"""Measure parallax across 44880 using the calibrated IPR depth.

Usage: from the Prague survey cache,
  python -B <repo>/scripts/europe/tracking.py refs/44880.mp4
Only camera positions, sparse control points and fitting statistics leave
the cache. Video frames are NOT textures. Frame 118 defines the datum.
"""
import cv2 as cv, numpy as np, json,sys
from pathlib import Path
from scipy.optimize import least_squares
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here/'prague'))
from registration import project
pose=json.loads((here/'prague/registered.json').read_text())['ref44880']
params=np.array(pose['pos'])
_,forward,up=project(params,np.array([[0,0,0]]))
right=np.cross(forward,up)
def ray(uv):
    u,v=np.moveaxis(np.asarray(uv),-1,0)
    return forward+(u-512)[...,None]*right/params[-1]+(288-v)[...,None]*up/params[-1]

def solve(clip,z):
    frames=[]
    stream=cv.VideoCapture(clip)
    while True:
        ok,f=stream.read()
        if not ok:break
        frames.append(cv.resize(cv.cvtColor(f,cv.COLOR_BGR2GRAY),(1024,576),interpolation=cv.INTER_AREA))
    assert len(frames)==256
    t0=pose['frame']
    base=frames[t0]
    pts=cv.goodFeaturesToTrack(base,1850,.006,9,blockSize=6).reshape(-1,2)
    x,y=np.rint(pts*2).astype(int).T
    nz=np.maximum(z,1e-6)
    d=1/nz[y,x]
    h=1/cv.erode(nz,np.ones((9,9),'u1'))[y,x]
    lo=1/cv.dilate(nz,np.ones((9,9),'u1'))[y,x]
    sel=(d<1590)&(h-lo<d*.06)
    pts=pts[sel];d=d[sel]
    world=params[:3]+ray(pts)*d[:,None]
    solutions=[]
    for sign in (-1,1):
        previous=t0
        active=np.arange(len(pts))
        current=pts.copy()
        for frame in range(t0+sign*2,len(frames) if sign>0 else -1,sign*2):
            options=dict(winSize=(21,21),maxLevel=3,criteria=(cv.TERM_CRITERIA_EPS|cv.TERM_CRITERIA_COUNT,28,.02))
            v,st,err=cv.calcOpticalFlowPyrLK(frames[previous],frames[frame],current,None,**options)
            w,st2,err2=cv.calcOpticalFlowPyrLK(frames[frame],frames[previous],v,None,**options)
            x,y=v.T
            sel=(st[:,0]==1)&(st2[:,0]==1)&(np.linalg.norm(w-current,axis=1)<.76)&(x>7)&(x<1015)&(y>6)&(y<568)
            active=active[sel];current=v[sel]
            previous=frame
            def diff(q):return (project(q,world[active])[0]-current).ravel()
            def fun(q):return np.r_[diff(q),(q-params)/[24,6,15,3,3,1,8]]
            q=least_squares(fun,params,loss='soft_l1',f_scale=.6).x
            residual=np.linalg.norm(diff(q).reshape(-1,2),axis=1)
            solutions.append([frame,*q,len(active),np.median(residual),np.percentile(residual,90)])
    a=np.array(sorted(solutions+[[t0,*params,len(pts),0,0]]))
    np.savetxt('tracking.csv',a,delimiter=',',fmt='%.7f')
    return a

def depthmap():
    # Same z buffer as outlook.py, before position packing.
    if not Path('softfinal.npy').exists():
        from sources import MeshData
        from outlook import screen
        from survey import surface
        db=MeshData()
        try:
            tiles=screen(json.loads(Path('nodes.json').read_text())['outlook'],db.read,pose)
            grid=surface((s for p,u,s,t in tiles),(0,0,1024,576),.5)
            np.save('softfinal.npy',grid[:-1,:-1].clip(min=0))
        finally:db.close()
    return np.load('softfinal.npy')
def export(data):
    from scipy.ndimage import gaussian_filter1d
    # 2.88–6.56 s stays within the sight wedge provided by the survey.
    # The rectilinear calibration is retained at frame 118.
    smoothed=gaussian_filter1d(data[:,1:8],2.1,axis=0)
    anchor=smoothed[59]-params
    keys=[]
    for j in range(36,83):
        value=smoothed[j]-anchor
        _,f,u=project(value,[[0,0,0]])
        q=[*value[:3],*(value[:3]+500*f),*u,np.degrees(2*np.arctan(288/value[-1]))]
        keys.append([round(float(a),7) for a in q])
    dst=here.parents[1]/'web/europe/fabric'
    records=dict(clip=44880,first=72,last=164,step=2,rate=25,keys=keys)
    (dst/'track.json').write_text(json.dumps(records,separators=(',',':'))+'\n')
    print('track',len(keys),'travel',np.linalg.norm(np.array(keys[0][:3])-keys[-1][:3]),'median px',np.max(data[36:83,9]),'p90 px',np.max(data[36:83,10]))
if __name__=='__main__':
    data=solve(sys.argv[1],depthmap())
    export(data)
