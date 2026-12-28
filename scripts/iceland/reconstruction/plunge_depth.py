"""Easternmost face of a collection of basalt triangles.

Grid coordinates are northing and elevation in metres. The stored value
is the first east coordinate seen along a ray pointing west from the jet.
Sampling the triangular faces avoids confusing the foot with the top of
an overhang. The zero return is reserved for an unobserved cell.
"""

import numpy as np


def raster(path, origin, pitch, w, h):
    z = np.zeros((h * w,), np.float32)
    f = np.fromfile(path, "<f4").reshape(-1, 3, 3)
    a = (f[:, :, 1:] - origin) / pitch
    p0 = np.maximum(0, np.floor(a.min(1))).astype(int)
    p1 = np.minimum([w - 1, h - 1], np.ceil(a.max(1))).astype(int)
    d = p1 - p0 + 1
    box = np.where((d > 0).all(axis=1), d.prod(1), 0)
    for i in range(0, len(a), 4096):
        m = box[i : i + 4096]
        n = np.repeat(np.arange(len(m)), m) + i
        j = np.arange(len(n)) - np.repeat(np.cumsum(m) - m, m)
        x = p0[n, 0] + j % d[n, 0]
        y = p0[n, 1] + j // d[n, 0]
        (x0, y0), (x1, y1) = np.moveaxis(a[n, :2] - a[n, 2:3], 0, -1)
        det = x0 * y1 - x1 * y0
        det[abs(det) < 1e-9] = 1e-9
        dx = x - a[n, 2, 0]
        dy = y - a[n, 2, 1]
        r = (dx * y1 - dy * x1) / det
        s = (x0 * dy - y0 * dx) / det
        t = 1 - r - s
        mask = (r >= -1e-7) & (s >= -1e-7) & (t >= -1e-7)
        top = f[n, 0, 0] * r + f[n, 1, 0] * s + f[n, 2, 0] * t
        np.maximum.at(z, (x + y * w)[mask], top[mask].astype(np.float32))
    return z.reshape(h, w)
