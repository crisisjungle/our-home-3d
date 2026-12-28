"""Reconstruct the hand, drapery and supports at the outer NW corner.

Four close-ups from three photographers share a bundle with the fixed
ZN48 street view. Estimates use soft location / focal priors, measured
points, and 2D lines parallel to the three architecture axes. The ZN48
crop belongs to the original 4542-pixel-wide image. Restrict exports to
the four detail cameras: ZN48 already has its own full comparison.
"""
import argparse
import hashlib
from pathlib import Path
import json
import math
import cv2 as cv
import numpy as np
from scipy.optimize import least_squares
from survey import pose,project,rotation,orient
# West-positive local u and north-positive v about a point on the corner.
anchor=np.array([-2.821,4.966,-33.377])
scale=np.array([-1,1,-1])
F=np.array([3930,2770,2395,4780])
# 16 (600x900) 8 (600x800) 13 (600x800) 174 (1200x900) 48 (4542x3049)
here=Path(__file__).parent
record=json.loads((here/'bearer.json').read_text())
data=record['marks']
edges=[{int(k):v for k,v in edge.items()} for edge in record['edges'].values()]
def guides(cams):
 return np.hstack([orient(v,np.array(lines).reshape(-1,2,2),ax) for v,edge in zip(cams,edges) for ax,lines in edge.items()])
def seed():
 A=np.array([p[0]for p in data.values()])
 e=np.array([[53.,.676,14.25],[68.,1.462,5.2],[105.,1.489,5.86],[57.,.631,23.9]])
 cam=[]
 for (az,y,run),h,f in zip(e,[450,400,400,450],F):
  cx=300 if h<=450 and f<4700 else 600
  theta=np.deg2rad(az)
  pos=anchor+np.array([-np.sin(theta)*run,y-anchor[1],-np.cos(theta)*run])
  elev=np.rad2deg(np.arctan2(6.16-y,run))
  cam.append([*pos,0.,elev,180-az,f,cx,h,0,0])
 return np.array(cam),A
obs=np.array([[p if p else [np.nan,np.nan]for p in q[1]] for q in data.values()]).transpose(1,0,2)
def bundle(z,baseline):
 cams=z[:28].reshape(4,7)
 C=np.c_[cams,baseline[:,7:]]
 P=z[28:].reshape(-1,3)
 X=anchor+P*scale
 ref=np.array([project(c,X) for c in C]+[project(pose("ZN48"),X)*[4542/1136,3049/763]])
 return C,P,ref-obs
def solve():
 start,points=seed()
 def fun(z):
  C,P,res=bundle(z,start)
  limit=[4.9,5.7,6.04,4.35,7.4]
  prior=(C-start)[:,:7]/[3.,.392,3.,2.,9.,12.,120]
  return np.r_[prior.ravel(),guides(C)/.485,((P-points)/[.139,.108,.164]).ravel(),np.nan_to_num(res/np.array(limit)[:,None,None]).ravel()]
 z=np.r_[start[:,:7].ravel(),points.ravel()]
 fit=least_squares(fun,z,loss='soft_l1',x_scale='jac',f_scale=2,ftol=1e-8)
 C,P,err=bundle(fit.x,start)
 assert fit.success and np.isfinite(C).all() and np.isfinite(P).all()
 assert np.median(np.abs(guides(C))) < .44
 return C,P,err


panelPoints={0:[[None]*4,[[33,519],[196,451],[201,712],[34,777]],[[450,443],None,None,[455,696]]],
 3:[[[103,627],[218,594],[221,769],[106,802]],[[392,532],[525,492],[526,681],[395,715]],[[709,483],[905,505],[909,693],[714,675]]],
 4:[[[3607,2124],[3745,2101],[3759,2220],[3610,2243]],[[3919,2079],[4069,2060],[4082,2187],[3928,2204]],[[4192,2066],[4262,2082],[4271,2196],[4204,2183]]]}
def panels(params):
 x,y,z,w,h=params.T
 n=np.array([1,1,0])
 p=np.c_[x,y,z]
 dx=.5*np.c_[-w*n,0*w,w*(1-n)]
 dy=.5*np.c_[0*h,h,0*h]
 return np.stack([p-dx+dy,p+dx+dy,p+dx-dy,p-dx-dy],axis=1)
observed={k:np.array([[p if p else [np.nan,np.nan]for p in rect]for rect in rows])for k,rows in panelPoints.items()}
def diff(C,params):
 return {i:(project(C[i],panels(params)) if i!=4 else project(pose("ZN48"),panels(params))*[4542/1136,3049/763])-row for i,row in observed.items()}

# The local fit is nearly invariant to a common translation of the four
# camera positions and the figure. Use the three adjacent reliefs to tie
# them to the wall. Do not silently retain the earlier ZN48 error.
def wall_tie(cams,marks):
 start=np.array([-.19,-.04,.13,0,-31.75,-33.275,5.721,1.077])
 def walls(z):
  dx,dy,dz,u,west,north,y,h=z
  return np.array([[1.326+u,y,north,1.271,1.089],[-1.672+u,y,north,1.271,1.089],
                   [-2.912,y+.02,west,1.38,h]])
 def errors(z):
  return diff(cams+np.r_[z[:3],np.zeros(8)],walls(z))
 def score(z):
  p=errors(z)
  return np.r_[(z-start)/[.105,.045,.072,.063,.064,.063,.061,.049],
              np.nan_to_num(p[0].ravel()/6),np.nan_to_num(p[3].ravel()/6),np.nan_to_num(p[4].ravel()/10)]
 z=least_squares(score,start,loss='soft_l1').x
 for i,values in errors(z).items():
  m=np.nanmedian(np.linalg.norm(values,axis=2))
  assert m<7.1
  print({0:'AT16',3:'AT174',4:'ZN48 original'}[i], 'relief median %.2f px'%m)
 print('reliefs (x y z width height)',walls(z).round(4))
 offset=z[:3]
 e=project(pose('ZN48'),anchor+marks*scale+offset)*[4542/1136,3049/763]-obs[4]
 assert np.nanmedian(np.linalg.norm(e,axis=1))<25.5
 return cams+np.r_[offset,np.zeros(8)],anchor+offset,e


def views(source,plates):
 cams,marks,errors=solve()
 cams,site,errors[-1]=wall_tie(cams,marks)
 rows={}
 for (key,src),v,error in zip(record['sources'].items(),cams,errors):
  w,h=src['work']
  r=rotation(v[3:])
  eye=v[:3]
  q=np.linalg.norm(error,axis=1)
  q=q[np.isfinite(q)]
  assert np.median(q)<8.1 and np.max(q)<19.
  print(key,len(q),'median %.2f px, max %.2f px'%(np.median(q),max(q)))
  view=dict(eye=eye.round(7).tolist(),target=(eye+10*r[2]).round(7).tolist(),
            up=(-r[1]).round(7).tolist(),fov=round(math.degrees(2*math.atan(h/(2*v[6]))),6))
  rows[key]=dict(**src,view=view,points=len(q),median=round(np.median(q),2))
  if source:
   raw=(source/src['file']).read_bytes()
   assert hashlib.sha256(raw).hexdigest()==src['sha256'],key
   img=cv.imdecode(np.frombuffer(raw,np.uint8),cv.IMREAD_COLOR | cv.IMREAD_IGNORE_ORIENTATION)
   assert list(img.shape[1::-1])==src['size']
   if plates:
    s=1 if w>=1200 else 2
    plate=cv.resize(img,(s*w,s*h),interpolation=cv.INTER_AREA)
    assert cv.imwrite(str(plates/(key+'.jpg')),plate,[cv.IMWRITE_JPEG_QUALITY,96])
 print('ZN48, raw size, median %.2f px'%np.nanmedian(np.linalg.norm(errors[-1],axis=1)))
 print('Coordinates relative to',site.round(5).tolist(),'(west, up, north)')
 for key,p in zip(data,marks):
  print(key,p.round(3))
 return rows


if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--source',type=Path)
 parser.add_argument('--plates',type=Path)
 parser.add_argument('--write',action='store_true')
 args=parser.parse_args()
 if args.plates:
  if not args.source:
   parser.error('--plates requires --source')
  args.plates.mkdir(exist_ok=True,parents=True)
 rows=views(args.source,args.plates)
 path=here/'bearer-cameras.json'
 if args.write:
  path.write_text('{\n'+',\n'.join('  '+json.dumps(k)+': '+json.dumps(v,separators=(',',':')) for k,v in rows.items())+'\n}\n')
 else:
  for k,v in json.loads(path.read_text()).items():
   for a,p in v['view'].items():
    assert np.allclose(rows[k]['view'][a],p,atol=2e-4),k
