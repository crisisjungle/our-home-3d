"""Terrain survey features, measured in local ENU and old chart values."""

import os
from pathlib import Path

import numpy as np
import rasterio
import scipy.ndimage as ndi

base = Path(os.environ["I"]) / "ortho"


def grid(step):
    e, n = np.meshgrid(np.arange(-1512, -607, step), np.arange(3872, 2199, -step))
    return np.float32(e), np.float32(n)


def chart(f, e, n):
    with rasterio.open(base / (f + ".tif")) as r:
        u, v = ~r.transform * (e, n)
        p = np.stack((v - 0.5, u - 0.5))
        return np.stack(
            [
                ndi.map_coordinates(np.float32(r.read(k)), p, order=1, prefilter=False)
                for k in r.indexes
            ],
            axis=-1,
        )


def obs(e, n):
    y = chart("19910722_ground_2m", e, n)[..., 0]
    a, b, c, d = [
        chart(str(t) + "_visual", e, n)
        for t in (20230711, 20230813, 20260613, 20260908)
    ]
    return y, a, b, c, d
