"""Local variance in patches of water already visible in the drone images.
A luma statistic after clipping off silhouettes, not a pixel motion target.
"""

import sys

import cv2
import numpy as np
from check31 import KEYS, read
from rays31 import camera, source
from transect import load


def belts(key, width=1440):
    pack = load(key)
    e, n, h = pack["points"].T
    az, lift = pack["angles"].T
    _, eye = camera(key, width)
    d = -eye[2] / np.minimum(np.sin(np.radians(lift)), -0.001)
    visible = (d < np.hypot(e - eye[0], n - eye[1]) + 42) | (h <= 0.1)
    east = pack["water"] & (lift < -0.57) & (lift > -2) & (az < 52)
    west = pack["gap"] & (lift < -0.312)
    out = []
    for mask in [east, west]:
        a = np.zeros((width * 9 // 16, width), "u1")
        v, u = pack["pixels"][mask & visible].T
        a[v, u] = 1
        out.append(a > 0)
    return out


def before(rgb, area):
    y = rgb @ np.array([0.2126, 0.7152, 0.0722], "f")
    sigma = []
    for w in [1.1, 3.7, 8.1]:
        blur = cv2.GaussianBlur(y, (0, 0), w)
        m = (
            cv2.erode(
                area.astype("u1"), np.ones((int(2 * w + 2), int(2 * w + 2)), "u1")
            )
            > 0
        )
        sigma.append((y - blur)[m].std() if np.any(m) else np.nan)
        y = blur
    return [*rgb[area].mean(0), *sigma]


def report(versions):
    results = {}
    for key in KEYS:
        shot = [source(key, 1440)] + [read(tag, key, 1440) for tag in versions]
        for name, area in zip(("east", "west"), belts(key)):
            if area.sum() < 370:
                continue
            result = [before(x.astype("f"), area) for x in shot]
            results.setdefault((key[0], name), []).append(result)
    for name, r in results.items():
        valid = np.isfinite(r)
        print(
            *name,
            len(r),
            np.round(np.nansum(r, 0) / np.maximum(1, valid.sum(0)), 2).tolist(),
        )


if __name__ == "__main__":
    report(sys.argv[1:])
