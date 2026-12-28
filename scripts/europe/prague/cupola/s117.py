"""U Žernovů, 262/9 on 20 May 2019. Estimate the setback in the
last interior bay from S117 (front), V111 (west), V112 (east).
S117 fitting coordinates 802 across. All ray pairs 1920 across.
S117 is a separate diagnostic photo and does not set a public view.
"""
from inn_garden import along,basis,p0,front,q1,q2
from stereo import rays,center,project,inn,work
import numpy as np
h9=inn.json.loads((inn.K/'arcades.json').read_text())[-2]
Q=inn.frame(h9['start'],h9['end'])
origin=np.array(Q(0,0,h9['d']))
base9=np.array([Q(1,0,h9['d']),Q(0,1,h9['d']),Q(0,0,h9['d']+1)])-origin
def in9(v):return (v-origin)@base9.T
def from9(v):return v@base9+origin
def f9(u,y,d=0):return from9(np.asarray([u,y,d]))
inn.size[117]=786
def matches117():
 rows=[]
 def use(p,x,y,w=5.6):rows.append([p,x,y,w])
 for (a,b,w,t),xy in zip(h9['rows'],[
  [(200,422),(274.5,421),(367.5,420),(448,419),(539.9,417.7),(622.9,415.2)],
  [(200,284.1),(274.5,282.6),(367.6,280.3),(447.2,278.1),(539.4,276.3),(623,274.8)]]):
  for u,(x,y) in zip(t,xy):use(f9(u,(a+b)/2,-.051),x,y)
 for (a,r,h,H),(x,y,le,ri,g) in zip(h9['arches'],[
   (236,507,177,296,545),(408,506.5,350,467,548),(576,506,521,631,549)]):
  use(f9(a,H,.012),x,y,6.1)
  use(f9(a-r,h,.012),le,g,7.3);use(f9(a+r,h,.012),ri,g,7.3)
 use(inn.restaurant(1.922,21.096,-.049),717.1,390)
 use(inn.restaurant(1.947,25.137,-.049),717,257)
 use(inn.restaurant(2.147,16.783,.03),718.1,541)
 use(f9(7.931,28.946,.033),405,127,10.)
 return rows
def fit117(show=False):
 seeds=[[-616,16,-151,91,5,750,.02,0,170],[-616.96,16.2,-155,90.1,2,900,-.02,0,305],
        [-616.41,16.07,-162.02,90,0.,1210,0.,1.,332.]]
 return inn.solve_plate(117,matches117(),seeds,np.array([3,.56,5,7,5,463,2,53,164]),[3,4,7,12,16,19,23],show,802)
q3,_,_,_=fit117()
def proj9(k,u):
 q={111:q1,112:q2,117:q3}[k]
 return 2*project(q,from9(u),center(k))
def hit9(k,v,i=2,d=0.):
 v=np.atleast_2d(v)
 q={111:q1,112:q2,117:q3}[k]
 slope=rays(q,k,v)@base9.T
 e=in9(q[:3])
 D=np.ravel(np.asarray(d,float))-e[i]
 return e+slope*(D/slope[:,i])[:,None]

obs=np.array([
 [64,2806,1463,1375],[100,2978,1481,1449],[186,2797,1517,1374],[146,2974,1499,1449],[220,2962,1534,1446],
 [81,2774,1456,1364],[64,2650,1428,1312],[65,2731,1429,1347],[192,2579,1483,1280],
 [188,2665,1483,1320],[204,2645,1516,1310],
 [383,2886,1647,1415],[432,2917,1680,1426],[323,2989,1612,1464],[711,2976,1845,1470],
 [573,2664,1723,1323]
],float)
def stereo9(q3,a=obs):
 out=[]
 A=rays(q2,112,a[:,:2]);B=rays(q3,117,a[:,2:])
 for u,v in zip(A,B):
  t,s=np.linalg.lstsq(np.column_stack([u,-v]),q3[:3]-q2[:3],rcond=None)[0]
  p=q2[:3]+u*t;q=q3[:3]+v*s
  y=.5*(p+q)
  g=work().sample([y[0],y[2]])
  out.append([*in9(y),y[1]-g,float(np.linalg.norm(p-q))])
 return np.array(out)

lefts=np.array([[288,2506,1463,1375],[355,2507,1517,1374],[338,2474,1456,1364],
 [289,2565,1460,1414],[356,2564,1512,1413],[186,2503,1375,1375],
 [289,2309,1411,1258],[200,2318,1351,1257],[252,2324,1384,1261],
 [477,2353,1672,1266],[509,2449,1723,1323],
],float)
def west9(q3,a=lefts):
 out=[]
 A=rays(q1,111,a[:,:2]);B=rays(q3,117,a[:,2:])
 for u,v in zip(A,B):
  t,s=np.linalg.lstsq(np.column_stack([u,-v]),q3[:3]-q1[:3],rcond=None)[0]
  p=q1[:3]+u*t;q=q3[:3]+v*s
  y=.5*(p+q)
  g=work().sample([y[0],y[2]])
  out.append([*in9(y),y[1]-g,float(np.linalg.norm(p-q))])
 return np.array(out)

from scipy.optimize import least_squares
def gapq(a,b,src,Q,k):
 n=np.cross(rays(Q,k,a),rays(src,117,b))
 return n@(src[:3]-Q[:3])/np.linalg.norm(n,axis=1)
def refine117(report=False):
 rows=matches117()
 h=np.array([t[0] for t in rows])
 marks=np.array([t[1:3] for t in rows])*960/802
 mask=np.ones(len(h),bool);mask[[3,4,7,12,16,19,23]]=False
 initial=q3.copy()
 A=along(np.c_[lefts[[0,1,2,10],:2],obs[[0,2,5,15],:2]])
 A[:,2]-=.10060532+.04351051*A[:,0]
 P=A[:,:3]@basis+p0
 fixed=lefts[[0,1,2,10],2:]/2

 ob=obs[[0,1,2,4,6,8,11,14]]
 ob1=lefts[[0,1,2,5,6,7,10]]
 def cost(q):
  e=project(q,h,center(117))-marks
  gz=q[1]-inn.floor(*q[[0,2]])-1.627
  gd=gapq(ob[:,:2],ob[:,2:],q,q2,112)
  gn=gapq(ob1[:,:2],ob1[:,2:],q,q1,111)
  link=project(q,P,center(117))-fixed
  return np.r_[link[:,0]/1.9,link[:,1]/3.42,e[mask].ravel()/6.83,gd/.049,gn/.042,gz/.071,(q-initial)/[1.3,.17,1.3,3.,2.,96,.89,54,78]]
 q=least_squares(cost,initial,x_scale='jac',loss='soft_l1',f_scale=1.91).x
 if report:
  for qi in [initial,q]:
   est=project(qi,h,center(117))-marks
   t=gapq(obs[:,:2],obs[:,2:],qi,q2,112)
   l=gapq(lefts[:,:2],lefts[:,2:],qi,q1,111)
   rms=lambda a:float(np.linalg.norm(a)/np.sqrt(len(a)))
   print(qi.round(4),'about ground',qi[1]-inn.floor(*qi[[0,2]]))
   print('windows and openings',rms(est[mask]),rms(est[~mask]),'west & east',rms(l[[3,4,8,9]]),rms(t[[3,5,7,9,10,12,13]]))
 return q

if __name__=="__main__":
 q3=refine117(True)
 print("twin menu boards. U, Y, D, height above terrain and ray gap (m)")
 print(stereo9(q3)[6:10])
 print("chair backs and chandelier")
 print(west9(q3)[:9])
 strip=west9(q3,np.array([[366.,2325,1262,1301],[365.,2430,1263,1344],[365.,2386,1262,1322]]))
 print("light strip | sides and centre",strip)
 assert -3.95<strip[2,2]<-3.55
 assert strip[2,4]<.11
