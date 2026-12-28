"""Measure the four supports on the apse terrace from the 2018/19 photographs.

Run with the common Europe image cache as the first argument. The stored
u,d plan is in the northwards-X, eastwards-D frame of the central glass.
Raw photo distances are kept separate from the common DBT ground vertices.
"""
import sys
from pathlib import Path
from functools import lru_cache
import json
import math

import cv2 as cv
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/"web/europe/milan"
sys.path.insert(0,str(HERE.parent/'ambulatory'))
import apsePiers as a
ROOT=Path(sys.argv[1]).resolve()
DIR=ROOT/'milan/apsePiers'
DIR.mkdir(exist_ok=True,parents=True)
P=a.plan()
VL=[14.264-a.org,144.475-a.z0-a.shift,.7757-.739896981,0.]
def axes(j):
 k=P[j+1]-P[j]
 w=np.linalg.norm(k)
 s=-k/w
 return (P[j]+P[j+1])*.5,w,s,np.array([-s[1],s[0]])
def make(t,y):
 return np.stack(np.broadcast_arrays(t[...,0],y,t[...,1]),axis=-1)
def at(p,xyz,w=1280):
 shape=xyz.shape
 xy=a.project(p,xyz.reshape(-1,3)).reshape(*shape[:-1],2)
 return (xy+.5)*w/1280.-.5
def fit45(log=False):
 v=[14.264-a.org,144.475-a.z0-a.shift,.7757-.739896981,0.]
 q=a.tracks([2413,2478,2546,2615,2684,2753,2822,2894,2965,3035,3105,3177,3244],[2410,2471,2533,2595,2657,2719,2782,2847,2911,2975,3040,3105,3167],(2945,2933),(2019,1984))
 xyz=a.model(-1,a.world(q,.03,step=1.168),v)
 r=np.array([[j,0,x,y]for j,(x,y)in enumerate([(3751,2954),(3799,2962),(3845,2965),(3882,2971),(3917,2977),(3950,2981),(3988,2986),(4021,2991),(4055,2996),(4088,2999),(4120,3003),(4155,3007)]) if j in (1,2,3,6,7,8,9,10)])
 z=a.world(r,.03)
 xx=np.vstack([xyz,z])
 xy=np.vstack([q[:,2:],r[:,2:]])
 pr=np.array([-39.,.5,20.,-.87,.38,-.015,1016.,640.,478.,0.])
 sd=np.array([5.5,.45,5.4,.127,.127,.051,63.,32.,77.,.02])
 def cost(p):
  return np.r_[(at(p,xx,4574)-xy).ravel(),(p-pr)/sd*4.]
 p=least_squares(cost,pr,loss='soft_l1',f_scale=4).x
 if log:
  print(p.round(4))
  print((at(p,xx,4574)-xy).round(1).T)
 return p
def calibrations():
 q=a.joint(lock=VL,log=False)
 cameras={9:q[:10],47:q[10:20],45:fit45()}
 for i in [46,48,49,56]:
  cameras[i]=a.xcam(i)
 for i,side in [(50,-1),(51,-1),(52,-1),(54,1)]:
  p=a.sideGuess(i)
  A=.7757
  M=np.array([[np.sin(A),0,side*np.cos(A)],[0,1,0],[-side*np.cos(A),0,np.sin(A)]])
  cameras[i]=np.r_[p[:3]@M.T+np.array([14.264*side,0.,144.475-a.z0]),Rotation.from_matrix(M@Rotation.from_euler('YXZ',p[3:6]).as_matrix()).as_euler('YXZ'),p[6:]]
 return cameras
if __name__=='__main__' or not (HERE/'plates.json').exists():
 cams=calibrations()
else:
 cams={int(k):np.asarray(p) for k,p in json.loads((HERE/'plates.json').read_text()).items()}

@lru_cache(4)
def load(i):
 f=DIR/'ap45.jpg' if i==45 else ROOT/'milan'/('east9-full.jpg' if i==9 else f'choir{i}-full.jpg')
 im=cv.imread(str(f))
 if im is None:raise FileNotFoundError(f)
 return im

# All measurements below are taken in the same tangent-plane charts.
# A reprojection onto the lens rays, not a screen-space width, fixes depth.
def plane(index):
 if index in [3,17]:return axes(index)
 p=P[index]
 n=axes(index-1)[-1]+axes(index)[-1];n/=np.linalg.norm(n)
 return p,3.6,np.array([n[1],-n[0]]),n
lookup={3:[47,54],8:[46,47,48,49],13:[45,46,48,49,50,9],17:[45,50,9]}
def selected(j,i,y0,y1,key,dim,w=5.6):
 p,l,t,n=plane(j)
 X=cams[i][[0,2]]-p
 X=X/np.linalg.norm(X)
 s=np.array([X[1],-X[0]])
 u,v=np.meshgrid((np.arange(round(w*dim))+.5)/dim-w/2,y1-(np.arange(round((y1-y0)*dim))+.5)/dim)
 xyz=make(p+u[...,None]*s,v)
 I=load(i)
 xy=at(cams[i],xyz,I.shape[1])
 im=cv.remap(I,np.float32(xy),None,cv.INTER_CUBIC)
 g=.39 if i in [47,48,49,46]and y1<20 else (.73 if i in [45,50] and y1<20 else 1.)
 im=np.uint8(np.clip((im.astype('f')+1.)**g*255**(1-g),0,255))
 cv.imwrite(str(DIR/f'{key}{j}i{i}.jpg'),im,[1,97])
 for x in range(0,im.shape[1],25):
  im[::10,x]=(24,165,225)
  if x%50==0:
   for yi in [13,im.shape[0]-5]:cv.putText(im,str(x),(x-7,yi),0,.37,(28,199,253),1,cv.LINE_AA)
 for y in range(25,im.shape[0],25):
  im[y,::10]=(24,142,198)
  if y%50==0:cv.putText(im,str(y),(2,y),0,.37,(28,202,254),1,cv.LINE_AA)
 cv.putText(im,str(i),(4,35),0,.52,(66,237,98),2,cv.LINE_AA)
 return im
data={'L':(6.79,9.65,90),'H':(26.27,30.76,78),'B':(4.41,5.95,100),'M':(11.72,15.83,90),'Q':(30.54,35.82,75)}
def group(j,indices,key='L'):
 lo,hi,dim=data[key]
 im=np.vstack([selected(j,i,lo,hi,key,dim)for i in indices])
 cv.imwrite(str(DIR/f'{key}{j}strip.jpg'),im,[1,97])
def basis(i,j):
 p,l,t,n=plane(j)
 X=cams[i][[0,2]]-p
 X=X/np.linalg.norm(X)
 return p,np.array([X[1],-X[0]]),X
def rowcol(i,j,y,xz,key='L'):
 lo,hi,dim=data[key]
 p,s,n=basis(i,j)
 C=cams[i]
 t=(C[[0,2]]-p)@n/((C[[0,2]]-xz)@n)
 return np.r_[2.8+(xz-p)@s*t,hi-(C[1]+(y-C[1])*t)]*dim-.5
def coords(j,x,d):
 p,length,s,n=plane(j)
 return p+s*x+n*d
feet={8:{46:[(4,201),(120,176),(237,212)],47:[None,(215,223),(373,204),(478,226)],48:[(4,201),(119,177),(236,213)],49:[(3,202),(119,178),(237,211)]},
13:{45:[(17,204),(128,189),(269,202)],9:[(19,192),(142,188),(281,194)],50:[(16,192),(129,187)],49:[None,(269,222),(382,174),(499,196)],46:[None,(270,221),(383,178),(498,196)]},
3:{47:[(100,201),(217,192),None]},17:{45:[(121,213),(269,193),(383,210)],50:[(113,211),(252,199),(369,214)],9:[(127,205),(267,190),(383,201)]}}
def calibrate(data,key,L=[8,13],r=1,y0=7.4):
 for pos in range(4 if L[0] in [8,13] else 3):
  q=[]
  for j in L:
   for i,row in data.get(j,{}).items():
    k=pos if j==L[0] else (3 if L[0] in [8,13] else 2)-pos
    if len(row)<=k or row[k] is None: continue
    q.append((i,j,row[k],1 if j==L[0] else -1))
  if len(q)<2:continue
  def residual(t):
   x,d,y=t
   return np.vstack([rowcol(i,j,y,coords(j,x*sign,d),key)-obs for i,j,obs,sign in q])
  p=least_squares(lambda t:residual(t).ravel(),[0,-1.,y0],loss='soft_l1',f_scale=4)
  print(L,pos,p.x.round(3),'sigma',np.sqrt(np.mean(p.fun**2)).round(2),[i for i,*_ in q],residual(p.x).round(0).astype(int).T)
hi={
 8:{46:[(44,196),(165,244),None],47:[None,(255,261),(386,248)],49:[(44,192),(161,245),None]},
 13:{45:[(33,275),(168,296),None],46:[None,(263,241),(387,174)],49:[None,(262,241),(389,173)],50:[(49,227),(191,240),None],9:[(50,223),(185,240),None]},
 17:{45:[(170,277),(294,263)],50:[(150,299),(275,286)],9:[(171,300),(295,297)]},
 3:{47:[(123,259),(234,298)],54:[(142,262),(260,293)]}}
def anchors():
 for J in [[8,13],[3,17]]:
  for z in range(len(next(iter(hi[J[0]].values())))):
   Q=[]
   for j in J:
    r=1 if j==J[0]else -1
    for i,row in hi[j].items():
     xy=row[::r][z]
     if xy is not None:Q.append((i,j,xy,r))
   def residual(t):
    x,d,y=t
    return np.vstack([rowcol(i,j,y,coords(j,x*r,d),'H')-xy for i,j,xy,r in Q])
   p=least_squares(lambda t:residual(t).ravel(),[0,-1.,27.2],loss='soft_l1',f_scale=8)
   print(J,z,p.x.round(3),[i for i,*_ in Q],residual(p.x).round(0).astype(int).T.tolist())
bands=[
(46,0,[194,305,417,527,637,747,858,968,1077],31,38),
(48,0,[194,306,417,527,637,748,858,966,1075],36,43),
(49,0,[196,306,417,527,638,747,858,966,1075],34,41),
(56,0,[188,300,414,525,638,750,862,974,1084],12,20),
(47,0,[224,341,459,575,691,808,925,1038,None],24,54),
(9,0,[202,318,431,545,666,778,893,1008,None],73,68),
(50,-1,[188,303,412,523,636,746,858,969,1085],75,25),
(51,-1,[188,304,412,524,635,749,863,975,1088],66,42),
(52,-1,[194,307,418,528,638,747,855,965,1076],78,79),
(54,1,[202,309,417,526,635,742,852,961,1069],106,85),
(47,1,[187,296,408,518,626,739,844,952,1059],58,93),
(9,-1,[192,308,418,523,631,739,849,958,1071],100,56)]
def measure(i,t,X,y0,y1,d):
 p=cams[i]
 if t:p=a.sideLens(t,p,[14.264-a.org,144.475-a.z0-a.shift,.7757-.739896981,0.])
 xy=np.array([((x-640.)/80.,32.1-(y0+(y1-y0)*j/8)/80.,j-4) for j,x in enumerate(X) if x])
 return p[:2]+(xy[:,:2]-p[:2])*((p[2]-d)/(p[2]-1.31)),xy[:,2]
def err(p,B):
 d,c,w,h=p
 def field(args):
  xy,j=measure(*args,d)
  return (xy-[c,h]-np.c_[j*w,j*0])
 return np.vstack([field(q) for q in B])
def fits(B):
 p=least_squares(lambda q:err(q,B).ravel(),[1.45,0,1.37,31.3],loss='soft_l1',f_scale=.08)
 d,c,w,h=p.x
 print('params',p.x.round(4))
 for q in B:
  xy,j=measure(*q,d)
  print(q[:2],np.round([np.mean(xy[:,1]),np.mean(xy[:,0]-j*w),np.polyfit(j,xy[:,0],1)[0]],3))
if __name__=='__main__':
 raw=json.loads((ROOT/'galleria/pier58553.json').read_text())[10:32]
 assert np.allclose(a.dbt,np.asarray(raw),atol=.0001)
 (HERE/'plates.json').write_text(json.dumps({k:np.round(p,10).tolist()for k,p in cams.items()},indent=2)+'\n')
 for j,indices in lookup.items():
  for key in data:group(j,indices,key)
 for J in [[8,13],[3,17]]:calibrate(feet,'L',J)
 anchors()
 fits(bands)

def global_pose(i,cam):
 x,y,d,yaw,pitch,roll,f,cx,cy,k=cam
 h,w=load(i).shape[:2]
 L=Rotation.from_euler('YXZ',[yaw+math.pi*.5,pitch,roll])
 p=np.r_[a.z0+d,y,-x]
 target=p+L.apply([0,0,-25])
 return dict(eye=p.round(7).tolist(),target=target.round(7).tolist(),roll=round(roll,8),fov=round(360/math.pi*math.atan(h/w*640/f),6),hShift=round(1-2*cx/1280,8),shift=round(1-2*cy*w/1280/h,8),frame=[w,h],radialK1=round(k,9))

if __name__=='__main__':
 poses={i:global_pose(i,cam) for i,cam in cams.items()}
 (HERE/'world.json').write_text(json.dumps(poses,indent=2)+'\n')
