"""Reconstruct static relief from three flights over the foot of Kirkjufell.

Use the fixed western camera solutions. Exclude 2984 when selecting planes.
Fitted structures should be stable to an entire flight being removed.
"""

import sys

import numpy as np
from rays import G, W, film
from swales import KEYS, grid, planes, relative_relief

BOUNDS = (-92, 620, 132, 304)
OFFSETS = np.arange(-24, 25, dtype="f") * 0.20
STEP = 0.5
NAMES = ("delta", "weight", "score", "unique", "val", "ref")


def points():
    e, n = grid(BOUNDS, STEP)
    return np.stack((e, n, G.height(e, n)), axis=-1)


def sample(year, xyz):
    path = W / f"ground{year}.npz"
    if not path.exists():
        frames = [film(k) for k in KEYS[year]]
        out = np.empty((6, *xyz.shape[:2]), "f")
        for i in range(0, xyz.shape[0], 144):
            j = max(0, i - 12)
            k = min(i + 144, xyz.shape[0])
            result = planes(xyz[j : k + 12], frames, OFFSETS, year == 78)
            out[:, i:k] = result[:, i - j : k - j]
        np.savez_compressed(
            path, keys=KEYS[year], box=BOUNDS, heights=OFFSETS, **dict(zip(NAMES, out))
        )
    with np.load(path) as a:
        assert np.array_equal(a["keys"], KEYS[year])
        assert np.array_equal(a["box"], BOUNDS)
        assert np.array_equal(a["heights"], OFFSETS)
        return {k: a[k] for k in NAMES}


if __name__ == "__main__":
    xyz = points()
    for year in map(int, sys.argv[1:] or list(KEYS)):
        v = sample(year, xyz)
        p = v["weight"] > 0.2
        local, dz, w = relative_relief(v)
        print(
            year,
            "usable",
            np.round(np.mean(p), 4),
            "offset",
            np.round(np.percentile(v["delta"][p], [5, 50, 95]), 2),
            "pair validation",
            np.mean(v["ref"][p]),
            np.mean(v["val"][p]),
            "local",
            np.round(np.percentile(dz[w > 0.2], [5, 95]), 2),
            flush=True,
        )
