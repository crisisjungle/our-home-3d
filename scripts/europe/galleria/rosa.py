"""Photo triangulation aid for the 1896 monument. Run via NumPy + SciPy.
Reference identifications and attribution in web/europe/galleria/CREDITS.txt.
Rosa31,33,34,36 are Giovanni Dall'Orto IMG_3196,3199,3204,3209 from
the same Canon DSLR. Rosa74 is Milan (IT25) 2022-09-02 - 3. Victor1 is
Dall'Orto 3541. Pixel coordinates in the public Commons 960px previews.
X east, Y above top slab, Z south. Camera intrinsics estimated from EXIF.
All soft constraints below are estimates except the supplied base frame.
"""
import argparse, math, json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
# [camera, focal px, width, height, yaw, pitch, distance, tx, ty]
views=[
  ('Rosa31',1311,960,640,.02,.48,17,.06,-2.4),
  ('Rosa33',1396,960,640,.99,.6,15,.0,-2.),
  ('Rosa34',1142,960,640,2.17,.37,24,1,-1),
  ('Rosa36',2326,960,640,.86,.43,21,0,-2),
  ('Rosa74',2135,960,720,.0,.4,22,.38,-2.6),
  ('victor1',3150,960,720,2.81,.33,25.0,.0,-2.8)
]
# Label, estimated coordinates, observations across views. A missing pair
# means obscured by another part. Never mirror occluded joints.
marks=[
 ('se',[2.796,0,1.742],(754,477),(460,306),None,(551,492),(846,567),None),
 ('sw',[-2.796,0,1.742],(215,479),(209,466),None,(279,626),(199,573),None),
 ('ne',[2.796,0,-1.742],None,(691,405),(541,313),(826,568),None,(198,634)),
 ('nw',[-2.796,0,-1.742],None,None,(653,384),None,None,(889,667)),
 ('se2',[2.796,0,1.742],None,None,(397,347),None,None,None),
 ('hat',[-.67,5.55,0],(407,155),(390,85),(536,153),(467,141),(414,76),(469,96)),
 ('hatBack',[-1.2,5.28,.05],(376,173),(354,123),None,(427,189),(380,118),None),
 ('hatFront',[-.18,5.08,.12],(436,201),(426,107),None,(514,168),(463,136),None),
 ('collar',[-.72,4.72,0],(407,196),(387,130),(539,174),(467,204),(422,148),(477,140)),
 ('bootR',[.56,2.32,.97],(487,341),(381,240),None,(467,373),(538,360),None),
 ('heelR',[.04,2.08,1.0],(441,369),(356,285),None,(443,413),(469,406),None),
 ('bootL',[.48,2.33,-.96],(507,429),None,(572,253),None,(564,443),(450,352)),
 ('rightHand',[-1.01,3.95,.66],(377,228),(308,193),None,(385,292),(381,217),None),
 ('tailRoot',[-2.13,2.35,0],(299,322),(317,276),None,(399,386),(289,334),(676,371)),
 ('tailEnd',[-4.17,1.75,.44],(142,345),(212,359),None,(269,484),(92,382),(778,553)),
 ('mane',[1.18,4.77,0],(519,186),(460,68),(508,145),(557,133),(578,130),(320,100)),
 ('ear',[.98,4.99,.1],(504,181),(432,68),None,(519,136),(553,118),None),
 ('bitR',[2.36,3.78,.26],(577,258),(491,104),(493,161),(586,194),(643,228),None),
 ('nose',[2.64,4,.08],(602,251),(530,85),(493,146),(635,164),(684,208),(214,158)),
 ('chin',[2.47,3.78,.02],(592,268),(515,112),None,(615,202),(665,237),(235,208)),
 ('chest',[2.45,2.28,0],(595,326),(504,188),(492,216),(612,298),(678,342),(239,354)),
 ('blanket',[-.95,1.92,.86],(379,353),(353,270),None,(418,421),(390,385),None),
 ('rollR',[.8,2.83,.89],(505,306),(411,178),None,(493,285),(553,305),None),
 ('fR',[2.36,.315,.81],(587,474),(478,313),(488,322),(585,488),(663,542),None),
 ('fL',[2.57,.315,-.85],None,(553,343),(514,317),(673,502),None,(254,606)),
 ('hR',[-.33,.315,.63],(450,471),None,None,(491,511),(483,539),(487,606)),
 ('hL',[-1.67,.315,-.61],(329,471),None,(579,338),None,(352,545),(616,610)),
 ('hockR',[-1.05,.79,.62],(365,441),None,None,(447,504),(380,492),(570,591)),
 ('hockL',[-2,.69,-.64],None,None,(589,327),None,(331,525),(685,548)),
]
def rotation(yaw,pitch,roll):
 c,s=np.cos(yaw),np.sin(yaw)
 a,b=np.cos(pitch),np.sin(pitch)
 return Rotation.from_rotvec([0,0,roll]).as_matrix() @ np.array([[c,0,-s],[s*b,a,c*b],[-s*a,b,-c*a]])
def residual(values,details=False,poses=None):
 params=values[:len(views)*7].reshape((-1,7))
 orig=np.array([r[1] for r in marks])
 pts=orig.copy()
 pts[5:]=values[len(views)*7:-2].reshape((-1,3))
 pts[:5,[0,2]]*=values[-2:]
 pts[:5,1]=-.35
 loss=list((values[-2:]-[1,1])/.02)
 for k,(name,lens,w,h,*_) in enumerate(views):
  yaw,pitch,roll,tx,ty,dist,f=params[k]
  R=rotation(yaw,pitch,roll)
  offset=np.array([tx,ty,dist])
  camera=-R.T@offset
  loss.extend([(camera[1]+7.27)/.15,roll/.032,(f-lens)/(.18*lens if name=='victor1' else .04*lens)])
  q=pts@R.T+offset
  xy=q[:,:2]/q[:,2:]*[f,-f]+[w/2,h/2]
  pairs=[xy[j]-r[2+k] for j,r in enumerate(marks) if r[2+k]]
  loss.extend(np.ravel(pairs)/4.)
  if details:
   look=camera+R[2]*dist
   fov=math.degrees(2*math.atan(h/2/f))
   if poses is not None:
    offset=np.array([-107.5,8.90,0])
    poses.append([name.lower(),(camera+offset).round(5).tolist(),(look+offset).round(5).tolist(),round(fov,5),0,R[1].round(7).tolist()])
   print(name,'camera',camera.round(3),'look',look.round(3),'fov',round(fov,2),'roll',round(roll,4),'RMS',round(np.mean(np.sum(np.square(pairs),axis=1))**.5,2))
   print('Res. >8px:',[(r[0],(xy[j]-r[k+2]).round().astype(int).tolist()) for j,r in enumerate(marks) if r[k+2] and np.linalg.norm(xy[j]-r[k+2])>8.])
 for j,p in enumerate(pts):
  scale=[.45,.054,.23] if j==5 else [.5,.5,.35]
  if marks[j][0] in ('fR','fL','hL','hR'):scale=[.38,.075,.21]
  delta=(p-orig[j])/scale
  if scale[1]<.1:delta[1]*=1.5+abs(delta[1])
  loss.extend(delta)
 if details:
  print('CAP',pts[0]*[2,1,2])
  for mark,p in zip(marks[5:],pts[5:]): print(mark[0],p.round(3))
 return np.array(loss)

if __name__=='__main__':
 parser=argparse.ArgumentParser()
 parser.add_argument("--views",type=Path)
 args=parser.parse_args()
 X=[x for name,f,w,h,yaw,pitch,dist,tx,ty in views for x in (yaw,pitch,0,tx,ty,dist,f)]
 X.extend(np.ravel([r[1] for r in marks[5:]]))
 X.extend([1,1])
 fit=least_squares(residual,X,max_nfev=220,loss='soft_l1')
 poses=[]
 residual(fit.x,True,poses)
 if args.views:args.views.write_text(json.dumps(poses,indent=1)+'\n')
