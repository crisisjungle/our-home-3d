"""Carry local ridges and field boundaries through the rest of the flight.

Fuse the 1991 historical orthomosaic at 2m with the colour and general
brightness of the summer Sentinel scene. Keep the old cast shadows and
empty sea out of the albedo. The near-site calibrated maps have priority.
"""
import sys,os,json,warnings
from pathlib import Path
import numpy as np,cv2
import rasterio as rio
from rasterio.warp import reproject
from rasterio.io import MemoryFile
from rasterio.errors import NotGeoreferencedWarning
from scipy.ndimage import distance_transform_edt
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from terrain import OUT,crop,fade,texture
from fetch import LOCAL,download

def regional(src):
    path=src/'19910722_ground_2m.tif'
    if path.exists():return path
    meta=json.loads(Path(__file__).with_name('regional-tiles.json').read_text())
    target=np.zeros((4500,5000),np.uint8)
    for i,row in enumerate(meta['queries']):
        from urllib.parse import parse_qs,urlparse
        x,y,X,Y=row['local_bbox_m']
        bbox=list(map(float,parse_qs(urlparse(row['url']).query)['bbox'][0].split(',')))
        tile=src/f'1991-wide-{i}.png'
        download(tile,row['url'])
        with warnings.catch_warnings():
            warnings.simplefilter('ignore',NotGeoreferencedWarning)
            with MemoryFile(tile.read_bytes()) as mem,mem.open() as frame:
                if frame.count==4:assert (frame.read(4)>0).all()
                area=frame.read(1)
        dest=np.zeros(((Y-y)//2,(X-x)//2),np.uint8)
        reproject(area,dest,src_transform=rio.transform.from_bounds(*bbox,*area.shape[::-1]),
                  src_crs='EPSG:3057',dst_transform=rio.transform.from_origin(x,Y,2,2),
                  dst_crs=LOCAL,resampling=rio.enums.Resampling.bilinear)
        target[(6000-Y)//2:(6000-y)//2,(5000+x)//2:(5000+X)//2]=dest
    with rio.open(path.with_suffix('.partial.tif'),'w',driver='GTiff',width=5000,height=4500,
                  count=1,dtype='uint8',crs=LOCAL,transform=rio.transform.from_origin(-5000,6000,2,2),
                  compress='deflate',tiled=True,predictor=2) as out:
        out.write(target,1);out.update_tags(CREDIT=meta['credit'],SOURCE=meta['metadata'],DATE='1991-07-22')
    path.with_suffix('.partial.tif').replace(path)
    return path

def build(src):
    cv2.setNumThreads(4)
    # Match terrain.textures. Keep its independent 10 metre chromaticity.
    args=(-4995,5995,1000,900,10)
    sat=np.stack([crop(src/'july.tif',*args,i) for i in (3,2,1)],axis=-1)
    b,g,r=sat.transpose(2,0,1)
    invalid=((b>r*1.17)&(r<50))|(g>151)|(r<24)
    yy,xx=distance_transform_edt(invalid,return_distances=False,return_indices=True)
    sat[invalid]=sat[yy[invalid],xx[invalid]]
    with rio.open(regional(src)) as f:
        assert f.shape==(4500,5000)
        photo=f.read(1)
    size=(4000,3600)
    a=cv2.resize(photo,size,interpolation=cv2.INTER_AREA).astype('f')
    def blur(field,s):
        if s<5:return cv2.GaussianBlur(field,(0,0),s)
        return cv2.resize(cv2.GaussianBlur(cv2.resize(field,(1000,900),interpolation=cv2.INTER_AREA),(0,0),s*.25),
                          size,interpolation=cv2.INTER_CUBIC)
    z=crop(src/'is10.tif',*args)
    elevation=cv2.resize(z,size,interpolation=cv2.INTER_CUBIC)
    roughness=blur(elevation,1.6)-blur(elevation,9)
    # Two windows separate small gullies and patches of exposed basalt
    # from the overall slope. Moderate contrast in shadowed exposures.
    slow=blur(a,17.)
    fast=blur(a,2.1)
    band=.47*(a-fast)+.93*(a-slow)
    normal=band/(12.+blur(abs(a-slow),9.))
    live=fade((elevation-.3)/4.2)*fade((slow-8.)/18.)
    # Roads, buildings and bays have changed since the old survey.
    live*=.61+.39*fade((elevation-18.)/80.)
    relief=np.clip(.24*normal+.057*np.tanh(roughness*.35),-.397,.47)*live
    result=cv2.resize(sat,size,interpolation=cv2.INTER_CUBIC)
    result*=1.+relief[...,None]
    texture('land',np.clip(result+.5,0,255).astype(np.uint8),86)
    print('land',size,'bytes',(OUT/'land.webp').stat().st_size,'weight',float(live.mean()))
if __name__=='__main__':build(Path(os.environ['I'])/'geo')
