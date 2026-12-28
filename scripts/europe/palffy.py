"""Solve the camera used for the Pálffy roof photograph.

Run from the Prague work directory after relief.py with numpy + scipy.
Pixel observations use mal12 (960 x 720) in fabric.json. Depth and height
priors use the DSM chimney and the two central dormer clusters.
"""
import numpy as np
from scipy.optimize import least_squares
p=np.array([-406.8,-500.15])
axis=np.array([-32.55,10.9])
axis/=np.linalg.norm(axis);up=np.array([axis[1],-axis[0]])
D=np.load('roof_accent.npy');d=D[(D[:,0]==198)&(D[:,3]<-487)&(D[:,1]>-438)]
O=p+axis*((d[[3,4]][:,[1,3]].mean(0)-p)@axis)
print('O',O,'basis',axis,up)
for a in d:
 t=a[[1,3]]-O; print(a[[1,3]],t@axis,t@up,a[7],a[10])
L0=d[3,[1,3]];R0=d[4,[1,3]];C0=d[6,[1,3]]
r=(R0-L0)@axis*.5
def fit(arg,pr=False):
 eye,distance,elevation,pan,pitch,fov,v1,v2,top,cap=arg
 def screen(u,v,y):
  x=u-eye;z=v+distance;y=y-elevation
  x,z=x*np.cos(pan)-z*np.sin(pan),x*np.sin(pan)+z*np.cos(pan)
  y,z=y*np.cos(pitch)-z*np.sin(pitch),y*np.sin(pitch)+z*np.cos(pitch)
  return np.array([480+x*fov/z,360-y*fov/z])
 err=[]
 def add(q,b):
  if pr:print(np.round(q,2),b)
  err.extend([v-i for v,i in zip(q,b) if i is not None])
 for i in [-4,4]:
  add(screen(i,0,19.7),[None,654])
  add(screen(i,6.11,24.155),[None,150])
 for s in [-1,1]:
  add(screen(s*r,v1,19.7+.728*v1),[480+s*285,537])
  add(screen(s*r,v1,top),[480+s*285,344])
 add(screen((C0-O)@axis,v2,cap),[657,49])
 add(screen((C0-O)@axis,v2,19.7+.728*v2),[657,222])
 # weak EXIF and DSM prior
 return err+[(fov-2773)/14,elevation-23,(top-22.41)*11,(cap-25.44)*14,(v1-1.25)*7,(v2-4.81)*6]
f=least_squares(fit,[0,25,23,0,0,2770,1.2,4.8,22.44,25.44])
print(f.x,fit(f.x,True))
e,dist,h,pan,pitch,focus,_,_,_,_=f.x
x,z=O+axis*e-up*dist
tx,tz=np.array([x,z])+25*(axis*np.sin(pan)+up*np.cos(pan))
print('eye,target,fovy',[x,h,z],[tx,h+25*np.tan(pitch),tz],2*np.arctan(360/focus)*180/np.pi)
