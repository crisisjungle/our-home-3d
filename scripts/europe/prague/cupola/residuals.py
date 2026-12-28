"""Check the new 3D roof against floating-point IPR samples.

Run after tiles.py --survey and the daylight bake. The old monoplane
expressions describe only the two former hoods, not the adjacent roof.
The new Y is the actual highest intersection in the app, ridge included.
IPR is both the source and the reference, so these are fit residuals.
"""
import numpy as np
import json,subprocess
from pathlib import Path
from choir_stone import ipr
from scipy.optimize import least_squares
def fit_gable(z0,z,x,H0):
 width=.812
 def err(q):
  top,delta,b,s,turn,U=q
  centre=z0+delta+turn*(x+564.)
  u=(z-centre)/(width-np.sign(z-centre)*(centre-z0))
  h=top-abs(u)*b+u*U+s*(x+564.)
  h=np.where(abs(z-centre)<.064,np.maximum(h,top+s*(x+564.)+np.sqrt(np.maximum(0,.064**2-(z-centre)**2))-.047),h)
  return h-H0
 init=[44.56,.066,.667,-.029,.0,.0]
 def error(q):return np.r_[err(q),.18*(q-init)/[.064,.074,.102,.036,.039,.05]]
 q=least_squares(error,init,bounds=([44.45,-.146,.541,-.092,-.081,-.11],[44.608,.155,.8,.035,.081,.11]),loss='soft_l1',f_scale=.083)
 a=q.x
 print(len(x),a.round(4),np.round([np.mean(err(a)**2)**.5,np.median(abs(err(a))),max(abs(err(a)))],3))
 return a
import cv2

def main():
 a=np.load('cap.npz')['y']
 for z0 in [-169.191,-155.667]:
  z,x=np.meshgrid(z0+np.arange(-.738,.74,.029),np.arange(-564.714,-563.203,.061))
  h=a[np.rint((z+193)*40).astype('i4'),np.rint((x+634)*40).astype('i4')]
  fit_gable(z0,z.ravel(),x.ravel(),h.ravel())
 script=Path(__file__).resolve().with_name('check.cjs')
 data=np.array(json.loads(subprocess.check_output(['node',str(script),'--sections'])))
 for k,p in enumerate([(43.438,.832,-563.1,-169.24,-.5605,.4768),
                         (43.542,.844,-563.04,-155.703,-1.2685,-.0229)]):
  base,rise,x0,z0,dx,dz=p
  _,x,z,model=data[data[:,0]==k].T
  mono=base+rise+.015+.561*dx*(x-x0)+dz*(z-z0)
  h=a[np.rint((z+193)*40).astype('i4'),np.rint((x+634)*40).astype('i4')]
  assert len(h)==195 and np.isfinite(h).all()
  def errors(field):
   d=field-h
   return np.round([np.mean(d**2)**.5,np.median(np.abs(d)),np.abs(d).max()],4)
  print(k,len(h),'RMS, median |delta|, max |delta| (m)',errors(mono),'->',errors(model))
 # Confirm that the window centres are inside the observed openings.
 plate=ipr()
 for u in [-6.45,9.003,15.311]:
  for h in [23.19,30.467]:
   y=round((47-h)*30)
   x=round((-153+162.183+u)*30)
   patch=plate[y-4:y+5,x-4:x+5]
   assert 5<np.median(patch)<138,(u,h,np.median(patch))
 print('Six photographed openings identified at the model axes')
 cv2.imwrite('east-return.jpg',plate)

if __name__=='__main__':main()
