"""Replace cross-grid beats on steep slopes, retaining the calibrated datum.

ArcticDEM cells are rotated by about 22 degrees relative to the ENU grid.
Warping these two near-equal lattices with the resizer for decimation gives
small periodic height errors amplified by the slope normal and low sun.
Use the same source pixels, a precise pixel-centre transform and a cubic
B-spline. Take only the change of sampler; preserve the overall datum,
edge treatment, sea level, route geometry, and the summit control point.
"""
import base64,os,zlib,sys
from pathlib import Path
import numpy as np
import rasterio as rio
from rasterio.warp import transform
from scipy.ndimage import map_coordinates,median_filter,gaussian_filter
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from terrain import crop,fade
from fetch import LOCAL

def crags(a,step,height):
    # Same magnitude limit as the two-metre input relief. Use the unaltered
    # source for both; /height/ supplies only the falldown below the apex.
    t=median_filter(a,size=3)
    a=np.clip(a,t-4.,t+4.)
    dy,dx=np.gradient(a,step)
    weight=fade((np.hypot(dx,dy)-.35)/.58)*fade((463.-height)/8.)
    long=a-gaussian_filter(a,2.32)
    short=a-gaussian_filter(a,.89)
    return a+weight*np.clip(.56*long+.66*short,-1.12,1.12)

def resample(g):
    index=4
    step,e,n,_,_,Z=g.layers[index]
    ny,nx=Z.shape
    r,c=np.indices((ny,nx))
    source=Path(os.environ['I'])/'geo/arctic2.tif'
    old=crop(source,e,n,nx,ny,step)
    with rio.open(source) as data:
        x,y=transform(LOCAL,data.crs,(e+c*step).ravel(),(n-r*step).ravel())
        i,j=~data.transform*(np.array(x),np.array(y))
        orig=data.read(1)
        if np.min(i)<5 or np.min(j)<5 or np.max(i)>data.width-5 or np.max(j)>data.height-5:
            raise ValueError('Insufficient ArcticDEM bounds')
        new=map_coordinates(orig,[j-.5,i-.5],order=3,mode='reflect').reshape(Z.shape)
    diff=crags(new,step,Z)-crags(old,step,Z)
    # Never change the broad reconstructed profile, or the height of the
    # summit. Do not touch the outer ring where neighbouring meshes meet.
    diff-=gaussian_filter(diff,3.1)
    inner=np.minimum.reduce([r,c,nx-1-c,ny-1-r])
    diff*=fade((inner-1)/4.)*fade((Z-24)/41.)*fade((462.83-Z)/5.)
    diff=np.clip(diff,-1.23,np.maximum(0,np.minimum(1.23,462.87-Z)))
    unit=.01
    q=np.rint(diff/unit).astype('i1')
    Z+=unit*q
    print('native',q.shape,np.percentile(diff,[.5,25,50,75,99.5]).round(4))
    offsets=base64.b64encode(zlib.compress(q.tobytes(),9)).decode()
    return dict(kind='native',parent=index,pitch=step,e=e,n=n,nx=nx,ny=ny,unit=unit,offsets=offsets)
