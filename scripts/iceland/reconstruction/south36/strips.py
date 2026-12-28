"""Check the new south-west wall against overlapping ArcticDEM stereo strips."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json
import sys
import rasterio as rio
from rasterio.warp import transform_bounds
from rasterio.windows import Window, from_bounds
from survey import WEB, LOCAL, certifi

SOURCES = json.loads((WEB.parents[1]/'scripts/iceland/compare/sources.json').read_text())['sources']
STRIPS = {item['id']:item['original_url'] for item in SOURCES if str(item['id']).startswith('strip')}
WINDOW = (-1860, -2230, 322, -215)


def download(job):
    folder, key, channel = job
    name = key if channel == 'dem' else key+'_'+channel
    filename = folder/(name+'.tif')
    url = STRIPS[key].replace('_dem.tif', '_'+channel+'.tif')
    if filename.exists():
        return
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CURL_CA_BUNDLE=certifi.where(),
                 GDAL_HTTP_TIMEOUT='30', GDAL_HTTP_MAX_RETRY='2'), rio.open('/vsicurl/'+url) as src:
        rect = transform_bounds(LOCAL, src.crs, *WINDOW, densify_pts=50)
        w = from_bounds(*rect, transform=src.transform).round_offsets().round_lengths()
        if not rio.windows.intersect(w, Window(0, 0, src.width, src.height)):
            print(name, 'outside the requested area')
            return
        w = w.intersection(Window(0, 0, src.width, src.height))
        data = src.read(1, window=w)
        with rio.open(filename, 'w', driver='GTiff', width=w.width, height=w.height,
                      count=1, dtype=data.dtype, crs=src.crs, transform=src.window_transform(w),
                      compress='deflate', nodata=src.nodata) as dst:
            dst.write(data, 1)
        print(name, data.shape, round(100*(data > (30 if channel=='dem' else 0)).mean(), 1), flush=True)


if __name__ == '__main__':
    work = Path(sys.argv[1])
    work.mkdir(exist_ok=True, parents=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(download, [(work, name, kind) for name in STRIPS
                                 for kind in ('dem', 'bitmask', 'matchtag')]))
