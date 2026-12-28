"""South of the waterfall. Metric elevation and fine relative reflectance.

Run from the project root with the supplied working directory outside Git.
Only the two compact numeric fields are shipped. Input rasters are public
geographic data. Do not use the local terrain or the film as a navigation aid.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlencode
import argparse
import base64
from math import ceil
import json
import sys
import warnings
import zlib

import numpy as np
import rasterio as rio
from rasterio.warp import transform_bounds, reproject
from scipy import ndimage as ndi
from pyproj import Transformer

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from fetch import LOCAL, ARCTIC, download, region, certifi

WEB = Path(__file__).resolve().parents[4]/'web'/'iceland'
WMS = 'https://gis.natt.is/mapcache/loftmyndasafn/isn93/wms?'
SW = (-2000, -2900, 1600, -900)
WALL = (-1540, -1740, -820, -940)


def encoded(a):
    return base64.b64encode(zlib.compress(a.tobytes(), 9)).decode('ascii')


def save(file, values):
    file.write_text(json.dumps(values, separators=(',', ':'))+'\n')
    print(file.name, file.stat().st_size, 'bytes')


def dem(dem_file, bounds, step):
    west, south, east, north = bounds
    e, n = np.meshgrid(np.arange(west, east+step, step), np.arange(north, south-step, -step))
    with rio.open(dem_file) as src:
        x, y = Transformer.from_crs(LOCAL, src.crs, always_xy=True).transform(e, n)
        u, v = (~src.transform)*(x, y)
        assert u.min() > 2 and v.min() > 2 and u.max() < src.width-2 and v.max() < src.height-2
        z = ndi.map_coordinates(src.read(1), [v-.5, u-.5], order=1)
        assert np.all(np.isfinite(z) & (z > 30))
    return z


def basis(bounds):
    west, south, east, north = bounds
    # The existing bay consists of 20 m nodes in the local ÍslandsDEM datum.
    base = json.loads((WEB/'relief.json').read_text())[1]
    diff = np.frombuffer(zlib.decompress(base64.b64decode(base['z'])), '<i2')
    h = diff.reshape(base['ny'], base['nx']).cumsum(0).cumsum(1)/base['scale']
    assert base['step'] == 20
    return h[(base['n']-north)//20:1+(base['n']-south)//20,
             (west-base['e'])//20:1+(east-base['e'])//20]


def delta(out, h, acc, step, bounds):
    west, _, _, north = bounds
    q = np.rint(h*acc).astype('i4')
    d = np.diff(np.diff(q, axis=1, prepend=0), axis=0, prepend=0)
    assert np.max(np.abs(d)) < 32768
    data = dict(e=west, n=north, step=step, scale=acc, nx=h.shape[1], ny=h.shape[0],
                z=encoded(d.astype('<i2')))
    print(out, 'nodes', h.size, 'elevation', float(h.min()), float(h.max()))
    return data


def mosaic(folder):
    source = folder/'arctic.tif'
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CURL_CA_BUNDLE=certifi.where(),
                 GDAL_HTTP_TIMEOUT='30', GDAL_HTTP_MAX_RETRY='2'):
        region(source, ARCTIC, (-2600, -3333, 1940, 160))
    return source


def relief(folder):
    from register import BOUNDS
    source = mosaic(folder)
    x0, y0, x1, y1 = BOUNDS
    corrections = np.load(folder/'agreement.npz')['correction']
    base = basis(SW)
    a = dem(source, SW, 4)
    good = (base > 25) & (base < 400) & (np.hypot(*np.gradient(base, 20)) < .24)
    diff = a[::5, ::5]-base
    offset = float(np.median(diff[good]))
    print('datum: overlap, shift and absolute residual quartiles (metres)',
          good.sum(), round(offset, 4), np.percentile(abs(diff[good]-offset), [25, 50, 75]))
    assert 58 < offset < 70
    grids = []
    for tile, data, step in [(SW, a, 4), (WALL, dem(source, WALL, 2), 2)]:
        # Only suppress isolated mismatches. Do not displace contours or
        # sharpen the mountain for a chosen viewing direction.
        med = ndi.median_filter(data, 3)
        h = med+np.clip(data-med, -.96*step, .96*step)-offset
        west, south, east, north = tile
        u, v = np.meshgrid(np.arange(west,east+step,step),np.arange(north,south-step,-step))
        ok = (u>=x0)&(u<=x1)&(v>=y0)&(v<=y1)
        delta_h = corrections[(y1-v[ok])//2, (u[ok]-x0)//2]
        h[ok] += delta_h
        print('date-supported adjustments over 10 cm (includes nested cells)',
              np.count_nonzero(abs(delta_h)>.10))
        assert h.min() > 0 and h.max() < 1020
        grids.append(delta('south' if tile == SW else 'wall', h, 10, step, tile))
    save(WEB/'south-valley.json', grids)


def block(folder, xy):
    x, y = xy
    span = 1200
    bb = transform_bounds(LOCAL, 'EPSG:3057', x, y, x+span, y+span, densify_pts=21)
    bb = [a+(-3 if i < 2 else 3) for i, a in enumerate(bb)]
    w, h = [ceil(bb[k+2]-bb[k]) for k in (0, 1)]
    url = WMS+urlencode(dict(service='WMS', version='1.1.1', request='GetMap',
        layers='aerial_photography_gallery_1991', styles='', format='image/png',
        srs='EPSG:3057', bbox=','.join(map(str, bb)), width=w, height=h, transparent='TRUE'))
    filename = folder/f'ortho-1m-{x}-{y}.png'
    download(filename, url)
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', rio.errors.NotGeoreferencedWarning)
        with rio.open(filename) as im:
            assert im.shape == (h, w)
            assert im.count != 4 or im.read(4).min() > 250
            data = im.read(1)
    grid = np.empty((span, span), np.uint8)
    reproject(data, grid, src_transform=rio.transform.from_bounds(*bb, w, h),
              src_crs='EPSG:3057', dst_transform=rio.transform.from_origin(x, y+span, 1, 1),
              dst_crs=LOCAL, resampling=rio.enums.Resampling.bilinear)
    return grid


def signal(folder):
    with ThreadPoolExecutor(3) as pool:
        data = list(pool.map(lambda xy: block(folder, xy),
                             [(x, y) for y in [-600, -1800, -3000] for x in [-2000, -800, 400]]))
    raster = np.block([data[k:k+3] for k in [0, 3, 6]])
    # Local Weber contrast in physical bands. Neither the exposure of the
    # old flight nor the direction of sunlight should drive the game sky.
    # Integrate 2 x 2 samples. De-weight clipped snow and deep shade.
    a = raster.reshape(1800, 2, 1800, 2).mean(axis=(1, 3), dtype='f4')
    b = ndi.gaussian_filter(a, 2.2)
    c = ndi.gaussian_filter(a, 11)
    relative = ((a-b)*1.42+(b-c)*.72)/np.maximum(c, 108)
    rms = np.sqrt(ndi.gaussian_filter(relative*relative, 8))
    valid = np.clip((c-8)/43, 0, 1)*np.clip((248-c)/39, 0, 1)
    values = valid*relative/(rms+.145)
    x, y = np.meshgrid(np.arange(-1999, 1600, 2), np.arange(599, -3000, -2))
    values *= np.clip((-y-36)/110, 0, 1)
    # Only the hill is observed, not the river, people, town or parking.
    values *= np.clip((np.hypot(x*.85, y)-196)/184, 0, 1)
    q = np.rint(np.clip(values*6, -15, 15)).astype('i1')
    print('2 m reflectance', np.count_nonzero(q), 'nonzero samples, deviation', float(q.std()))
    save(WEB/'south-albedo.json', dict(side=1800, data=encoded(q)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    work = parser.parse_args().folder
    work.mkdir(parents=True, exist_ok=True)
    relief(work)
    signal(work)
