"""Sample two seasons on the rendered slope. Retain no camera pixels."""
import argparse
import hashlib
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from rasterio.warp import transform
from scipy.ndimage import gaussian_filter

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from check import load, surface
from municipal import params, Q, shot
from natt.rebuild import LOCAL, native


def transect():
    s, t = np.meshgrid(np.arange(-8., 28., .025), np.arange(7., -7., -.025))
    e = .19 + .584 * s + .81175 * t
    n = -27.5 - .81175 * s + .584 * t
    return e, n


def summer(e, n, offline):
    # Source credit and pinned BigTIFF header are in ../natt/layers.json.
    layer = json.loads((HERE / "swath.json").read_text())
    raw, axis, crs, _ = native(layer, offline)
    u, v = transform(LOCAL, crs, e.ravel(), n.ravel())
    x, y = (~axis) * (np.asarray(u), np.asarray(v))
    uv = np.stack([x, y], -1).astype("f").reshape(*e.shape, 2) - .5
    a = cv2.remap(raw.transpose(1, 2, 0), uv, None, cv2.INTER_CUBIC)
    val = cv2.cvtColor(a, cv2.COLOR_RGBA2GRAY).astype("f")
    contrast = cv2.GaussianBlur(val, (0, 0), .65) - cv2.GaussianBlur(val, (0, 0), 5)
    print("2021 / offset, coverage, counts per 22.5 m², median equivalent radius in m")
    for t in [-4, -3, -2, -1, 0, 1]:
        m = (7 - t) * 40
        ix = np.s_[m - 20:m + 20, 120:1020]
        visible = a[ix][:, :, 3] > 249
        mask = (contrast[ix] > 13) & visible
        stats = cv2.connectedComponentsWithStats(mask.astype("u1"))[2]
        area = stats[1:, 4]
        samples = area[(area > 4) & (area < 170)]
        print(t, round(visible.mean(), 3), len(samples), round(np.median(np.sqrt(samples / np.pi) / 40), 3))


def winter(e, n, grid):
    # Manually follow a pair of the snow traces on the nadir photograph.
    # These are labels on the same photographs, not held-out GPS checks.
    labels = [[9, -2.25, -.40], [10, -2.42, -.38], [11, -2.75, -.60],
              [12, -2.83, -.68], [13, -3.05, -.90], [14, -3.42, -1.12]]
    xyz = np.stack([e, n, surface(grid, np.stack([e, n], -1))], -1)
    source = Q / "DJI-0822-000.jpg"
    expected = "6baab32be3b66b4a490699cf3c23ac5d5e577d065f2651779fe6eebf886b2a69"
    assert hashlib.sha256(source.read_bytes()).hexdigest() == expected
    img = cv2.imread(str(source))
    uv = shot(np.asarray(params["solution"]), 822, xyz.reshape(-1, 3)).astype("f").reshape(*e.shape, 2)
    rgb = cv2.remap(img, uv - .5, None, cv2.INTER_CUBIC)
    gray = cv2.cvtColor(rgb, cv2.COLOR_BGR2GRAY).astype(float) / 255.
    band = gaussian_filter(gray, (13, 14)) - gaussian_filter(gray, (2.1, 4.3))
    print("2026 / station, dark pair midpoint, model midpoint in m")
    for s, a, b in labels:
        x = (s + 8) * 40
        v = band[:, x - 8:x + 8].mean(axis=1)
        pair = []
        for y in [a, b]:
            j = round((7 - y) * 40)
            pair.append(7 - (j - 4 + np.argmax(v[j - 4:j + 5])) / 40)
        u = (s - 4) / 12.
        print(s, round(float(np.mean(pair)), 3), round(-.86 - 1.41 * u * u * (3 - 2 * u), 3))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("snapshot", type=Path)
    p.add_argument("--offline", action="store_true")
    args = p.parse_args()
    e, n = transect()
    winter(e, n, load(args.snapshot)[0])
    summer(e, n, args.offline)
