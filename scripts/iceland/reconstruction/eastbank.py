"""Register the 2025 view to the two 2018 cameras.

First solve the relative pose (in the original project frame). Use it for
a third-view test of the cliff. Then adjust the datum of the entire camera
rig by a single similarity, using the two parapet ends measured on the 2021
orthophoto and soft trail/eye-height priors. Do not use the adjusted pose
against unadjusted 3D points. The metric registration is approximate.
"""
from pathlib import Path
import json
import cv2
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from cataract import DIR,sift,landmarks
from geo import axes,project,decompose,ROOT
from tie import camera

pic=Path('refs/extra/geo-68-full.jpg')
def matches(d):
 cv2.setNumThreads(3)
 cv2.setRNGSeed(0)
 raw=cv2.imread(str(pic),0)
 g=cv2.resize(raw,(2400,1800),interpolation=cv2.INTER_AREA)
 k,z=cv2.SIFT_create(nfeatures=31500,contrastThreshold=.021,edgeThreshold=13).detectAndCompute(g,None)
 xy=np.array([x.pt for x in k]);desc=np.sqrt(z/(z.sum(1,keepdims=True)+1.e-7))
 frames=[]
 for i,id in enumerate([83,84]):
    a,b=sift(id)
    ix=cKDTree(a).query(d['ab'[i]]*2.5)
    pairs=cv2.FlannBasedMatcher(dict(algorithm=1,trees=8),dict(checks=124)).knnMatch(b,desc,k=2)
    I,J=np.array([(u.queryIdx,u.trainIdx) for u,v in pairs if u.distance<v.distance*.787]).T
    _,valid=cv2.findFundamentalMat(a[I],xy[J],cv2.USAC_MAGSAC,.95,.9999,83000)
    good=valid.ravel()>0
    qs=np.full(len(a),-1,dtype=int);qs[I[good]]=J[good]
    lookup=qs[ix[1]];lookup[ix[0]>.01]=-1
    print(id,'identified',len(I),'epipolar',sum(good),'3-way',sum(lookup>=0))
    frames.append((a[I[good]]*.4,xy[J[good]]*.4,lookup))
 a,b=frames
 ok=(np.maximum(a[2],b[2])>=0)&((a[2]<0)|(b[2]<0)|(a[2]==b[2]))
 pts=d['pts'][ok];matches=xy[np.maximum(a[2],b[2])[ok]]*.4
 np.savez(DIR/'pairs68.npz',aa=a[0],ab=a[1],ba=b[0],bb=b[1],xyz=pts,xy=matches)
 return np.load(DIR/'pairs68.npz')
def epi(P,p,x,y):
    M=P[:,:3]
    N=camera(p,(960,720))[:,:3]
    v=N@(-np.linalg.inv(M)@P[:,3]-p[:3])
    F=np.cross(np.eye(3),v)@N@np.linalg.inv(M)
    xy=np.c_[x,np.ones(len(x))]
    yx=np.c_[y,np.ones(len(y))]
    fx=xy@F.T;fy=yx@F
    return np.sum(yx*fx,axis=1)/np.sqrt(np.sum(fx[:,:2]**2+fy[:,:2]**2,axis=1))
def run():
    d=np.load(DIR/'wall.npz')
    f=np.load(DIR/'pairs68.npz') if (DIR/'pairs68.npz').exists() else matches(d)
    init=np.array([87.,5.,4.,-1.58,-.064,.008,749.])
    xyz,_,_,e=landmarks()
    dst=np.array([[417,169],[381,168],[458,168],[341,191],[508,188],[410,188],[301,232],[499,242],[546,236],[657,230],[770,232],[745,402],[379,306],[528,325],[415,423],[601,339],[847,221]])
    w=np.array([6,19,9,14,15,12,25,29,23,12,13,17,20,24,31,18,22])
    def fixed(p):
        return np.r_[((project(p,xyz,960,720)-dst)/w[:,None]).ravel(),(p-init)/[6,8,3,.28,.13,.054,58.]]
    p=least_squares(fixed,init,loss='soft_l1').x
    print('init',p,np.round(fixed(p)[:10],3))
    def sam(p):return np.r_[epi(d['M'],p,f['aa'],f['ab']),epi(d['N'],p,f['ba'],f['bb'])]
    def pt(p):return (project(p,f['xyz'],960,720)-f['xy']).flatten()
    for wt in [2.6,1.2,.47,.27,.14]:
       p=least_squares(lambda p:np.r_[wt*fixed(p),sam(p)*.26,pt(p)*.45],p,loss='cauchy',f_scale=wt,x_scale='jac',max_nfev=180).x
       print('pose',np.round(p,4),'pair',np.percentile(abs(sam(p)),[25,50,75]).round(3),'pt',np.percentile(abs(pt(p)),[25,50,75]).round(2))
    print('marks', (project(p,xyz,960,720)-dst).round().astype(int).T)
    def view(p,ratio=1.):return [*p[:3],*(p[:3]+65.*axes(*p[3:6])[2]),np.rad2deg(2*np.arctan(360.*ratio/p[6])),-p[5]]
    np.save(DIR/'wet68.npy',p)
    cam=np.array([d['P'],d['Q'],p])
    fit,resid,transform=metric(cam)
    views={}
    for key,h,a in zip(['83','84','68'],[641,641,720],fit):
        for suffix,r in [('',.75),('full',h/720.)]:
            pt=view(a,r)
            views['bank'+key+suffix]=[pt,pt]
    np.savez(DIR/'metric.npz',pose=fit,similarity=transform)
    report=dict(links=len(f['xy']),unique_observations=len(np.unique(f['xy'],axis=0)),
                matches=[len(f[k]) for k in ['aa','ba']],
                residual_pixels_at_width_960=np.percentile(np.abs(sam(p)),[10,50,90]).tolist(),
                anchor_rms_per_axis=float(resid),views=views)
    (DIR/'east.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report['links'],report['unique_observations'],'anchor residual',resid)

def metric(ps,exclude=None,diagnose=False):
    # Directed edges of the old concrete bridge, in metres. Pixel picks
    # refer to the rail on the east side of the bridge, not the centre.
    R0=np.array([axes(*a[3:6]) for a in ps])
    C=np.array([65.,6.,6.])
    B=np.array([[-7.53,-5.484,0],[-9.89,2.587,0]])
    AB=np.array([[[158,195.5],[226,204.0]],[[392.2,272.6],[464.5,277.4]],[[402.46,162.35],[468.5,165.6]]])
    # Independent of the upper edge of the rail. The concrete beam, two
    # lips and pool contact are visible at three different water levels.
    # Moving edges have lower weight than the sharp parapet corners.
    edge=np.array([[205,211],[279,283],[170,173]])
    top=np.array([[222,222,224],[302,300,299],[191,188,186]])
    sill=np.array([[295,290,289],[359,350,353],[243,231,233]])
    pool=np.array([[514,444],[537,532],[415,397]])
    section=json.loads((ROOT/'web/iceland/walks.json').read_text())['bridgeSection']
    chosen=np.array([i for i in range(3) if i!=exclude])
    def transform(v):
        rot=Rotation.from_rotvec(v[3:6]).as_matrix()
        s=rot*np.exp(v[6])
        t=C+v[:3]-s@C
        xyz=ps[:,:3]@s.T+t
        return np.c_[xyz,[decompose(A) for A in R0@rot.T],ps[:,6]],np.c_[s,t]
    def error(v):
        cam,T=transform(v)
        def image(points):
            return np.array([project(p,np.asarray(points),960,h) for p,h in zip(cam,[641,641,720])])
        deck,rail,water=v[7:]
        br=image(B+[0.,0.,deck+rail])
        beam=image(B+[0.,0.,deck])[:,:,1]-edge
        a=image([[3.3+.42*n,n,water] for n in [-5.7,-2.4,6.6]])[:,:,1]-top
        b=image([[57.-.43*(n-6.),n,8.96] for n in [3.1,9.7,14.2]])[:,:,1]-sill
        c=image([[64.,-.9,2.39],[59.,13.,2.39]])[:,:,1]-pool
        # The rope and the upper step are at the left edge of the 2025
        # frame. Use the north edge of the walking path as a soft prior.
        expected=np.array([[81.2,-2.17,6.7],[92.,6.85,5.17],[87.76,3.96,5.21]])
        prior=(cam[:,:3]-expected)/[[1.34,.95,.48],[1.2,1.2,.46],[1.36,.86,.46]]
        # The 2018 contour interval upstream supports a 21–22 m prior
        # on the embankment. It doesn't measure the top of a bridge span.
        design=[section['deck'],section['rail'],19.49]
        constraint=([deck-21.45,(rail-.76)/.136,(water-19.49)/.314] if diagnose
                     else (v[7:]-design)*1.e4)
        return np.r_[np.ravel((br-AB)/1.49),beam.ravel()/1.48,a[chosen].ravel()/2.41,
                     b[chosen].ravel()/6.4,c[chosen].ravel()/7.57,
                     v[:7]/[3.1,2.54,1.1,.051,.04,.076,.048],prior.ravel(),constraint]
    z=least_squares(error,np.r_[np.zeros(7),section['deck'],section['rail'],19.49],loss='soft_l1').x
    cam,T=transform(z)
    if diagnose:
        print('Leave out water observations',exclude,'deck,rail,water',z[7:].round(3),
              'relative span',round(z[7]-z[9],3))
    return cam,np.sqrt(np.mean(error(z)[:12]**2))*1.49,T

if __name__=='__main__':
    run()
    wall=np.load(DIR/'wall.npz')
    for i in [None,0,1,2]:
        metric(np.array([wall['P'],wall['Q'],np.load(DIR/'wet68.npy')]),i,True)
