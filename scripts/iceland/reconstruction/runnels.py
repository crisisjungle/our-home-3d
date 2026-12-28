"""Small-scale landscape structure. This is a colour and shading prior.

Integrate upslope area at two physical smoothing radii of the terrain.
Concentrated descent and concavity produce wetter cover and exposed scree.
The scar on a ridge is the mapped walking route. Never use these estimates
as surveyed channel locations, water volumes or pedestrian navigation.
"""
import ctypes as c
import subprocess,platform
import json
from pathlib import Path
import numpy as np
import cv2
from albedo import ramp
from geo import ROOT

def blur(x,s):return cv2.GaussianBlur(x,(0,0),s)

def flow(z):
    target=Path('work/_route.so').absolute()
    src=Path(__file__).with_name('routing.cpp')
    if not target.exists() or target.stat().st_mtime<src.stat().st_mtime:
        flag='-dynamiclib' if platform.system()=='Darwin' else '-shared'
        subprocess.run(['c++','-O3','-std=c++17','-fPIC',flag,src,'-o',target],check=True)
    fn=c.CDLL(str(target)).route
    fn.argtypes=[c.c_int,c.c_int,c.c_void_p,c.c_void_p];fn.restype=None
    z=np.ascontiguousarray(z,np.float32)
    a=ramp(38.,146.,z)*.95+.05
    fn(*z.shape,z.ctypes.data,a.ctypes.data)
    return a

def track(z,west,north):
    mask=np.zeros(z.shape,np.uint8)
    for key,_,line in json.loads((ROOT/'web/iceland/map.json').read_text())['roads']:
        if key not in (702073943,1209201613) and not 368997330<=key<=368997337:continue
        pt=(np.array(line)-[west,north])*[1.,-1.]-.5
        cv2.polylines(mask,[np.rint(pt*256).astype('i')],False,255,1,cv2.LINE_AA,shift=8)
    return blur(mask.astype('f')/255.,.315)

def deposits(z,west,north):
    rng=np.random.default_rng(34719)
    jitter=blur(rng.standard_normal(z.shape,dtype='f'),1.15)
    low=blur(z,1.47)
    hill=blur(z,5.13)
    y,x=np.gradient(hill)
    slope=np.sqrt(y*y+x*x)
    # Drainage density is strongly skewed. Use a log transform after
    # distinguishing the wet core from its wider strip of loose debris.
    fine=flow(low+.146*jitter)
    catchment=flow(hill)
    water=blur(np.log1p(fine),.71)
    along=blur(np.log1p(catchment),2.31)
    convergent=water-blur(water,6.67)
    crease=(hill-low)/np.sqrt(1.+slope**2)
    trough=blur(crease,3.)+.063*(blur(z,18.)-hill)
    core=np.tanh(.62*convergent+.88*crease)
    fan=np.tanh(.37*(along-blur(along,27.))+1.33*trough)
    wet=ramp(-.2,1.8,convergent+.44*crease)
    wet*=ramp(3.4,7.2,water)
    support=ramp(2.,24.,z)*ramp(.023,.264,slope)*ramp(1.18,.55,slope)
    support*=ramp(228.,155.,z)
    sediment=np.clip(.49*core+.33*fan+.24*wet,-.87,.97)*support
    trail=track(z,west,north)*ramp(145.,207.,z)
    # The opacity plane is independent of WebP chroma subsampling. The
    # .25 lower bound protects colour on premultiplied image decoders.
    alpha=np.clip(.62-.361*sediment+.407*trail,.25,.998)
    print('sediment',np.percentile(sediment[support>.34],[2,10,50,90,98]),
          'trail pixels',np.count_nonzero(trail>.3))
    return alpha

