"""Actual ashlar fields on the six broader apse faces.

Source ray intersections in plan from survey.py. Pick the strips between
the rising fillets, keeping the three independent runs in each bay. Ribs
are rebuilt on the boundaries so a shadow does not become masonry.
"""
import cv2 as cv
import numpy as np
from survey import make,at,load,cams

# camera, start/end of straight stone face, exposed crops in a 171px chart
# (5% margin either side of the DBT-adjusted elevation).
planes={
 1:(47,[20.441,-9.751],[21.7,-11.004],[(12,32),(55,96),(124,149)]),
 4:(49,[7.307,1.922],[9.008,1.922],[(24,45),(61,102),(135,152)]),
 5:(47,[9.008,1.922],[10.211,.739],[(21,45),(76,111),(150,164)]),
 8:(45,[-10.273,.702],[-9.059,1.922],[(1,10),(37,75),(113,148)]),
 9:(49,[-9.059,1.922],[-7.364,1.922],[(8,29),(58,101),(130,149)]),
 12:(45,[-21.70,-11.116],[-20.441,-9.863],[(11,22),(56,102),(133,148)]),
}

def plate(slot):
 cam,start,end,strips=planes[slot]
 im=load(cam)
 # U runs across the wall, V follows the stone courses (metres).
 u,v=np.meshgrid(np.linspace(-.05,1.05,171),np.linspace(27.272,15.927,974))
 xy=np.array(start)+(np.array(end)-start)*u[...,None]
 xyz=make(xy,v)
 raw=cv.remap(im,np.float32(at(cams[cam],xyz,im.shape[1])),None,cv.INTER_LANCZOS4)
 def rectify(a,b):
  A=raw[:,a:b,:].astype('float32')
  # Remove the broad solar gradient and the blue cast in shadow;
  # retain the veining, diagonal cuts, colour and horizontal joints.
  light=cv.GaussianBlur(A,(0,0),sigmaX=8,sigmaY=29)
  ratio=(A+16)/(light+16)
  stone=np.clip(1.+(ratio-1.)*.97,.59,1.13)*np.float32([197.,207.,218.])
  return np.uint8(np.clip(stone,0,255))
 parts=[rectify(a,b) for a,b in strips]
 return np.hstack([cv.resize(q,(w,974),interpolation=cv.INTER_CUBIC)for q,w in zip(parts,[24,44,24])]).transpose(1,0,2)

def place(art):
 # Two columns of 967×73px, with separate gutters. The row is at the
 # foot of the atlas under the pendants and stands.
 data={}
 for i,key in enumerate(planes):
  tile=plate(key)
  col=i%2;row=i//2
  x=1024*col;y=1792+row*84
  w=1012;h=73
  a=cv.resize(tile,(w,h),interpolation=cv.INTER_AREA)
  art[y:y+84,x:x+1024]=cv.copyMakeBorder(a,5,6,6,6,cv.BORDER_REPLICATE)
  data[key]=[round(c/2048.,7)for c in (x+6.5,2048-y-5.5,w-1,1-h)]
 return data
