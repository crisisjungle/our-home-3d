"""Compare the shipped mesh sampler against both source grids, without network access."""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np
import rasterio as rio
from rasterio.warp import transform
from scipy.ndimage import map_coordinates

from fetch import LOCAL
from terrain import crop, OUT


def game_samples():
    # One sample per 10 m square inside the 4.1 km flight radius. The
    # browser's own decoder, boundary blend and triangle lookup all run here.
    script = """
const bundle = require('esbuild').buildSync({
  stdin: {contents: "export {createGround} from './ground.js'; export {origin} from './scene.js'",
          resolveDir: require('node:path').resolve('web/iceland')},
  platform: 'node', format: 'cjs', target: 'node20', write: false, bundle: true, loader: {'.webp':'empty'}
})
const mod = {exports: {}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {origin,createGround} = mod.exports, ground = createGround()
const data = new Float32Array(2 + 820*820)
data[0] = -origin.x
data[1] = origin.z
for(let i=0; i<820*820; i++){
  data[i+2] = ground.elevation(data[0]+(i%820)*10-4095, data[1]+4095-Math.floor(i/820)*10)
}
process.stdout.write(Buffer.from(data.buffer))
"""
    raw = subprocess.check_output(['node', '-e', script], cwd=OUT.parents[1])
    values = np.frombuffer(raw, dtype=np.float32)
    a = np.arange(820)*10.0-4095
    x, y = np.meshgrid(a, -a)
    inside = x*x+y*y < 4100**2
    return values[2:].reshape(x.shape), x+values[0], y+values[1], inside


def sample(file, east, north):
    with rio.open(file) as src:
        x, y = transform(LOCAL, src.crs, east.ravel(), north.ravel())
        col, row = (~src.transform) * (np.asarray(x), np.asarray(y))
        coords = np.stack([row-.5, col-.5])
        return map_coordinates(src.read(1), coords, order=1, cval=np.nan).reshape(east.shape)


def compare(folder):
    mesh, east, north, disk = game_samples()
    layers = json.loads((OUT/'relief.json').read_text())
    area = [layers[2][key] for key in ('e', 'n', 'nx', 'ny', 'step')]
    # Reproduce the local vertical conversion in terrain.grids.
    nat = folder/'is10.tif'
    fine = folder/'arctic2.tif'
    base = crop(nat, *area)
    raw = crop(fine, *area)
    mask = (base > 10) & (base < 450)
    offset = float(np.median(raw[mask]-base[mask]))
    national = sample(nat, east, north)
    arctic = sample(fine, east, north)-offset
    if not np.isfinite(national[disk]).all():
        raise ValueError('National grid does not cover the flight area')
    land = disk & (national > 10) & (national < 1600)

    def patch(grid):
        right = grid['e']+(grid['nx']-1)*grid['step']
        bottom = grid['n']-(grid['ny']-1)*grid['step']
        return land & (east >= grid['e']) & (east <= right) & (north >= bottom) & (north <= grid['n'])

    def stats(points, reference):
        error = np.abs(mesh-reference)
        if not np.isfinite(error[points]).all():
            raise ValueError('Missing measurements')
        peak = np.unravel_index(np.argmax(np.where(points, error, -1)), points.shape)
        median, p95 = np.percentile(error[points], [50, 95])
        return dict(count=int(points.sum()), median_m=round(float(median), 4), p95_m=round(float(p95), 4),
                    max_m=round(float(error[peak]), 4), max_east=int(east[peak]), max_north=int(north[peak]),
                    mesh_m=round(float(mesh[peak]), 3), source_m=round(float(reference[peak]), 3))

    return dict(offset_m=offset, disk_national=stats(land, national),
                peninsula_arctic=stats(patch(layers[2]), arctic),
                mountain_arctic=stats(patch(layers[4]), arctic),
                mountain_national=stats(patch(layers[4]), national),
                waterfall_arctic=stats(patch(layers[3]), arctic))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    print(json.dumps(compare(parser.parse_args().folder), indent=2, allow_nan=False))

