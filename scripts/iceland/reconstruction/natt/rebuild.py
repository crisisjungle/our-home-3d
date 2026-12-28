"""Restore the Kirkjufellsfoss orthophoto grids in the external reconstruction directory."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import sys
from urllib.parse import urlencode

import cv2
import numpy as np
import rasterio as rio
from rasterio.enums import ColorInterp, Resampling
from rasterio.io import MemoryFile
from rasterio.transform import from_bounds, from_origin
from rasterio.warp import reproject

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parents[1]))
from fetch import LOCAL

SOURCE = json.loads((HERE / 'layers.json').read_text())
OUT = Path('refs/newangles')


def request(url, limit, start=None):
    cmd = ['curl', '-fsSL', '--max-time', '900', '--max-filesize', str(limit)]
    if start is not None:
        cmd += ['--range', f'{start}-{start + limit - 1}']
    return subprocess.run([*cmd, url], check=True, stdout=subprocess.PIPE).stdout


def block(spec, offline):
    """The pinned file's byte offsets must never be applied to a different TIFF."""
    path = OUT / spec['file']
    if path.exists() or offline:
        data = path.read_bytes()
    else:
        data = bytearray()
        for i in range(0, spec['length'], 1_500_000):
            size = min(spec['length'] - i, 1_500_000)
            data.extend(request(SOURCE['original'], size, spec['offset'] + i))
    if hashlib.sha256(data).hexdigest() != spec['sha256']:
        raise ValueError(f'Unexpected NÁTT survey version or damaged cache at {path}')
    if not path.exists():
        path.write_bytes(data)
    return data


def native(layer, offline):
    """Relocate just the requested BigTIFF tiles in memory. No full-file staging."""
    header = bytearray(block(SOURCE['header'], offline))
    offset = 8
    for _ in range(layer['overview'] + 1):
        directory, = struct.unpack_from('<Q', header, offset)
        count, = struct.unpack_from('<Q', header, directory)
        offset = directory + 8 + 20 * count
    tags = {tag: (n, address) for tag, _, n, address in
            struct.iter_unpack('<HHQQ', header[directory + 8:offset])}
    count, address = tags[324]  # TileOffsets, LONG8
    offsets = np.frombuffer(header, '<u8', count, address)
    sizes = np.frombuffer(header, '<u4', count, tags[325][1])  # TileByteCounts
    original = offsets.copy()
    offsets.fill(0)
    payload = bytearray()
    for part in layer['parts']:
        start = part['offset']
        use = (original >= start) & (original + sizes <= start + part['length'])
        if sizes[use].sum() != part['length']:
            raise ValueError(f"Incomplete TIFF tile selection for {part['file']}")
        offsets[use] = len(header) + len(payload) + (original[use] - start)
        payload.extend(block(part, offline))
    sizes[offsets == 0] = 0
    level = layer['overview']
    options = {'OVERVIEW_LEVEL': str(level - 1)} if level else {}
    window = rio.windows.Window(*layer['window'])
    with MemoryFile(bytes(header + payload)) as mem, mem.open(**options) as src:
        return src.read(window=window), src.window_transform(window), src.crs, layer['note']


def wms(name, layer, offline):
    width, height = layer['size']
    bounds = layer['bounds']
    transform = from_bounds(*bounds, width, height)
    pixels = np.zeros((height, width, 4), np.uint8)
    done = 0
    for top, bottom in layer.get('rows', [(0, height)]):
        area = (bounds[0], transform.f + bottom * transform.e,
                bounds[2], transform.f + top * transform.e)
        query = dict(service='WMS', version='1.1.1', request='GetMap',
                     layers=SOURCE['wms_layer'], styles='', srs='EPSG:3857',
                     bbox=','.join(f'{v:.6f}' for v in area), width=width,
                     height=bottom-top, format='image/png', transparent='true')
        url = SOURCE['wms'] + '?' + urlencode(query)
        prefix=layer.get('prefix','seg')
        path = OUT / (f'{prefix}-{top}-{bottom}.png' if 'rows' in layer else name + '.png')
        raw = path.read_bytes() if path.exists() or offline else request(url, 12_000_000)
        image = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_UNCHANGED)
        if image is None or image.shape[:2] != (bottom-top, width) or image.ndim != 3:
            raise ValueError(f'Invalid WMS response for {path}')
        rgba = cv2.cvtColor(image, cv2.COLOR_BGR2RGBA)
        if top > done or bottom <= done or not rgba[:, :, 3].any():
            raise ValueError(f'Incomplete WMS coverage at {path}')
        if top < done:
            # Adjacent windows of the same flight overlap by eight rows.
            old, new = pixels[top:done], rgba[:done-top]
            valid = (old[:, :, 3] > 240) & (new[:, :, 3] > 240)
            if not valid.any() or np.median(cv2.absdiff(old, new)[valid, :3]) >= 4:
                raise ValueError(f'WMS windows disagree at row {top}')
        pixels[top:bottom] = rgba
        done = bottom
        if not path.exists():
            path.write_bytes(raw)
    if done != height:
        raise ValueError('Incomplete final WMS window')
    note = layer['note'] if 'rows' in layer else layer['note'] + ' ' + url
    return pixels.transpose(2, 0, 1), transform, 'EPSG:3857', note


def validate(path, grid, transform):
    with rio.open(path) as src:
        if (src.shape != (grid['height'], grid['width']) or src.transform != transform
                or src.crs != rio.crs.CRS.from_string(LOCAL) or src.count != 4
                or src.colorinterp[3] != ColorInterp.alpha or src.dtypes[0] != 'uint8'
                or src.tags().get('SOURCE_URL') != SOURCE['original'] or not src.read(4).any()):
            raise ValueError(f'Unexpected raster grid or source at {path}')


def restore(name, layer, offline):
    path = OUT / f'{name}-local.tif'
    grid = layer['grid']
    transform = from_origin(grid['left'], grid['top'], grid['pitch'], grid['pitch'])
    if path.exists():
        validate(path, grid, transform)
        print('Cached', path)
        return
    source, affine, crs, note = (native(layer, offline) if 'parts' in layer
                                 else wms(name, layer, offline))
    result = np.zeros((4, grid['height'], grid['width']), np.uint8)
    reproject(source, result, src_transform=affine, src_crs=crs,
              dst_transform=transform, dst_crs=LOCAL, src_alpha=4, dst_alpha=4,
              resampling=Resampling.bilinear)
    temp = path.with_suffix('.partial.tif')
    with rio.open(temp, 'w', driver='GTiff', count=4, dtype='uint8', width=grid['width'],
                  height=grid['height'], crs=LOCAL, transform=transform, tiled=True,
                  blockxsize=256, blockysize=256, compress='deflate', predictor=2,
                  photometric='RGB', alpha='yes') as ds:
        ds.colorinterp = ColorInterp.red, ColorInterp.green, ColorInterp.blue, ColorInterp.alpha
        ds.update_tags(TIFFTAG_COPYRIGHT=SOURCE['credit'], SOURCE_URL=SOURCE['original'],
                       CATALOGUE=SOURCE['catalog'], TIFFTAG_IMAGEDESCRIPTION=note +
                       ' Reprojected to local metric AEQD, bilinear sampling.')
        ds.write(result)
    validate(temp, grid, transform)
    temp.replace(path)
    print('Restored', path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--offline', action='store_true', help='Only read cached inputs')
    options = parser.parse_args()
    if OUT.resolve().is_relative_to(HERE.parents[3]):
        parser.error('Run from the external reconstruction folder, outside the repository.')
    OUT.mkdir(parents=True, exist_ok=True)
    for key, spec in SOURCE['layers'].items():
        restore(key, spec, options.offline)
