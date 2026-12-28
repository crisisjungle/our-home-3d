"""Calibrate two views of Cihelná 102/2, independently and together.
Measurements in 680 x 492 views of Rosangela Calza's two photographs,
Minube, Prague, Franz Kafka Museum (see sources.md). Height datum 184.76 m.
Common points were found on the exposed ground only. The supplied list
allows verification without distributing images of the museum or visitors.
"""
import json, sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from registration import project

facades = {
 'Q2': ([-70.7,-173.5],[-84.55,-162.1]),
 'Q3': ([-67.45,-179.45],[-70.7,-173.5]),
 'V5': ([-82.6,-188.5],[-74.4,-180.4]),
 'V7': ([-71.5,-183.25],[-67.45,-179.45]),
 'T3': ([-63.1,-176.25],[-65.35,-171.95])
}
def local(a,b,u,v):
 e=np.subtract(b,a)
 e/=np.linalg.norm(e)
 return a+u*e+v*np.array([-e[1],e[0]])

def at(key,u,y,v=0):
 a,b=facades[key]
 x,z=local(a,b,u,v)
 return np.array([x,y,z])
def pitch(p,xyz):return project(p,xyz)[0]+np.array([-172,-42])
def crop(p):
 _,f,u=project(p,[p[:3]+.01])
 return dict(eye=p[:3].round(4).tolist(),target=(p[:3]+f*10).round(6).tolist(),up=u.round(6).tolist(),fov=round(np.degrees(np.arctan(246/p[-1]))*2,5),reference='brickWorks',w=1360,h=984,sky=0,flag=False)
marks={
 'top':([-62.838,19.769,-173.444],[229,8],[293,40]),
 'tower':(at('T3',2.413,16.25,.242),[219,72],[282,101]),
 'glassL':(at('Q2',5.49,6.895,-.085),[358,260],[410,286]),
 'glassR':(at('Q2',7.722,6.895,-.085),[418,261],[465,292]),
 'hood':(at('Q2',6.59,9.314,-.085),[387,194],[437,224]),
 'woodL':(at('Q2',10.733,9.267,-.085),[496,189],[544,223]),
 'woodR':(at('Q2',13.394,6.887,-.085),[587,262],[633,300]),
 'kl':(at('Q2',10.026,10.126,2.698),[437,161],[481,192]),
 'lamp':(at('Q2',9.342,6.934,10.602),[194,313],[241,328]),
 'lantern':(at('Q2',9.342,11.002,10.602),[189,100],[243,132]),
 'shed0':(at('Q2',6.77,10.648,-.55),[394,153],[443,182]),
 'shed1':(at('Q2',12.29,10.648,-.55),[542,133],[589,171])
}
def solve(k,report=True,train=('top','tower','glassL','glassR','hood','woodL','woodR','lamp')):
 all=list(marks)
 init=np.r_[at('Q2',14.4,8.542,21.413),124,0,0,540.]
 base=np.array([v[0] for v in marks.values()])
 uv=np.array([v[1 if k==11 else 2] for v in marks.values()])
 group=[all.index(s) for s in train]
 def err(p):
  return np.r_[((pitch(p,base)-uv)[group]/2.4).ravel(),(p-init)/[7,.31,7,42,12,2,251]]
 p=least_squares(err,init).x
 e=pitch(p,base)-uv
 if report:
  print(k,p.round(3))
  for key,v in zip(marks,e):print(key,v.round(1))
 return p
def mat(p,level=6.962):
 _,f,u=project(p,[0,0,0])
 r=np.cross(f,u)
 m=np.array([p[6]*r+340*f,-p[6]*u+246*f,f])
 return np.array([m[:,0],m[:,2],m@[-p[0],level-p[1],-p[2]]]).T
def uv(q,m):
 r=np.c_[q,np.ones(len(q))]@m.T
 return r[:,:2]/r[:,2,None]

# Unambiguous matches retained at least 26 pixels apart, sorted horizontally.
# No adjustment based on the last third (every third point from the left).
matches = """
8.85 475.23 53.05 447.59
10.02 427.36 59.82 412.46
26.04 455.00 69.62 433.69
30.43 407.04 79.47 397.99
47.87 482.62 82.02 455.07
51.02 431.88 93.36 418.01
61.88 456.96 97.15 437.14
71.86 406.79 113.78 399.91
85.77 488.03 111.33 461.11
88.72 450.89 120.57 434.36
95.64 422.05 131.37 412.78
109.43 471.69 133.35 450.82
122.21 435.78 150.01 424.94
127.84 406.64 159.97 402.59
136.48 461.69 155.52 444.92
142.64 487.47 155.82 464.01
151.43 432.00 175.15 423.45
164.10 467.82 177.86 451.06
174.85 419.32 196.60 414.97
184.06 445.95 199.70 436.07
201.44 408.75 221.99 408.32
210.53 454.33 218.29 443.67
222.56 425.08 236.05 422.02
228.53 485.62 226.49 467.62
241.69 403.95 257.05 407.04
242.26 450.63 247.14 442.59
255.30 477.67 250.15 463.99
259.47 424.74 267.60 424.00
274.68 453.15 273.73 446.22
287.60 478.20 275.90 465.88
291.62 404.44 300.60 410.18
296.80 432.99 297.79 432.38
312.36 461.32 303.32 454.91
317.71 404.69 322.92 412.06
331.67 442.45 324.53 442.22
333.51 476.59 317.13 467.27
342.99 398.45 347.10 408.13
357.81 357.31 374.15 375.28
359.15 446.16 346.99 447.02
364.97 475.69 343.04 469.27
371.59 384.93 378.29 399.31
380.76 338.21 401.41 360.47
384.96 422.26 376.91 429.98
387.95 363.58 399.45 382.57
397.93 456.75 377.80 456.77
402.26 388.45 402.74 403.87
411.87 434.00 396.73 440.12
412.38 336.49 431.92 360.63
425.55 476.83 393.97 473.92
430.63 411.08 421.79 423.65
439.78 342.64 456.44 367.73
441.16 384.64 441.43 403.16
447.87 432.68 428.69 441.97
457.92 474.00 422.90 473.80
463.66 406.17 453.78 422.98
468.47 372.44 471.05 394.99
469.27 449.95 440.89 456.36
475.01 341.07 490.10 368.37
491.84 383.89 488.49 405.47
495.09 445.56 466.19 454.85
502.74 358.80 509.31 385.60
513.11 468.28 473.78 473.33
513.99 412.39 496.93 430.62
526.96 375.58 524.32 400.90
533.59 431.56 506.37 446.32
538.03 457.48 500.53 467.05
550.54 387.98 540.39 412.92
561.47 472.16 515.04 480.02
562.22 338.27 576.10 371.11
568.02 445.73 532.73 459.72
572.06 417.18 548.60 438.17
587.43 389.91 574.47 416.56
599.93 348.85 606.60 382.33
600.34 468.57 549.21 479.29
614.93 376.39 608.24 407.02
623.63 456.10 577.24 471.92
625.89 346.44 632.53 381.51
636.57 409.54 610.65 435.44
648.94 386.15 636.17 417.13
653.58 471.49 597.76 485.36
661.05 343.83 669.00 381.09
661.36 428.17 627.40 452.18
"""
training=('top','tower','glassL','glassR','hood','woodL','woodR','lamp','kl')
def joint(report=False):
 data=np.fromstring(matches,sep=' ').reshape(-1,4)
 A,B=data[:,:2],data[:,2:]
 xyz=np.array([marks[k][0] for k in training])
 uv0=np.array([marks[k][1] for k in training]);uv1=np.array([marks[k][2] for k in training])
 base=np.array([solve(k,False) for k in [11,2]])
 keep=np.arange(len(A))%3!=0
 def error(q):
  v,w=q.reshape(2,-1)
  M=mat(w)@np.linalg.inv(mat(v))
  return np.r_[((pitch(v,xyz)-uv0)/2.917).ravel(),((pitch(w,xyz)-uv1)/2.917).ravel(),
    ((uv(A[keep],M)-B[keep])/2.39).ravel(),((q.reshape(2,-1)-base)/[2,.127,2,10.,6.,2.,50.]).ravel()]
 q=least_squares(error,base.ravel()).x
 V,W=q.reshape(2,-1)
 if report:
  for v,w in [base,[V,W]]:
   M=mat(w)@np.linalg.inv(mat(v))
   print('errors',np.round(np.percentile(np.linalg.norm(uv(A[~keep],M)-B[~keep],axis=1),[50,95,100]),3))
   print('wall and tower, lamp and letter',np.round(np.percentile(np.linalg.norm(np.r_[pitch(v,xyz)-uv0,pitch(w,xyz)-uv1],axis=1),[50,95,100]),3))
  print(V,W)
 return {11:V,2:W}


# A third photograph, "Tavern in Franz Kafka Museum", taken at dusk.
# The lamp is unlit in this image. It is lit on the municipal night
# panorama. The two exposures are selectable separately in the viewer.
y=10.43
landmarks=[(at('Q2',9.342,6.934,10.602),[264,310]),(at('Q2',9.342,y,10.602),[269,96]),
 (at('Q2',6.672,10.746,-.591),[469,138]),(at('Q2',12.038,10.746,-.591),[646,123]),
 (at('Q2',7.725,6.939,-.085),[494,259]),(at('Q2',6.591,9.231,.01),[453,187]),
 (at('Q2',10.733,9.267,-.09),[593,185]),(at('T3',2.413,16.25,.242),[275,43]),
 (at('V5',10.921,9.222,-.15),[69,176]),(at('Q3',5.568,8.34,.02),[277,201]),
 (at('Q3',2.427,8.181,-.066),[202,211]),(at('Q3',5.453,10.746,-.591),[284,148])]

# Ground transfers from view 11 to view 13, after a second pass with
# perspective correction. Used to estimate a third station. The wider
# baseline increases the uncertainty at the far end of the courtyard.
pair13="""
6.51 406.66 50.57 454.95
21.15 419.38 71.31 485.00
24.65 406.13 76.99 456.30
38.81 402.67 98.43 451.13
44.09 418.50 110.48 488.72
52.61 407.31 118.87 463.52
67.08 403.97 139.55 458.74
80.03 410.43 162.56 475.87
93.87 407.46 181.45 470.15
110.48 407.66 206.74 473.32
136.29 404.41 245.48 471.47
152.37 402.59 268.43 469.25
210.28 404.38 363.10 482.20
369.72 393.27 612.41 482.48
369.84 341.00 523.79 371.75
370.34 365.22 561.33 418.14
370.75 316.90 494.70 333.31
371.67 380.16 589.89 451.07
378.34 328.20 515.13 350.12
381.80 358.02 567.91 405.80
382.97 344.00 545.30 379.29
384.25 390.21 628.73 476.33
386.53 316.57 511.10 332.46
386.98 373.96 603.14 438.85
394.60 330.89 541.03 356.54
396.34 362.29 596.81 415.96
398.13 390.23 651.91 478.16
400.20 315.57 527.18 331.95
400.97 346.67 576.99 386.01
404.62 378.56 639.25 451.14
408.04 330.64 560.76 358.04
409.63 359.71 610.87 412.09
413.28 313.20 541.38 329.29
417.65 371.15 646.87 437.46
418.58 348.07 608.14 391.04
420.58 324.98 570.35 349.38
428.15 361.55 644.11 417.96
430.66 315.03 569.38 334.30
430.87 335.08 601.89 367.83
441.41 353.86 650.69 403.92
441.48 323.22 597.06 349.08
444.61 338.21 629.02 376.08
457.10 330.24 630.52 362.60
460.08 343.18 658.48 385.37
460.29 316.97 612.09 339.94
471.09 328.74 645.84 360.41
479.88 314.36 635.86 338.38
"""
def dusk(q):
 p=np.array([-95.203255,8.752344,-176.362938,99.878806,-4.157973,.767949,645.41825])
 m=np.fromstring(pair13,sep=' ').reshape(-1,4)
 u,v=m[:,:2],m[:,2:]
 keep=np.arange(len(u))%3!=0
 def err(a,pts=landmarks):return pitch(a,[e for e,t in pts])-np.array([t for e,t in pts])
 def ground(a):return uv(u,mat(a)@np.linalg.inv(mat(q)))-v
 def fun(a):return np.r_[err(a).ravel()/3.15,(a-p)/[3,.165,3,19,8,3,110],ground(a)[keep].ravel()/2.059]
 a=least_squares(fun,p,loss='soft_l1').x
 print('view 13, common paving points, check',np.percentile(np.linalg.norm(ground(a)[~keep],axis=1),[50,95,100]).round(3))
 print('view 13, control points',np.percentile(np.linalg.norm(err(a),axis=1),[50,95,100]).round(3))
 return a

if __name__=='__main__':
 cameras=joint(True)
 views={k:crop(p) for k,p in cameras.items()}
 views[2]['reference']='brickGallery'
 views[13]=dict(crop(dusk(cameras[11])),reference='brickDusk',sky=1)
 Path(sys.argv[1]).write_text(json.dumps(views,separators=(',',':'))+'\n')
