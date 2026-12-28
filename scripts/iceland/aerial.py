"""Reproject the 1991-07-22 monochrome survey into the small local scene."""
import warnings
from math import ceil
from urllib.parse import urlencode
import numpy as np
import rasterio as rio
from rasterio.io import MemoryFile
from rasterio.errors import NotGeoreferencedWarning
from rasterio.warp import reproject, transform_bounds
from fetch import LOCAL, download


def aerial(src):
    # 4.68 km² around the mountain and waterfall. Use local 1 m pixels, no
    # virtual detail beyond the 52–54 cm nominal photographic resolution.
    filename = src/'19910722_centre_1m.tif'
    if filename.exists():
        return filename
    tmp = filename.with_suffix('.partial.tif')
    with rio.open(tmp, 'w', driver='GTiff', width=1800, height=2600, count=1, dtype='uint8',
                  crs=LOCAL, transform=rio.transform.from_origin(-700,2400,1,1),
                  compress='deflate', tiled=True, predictor=2) as out:
        for y in [-200, 1100]:
            for x in [-700, 200]:
                bb = transform_bounds(LOCAL,'EPSG:3057',x,y,x+900,y+1300,densify_pts=21)
                bb = [a+(-3 if i<2 else 3) for i,a in enumerate(bb)]
                w,h = [ceil(bb[k+2]-bb[k]) for k in (0,1)]
                url = 'https://gis.natt.is/mapcache/loftmyndasafn/isn93/wms?' + urlencode(dict(
                    service='WMS',version='1.1.1',request='GetMap',layers='aerial_photography_gallery_1991',
                    styles='',format='image/png',srs='EPSG:3057',bbox=','.join(map(str,bb)),width=w,
                    height=h,transparent='TRUE'))
                tile = src/f'ortho-1m-{x}-{y}.png'
                download(tile,url)
                with warnings.catch_warnings():
                    warnings.simplefilter('ignore', NotGeoreferencedWarning)
                    with MemoryFile(tile.read_bytes()) as mem, mem.open() as g:
                        assert (g.width,g.height)==(w,h)
                        if g.count==4:
                            assert np.all(g.read(4)>0)
                        gray = g.read(1)
                dest = np.empty((1300,900),np.uint8)
                reproject(gray,dest,src_transform=rio.transform.from_bounds(*bb,w,h),src_crs='EPSG:3057',
                          dst_transform=rio.transform.from_origin(x,y+1300,1,1),dst_crs=LOCAL,
                          resampling=rio.enums.Resampling.bilinear)
                out.write(dest,1,window=rio.windows.Window(x+700,1100-y,900,1300))
    tmp.replace(filename)
    return filename

