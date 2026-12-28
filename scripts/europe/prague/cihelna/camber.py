"""Fit a lower roof section on the court elevation of Cihelná 102/2.

Supply the two 680 x 492 visitor-photo crops described in sources.md, no
borders. Image coordinates and the fixed survey ends follow museum.py.
Use the first harmonic of the rows for the transverse phase. Occluding
windows and trees are excluded by the four intervals below. The prior,
the phase ambiguity and the unsampled ends preclude survey accuracy.
"""
import sys
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from scipy.interpolate import PchipInterpolator
from museum import joint, pitch, facades

def axis(a,b):
 e=np.subtract(b,a)
 L=np.linalg.norm(e)
 e/=L
 return e,np.array([-e[1],e[0]]),L

def tile(k,u,h,v):
 a,b=facades['Q2'];e,n,L=axis(a,b)
 x,h,v=np.broadcast_arrays(u,h,v)
 xy=np.array(a)+np.c_[x.ravel(),v.ravel()]@np.array([e,n])
 pts=np.c_[xy[:,0],h.ravel(),xy[:,1]]
 pix=pitch(P[k],pts).reshape(*x.shape,2)
 image=cv2.remap(images[k],pix.astype('f4'),None,cv2.INTER_CUBIC)
 return image
def phase(k,u,H,V,period):
 x=tile(k,u[None,:],H,V)
 vals=x.astype('f4')-gaussian_filter1d(x.astype('f4'),7,axis=1)
 z=np.mean(vals*np.exp(2j*np.pi*u/period),1)
 return np.unwrap(np.angle(z))*.5*period/np.pi,2*np.abs(z)

knots=np.array([9.458,9.695,9.92,10.22,10.41,10.62,10.82,11.07,11.31,11.55,11.777])
prior=np.array([0,-.126,-.391,-.68,-.864,-1.014,-1.127,-1.256,-1.425,-1.568,-1.653])
def profile():
 pts=[]
 for k in [11,2]:
  for j,(a,b)in enumerate([[.69,4.871],[4.635,5.603],[7.73,10.73],[12.91,14.842]]):
   H=np.arange(9.686,11.61,.057)[:,None]
   u=np.arange(a,b,.013)
   angle,z=phase(k,u,H,-.923*(H-9.458),.200)
   pert,_=phase(k,u,H,.026-.923*(H-9.458),.200)
   diff=((pert-angle+.1)%.2-.1)/.026
   w=np.clip(z/(24 if k==11 else 10),0.,1) * (diff>.12)
   pts.append([H[:,0],angle,diff,w])
 def resid(t):
  s=PchipInterpolator(knots,t[:len(knots)])
  r=[]
  for i,(y,v,d,w) in enumerate(pts):
   samples=s(y)+.923*(y-9.458)
   a=v+d*samples-t[len(knots)+i]
   r.extend(w*a/.023)
  smooth=np.diff(np.diff(t[:len(knots)])/np.diff(knots))
  return np.r_[r,smooth/.082,(t[:len(knots)]-prior)/[.021,.067,.092,.11,.11,.123,.11,.09,.09,.096,.18]]
 t=least_squares(resid,np.r_[prior,np.full(len(pts),.08)],loss='soft_l1').x
 print('height, offset (m)')
 print(np.c_[knots,t[:len(knots)]].round(4))
 print('group, phase, absolute residual p50 and p95 (m)')
 s=PchipInterpolator(knots,t[:len(knots)])
 for i,(y,v,d,w) in enumerate(pts):
  a=v+d*(s(y)+.923*(y-9.458))
  print(i,round(t[len(knots)+i],3),np.percentile(np.abs(a[w>.2]-t[len(knots)+i]),[50,95]).round(3))
 return s

if __name__=='__main__':
 if len(sys.argv)!=3:sys.exit('camber.py photo11 photo2')
 images={k:cv2.imread(p,cv2.IMREAD_GRAYSCALE) for k,p in zip((11,2),sys.argv[1:])}
 if not all(a is not None and a.shape==(492,680) for a in images.values()):
  sys.exit('Provide both views at 680 x 492.')
 P=joint()
 profile()
