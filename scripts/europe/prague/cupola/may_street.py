"""May 2019 after rain. Ground observations from the south street,
V112. Project the usable stonework onto the measured DTM. No cars,
shadows, pedestrians or the parking stencil are used as a repeating tile.
"""
from stereo import twins,center,work,project,axes
import numpy as np,cv2
from pathlib import Path
from inn import photo
from functools import lru_cache
C=Path('quad/parking')
@lru_cache
def camera(k):return twins()[k-111]
def foot(k,xy,depth=0.):
 q=camera(k)
 a=np.c_[((np.atleast_2d(xy)*.5-center(k)-q[7:])/q[5]),np.ones(len(xy))]@axes(q)
 def at(t):return t[:,None]*a+q[:3]
 lo=np.zeros(len(a))
 hi=lo+16.5
 for _ in range(21):
  t=(lo+hi)*.5
  p=at(t)
  h=work().sample(p[:,[0,2]])
  ok=p[:,1]-h<depth
  lo=np.where(ok,lo,t)
  hi=np.where(ok,t,hi)
 return at(.5*(lo+hi))
def project_zone(k,p=200,x=-630,z=-142,l=6.5,b=4.5):
 v,u=np.mgrid[0:int(b*p),0:int(l*p)].astype('f4')
 a=np.c_[x+(u.ravel()+.5)/p,z+(v.ravel()+.5)/p]
 y=work().sample(a)
 q=np.c_[a[:,0],y,a[:,1]]
 uv=2*project(camera(k),q,center(k))
 img=photo(k)
 points=uv.reshape(u.shape+(2,)).astype('f4')
 mask=(np.min(points,axis=2)>4)&(points[:,:,0]<img.shape[1]-5)&(points[:,:,1]<img.shape[0]-5)
 return cv2.remap(img,points,None,cv2.INTER_LANCZOS4),mask
# Visual checks at five transects through nine adjacent seams in the
# rectified upper paving. The central transect is not fitted.
traces=[
 [218,424,464,505,554,605,655,708,758,809],
 [308,411,450,496,546,591,642,691,741,793],
 [398,397,441,490,536,578,624,674,722,770],
 [488,390,435,480,527,572,619,668,713,759],
 [578,374,425,471,517,564,612,660,710,755]]
def fit():
 t=np.array(traces)
 im=t[:,1:]
 j,n=np.indices(im.shape)
 d=t[j,0]-308
 q=np.stack([np.ones_like(j),n-4,d],axis=-1)
 sel=j!=2
 beta=np.linalg.lstsq(q[sel],im[sel],rcond=None)[0]
 err=(im-q@beta)/268
 rms=lambda a:np.sqrt(np.mean(a*a))
 print('seam grid',beta,'pitch along X',beta[1]/268,'RMS m',rms(err[sel]),rms(err[~sel]))
 return beta
def pavement(out):
 # Rearrange only the visible joints of the two outside edges so a
 # reflected repeat meets them. Retain the true internal offsets.
 x0,step,angle=fit()
 g,mask=project_zone(112,268,x=-628,z=-141.6,l=4,b=3.3)
 v,u=np.mgrid[:288,:384]
 v=170+(v+.5)*1.02*268/288
 t=np.array(traces)
 a=np.interp(v,t[:,0],t[:,1])
 b=np.interp(v,t[:,0],t[:,-1])
 x=(b-a)*(u+.5)/384+a
 patch=cv2.remap(g,x.astype('f'),v.astype('f'),cv2.INTER_LANCZOS4)
 assert mask[np.rint(v).astype(int),np.rint(x).astype(int)].all()
 # Preserve the dark joints. The broad intensity drift along the lane is
 # view-dependent. Separate the low-frequency reflection from the relief.
 tone=patch.astype('f').mean(axis=2)
 local=cv2.GaussianBlur(tone,(109,109),34.)
 albedo=patch.astype('f')*np.clip(65/np.maximum(local,15),.64,1.29)[:,:,None]
 light=cv2.GaussianBlur(albedo.mean(2),(13,13),3.4)
 h=np.clip((.52*albedo.mean(2)+.48*light-19.)/59,.0,1)
 packed=np.dstack([np.clip(albedo,0,255),np.clip(255*h,1,254)]).astype('uint8')
 assert cv2.imwrite(str(out/'wet-setts.webp'),packed,[cv2.IMWRITE_WEBP_QUALITY,99])
 print('u axis at x',(x0-step*4)/268-628.,'z',308/268-141.6,'tile size',step*8/268)
 print('light',albedo.mean(axis=(0,1)),albedo.std())
if __name__=='__main__':
 import argparse
 cli=argparse.ArgumentParser()
 cli.add_argument('--out',type=Path,default=C)
 pavement(cli.parse_args().out)
