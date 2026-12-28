"""Stereo resection on the two May 2019 photographs of U Mecenáše.
Retain the building and its held-out marks. Keep the visible hubs
separate from the independent mirror, door and window checks."""
from pathlib import Path
import inn
from inn import center,project,floor,restaurant,work
from roofline.registration import axes
from scipy.optimize import least_squares
from functools import lru_cache
import numpy as np

# Frame width 1920. All measurements refer to corresponding physical
# points, not screen-space corners on opposite edges of the silhouette.
white=np.array([
 [1029,2700,1477,2826], [1557,2692,1769,2769], # alloy hub centres
 [1141,2558,1535,2671], # windscreen corner
 [1252,2452,1567,2573],
 [1639,2448,1752,2559],
 [1730,2526,1811,2624], # dark rear light
 [934,2610,1376,2736],
 [1282,2577,1635,2679], # handles
 [1502,2563,1739,2657],
 [1215,2547,1579,2649], # mirror foot
 [1208,2530,1579,2634],
 [1131,2666,1557,2778] # slab at end of front arch
],float)
black=np.array([
 [839,2602,1253,2750],[786,2526,1168,2681],[442,2539,870,2709],
 [361,2599,774,2811],[360,2590,850,2781],
 [642,2534,1051,2684],[799,2579,1220,2718]
],float)
checkA=[4,7,8,10];checkB=[4,6]
both=np.vstack([white,black])
held=checkA+[len(white)+j for j in checkB]
support=np.delete(both,held,axis=0)
# Additional two hubs of the dark estate only appear in the oblique view.
extra=np.array([[711,2976],[1195,2882]])
def rays(q,k,uv):
 a=((uv*.5-center(k)-q[7:])/q[5])
 return np.c_[a,np.ones(len(uv))]@axes(q)
def gap(a,b,marks):
 u=rays(a,111,marks[:,:2]);v=rays(b,112,marks[:,2:])
 n=np.cross(u,v)
 return n@(b[:3]-a[:3])/np.linalg.norm(n,axis=1)
def hubs(t):
 x,z,g,len0,r=t
 a=np.deg2rad(g)
 q=np.array([x,z])+np.outer([.5,-.5],[np.cos(a),np.sin(a)])*len0
 return np.c_[q[:,0],work().sample(q)+r,q[:,1]]
@lru_cache
def ground_survey():
 path=Path('quad/parking/southHeight.npy')
 if not path.exists():
  path.parent.mkdir(exist_ok=True,parents=True)
  mesh=inn.readMesh(16,Path('quad/side.json'))
  try:
   rgb,y,valid=mesh.overhead(-669,-155,.05,1100,468)
   np.save(path,y)
  finally:mesh.close()
 return np.load(path,mmap_mode='r')
def support_height(q):
 h=ground_survey()
 x,z=20*(q[[0,2]]-[-669,-155])-.5
 i,j=int(x),int(z)
 return ((i+1-x)*((j+1-z)*h[j,i]+(z-j)*h[j+1,i])+(x-i)*((j+1-z)*h[j,i+1]+(z-j)*h[j+1,i+1]))
def arch_support():
 # Door traces in the same plates used for registration. The sill
 # endpoints stay out of the camera refinement, even at close range.
 (_,_,(x,r,y,z),_)=inn.joint()
 a=np.linspace(-1.,1.,121)
 ring=np.stack(restaurant(x+r*a,y+(z-y)*(1.-a*a)**.639,.018),1)
 traces=(np.array([[138,328],[168,294],[199,270],[254,245],[423,243],[491,269],[522,292],[550,326]])*975/670+[515,1830],
         np.array([[114,511],[160,458],[247,419],[360,418],[430,453],[478,504]])*791/551+[469,1765])
 def measure(k,q):
  u=project(q,ring,center(k))
  r1=traces[k-111][None,:,:]*.5-u[:-1,None,:]
  tang=np.diff(u,axis=0)[:,None,:]
  ratio=np.clip((r1*tang).sum(-1)/(tang**2).sum(-1),0,1)
  return np.min(np.linalg.norm(r1-ratio[:,:,None]*tang,axis=2),axis=0)
 return measure
def references():
 poses,rows,(x,r,y,z),g=inn.joint()
 front=[restaurant(u,(lo+hi)*.5,-.108) for lo,hi,_,xs in rows for u in xs]
 front.extend([restaurant(x,z,.02),restaurant(x-r,y,.02),restaurant(x+r,y,.02),
                restaurant(5.15,19.733,.018),restaurant(4.404,g,.075)])
 data={}
 for k,marks,scale in [(111,inn.matches111(),768),(112,inn.matches112(),806)]:
  pts=np.array([v[0]for v in marks])
  pts[:len(front)]=front
  target=np.array([v[1:3]for v in marks])*960/scale
  sd=np.array([v[3]for v in marks])
  data[k]=(*poses[k][:2],pts,target,sd)
 return data
def rms(a):return float(np.linalg.norm(a)/np.sqrt(len(a)))
@lru_cache
def twins(report=False):
 data=references()
 arch=arch_support()
 original=np.r_[data[111][0],data[112][0]]
 # Typical contemporary large utility vehicle and estate, not a
 # claimed registration or factory measurement of these two vehicles.
 priors=np.r_[[-630,-138,2.,2.925,.394],[-624.966,-137.7,2.,2.806,.333]]
 def residual(v,log=False):
  a,b,h,i=v[:9],v[9:18],v[18:23],v[23:]
  tie=gap(a,b,support)
  delta=(v[18:]-priors)/[.454,.495,4.,.06,.014,.363,.47,4.,.061,.022]
  eq=[tie/.031,delta,[(h[2]-i[2])/4.1,(h[1]-i[1]+.35)/.255,(i[0]-h[0]-5.092)/.027]]
  if log:
   print('epipolar m',rms(tie),rms(gap(a,b,both[held])))
   print('axles',h.round(5),i.round(5))
  result={}
  for j,(k,q) in enumerate([(111,a),(112,b)]):
   q0,mask,vv,target,sd=data[k]
   res=project(q,vv,center(k))-target
   eyes=q[1]-1.63-floor(*q[[0,2]])
   roots=project(q,hubs(h),center(k))*2-white[:2,2*j:2*j+2]
   if k==112:roots=np.r_[roots,project(q,hubs(i),center(k))*2-extra]
   eq.extend([(res[mask]/sd[mask,None]*1.72).ravel(),(q-q0)/[.526,.273,.634,2.4,1.6,52,1.,22.,52.],
              [(eyes-.688)/.138 if k==111 else eyes/.074],roots.ravel()/8.2])
   eq.append(arch(k,q)/(3.47 if k==111 else 4.04))
   result[k]=(q,mask,rms(res[mask]),rms(res[~mask]))
   if log:print(k,'m',round(eyes,3),'fit/held/axle1920',np.round([*result[k][2:],rms(roots)],3),q.round(4))
  eq.append([(a[1]-support_height(a)-1.63)/.084])
  return result if log else np.concatenate(eq)
 ini=np.r_[original,priors]
 seed=ini.copy();seed[:3]=[-628.974,18.9,-149.36]
 sol=least_squares(residual,seed,x_scale='jac',max_nfev=80,loss='soft_l1',f_scale=2.1)
 if report:
  residual(ini,True)
  return residual(sol.x,True),sol.x[18:]
 return sol.x[:9],sol.x[9:18],sol.x[18:]

def cameras(views):
 q1,q2,_=twins()
 for k,q in [(111,q1),(112,q2)]:
  _,mask,pts,uv,_=references()[k]
  delta=project(q,pts,center(k))-uv
  views[k]=(q,mask,rms(delta[mask]),rms(delta[~mask]))
 return views

if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser()
 p.add_argument('--write',action='store_true')
 args=p.parse_args()
 results,t=twins(True)
 a,b=results[111][0],results[112][0]
 print('elevation',support_height(a),'eye',a[1]-support_height(a))
 assert max(r[3] for r in results.values())<6.3
 assert rms(gap(a,b,both[held]))<.057
 assert abs(a[1]-support_height(a)-1.63)<.036
 if args.write:
  results[134]=inn.snow134()
  inn.guestShots(results)
