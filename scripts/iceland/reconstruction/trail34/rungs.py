"""Track the pale transverse risers in the 17 August 2021 survey."""

from pathlib import Path

import numpy as np
import rasterio
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.signal import find_peaks

src = Path("refs/newangles/east-verge-local.tif")
with rasterio.open(src) as d:
    assert np.allclose(d.bounds, [68, -10, 100, 14]) and np.allclose(d.res, 0.02)
    rgb = d.read().transpose(1, 2, 0)
luma = rgb[:, :, :3] @ [0.26, 0.59, 0.15]
hyp = np.array([0.8735, 0.4868])
across = np.array([hyp[1], -hyp[0]])
p0 = np.array([83.51, -0.348])
s = np.arange(-0.81, 3.65, 0.005)
t = np.arange(-1.22, 1.225, 0.005)
e, n = (
    p0
    + np.multiply.outer(s, hyp)[:, None, :]
    + np.multiply.outer(t, across)[None, :, :]
).transpose(2, 0, 1)
mat = map_coordinates(luma, [(14 - n) / 0.02 - 0.5, (e - 68) / 0.02 - 0.5], order=1)


def maxima(s, w, span=0.23):
    obs = gaussian_filter1d(w, 2)
    pk, prop = find_peaks(obs, distance=round(span / 0.005), prominence=10.0)
    print(
        "order",
        len(pk),
        "offsets",
        s[pk].round(3),
        "strength",
        prop["prominences"].round(1),
    )
    return pk


for a, b in [(-0.5, 0.53), (-0.51, -0.02), (0.11, 0.49)]:
    w = np.median(mat[:, (t > a) & (t < b)], 1)
    pk = maxima(s, w)
    assert len(pk) == 9 and np.allclose(
        s[pk], [0.015, 0.4, 0.78, 1.13, 1.49, 1.885, 2.185, 2.48, 2.84], atol=0.026
    )
    print(np.c_[s[pk], np.multiply.outer(s[pk], hyp) + p0].round(3))
for a, b in [(-0.13, 3), (-0.23, 1.09), (1.7, 3.01)]:
    w = np.median(mat[(s >= a) & (s <= b)], 0)
    pk = maxima(t, w, 0.17)
    print("side", np.c_[t[pk], w[pk]].round(3))
