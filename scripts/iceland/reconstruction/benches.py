"""Two-view estimate of the altitude of the high lava benches.

We have a perspective camera fitted on long-lens photo 82 and an uncalibrated
aerial. The hand measurements are polylines, not point correspondences. A
plane through consecutive points and the aerial camera meets a ground ray
on the estimated ledge. Reject ambiguous matches and use the DEM to reject
gross errors. The same measurements constrain the aerial pose, so residuals
are internal consistency diagnostics, not survey accuracy.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks
import cv2
from geo import Ground,project,axes
from depth import centre,depth
from albedo import terrain_poses
from tie import camera

src=json.loads(Path(__file__).with_name('benchmarks.json').read_text())
W,H=src['high']['size']
OUT=Path('work/benches')
def low():
    m=np.asarray(next(t for t in terrain_poses() if t['id']==82)['P'])
    l,t,_,_=src['low']['crop']
    s=src['low']['zoom']
    return np.array([[s,0,-l*s],[0,s,-t*s],[0,0,1]])@np.diag([5995/3840,4001/2563,1.])@m

def rays(M,xy):return np.column_stack([xy,np.ones(len(xy))])@np.linalg.inv(M[:,:3]).T

def sample(poly,step=5.):
    x=np.arange(poly[0][0],poly[-1][0],step)
    return np.column_stack([x,np.interp(x,*np.array(poly).T)])

def pose(g,ground):
    C=centre(ground)
    data=[]
    for row in src['traces']:
        ray=rays(ground,sample(row['low']))
        level=row['estimate']
        xyz=C+(level-C[2])*ray/ray[:,2:]
        e,n,h=xyz.T
        ok=(abs(h-g.height(e,n))<12.)&(n<1443.)&(e>177.)&(e<361.)
        if ok.sum()>=4:data.append((xyz[ok],np.array(row['high']),level))
    def model(p):
        # The summit, a headland to the east and two estuary landmarks
        # to the west. The horizon and the focal length are soft priors.
        controls=np.array([[238.,1452.,463.],[1036.,2006.,0.],[-718.,2344,1.],[-610,2579,0.]])
        marks=np.array([[502,83],[1095,448],[52,392],[159,371]])
        fixed=(project(p,controls,W,H)-marks)/np.array([8.,9.,45.,60.])[:,None]
        f=p[-1]
        prior=[(H/2+np.tan(p[4])*f-137)/7.,p[5]/.012,(f-778)/140.,(p[0]-320)/135.,(p[1]-1010)/173.]
        errors=[]
        for xyz,poly,z in data:
            x,y=project(p,xyz,W,H).T
            d=y-np.interp(x,*poly.T)
            d*=np.clip(np.minimum(x-poly[0,0]+35,poly[-1,0]+35-x)/35.,.02,1.)
            errors.extend(d/(6.+.087*(462-z))*1.51/np.sqrt(len(d)))
        return np.r_[errors,fixed.flatten(),prior]
    return least_squares(model,src['high']['initial'],loss='soft_l1').x

def crossing(A,B,trace,levels=(90.,480.)):
    # Each segment in the second view spans a plane through its camera.
    U=sample(trace['low'],2.)
    poly=np.asarray(trace['high'])
    r=rays(A,U)
    v=rays(B,poly)
    normal=np.cross(v[:-1],v[1:])
    a,b=centre(A),centre(B)
    s=(normal@(b-a))/(r@normal.T+1.e-13)
    X=a[None,None]+s[:,:,None]*r[:,None]
    q=(X-b)@B[:,:3].T
    px=q[:,:,:2]/q[:,:,2:]
    t=np.diff(poly,axis=0)
    k=(np.sum((px-poly[:-1])*t[None],axis=2)/np.sum(t*t,axis=1))
    valid=(k>=0)&(k<=1)&(s>0)&(X[:,:,2]<levels[1])&(X[:,:,2]>levels[0])
    idx=valid.sum(axis=1)==1
    return X[idx,valid.argmax(axis=1)[idx]]

def solve(g):
    A=low()
    p=pose(g,A)
    B=camera(p,(W,H))
    target=p[:3]+620.*axes(*p[3:6])[2]
    view=[*p[:3],*target,360*np.arctan(H/2/p[6])/np.pi,-p[5]]
    out=dict(pose=p.tolist(),view=view,limits='Same traces in pose and in triangulation',lines=[])
    print('Summit aerial',p.round(4))
    for trace in src['traces']:
        X=crossing(A,B,trace)
        E,N,Z=X.T
        dz=Z-g.height(E,N)
        use=(abs(dz)<7.2)&(abs(Z-trace['estimate'])<8.)
        assert use.sum()>15
        z=Z[use]
        centreline=np.median(z)
        spread=np.percentile(z,[10,90])
        # Only a local estimate. A coherent view of a cliff lip constrains
        # its edge more reliably than the bottom of the face below.
        out['lines'].append(dict(prior=trace['estimate'],intersections=len(X),accepted=int(use.sum()),
             median=float(centreline),p10_p90=spread.tolist(),median_delta=float(np.median(dz[use]))))
        print('Trace',trace['estimate'],use.sum(),'/',len(X),'m',np.round([*spread,centreline],2))
    return out

def diagnostic(g):
    # Distinct peak positions in the land-cover signal of different views.
    # These records are additional checks on the spacings and discontinuities.
    G=g.points(-318,820,480,2350,1.)[::-1].copy().astype('f')
    profiles={}
    def curve(v,b,sigma):
        w=gaussian_filter1d(np.bincount(b,weights=v,minlength=480),sigma)
        return w/np.maximum(1.,gaussian_filter1d(np.bincount(b,minlength=480).astype(float),sigma))
    for entry in terrain_poses():
        key=entry['id']
        if key not in (65,82,94,97,78,81,170):continue
        rgb=cv2.imread(entry['file'])
        h,w=rgb.shape[:2]
        M=np.array(entry['P'])
        z=depth(G,M,w,h)
        row,col=np.where(z<8000.)
        u=z[row,col]
        q=(np.stack([(col+.5)*u,(row+.5)*u,u],axis=1)-M[:,3])@np.linalg.inv(M[:,:3]).T
        good=(q[:,2]>145.)&(q[:,2]<464.)
        b,g0,r=rgb[row[good],col[good]].astype('f').T
        herb=(g0-b)/(g0+.37*b+17.)
        light=np.log(.3*r+.5*g0+.2*b+19.)
        e,n,y=q[good].T
        bins=np.int32(y)
        def centre_on_height(c):
            return np.clip((c-curve(c,bins,18.)[bins])/c.std(),-1.49,1.49)
        signal=-.82*centre_on_height(herb)-.33*centre_on_height(light)
        index=np.rint(y-.0065*(e-260.)-.0017*(n-1360.)).astype(int)
        fit=curve(signal,index,1.1)
        peaks=find_peaks(fit,height=.08,prominence=.119,distance=9)[0]
        profiles[key]=peaks[(peaks>175)&(peaks<461)].tolist()
        print(key,'side contrasts',profiles[key])
    return profiles

if __name__=='__main__':
    OUT.mkdir(exist_ok=True,parents=True)
    g=Ground()
    from geo import ROOT
    data=json.loads((ROOT/'web/iceland/detail.json').read_text())
    g.details([v for v in data if v['kind'] not in ('escarpment','crown','foothills')])
    out=solve(g)
    out['check']=diagnostic(g)
    (OUT/'check.json').write_text(json.dumps(out,indent=2)+'\n')
