"""Register visible edges of the cord loop beside way 1281226696.
Tie points are approximate positions on the ortho, independent of DEM height.
The stretch behind the people at the northeast corner has no direct support.
"""

from pathlib import Path

import numpy as np
import rasterio
from scipy.ndimage import gaussian_filter1d, map_coordinates

mosaic = Path("refs/newangles/east-verge-local.tif")
# Local visual picks, converted from crop E84..100 / N14..-2.
q = np.array(
    [
        [91, 759],
        [200, 678],
        [311, 590],
        [407, 515],
        [477, 412],
        [511, 369],
        [634, 405],
        [723, 506],
        [707, 552],
        [714, 589],
        [646, 629],
        [494, 633],
        [342, 721],
        [141, 849],
    ],
    dtype=float,
)
q = q * [0.016, -0.016] + [84, 14]


def sample(image, e, n):
    return map_coordinates(
        image, [(14 - n) / 0.02 - 0.5, (e - 68) / 0.02 - 0.5], order=1
    )


def fit(image):
    for k, (a, b) in enumerate(zip(q, q[1:])):
        length = np.linalg.norm(b - a)
        direction = (b - a) / length
        side = direction[::-1] * [1, -1]
        s = np.arange(0.05, length - 0.05, 0.02)
        t = np.arange(-0.19, 0.191, 0.005)
        e, n = (
            a
            + np.multiply.outer(s, direction)[:, None, :]
            + np.multiply.outer(t, side)[None, :, :]
        ).transpose(2, 0, 1)
        fl = sample(image, e, n)
        smooth = gaussian_filter1d(fl, 1.47, axis=1)
        ridge = smooth - gaussian_filter1d(fl, 10, axis=1)
        candidates = np.where(
            (abs(t) < 0.093)[None, :], ridge * np.exp(-0.5 * (t / 0.065) ** 2), 0
        )
        loc = np.argmax(candidates, axis=1)
        dist = t[loc]
        power = candidates[np.arange(len(s)), loc]
        use = power > 12
        print(
            k,
            np.round(a, 3),
            np.round(b, 3),
            round(length, 2),
            use.sum(),
            len(s),
            int(np.median(power)),
            end=" ",
        )
        if use.sum() < 10:
            print("uncertain")
            continue
        for j in range(4):
            tilt, shift = np.polyfit(s[use], dist[use], 1)
            use &= abs(dist - tilt * s - shift) < 0.04
        start = a + side * shift
        end = b + side * (shift + tilt * length)
        print(
            "fitted",
            start.round(3),
            end.round(3),
            "support",
            use.sum(),
            "median",
            round(np.median(abs(dist - tilt * s - shift)), 4),
        )


if __name__ == "__main__":
    with rasterio.open(mosaic) as d:
        assert np.allclose(d.bounds, [68, -10, 100, 14]) and np.allclose(d.res, 0.02)
        rgb = d.read().transpose(1, 2, 0)
    fit(rgb[:, :, :3] @ [0.19, 0.41, 0.40])
