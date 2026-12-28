"""Project a binary snow confidence, never source luminance, to visible parcels."""

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter

from core30 import G, backproject, depth, native
from cover30 import smooth


def parcels():
    # Heights follow the national 20 m grid and the more densely sampled
    # foothill mesh. Flat triangles permit interpolation at 4 m spacing.
    cols, rows = np.meshgrid(np.arange(-4680, 41, 4), np.arange(520, -4621, -4))
    xyz = np.stack([cols, rows, G.height(cols, rows)], 2).astype("f")
    for i in (173, 174):
        p, pic = native(i)
        z = depth(xyz, p, pic.shape[1], pic.shape[0])
        world = backproject(p, z)
        e, n, h = world.transpose(2, 0, 1)
        valid = (z < 7900) & (z > 200) & (h > 108) & (n < 420) & (e < -284)
        # Exclude the silhouette itself, where residual registration error,
        # bright cloud or water would be mistaken for snow.
        visibility = cv2.distanceTransform(valid.astype("u1"), cv2.DIST_L2, 5)
        valid &= visibility > 3
        b, g, r = pic.astype("f").transpose(2, 0, 1)
        color = (
            smooth(73 - np.abs(b - r), 0, 35) * smooth(r, 81, 145) * smooth(g, 92, 156)
        )
        color *= smooth(visibility, 2.8, 9.5) * smooth(h, 109, 161)
        wt = smooth(visibility, 2.0, 9.0)
        valid &= (h > 113) & (wt > 0.05)
        yield e[valid], n[valid], color[valid], wt[valid]


def grid(samples, e, n, step, nx, ny, coarse):
    su = np.zeros(nx * ny)
    den = su.copy()
    for x, z, value, weight in samples:
        u = (x - e) / step
        v = (n - z) / step
        a = np.floor(u).astype(int)
        b = np.floor(v).astype(int)
        valid = (a >= 0) & (b >= 0) & (a < nx - 1) & (b < ny - 1)
        for dx, dy in [(0, 0), (0, 1), (1, 0), (1, 1)]:
            w = (weight * (1 - np.abs(u - a - dx)) * (1 - np.abs(v - b - dy)))[valid]
            ids = (a + dx + (b + dy) * nx)[valid]
            su += np.bincount(ids, w * value[valid], nx * ny)
            den += np.bincount(ids, w, nx * ny)

    def f(q):
        return gaussian_filter(q.reshape(ny, nx), 0.637 if coarse else 0.51)

    cov = f(den)
    v = f(su) / np.maximum(0.004, cov)
    w = smooth(cov, 1.0, 9.0) if coarse else smooth(cov, 0.123, 0.80)
    return v, w, cov


def solve(src, e, n, step):
    ny, nx = src.shape
    obs = list(parcels())
    # Recover both wide plateaus and summit gullies. Do not extrapolate
    # the painted colour of a face onto the opposite side of the ridge.
    v, w, _ = grid(obs, e, n, step, nx, ny, True)
    z = n - np.arange(ny)[:, None] * step
    confidence = 0.649 + 0.179 * smooth(z, -3020, -1385)
    correction = smooth(v, 0.083, 0.746) - src
    mixed = src + w * confidence * correction
    mixed *= 1.0 - 0.152 * (1.0 - smooth(z, -2330, -1650))
    local = (-1840, 312, 4, 300, 356)
    small, trust, _ = grid(obs, *local, False)
    # Map only the narrow recesses actually visible on the eastern face.
    l, t, pitch, width, height = local
    j, i = np.indices((height, width), dtype="f")
    x = l + pitch * i
    z = t - pitch * j
    remap = np.stack([(x - e) / step, (n - z) / step], -1)
    broad = cv2.remap(np.float32(mixed), remap, None, cv2.INTER_LINEAR)
    edge = (
        np.minimum(np.minimum(i, width - 1 - i), np.minimum(j, height - 1 - j)) * pitch
    )
    alt = G.height(x, z)
    gate = smooth(edge, 0, 34) * smooth(alt, 107, 149) * smooth(240 - z, 10, 140)
    frac = gate * trust
    refined = broad + frac * 0.964 * (smooth(small, 0.049, 0.617) - broad)
    # Restrict the fine field to observed uplands and share seam vertices.
    return mixed, (local, np.float32(refined), np.float32(gate))
