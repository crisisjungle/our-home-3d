"""Supplement the offshore and distant tiers without rewriting the flight DEM.

Run after fetch.py, with the same folder. Source: Náttúrufræðistofnun,
ÍslandsDEM v1.0, 10 m / 50 m, CC BY 4.0. Full credit in THIRD-PARTY.txt.
"""
import argparse
import base64
import json
from pathlib import Path
import zlib

import numpy as np

from terrain import OUT, blend, crop, fade


def encode(e, n, step, scale, h):
    # Same two-dimensional predictor as relief.json, decoded by ground.js.
    a = np.rint(h * scale).astype('<i2')
    a[:, 1:] -= a[:, :-1]
    a[1:] -= a[:-1]
    return dict(e=e, n=n, step=step, scale=scale, nx=a.shape[1], ny=a.shape[0],
                z=base64.b64encode(zlib.compress(a.tobytes(), 9)).decode('ascii'))


def horizon(folder):
    # 40 divides 200 and is divisible by 20. All three meshes have common
    # vertices at the two boundaries. The 50 m source limits outer detail.
    reach = 11200
    width = 2 * reach // 40 + 1
    h = np.maximum(-4, crop(folder / 'is50.tif', -reach, reach, width, width, 40))
    # Sample the existing 10 m window at the mesh vertices. Blend into the
    # national 50 m grid before reaching the limits of that local crop.
    east, north = np.meshgrid(np.arange(-6200, 6201, 40), np.arange(6680, -5401, -40))
    high = crop(folder / 'is10.tif', -6200, 6680, 1241, 1209, 10)[::4, ::4]
    margin = np.minimum(6200 - np.abs(east), np.minimum(6680 - north, north + 5400))
    rows, cols = (reach - north) // 40, (east + reach) // 40
    h[rows, cols] = blend(h[rows, cols], np.maximum(-4, high), fade(margin / 240))
    # Keep one inner row for normals at the join, omit the unused interior.
    pad = (reach - 4800) // 40 + 2
    h[pad:-pad, pad:-pad] = -4
    yield encode(-reach, reach, 40, 4, h)

    # Both windows lie in open water. Preserve even the small outcrops on
    # the tidal shelf. A missing value at sea is a submerged mesh vertex,
    # not a measured depth. This grid does not model changing tides.
    for e, n, nx, ny in [(-160, 6840, 97, 65), (3640, 6600, 37, 45)]:
        a = crop(folder / 'is10.tif', e, n, nx, ny, 10)
        if not np.any(a > 0) or np.max(np.r_[a[0], a[-1], a[:, 0], a[:, -1]]) >= 0:
            raise ValueError('Check offshore window and national DEM coverage')
        yield encode(e, n, 10, 1000, np.maximum(-4, a))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    parser.add_argument('--out', type=Path, default=OUT / 'horizon.json')
    args = parser.parse_args()
    args.out.write_text(json.dumps(list(horizon(args.folder)), separators=(',', ':')) + '\n')
