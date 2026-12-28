"""Shared camera inputs and survey support for the old crossing.
Run from the external reconstruction directory, beside refs/ and work/.
The support file freezes only elevations under the new surfaces, sampled
from the earlier terrain and bed. It never contains photographs.
"""

import base64
import hashlib
import json
import os
import zlib
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from nose_check import W, crop_camera
from nose_views import screen
from tooth_registration import calibrated
from tooth_views import IMAGES, lens, size

__all__ = [
    "IMAGES",
    "WEB",
    "A",
    "W",
    "cams",
    "cases",
    "crop_camera",
    "lens",
    "native",
    "photo",
    "screen",
    "size",
    "support",
]

HERE = Path(__file__).resolve().parent
A = Path(os.environ.get("LANDING_WORK", "work/landing19"))
A.mkdir(exist_ok=True, parents=True)
WEB = A / "out"
WEB.mkdir(exist_ok=True)
cams = calibrated()
cases = {
    "open": ([-10.31, -1.95, 21.29], 8.82),
    "south": ([-0.61, -12.54, 20.45], 4.65),
}


@lru_cache(None)
def photo(k):
    path, digest = IMAGES[k]
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
        raise ValueError(path)
    return cv2.imread(str(path))


@lru_cache(1)
def benchmark():
    return json.loads((HERE / "support.json").read_text())


def support(name, x=None, y=None):
    entry = benchmark()[name]
    if x is not None:
        grid = np.around(np.stack([x, y], axis=2) * 1000.0).astype("<i4").tobytes()
        if hashlib.sha256(grid).hexdigest() != entry["grid"]:
            raise ValueError("Changed support grid for " + name)
    z = np.frombuffer(zlib.decompress(base64.b64decode(entry["data"])), "<f4")
    return z.reshape(entry["shape"])


def native():
    n, e = np.mgrid[10:-20.0001:-0.5, -26:10.001:0.5]
    return np.stack([e, n, support("crossing")], 2).astype("f")
