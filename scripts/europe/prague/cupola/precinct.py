"""Malostranské náměstí · 258/13, south end and northern return.

Execute in the external cupola cache. --fetch reads the same 2023 IPR
survey as lanes.py. V132 observes the southern four-bay return of 258,
V133/V149 see the five-bay centre from opposite ends. A depth difference
between the balcony and the two storeys above it survives rectification.
"""

from pathlib import Path
from tiles import readMesh
from sections import fetch
import cv2,numpy as np,json
C=Path('quad')
planes={
 'prince':([-665.85,-139.7],[-672.4,-226.95],4.,15.,42.),
 'northBack':([-663.5,-237],[-614.05,-235.10],4.2,18.,47.),
 'southBack':([-628.4,-130.12],[-672.4,-133.28],6.,13.,46.)}
def screen(b,key,a,w,lo=18.4,hi=38,p=70,reach=6.4):
 # Flat projection on the tangent plane, using the face nearest eye
 # first. Registration references the same axes as the IPR source.
 w=np.array(w);a=np.asarray(a)
 u=np.subtract(w,a);l=np.linalg.norm(u);dx,dz=u/l
 d=[-dz,0.,dx]
 base=np.array([a[0],hi,a[1]])+np.array(d)*.06
 cols=round(l*p);rows=round((hi-lo)*p)
 spec=(base,[dx,0.,dz],[0.,-1.,0.],d,1/p,1/p,reach,0,0,cols,rows)
 im,z=b.sample(cols,rows,[spec],False)
 print(key,cols,rows,round(float(np.median(z)),3),np.quantile(z,[.1,.9]))
 np.save(C/(key+'-depth.npy'),z)
 cv2.imwrite(str(C/(key+'-sample.png')),im)
 cv2.imwrite(str(C/(key+'-all.jpg')),cv2.resize(im,(round(cols*.5),round(rows*.5)),interpolation=cv2.INTER_AREA))
def wide():
 b=readMesh(16,C/'precinct.json')
 try:
  for k,(a,w,d,y,h) in planes.items():screen(b,k,a,w,y,h,27,d)
 finally:b.close()
def extract():
 from photos import decompress
 from sources import MeshData
 a=[]
 c=MeshData()
 try:
  for n,xyz,uv,idx,tex in decompress(c.read,json.loads((C/'precinct.json').read_text())['16']):
   p=xyz[idx].copy()
   a.append(p)
 finally:c.close()
 t=np.concatenate(a)
 print(t.shape)
 for key,(a,w,r,b,h) in planes.items():
  l=np.linalg.norm(np.subtract(w,a))
  dx,dz=np.subtract(w,a)/l
  x,y,z=t.transpose(2,0,1)
  d=(x-a[0])*dx+(z-a[1])*dz
  n=-(x-a[0])*dz+(z-a[1])*dx
  ok=(d.max(1)>0)&(d.min(1)<l)&(n.max(1)>-r)&(n.min(1)<r)
  arr=np.stack([d[ok],y[ok],n[ok]],2)
  np.save(C/(key+'-plane.npy'),arr)
def sliceAt(a,y):
 t=a[(a[:,:,1].max(1)>y)&(a[:,:,1].min(1)<=y)]
 b=np.roll(t,1,axis=1)
 l=(t[:,:,1]>y)!=(b[:,:,1]>y)
 r=(y-t[l][:,1])/(b[l][:,1]-t[l][:,1])
 m=(t[l]+r[:,None]*(b[l]-t[l]))[:,[0,2]]
 return m.reshape(-1,2,2)
from trinity import solve,view,level,FOLDER
from functools import lru_cache
@lru_cache
def station(k):return solve(k)
def point(u,h,t):
 a,b=planes['prince'][:2]
 dx,dz=(np.subtract(b,a)/np.linalg.norm(np.subtract(b,a)))
 return [a[0]+u*dx-dz*t,h,a[1]+u*dz+dx*t]
def setback(u):
 return np.interp(u,[0.,13.,21.,32.,41.8,53.,66.,74.,87.5],
  [-.49,-.762,-.772,-1.008,-1.186,-1.163,-.95,-.824,-.413])
def wall(u,y,t=0):return point(u,y,t+setback(u))
@lru_cache
def photo(k):
 return cv2.imread(str(FOLDER/('v%d.jpg'%k)))
def pix(k,u,y,d=0):
 return view(k,station(k),[wall(u,y,d)])[0]
def panel(k,a,b,lo,hi,d,p=48):
 v,u=np.mgrid[hi:lo:-1./p,a:b:1./p]
 x,y,z=wall(u,v,d)
 uv=view(k,station(k),np.stack([x,y,z],-1).reshape(-1,3))
 return cv2.remap(photo(k),uv.reshape(u.shape+(2,)).astype('f4'),None,cv2.INTER_CUBIC)
def printpan(k,a=0,b=87.5,lo=17.0,hi=40.0,p=24):
 im=panel(k,a,b,lo,hi,0,p)
 cv2.imwrite(str(C/('east%d.jpg'%k)),im,[1,96])

from scipy.optimize import least_squares
# Position in the two measured 24 px/m rectifications, to the nearest
# pixel. Separate images of the top row and the three-arch portico.
def measured(a,b,guess=None):
 # a in V133, b in V149.
 if guess is None:guess=(a[0]+b[0])/48
 y=40-(a[1]+b[1])/48
 first=pix(133,a[0]/24.,40-a[1]/24)
 second=pix(149,b[0]/24.,40-b[1]/24)
 def err(v):
  p=[point(*v)]
  return np.r_[view(133,station(133),p)[0]-first,view(149,station(149),p)[0]-second]
 res=least_squares(err,[guess,y,setback(guess)])
 return np.r_[res.x, np.mean(res.fun**2)**.5].round(3)
def both():
 def central(a,b,y1,y2):
  print(' '.join(str(measured([x+754,y1],[y+754,y2]).tolist()) for x,y in zip(a,b)))
 central([54,124,190,257,323,390,462,528,596,667],[50,118,184,248,314,378,447,519,590,664],190,190)
 central([53,123,190,257,323,389,461,527,595,666],[51,118,184,248,314,378,447,519,590,664],312,313)
 central([75,435],[81,421],114,111)
 central([47,255,418],[71,246,433],92,92)
 central([109,170,222,283,357,422],[114,171,231,300,359,426],362,362)
 central([19,127,252,348],[102,197,294,407],390,390)
 central([29,159,274,387],[107,206,301,405],418,417)
 central([72,165,342,425],[81,157,318,405],32,28)
 central([255],[247],22,21)
 central([162,529],[151,514],96,94)

from trinity import bench,lamp,HERE,size,project,center
from register import station as lens
from scipy.optimize import least_squares
size[132]=720
south=[307.,352.7,400.8,455.,508.3,554.8]
south2=[85.4,129.2,174.,216.,255.]
def southmarks():
 rows=[]
 def band(x,y,pixels,d,var=3.25):
  for X,(a,b)in zip(x,pixels):
   rows.append([bench('southBack',X,y,d),a,b,var])
 band(south,139,[(427,182),(485,185),(542,188),(605,192),(664,197),(711,201)],-.676)
 band(south,206,[(429,267),(486,270),(543,271),(606,273),(667,277),(715,281)],-.886)
 band(south,286,[(430,372),(487,371),(545,371),(607,370),(671,373),(720,373)],-.838)
 band(south[:2],352,[(431,457),(489,456)],-.895,4.8)
 band(south2,268,[(131,341),(195,342),(256,342),(312,343),(362,344)],-.34,4.1)
 band(south2[:4],318,[(131,414),(192,414),(257,414),(313,413)],-.41,4.1)
 band(south2[:3],371,[(133,487),(196,486),(259,481)],-.42,4.8)
 def wing(y,pixels):
  for u,(x,b)in zip([3.073,5.96,8.986,11.384],pixels):
   rows.append([wall(u,y),x,b,4.1])
 wing(32.271,[(779,216),(816,205),(856,194),(896,182)])
 wing(27.704,[(782,302),(820,296),(861,288),(899,281)])
 wing(21.572,[(785,420),(824,417),(864,416),(905,414)])
 for n,x,y in [(339,348,215),(338,206,337),(337,151,386)]:
  rows.append([lamp(n,5.13),x,y,5.6])
 return rows
def fit132(show=False):
 rows=southmarks()
 p=np.array([a for a,x,y,w in rows]);xy=np.array([v[1:3]for v in rows])
 scale=np.array([r[3]for r in rows])
 used=np.arange(len(rows))%5!=2
 x0=np.array([-640.,19.68,-207.,105.,5.1,1140.,0,1.,-.5])
 prior=np.array([11,1.8,22.,9,4.,287.,2,7.,12.])
 def error(x):
  step=x[1]-level(*x[[0,2]])-1.63
  return np.r_[((project(x,p,center(132))-xy)/scale[:,None])[used].ravel(),(x-x0)/prior,
               (step if np.isfinite(step) else 0.)/.017]
 fits=[least_squares(error,np.array([a,19.42,z,104,6.,g,0,0,0.]),x_scale='jac',loss='soft_l1',f_scale=1.53)
       for a,z,g in [(-635,-184,897),(-639,-217,1283),(-642,-202,1082),(-639,-209,1186)]]
 result=min(fits,key=lambda f:f.cost)
 q=result.x
 r=project(q,p,center(132))-xy
 rms=lambda a:float(np.mean(np.square(a).sum(1))**.5)
 if show:
  print('V132',q.round(4),'level',level(*q[[0,2]]),'cost',result.cost)
  print('fit',used.sum(),rms(r[used]),'reserve',(~used).sum(),rms(r[~used]))
  for j in [0,6,12,18,20,25,29,32,36,40]:
   print(j,np.round(r[j:j+(6 if j<18 else 4)],1).reshape(-1).tolist())
  for n in [337,338,339,695]:
   print(n,(project(q,[lamp(n,8.96 if n==695 else 5.13)],center(132))).round(1))
 return q,used,rms(r[used]),rms(r[~used])

def register():
 import hashlib
 q,keep,fit,check=fit132()
 assert fit<2.9 and check<2.2
 # The visible metal spike is above the snow on the lamp, not its bulb.
 extra=project(q,[lamp(695,8.96)],center(132))[0]-[754.0,201.5]
 print('V132 registered',keep.sum(),fit,(~keep).sum(),check,'independent 100695 finial',extra)
 a=FOLDER/'v132.jpg'
 h=json.loads(a.with_suffix('.json').read_text())
 assert photo(132).shape[:2]==(1440,1920)
 photo_meta=dict(file='prague/karmelitska/south/v132.jpg',source=h['source'],author=h['author'],
   license='CC BY-SA 3.0',sha256=hashlib.sha256(a.read_bytes()).hexdigest())
 row=dict(key='precinct132',title='从双臂路灯望向南街',frame=[960,720],
   read='先对南街的六列高窗和弧形石阳台，再向右看列支敦士登宫转角的四列窗。留意三扇木窗上方露出的瓦带。积雪范围按照片估算，停车位置未逐一复原。',
   stat='按图宽 960 像素计算，窗心和灯具共 %d 处标记的拟合均方根偏差为 %.2f 像素，另取 %d 处复查为 %.2f 像素。'%(keep.sum(),fit,(~keep).sum(),check),
   **lens(132,q),sky=0,mode='walk',photo=photo_meta)
 (HERE/'precinct.json').write_text(json.dumps([row],indent=2,ensure_ascii=False)+'\n')


if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser()
 parser.add_argument('--fetch',action='store_true')
 parser.add_argument('--survey',action='store_true')
 args=parser.parse_args()
 C.mkdir(exist_ok=True)
 if args.fetch:fetch((-686,-251,-611,-117),C/'precinct.json')
 if args.fetch or args.survey:
  wide()
  extract()
  for k in [133,149]:printpan(k)
 register()
 both()
