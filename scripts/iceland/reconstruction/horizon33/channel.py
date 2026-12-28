"""Align the far ridge in the native frames; use colour only where
visibility, terrain orientation and independent views agree."""

import sys

import cv2
import numpy as np
from block import W
from check31 import KEYS
from depth import frontal
from mountains import areas, cover
from rays31 import source, views
from ridge import distort, sensor
from scipy.optimize import least_squares

cv2.setNumThreads(3)


def camera(tag, key):
    M, c, K, d = sensor(tag, key)
    S = np.diag([1.6, 1.6, 1.0])
    return S @ M, c, S @ K, d


def soft(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def align(key, shot, z, photo):
    _M, _c, K, d = shot
    width = 3840
    x = np.arange(width)
    y = np.argmax(z < 14200, axis=0)
    q = z[y, x]
    use = (y > 380) & (y < 1480) & (q > 4200) & (q < 10860) & (x >= 2280)
    ridge = distort(np.c_[x + 0.5, y], K, d)
    u, v = ridge.T
    ok = use & (u > 6) & (u < 3834)
    ix = u[ok]
    iy = v[ok]
    # The blue channel is less affected by the band of red sunlight.
    ramp = cv2.GaussianBlur(photo[..., 2].astype("f"), (7, 7), 1.28)
    brightness = cv2.remap(
        ramp,
        np.broadcast_to(ix.astype("f"), (61, len(ix))) - 0.5,
        iy.astype("f") + np.arange(-30, 31, dtype="f")[:, None] - 0.5,
        cv2.INTER_LINEAR,
    )
    slope = brightness[:-4] - brightness[4:]
    maximum = slope.max(0)
    edge = iy + slope.argmax(0) - 28
    good = maximum > 24.0
    if good.sum() < 32:
        return np.zeros(2), [len(ix), int(good.sum()), 0.0, 0.0]
    smooth = cv2.GaussianBlur(iy.reshape(1, -1), (11, 1), 1.5).ravel()
    # Avoid measuring strong discontinuities across gaps in the silhouette.
    good &= np.pad(
        np.convolve((np.diff(ix) > 1.6).astype("f"), np.ones(31), "same") < 1, (0, 1)
    )

    def err(x):
        return (np.interp(ix - x[0], ix, smooth) + x[1] - edge)[good]

    ft = least_squares(
        err, np.zeros(2), bounds=(-18, 18), loss="soft_l1", f_scale=1.4
    ).x
    return ft, [
        len(ix),
        int(good.sum()),
        np.median(abs(err([0.0, 0.0]))),
        np.median(abs(err(ft))),
    ]


def sample(shot, photo, z, shift):
    grid = areas()[-1]
    norm = frontal(grid)
    M, eye, K, d = shot
    p = grid - eye.astype("f")
    q = p @ M[:, :3].T.astype("f")
    u = q[..., :2] / q[..., 2:]
    visible = soft(0.025, 0.23, -np.sum(norm * p, axis=2) / np.linalg.norm(p, axis=2))
    visible *= soft(7.0, 38.0, grid[..., 2])
    z0 = cv2.remap(z, u - 0.5, None, cv2.INTER_LINEAR)
    visible *= 1.0 - soft(7.0, 74.0, abs(q[..., 2] - z0))
    uv = distort(u, K, d).astype("f") - 0.5 + np.array(shift, "f")
    visible *= soft(5.0, 32.0, np.minimum(uv[..., 0], 3839.0 - uv[..., 0]))
    diffuse = cv2.GaussianBlur(photo, (5, 5), 0.85)
    rgb = cv2.remap(diffuse, uv, None, cv2.INTER_CUBIC)
    visible *= 1.0 - soft(91.0, 115.0, rgb[..., 2].astype("f"))
    return rgb, visible


def run(tag):
    folder = W / tag
    folder.mkdir(exist_ok=True)
    for key in KEYS[:9]:
        shot = camera(tag, key)
        z = cover(shot[0], 3840)
        photo = source(key, 3840)
        assert views()[key][2] == 1.6
        shift, stats = align(key, shot, z, photo)
        rgb, weight = sample(shot, photo, z, shift)
        np.savez(folder / (key + ".npz"), rgb=rgb, w=weight, offset=shift, edges=stats)
        print(
            key,
            np.round(shift, 2),
            np.round(stats, 2),
            "usable",
            (weight > 0.1).sum(),
            flush=True,
        )


if __name__ == "__main__":
    for name in sys.argv[1:]:
        run(name)
