"""Read only the cloud raster windows needed for Kirkjufell. No input from the home."""
import argparse
import json
from pathlib import Path
import subprocess

import certifi
import rasterio as rio
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds

LOCAL = '+proj=aeqd +lat_0=64.926214 +lon_0=-23.312376 +datum=WGS84 +units=m +type=crs'
ARCTIC = ('https://pgc-opendata-dems.s3.us-west-2.amazonaws.com/arcticdem/mosaics/'
          'v4.1/2m/15_51/15_51_1_1_2m_v4.1_dem.tif')
NATIONAL = 'https://ftp.natt.is/gisdata/raster/IslandsDEMv1.0_{0}x{0}m_isn2016_zmasl.tif'
TCI = ('https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/26/W/PT/'
       '2023/7/S2B_26WPT_20230711_0_L2A/TCI.tif')
BBOX = '64.90,-23.40,64.96,-23.21'
OVERPASS = 'https://maps.vk.com/osm/tools/overpass/api/interpreter'


def region(filename, url, bounds):
    if filename.exists():
        return
    with rio.open('/vsicurl/' + url) as src:
        rect = transform_bounds(LOCAL, src.crs, *bounds, densify_pts=50)
        win = from_bounds(*rect, transform=src.transform).round_offsets().round_lengths()
        data = src.read(window=win)
        assert data.shape[1:] == (win.height, win.width)
        with rio.open(filename, 'w', driver='GTiff', width=win.width, height=win.height,
                      count=src.count, dtype=data.dtype, crs=src.crs,
                      transform=src.window_transform(win), compress='deflate', nodata=src.nodata) as out:
            out.write(data)


def download(file, url, *args):
    if file.exists():
        return
    subprocess.run(['curl', '-fsSL', '--max-time', '65', '--retry', '2',
                    '--max-filesize', '30000000', url, *args, '-o', str(file)], check=True)


def fetch(folder):
    folder.mkdir(parents=True, exist_ok=True)
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CURL_CA_BUNDLE=certifi.where(),
                 GDAL_HTTP_TIMEOUT='35', GDAL_HTTP_MAX_RETRY='2', GDAL_HTTP_MULTIRANGE='PARALLEL'):
        region(folder/'is50.tif', NATIONAL.format(50), (-31000, -32000, 31000, 35000))
        region(folder/'is10.tif', NATIONAL.format(10), (-6200, -5400, 6200, 6700))
        region(folder/'arctic2.tif', ARCTIC, (-2050, -1250, 2000, 3350))
        region(folder/'july.tif', TCI, (-5000, -3000, 5000, 6000))
    ways = ''.join(f'way["{field}"]({BBOX});' for field in
                   ('waterway','natural','highway','building','landuse','bridge','tourism','water'))
    query = f'[out:json][timeout:25];({ways}node["waterway"="waterfall"]({BBOX}););out geom;'
    download(folder/'osm.json', OVERPASS, '--get', '--data-urlencode', 'data=' + query)
    if not json.loads((folder/'osm.json').read_text()).get('elements'):
        raise ValueError('Check Overpass response')
    host = 'https://dl.polyhaven.org/file/ph-assets/'
    for name in ['aerial_rocks_01', 'aerial_rocks_04', 'rock_face_04']:
        download(folder/(name+'.jpg'), host + f'Textures/jpg/1k/{name}/{name}_diff_1k.jpg')
    for name in ['kloppenheim_07_puresky', 'kloppenheim_03_puresky', 'belfast_sunset_puresky']:
        download(folder/(name+'.hdr'), host + f'HDRIs/hdr/4k/{name}_4k.hdr')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    fetch(parser.parse_args().folder)
