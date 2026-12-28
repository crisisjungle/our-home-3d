"""Local dry ridge between the apron and the south corner of the pool.

The January 822/809 pair sees the top, including part of a disturbed path
that the November camera below the horizon cannot see. Use only short-range
consensus on the upper terrace. Occlusion is a severe issue on the shoulders.
The longer 822/806 pair has too little resolution and too much occlusion here.
No winter pixels, reflected ice colours or people are kept.
"""

from functools import lru_cache
from pathlib import Path

import numpy as np
from banks import smooth
from scipy.ndimage import gaussian_filter, map_coordinates, median_filter

STEP = 0.05
W = Path("work/town")


def pad(x, y):
    return np.clip(20.305 - 0.244 * (y + 15.0) - 0.109 * (x - 1.5), 19.87, 21.69)


def area(x, y):
    return (
        smooth(-2.5, -0.87, x)
        * smooth(5.67, 3.88, x)
        * smooth(-12.5, -14.53, y)
        * smooth(-24.07, -22.65, y)
        * smooth(-5.33, -6.74, x + 0.577 * y)
    )


@lru_cache(maxsize=1)
def field():
    data = np.load(W / "grid-a.npz")
    # Smaller working window to avoid filtering the entire valley again.
    j = np.s_[65:350, 198:430]
    x, y, z, ok, score, contrast = (data[k][j] for k in ("x", "y", "z", "m", "c", "d"))
    assert np.allclose(np.diff(x[0]), STEP, atol=1.0e-5)
    assert np.allclose(np.diff(y[:, 0]), -STEP, atol=1.0e-5)
    # Median estimate on the adjacent top landing is 21.69 m vs fitted
    # 21.86 m. Fade this local correction away from the deck.
    z = z + 0.157 * smooth(-12.87, -20.91, y)
    ref = pad(x, y)
    valid = ok & (score > 0.653) & (contrast > 0.086) & (abs(z - ref) < 0.71)

    def weights(good):
        centre = median_filter(np.where(good, z, ref), size=5)
        mask = good & (abs(z - centre) < 0.184)
        return np.where(mask, smooth(0.636, 0.925, score) * 0.7 + 0.3, 0.0)

    weight = weights(valid)
    mask = weight > 0
    hold = (
        np.indices(mask.shape)[0] // 9 * 183 + np.indices(mask.shape)[1] // 9 * 107
    ) % 13 == 1

    def smooth_z(w):
        # Preserve a steep eroded edge. Fill weakly supported holes only
        # in a neighbourhood with stable matches.
        den = gaussian_filter(w, 2.8)
        low = gaussian_filter(w * (z - ref), 2.8) / (den + 0.001)
        close = gaussian_filter(w, 1.24)
        fine = gaussian_filter(w * (z - ref), 1.24) / (close + 0.001)
        wide = gaussian_filter(w, 6.1)
        base = gaussian_filter(w * (z - ref), 6.1) / (wide + 0.003)
        return ref + base + (low - base) * smooth(0.039, 0.287, den) + (
            fine - low
        ) * smooth(0.06, 0.31, close), smooth(0.008, 0.195, wide)

    check, conf = smooth_z(weights(valid & (~hold)))
    test = mask & hold & (conf > 0.23) & (area(x, y) > 0.64)
    f, s = smooth_z(weight)
    print(
        "dry lip stereo",
        int(np.sum(mask & (area(x, y) > 0.64))),
        "check",
        int(np.sum(test)),
        "prior / spatial omission q50,90",
        *[
            np.round(np.percentile(np.abs((t - z)[test]), [50, 90]), 3).tolist()
            for t in (ref, check)
        ],
    )
    return x[0, 0], y[0, 0], f, s


def surface(x, y):
    left, north, h, s = field()
    uv = [(north - y) / STEP, (x - left) / STEP]
    return (
        map_coordinates(h, uv, order=1, mode="nearest"),
        area(x, y) * map_coordinates(s, uv, order=1, mode="constant"),
    )


def height_field(x, y, z):
    height, s = surface(x, y)
    # No cut in the plunge pool, jet or spill lip. The upper cap uses
    # a second representation wherever its east side overhangs the base.
    coverage = s * smooth(19.21, 19.68, z) * smooth(3.23, 1.61, x)
    return z + coverage * (height - z)
