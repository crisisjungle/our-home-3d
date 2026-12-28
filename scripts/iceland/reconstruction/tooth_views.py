"""Lens models observing the near, moss-covered basalt between the
southern upper falls. Sidebank uses 1920-wide undistorted coordinates
and an inverse radial model. Restore each station to native pixels.
"""

from functools import lru_cache
from pathlib import Path

import numpy as np
from basin_match import IMAGES as POOL
from nose_views import correct, matrices
from PIL import Image
from sidebank import SIZES, bundle, undist
from tie import camera

IMAGES = {
    **POOL,
    32: (
        "refs/orbits/others-32-url.jpg",
        "017f80798fdb8d28e37d285d637381b313cdf953864fcc99b9640e94a6078882",
    ),
    36: (
        "refs/orbits/others-36-url.jpg",
        "42d5f095f6874b1b59f0842deedb1b7a03c56c2256d19b2b0079c4418cc73aec",
    ),
    99: (
        "refs/native/99.jpg",
        "68e229e3557d2b55e987cf663cb3d417cf96db0b4ff09ddcf01718e0f4fcc003",
    ),
}
DIR = Path("work/tooth16")
STATIONS = [32, 36, 99, 24, 76, 145, 83, 84, 68, 106, 23]


@lru_cache(1)
def side():
    return bundle()[0]


@lru_cache(None)
def size(k):
    with Image.open(IMAGES[k][0]) as im:
        return np.array(im.size)


def cam():
    v = matrices().copy()
    for k, p in side().items():
        m = camera(p[:7], SIZES[k])
        m[:2] += p[9:, None] * m[2]
        m[:2] *= size(k)[:, None] / np.asarray(SIZES[k])[:, None]
        v[k] = m
    return v


def lens(k, xy, back=False):
    if k in side():
        p = side()[k]
        scale = size(k) / np.array(SIZES[k])
        target = xy / scale
        if back:
            return undist(p, k, target) * scale
        a = target.copy()
        for _ in range(6):
            a += target - undist(p, k, a)
        return a * scale
    return correct(k, xy, back)
