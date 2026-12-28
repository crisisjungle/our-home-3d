"""Re-estimate the paired axes of the Duomo di Milano ciborium.

Coordinates are measured in the 1920-pixel CC BY-SA 4.0 photographs of
Zairon (plates.json). Ccs19 and ccs21 are the front and oblique controls.
The spans in 12 / 13 / 14 are held out of the column fit. Camera priors
were obtained using choirfit.py, which included the canopy cornice, not
the individual shafts. Report errors in image pixels, not survey accuracy.
"""
from pathlib import Path
import subprocess
import json
import numpy as np
from scipy.optimize import least_squares

# Camera to axis distance (m), focal length in pixels, height, tilt (deg).
# The offsets compare positions within one transverse course, cancelling
# roll, principal point and unknown horizontal crop to first order.
AXIAL={
  19:(61.567,6031.95,1.502,3.203,[842,883,1031,1079]),
  12:(94.55467,9779.2,1.462,7.414,[829,874,1026,1074]),
  13:(61.847,2959.62,1.546,12.826,[898,917,989,1011]),
  14:(61.314,4216.341,1.606,8.311,[864,895,998,1031])}
def array(radius,ang):
 a=np.radians(45+np.arange(4)[:,None]*90+np.array([-1,1])*ang).ravel()
 return -radius*np.cos(a),radius*np.sin(a)
def axial(key,r,ang):
 d,f,h,p,seen=AXIAL[key]
 q=np.radians(p)
 x,z=array(r,ang)
 # Front four, sorted in the same order as the image.
 u=np.sort(f*z[x<0]/((d+x[x<0])*np.cos(q)+(5.-h)*np.sin(q)))
 return u-(seen-np.mean(seen))

# Six visible shafts and one partly-shadowed shaft. The eighth lies
# behind the tabernacle. The leftmost and rightmost centres are partly
# obscured and were read from their visible edges (uncertainty ~5 px).
seen=np.array([890,928,1012,1156,1261,1324,1372])
def oblique(a):
 r,ang,turn,d,k,u=a
 x,z=array(r,ang)
 c,s=np.cos(np.radians(turn)),np.sin(np.radians(turn))
 return np.delete(np.sort(u+k*(x*s+z*c)/(1+(x*c-z*s)/d)),3)-seen

def objective(a):
 r,ang,t,d,k,u=a
 return np.r_[axial(19,r,ang)/1.7,oblique(a)/3.6,
   (u-1133)/7,(k-177)/6,(d-38)/14]
old=(1.259,22.5)

# Raw observations (world x,y,z, image x,y, tolerance)
points16=np.array([
 [103.98,2.177,-1.70,244,1155,4],
 [103.98,2.177, 1.70,494,1149,4],
 [106.58,2.177, 1.70,637,1155,5],
 [104.18,1.02,0,384,1266,4],
 [104.17,1.02,-1.46,283,1269,6],
 [104.17,1.02,1.46,484,1273,6],
 [106.45,1.02,1.46,590,1277,6],
 [120.30,9.49,0,1036,775,6],
 [120.30,7.6,0,1039,876,7],
 [120.30,3.33,0,1033,1110,6],
 [120.30,1.86,0,1031,1194,8],
 [120.3,5.98,-4.12,880,981,6],
 [120.3,3.77,-4.12,877,1095,5],
 [119.82,5.04,2.99,1224,1005,7],
 [107.2,5.6,9.6,1390,741,20],
 [107.2,5.6,-9.6,146,890,24],
 [107.2,8.81,9.6,1403,497,24],
 [107.2,8.81,-9.6,158,717,28]])
points44=np.array([
 [103.92,2.194,-1.79,114,507,7],
 [103.92,2.194, 1.79,744,508,7],
 [104.21,1.046,0,436,683,5],
 [104.21,1.046,-1.46,185,681,6],
 [104.21,1.046, 1.46,681,688,6],
 [120.30,3.33,0,118,379,8],
 [120.30,6.64,0,122,89,9],
 [120.3,5.98,4.12,461,210,8],
 [120.3,3.77,4.12,459,392,7],
 [119.82,5.04,2.99,381,284,5]])
def project(a,p):
 X,Y,Z,t,e,r,F,U,V=a
 # positive t looks to the left
 c,s=np.cos(t),np.sin(t)
 px,py,pz=(np.array(p)-[X,Y,Z]).T
 x0=px*s+pz*c
 z0=px*c-pz*s
 xp=x0/(z0*np.cos(e)+py*np.sin(e))
 yp=(py*np.cos(e)-z0*np.sin(e))/(z0*np.cos(e)+py*np.sin(e))
 return np.array([U+F*(xp*np.cos(r)-yp*np.sin(r)),V-F*(xp*np.sin(r)+yp*np.cos(r))]).T
def pose(p,seed):
 seed=np.array(seed,dtype='f8')
 def f(a):
  v=project(a,p[:,:3])-p[:,3:5]
  return np.r_[(v/p[:,5:]).ravel(),(a-seed)/[16,.35,10,1,.4,.06,450,28,28]]
 fit=least_squares(f,seed,loss='soft_l1').x


 return fit

def rms(v):
 return np.sqrt((v*v).mean())

def fit():
 data=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('check.cjs'))]))
 # Estimate, then project the actual JS mesh axes. Distortion, cropping,
 # cloth and perspective are additional sources of error in the oblique
 # exposures. The cable end behind each pier is not measured.
 a=least_squares(objective,[1.4,13,28,37,177,1133],loss='soft_l1').x
 x,z=np.asarray(data['axes']).T
 x-=data['ciboriumX']
 radius=np.hypot(x,z)
 half=np.abs(np.degrees(np.arctan2(z,-x))%90-45)
 np.testing.assert_allclose(radius,a[0],atol=.0001)
 np.testing.assert_allclose(half,a[1],atol=.001)
 a[:2]=[radius.mean(),half.mean()]
 print('Fitted radius (m), pair half-angle (degrees)',a[:2].round(4))
 print('Oblique fit, pixels RMS',round(rms(oblique(a)),3))
 for n in AXIAL:
  before,after=[rms(axial(n,*v)) for v in [old,a[:2]]]
  print(n,'relative horizontal RMS (px), old and built',np.round([before,after],3))
  assert after<2.5 and after<before*.25
 p16=pose(points16,[95,1.48,13,.62,.345,0.,1400,960,720])
 p44=pose(points44,[91,1.496,-3,-.224,.142,0.,2290,480,358])
 # The processional cross hangs nearer the nave than the columns.
 # Its centre is excluded from both camera fits. Solve on the nave
 # centre line. IW44 is Carlo Dell'Orto's 960 px photograph.
 cross=data['crossCentre']
 for eye,target in [(p16,[337,914]),(p44,[467,100])]:
  sol=least_squares(lambda p:project(eye,[p[0],p[1],0])-target,[105.28,4.6]).x
  delta=project(eye,[cross['x'],cross['y'],0])-target
  old_delta=project(eye,[118.11,5.49,0])-target
  print('Cross (x, height) m',sol.round(3),'centre error px, old and built',
        np.round([np.linalg.norm(old_delta),np.linalg.norm(delta)],1))
  # Use scene units rather than a common pixel threshold across
  # the near and far negatives. IW44 has much higher magnification.
  assert np.linalg.norm(sol-[cross['x'],cross['y']])<.5
  assert np.linalg.norm(delta)<.2*np.linalg.norm(old_delta)
 print('Suspension wires',data['cables'],'minimum painting clearance, m',
       round(min(a['margin'] for a in data['doors']),3))
if __name__=='__main__':
 fit()
