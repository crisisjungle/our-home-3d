"""Infer effective cloud optical depths and the warm forward-scattering term.

Measure on the calibrated rays from flights A and B only. The colour anchors
represent open air, unlit stratus and the extra light in a sunlit fringe.
Reconstruct on shells in kilometres. Never use a photograph as the sky map.
"""

import base64
import json
import zlib

import cv2
import numpy as np
from rays31 import W, direction, projection, remap, sky, views
from scipy.ndimage import gaussian_filter

# Coordinates of the survey station and the apparent mean wind, ENU.
REF = np.array([0.0, 0.248, 0.091])
WIND = np.array([-0.006, -0.004, 0.0])
LOW, HIGH = 0.49, 1.36
ARC = (-42.0, 72.0)
UP = (0.0, 27.0)
SHAPE = (380, 108)
WARM = np.array([0.274, 0.062, -0.004])
BASE = np.array([0.047, 0.094, 0.164])
LIGHT = np.array([0.478, 0.681, 0.795])
BASIS = np.array([BASE - LIGHT, WARM])
DUAL = np.linalg.pinv(BASIS)


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def head(elevation):
    # The lower band slides a little faster than the high wisps.
    return 0.688 + 0.266 * ramp(elevation, 1.0, 14.0)


def seconds(key):
    return int(key[1:]) - 12.0 + (-55.0 if key.startswith("B") else 0.0)


def angular_grid(shape=SHAPE):
    x, y = shape
    return np.meshgrid(
        ARC[0] + (np.arange(x) + 0.5) * (ARC[1] - ARC[0]) / x,
        UP[0] + (np.arange(y) + 0.5) * (UP[1] - UP[0]) / y,
    )


def observation(key, xy):
    """Go from extinction to reflected light analytically in two bands."""
    m, c, im, valid = sky(key)
    az, al = xy
    d = direction(az, al)
    p = REF + d * ((head(al) - REF[2]) / d[..., 2])[..., None] + WIND * seconds(key)
    uv = projection(m, p - 0.001 * c)
    colour = ((im / 255.0 + 0.055) / 1.055) ** 2.4
    colour = cv2.GaussianBlur(colour, (0, 0), 1.62)
    optical = (remap(colour, uv) - LIGHT) @ DUAL
    confidence = remap(valid.astype("f"), uv)
    margin = np.minimum.reduce((uv[..., 0], 960.0 - uv[..., 0], uv[..., 1]))
    confidence *= ramp(margin, 3.0, 22.0)
    return optical.astype("f"), confidence


def extend(data, weight):
    """Extend underdetermined angles with a low-contrast, layered prior."""
    confidence = np.zeros_like(weight)
    pred = np.zeros_like(data)
    for sig in (0.58, 1.7, 4.0, 9.0, 22.0, 48.0, 88.0, 142.0):
        std = (sig, sig * 1.56)
        a = gaussian_filter(weight, std)
        b = gaussian_filter(data * weight[..., None], (*std, 0))
        u = ramp(a, 0.011, 0.47) * (1.0 - confidence)
        pred += b * (u / np.maximum(a, 0.001))[..., None]
        confidence += u
    assert confidence.min() > 0.65
    return pred / np.maximum(0.01, confidence)[..., None]


def solution():
    xx, yy = angular_grid()
    d = []
    for k in views():
        if k[0] not in "AB":
            continue
        values, w = observation(k, (xx, yy))
        epoch = int(k[1:])
        centre = 12.0 if k[0] == "A" else 9.0
        wt = 0.35 + 0.65 * np.exp(-0.5 * ((epoch - centre) / 5.3) ** 2)
        # Avoid blurring features from two passes over the same opening.
        front = ramp(xx, -17.0, -6.0)
        wt *= 0.68 + 0.32 * front if k[0] == "A" else 1.0 - 0.27 * front
        d.append((values, w * wt))
    q = np.stack([v for v, _ in d])
    w = np.stack([p for _, p in d])
    total = w.sum(axis=0)
    raw = np.sum(q * w[..., None], axis=0) / np.maximum(0.01, total)[..., None]
    # Robust reweighting keeps a missed bit of rim or an isolated glint
    # out of the advection estimate. The colour model has no RGB channel.
    residual = (q - raw) * np.array([1.0, 0.594])
    w = w / np.sqrt(1.0 + np.sum(residual**2, axis=-1) / (0.091**2))
    total = w.sum(axis=0)
    avg = np.sum(q * w[..., None], axis=0) / np.maximum(0.01, total)[..., None]
    marks = extend(avg, ramp(total, 0.04, 2.25))
    fine = marks - gaussian_filter(marks, (1.42, 1.52, 0))
    marks += np.clip(0.429 * fine, -0.067, 0.067)
    extinct = np.clip(marks[..., 0], 0.017, 0.989)
    sun = np.clip(marks[..., 1] / np.maximum(0.104, extinct), -0.19, 1.24)
    return np.stack((-np.log(1.0 - extinct), sun), axis=-1)


def export(folder):
    a = solution()
    density = np.minimum(255, np.rint(a[..., 0] * (255 / 4.65)))
    light = np.clip(np.rint((a[..., 1] + 0.2) * 175.0), 0, 255)
    packed = np.stack((density, light), axis=-1).astype("u1").tobytes()
    field = {
        "nx": SHAPE[0],
        "ny": SHAPE[1],
        "az": ARC,
        "el": UP,
        "bounds": [LOW, HIGH],
        "optics": base64.b64encode(zlib.compress(packed, 9)).decode(),
    }
    path = folder / "stratus.json"
    path.write_text(json.dumps(field, separators=(",", ":")) + "\n")
    print(
        path,
        path.stat().st_size,
        np.round(np.percentile(a, [1, 25, 50, 75, 95, 99], axis=(0, 1)), 3),
    )
    return path


if __name__ == "__main__":
    export(W)
