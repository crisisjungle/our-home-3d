#!/usr/bin/env python3
"""Check the north wall against Virtual Tours TV, 38:55–39:02.

Read the time in the paused web player near the turn. This player rounds
seconds; do not treat the offsets as frame-exact. No frames are stored.
Fit only the camera at each stop. Architecture comes from images 4368,
4376–4382 and 3455 and the church plan, independent of this clip.
"""
from pathlib import Path
import json
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
here=Path(__file__).parent
clip='https://www.youtube.com/watch?v=cOk9BnCo3ls&t='
width,height=873.,491.
# Cornice edge positions, frame edges and silhouette extrema. A high
# uncertainty on the backlit head and finger accounts for the spotlight.
p=json.loads((here/'papal.json').read_text())[0]
V={n:[p['x']+u,y,d-19.2] for n,(u,y,d) in p['marks'].items()}
V.update(dict(
    dipLeft=[127.597,3.449,-19.054], dipRight=[129.652,3.451,-19.076],
    dipFoot=[127.587,1.694,-18.976],dipTail=[129.677,1.694,-18.976],
    dipGold=[128.884,3.514,-18.966],dipBase=[128.874,1.714,-18.948],
    masonLeft=[132.307,3.216,-19.066],masonRight=[134.513,3.216,-19.066],
    frameLeft=[132.307,4.614,-19.066],frameRight=[134.513,4.614,-19.066],
    cTop=[134.738,5.685,-19.096],cOther=[136.178,5.685,-19.096],
    cBase=[134.738,3.306,-19.096],cEnd=[136.178,3.306,-19.096],
    cL=[134.893,5.491,-19.116],cR=[136.003,5.491,-19.116],
    cBL=[134.893,3.569,-19.116],cBR=[136.003,3.569,-19.116],
    cArms=[135.449,6.485,-19.054],curveL=[134.878,5.81,-19.068],curveR=[136.02,5.81,-19.068],
    ledgeL=[130.294,4.605,-18.384],ledgeR=[131.152,4.594,-18.658],
    backS=[131.154,4.611,-19.176],elbowL=[130.216,5.566,-18.627],
    # Wall shafts and the long vanishing line have no marble-carving controls.
    pierTop=[126.51,1.198,-17.792],pierBase=[126.51,.023,-17.742],
    west=[-1e5,1.68,-14.],belfry=[0,11.,0]))
frames=[
  ('38:55',2335,dict(finger=(357,387),elbowL=(369,412),tiara=(380,358),
    ledgeL=(354,451),ledgeR=(394,441),backS=(416,436),frameLeft=(468,424),
    frameRight=(581,368),cArms=(615,197),curveL=(587,270),curveR=(674,218),
    cTop=(575,283),cOther=(691,225),cL=(598,294),cR=(677,254),cBL=(634,458),cBR=(728,421),
    cBase=(627,481),cEnd=(756,439))),
  ('38:56',2336,dict(finger=(513,294),elbowL=(522,318),tiara=(535,269),
    ledgeL=(513,364),ledgeR=(554,354),backS=(579,350),bottom=(562,452),
    frameLeft=(626,328),frameRight=(753,263),masonLeft=(644,438),masonRight=(791,389),
    cTop=(741,166),cArms=(789,56),curveL=(753,155),curveR=(852,86),
    cL=(769,178),cR=(859,117),cBL=(819,351),cBase=(803,385),dipLeft=(476,472),dipRight=(536,454))),
  ('38:57',2337,dict(finger=(560,203),elbowL=(571,227),tiara=(584,179),
    ledgeL=(561,270),ledgeR=(607,261),backS=(635,261),bottom=(617,358),
    frameLeft=(683,233),frameRight=(819,158),masonLeft=(700,347),masonRight=(859,293),
    cTop=(812,54),curveL=(826,34),cL=(833,74),cBase=(869,283),
    dipLeft=(526,382),dipRight=(589,362))),
  ('38:57–58',2337,dict(finger=(711,55),elbowL=(725,85),tiara=(748,21),
    ledgeL=(711,143),ledgeR=(761,128),backS=(803,124),bottom=(784,242),
    dipLeft=(672,267),dipRight=(745,241),dipFoot=(683,390),dipTail=(760,386),
    dipBase=(731,385),dipGold=(720,249),west=(349,381)))
]
def solve(label,seconds,reads):
    names=list(reads)
    xyz=np.float64([V[k] for k in names])
    uv=np.float64(list(reads.values()))
    bias=np.r_[138.36,1.63,-13.14,1.03,.28,.013,630.]
    if 'west' in reads:bias=np.r_[138.8,1.628,-13.52,1.433,.179,-.017,651.]
    # Small priors reflect a walking camera on the same side of the choir.
    def project(par):
        x,y,z,yaw,pitch,roll,f=par
        R=Rotation.from_euler('YXZ',[yaw,pitch,roll]).as_matrix()
        q=(xyz-par[:3])@R
        return q[:,:2]/q[:,2:]*[-f,f]+[width/2,height/2],R
    def residual(par):
        ref,_=project(par)
        return np.r_[((ref-uv)/3.6).ravel(),(par-bias)/[3.12,.126,1.367,.581,.331,.093,123]]
    o=least_squares(residual,bias,x_scale='jac',loss='soft_l1',f_scale=2.32,
        bounds=([134.,1.19,-16.,.39,-.05,-.21,390.],[143.,2.15,-10.7,1.63,.9,.21,920.]))
    v,R=project(o.x)
    err=v-uv
    def coords(a):return a.round(7).tolist()
    c=o.x[:3]
    rms=float(np.mean((err**2).sum(1))**.5)
    print(label,coords(c),round(o.x[-1],2),len(names),round(rms,3))
    if __import__('os').environ.get('DETAIL'):
        print(' '.join(k+' '+str(tuple(int(round(t)) for t in e)) for k,e in zip(names,err)))
    return dict(source=clip+str(seconds)+'s',period=label,w=873,h=491,n=len(names),
        rms=round(rms,3),eye=coords(c),target=coords(c-R[:,2]*6),
        up=coords(R[:,1]),fov=round(float(np.degrees(2*np.arctan(.5*height/o.x[-1]))),5))
if __name__=='__main__':
    poses=[solve(*f) for f in frames]
    (here/'wallFilm.json').write_text(json.dumps(poses,indent=2,ensure_ascii=False)+'\n')
