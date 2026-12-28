"""Validate dry channels at a repeatable viewing distance, in the real game.

Measure reference detail registration and colour error of a 1920 × 1080
viewport. The photographs are sampled through the measured radial model.
We keep the same mask when the renderer changes. Reflections, people,
moving water and known occlusion zones are excluded as far as practical.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from basin_color import raster
from basin_samples import DIR, P, cameras, dims, pixels, radial
from basin_surface import NORTH, PITCH, TOP, crest
from depth import backproject, depth
from elbow_check import compare
from scipy.ndimage import binary_erosion, map_coordinates

SITES = (83, 84, 35, 23, 106, 114, 68, 137)
W, H = 1920, 1080


def lens(k):
    p = cameras()[k]
    A = P(k, p)
    q = A @ np.array([57.94, 5.27, 6.54, 1.0])
    # Keep the field high enough for both crowns and the intermediate shelf.
    half = np.arctan(4.34 / q[2])
    scale = 0.5 * H / np.tan(half) / p[6]
    cx, cy = q[:2] / q[2]
    l, t = np.array([cx, cy]) - np.array([W, H]) / (2 * scale)
    dx, dy = dims(k) / 2.0 + p[7:9]
    args = np.r_[
        p[:3],
        p[:3] + 65 * A[2, :3],
        np.degrees(2 * half),
        -p[5],
        (dx - l) * scale / W - 0.5,
        (dy - t) * scale / H - 0.5,
    ]
    A[:2] = scale * (A[:2] - np.array([[l], [t]]) * A[2])
    return np.round(args, 9).tolist(), A.astype("f"), l, t, scale


def region(k):
    p = cameras()[k]
    _, A, l, t, scale = lens(k)
    j, i = np.mgrid[:H, :W].astype("f")
    xy = np.dstack([l + (i + 0.5) / scale, t + (j + 0.5) / scale])
    uv = radial(k, p, xy).astype("f")
    frame = cv2.remap(pixels(k), uv - 0.5, None, cv2.INTER_LINEAR)
    g, _, _ = raster(1)
    g[:, :, 2] = np.minimum(g[:, :, 2], crest(g[:, :, 1]))
    d = depth(g, A, W, H)
    _, n, z = backproject(A, d).transpose(2, 0, 1)
    support = map_coordinates(
        np.load(DIR / "chart.npz")["weight"],
        [(TOP - z) / PITCH, (n - NORTH) / PITCH],
        order=1,
    )
    b, a, r = frame.astype("f").transpose(2, 0, 1)
    mask = (
        (d < 110.0)
        & (support > 0.47)
        & (n > -0.46)
        & (n < 10.56)
        & (z > 2.99)
        & (z < crest(n) - 0.09)
    )
    mask &= (b < 101) & (b < a + 4) & (b < r + 6) & (a > 11) & (a < 158)
    mask &= ~((n > 5.15) & (n < 8.19) & (z > 3.01))
    mask &= ~((n > 2.92) & (n < 4.26) & (z < 8.74))
    if k == 114:
        mask &= (126.0 + (uv[:, :, 1] - dims(k)[1] * 0.5) * 448.0 / dims(k)[0]) > 176
    return frame, binary_erosion(mask, iterations=5)


def main():
    book = {}
    for k in SITES:
        params = lens(k)[0]
        book["pier" + str(k)] = [params, params, 2]
    (DIR / "sensors.json").write_text(json.dumps(book, indent=1) + "\n")
    if not sys.argv[1:]:
        print(",".join(book))
        return
    stats = {}
    for k in SITES:
        ref, mask = region(k)
        row = {}
        for folder in sys.argv[1:]:
            data = compare(k, Path(folder) / f"pier{k}.jpg", ref, mask)
            row[folder] = data
        print(k, int(mask.sum()), [(d[2], d[5]) for d in row.values()])
        stats[k] = dict(count=int(mask.sum()), values=row)
    (DIR / "validation.json").write_text(json.dumps(stats, indent=1) + "\n")


if __name__ == "__main__":
    main()
