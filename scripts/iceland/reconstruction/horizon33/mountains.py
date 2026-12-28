"""Read actual 10 m and 40 m DEM triangles, including the transition rings.
Keep near masks from cloud31; use full resolution on the farther slope.
"""

import base64
import json
import zlib
from functools import lru_cache

import numpy as np
from depth import depth
from geo import ROOT, Ground
from rays31 import shells


@lru_cache(None)
def tiers():
    def append(block, parent):
        e, n, s, w, h = [block[k] for k in ("e", "n", "step", "nx", "ny")]
        arr = np.frombuffer(
            zlib.decompress(base64.b64decode(block["z"])), "<i2"
        ).reshape(h, w)
        a = arr.cumsum(axis=0, dtype=np.int16).cumsum(axis=1) / block["scale"]
        j, i = np.indices((h, w))
        east = e + i * s
        north = n - j * s
        t = np.clip(
            1
            - np.minimum(np.minimum(j, h - 1 - j), np.minimum(i, w - 1 - i))
            * s
            / (1.42 * parent[0]),
            0,
            1,
        )
        use = t > 0
        v = Ground._at(parent, east[use], north[use])
        a[use] += (v - a[use]) * t[use] ** 2 * (3 - 2 * t[use])
        return (s, e, n, e + s * (w - 1), n - s * (h - 1), a.astype("f"))

    root = ROOT / "web/iceland"
    old = Ground()
    islands = json.loads((root / "horizon.json").read_text())
    outer = append(islands[0], old.layers[0])
    ed = append(json.loads((root / "east-ridge.json").read_text()), outer)
    return outer, ed


def window(layer, x, y, e, n, hole=None):
    s, left, top, _, _, grid = layer
    cols = np.arange((x - left) // s, (e - left) // s + 1)
    rows = np.arange((top - n) // s, (top - y) // s + 1)
    ij = np.ix_(rows, cols)
    z = grid[ij].copy()
    X, Y = np.meshgrid(left + cols * s, top - rows * s)
    if hole is not None:
        a, b, c, d = hole[1:5]
        z[(X > a) & (X < c) & (Y < b) & (Y > d)] = -4.0
    return np.stack([X, Y, z], -1).astype("f")


@lru_cache(None)
def areas():
    outer, ed = tiers()
    far = window(outer, 2200, 2000, 11120, 10800, ed)
    local = Ground().layers[1]
    return [
        *shells()[1:],
        window(local, -4800, 760, 4800, 4800),
        far,
        window(ed, ed[1], ed[4], ed[3], ed[2]),
    ]


def cover(M, w):
    z = None
    for mesh in areas():
        z = depth(mesh, M, w, w * 9 // 16, z)
    return z
