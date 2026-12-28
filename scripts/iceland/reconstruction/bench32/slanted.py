"""View-independent, metric chart of the south-facing slopes.
The coordinates are in metres relative to the local east/north/up datum.
"""

from functools import lru_cache

import cv2
import numpy as np
from bundle32 import W, basis32
from depth import depth
from rays31 import source, views
from ridge import sensor

PITCH = 0.8
SIZE = 960, 1152
ORIGIN = -96.0, -18.0
Z0 = 36.0
SKEW = 0.23
GROUND = 634.0
FLOOR = 1024.0
ALONG = 0.62
UP = 0.7846
cv2.setNumThreads(3)


@lru_cache(None)
def land():
    return basis32()


@lru_cache(None)
def base():
    return land().points(-240, 742, 385, 1940, 0.5)[::-1].copy().astype("f")


def smooth(a, b, k):
    v = np.clip((k - a) / (b - a), 0, 1)
    return v * v * (3.0 - 2.0 * v)


def blur(v, sigma):
    return cv2.GaussianBlur(v, (0, 0), sigma)


def grid():
    nx, ny = SIZE
    left, bottom = ORIGIN
    g = land()
    u = (np.arange(nx) + 0.5) * PITCH + left
    v = (np.arange(ny) + 0.5) * PITCH + bottom
    line = np.arange(500.0, 1860.0, 0.2)
    e = u[None, :] + SKEW * (line[:, None] - FLOOR)
    h = g.height(e, line[:, None])
    heights = ALONG * (line[:, None] - GROUND) + UP * (h - Z0)
    front = np.maximum.accumulate(heights, axis=0)
    pos = np.zeros((ny, nx, 3), "f")
    for i in range(nx):
        pos[:, i, 1] = np.interp(v, front[:, i], line)
    n = pos[..., 1]
    e = pos[..., 0] = u[None] + SKEW * (n - FLOOR)
    h = pos[..., 2] = (v[:, None] - ALONG * (n - GROUND)) / UP + Z0
    step = 1.0
    slope = np.stack(
        [
            g.height(e - step, n) - g.height(e + step, n),
            g.height(e, n - step) - g.height(e, n + step),
            np.full_like(n, step * 2),
        ],
        axis=-1,
    )
    slope /= np.linalg.norm(slope, axis=-1, keepdims=True)
    error = np.abs(h - g.height(e, n))
    dot = slope @ np.array([-SKEW, -1.0, ALONG / UP], "f")
    go = smooth(0.09, 0.31, dot) * (1.0 - smooth(0.08, 0.4, error))
    go *= 1.0 - smooth(1.4, 5.0, abs(n - blur(n, 1.4)))
    go *= (
        smooth(32.0, 71.0, h)
        * smooth(629.0, 764.0, n)
        * (1.0 - smooth(1480.0, 1586.0, n))
    )
    go *= smooth(-91.0, 17.0, e) * (1.0 - smooth(493.0, 609.0, e))
    go *= smooth(1.0, 24.0, u[None] - left) * smooth(1.0, 24.0, v[:, None] - bottom)
    go *= smooth(1.0, 24.0, nx * PITCH + left - u[None]) * smooth(
        1.0, 24.0, ny * PITCH + bottom - v[:, None]
    )
    return pos, slope, go


def sampled(camera, xyz, norm, pixels):
    M, c, K, d = camera
    H, B = pixels.shape[:2]
    w = 2400
    S = depth(base(), M, w, 1350)
    p = xyz - c.astype("f")
    z = p @ M[2, :3].astype("f")
    ray = -p / np.linalg.norm(p, axis=-1, keepdims=True)
    visible = smooth(0.047, 0.218, np.sum(norm * ray, axis=-1))
    projection = (p @ M[:2, :3].T.astype("f")) / z[..., None]
    distance = cv2.remap(S, projection - 0.5, None, cv2.INTER_LINEAR)
    visible *= 1 - smooth(0.9, 3.2, np.abs(z - distance))
    span = cv2.dilate(S, np.ones((7, 7), "u1")) - cv2.erode(S, np.ones((7, 7), "u1"))
    edge = cv2.remap(span, projection - 0.5, None, cv2.INTER_LINEAR)
    visible *= 1 - smooth(20.0, 98.0, edge)
    from ridge import distort

    points = (
        distort(projection, K.astype("f"), d.astype("f")).astype("f") * (B / 2400.0)
        - 0.5
    )
    tx, ty = points.transpose(2, 0, 1)
    visible *= smooth(
        3.0, 33.0, np.minimum(np.minimum(tx, ty), np.minimum(B - 1 - tx, H - 1 - ty))
    )
    raw = cv2.remap(pixels, points, None, cv2.INTER_CUBIC)
    return raw, visible


def stock(tag="m3"):
    from check31 import KEYS

    xyz, norm, go = grid()
    q = W / tag
    q.mkdir(exist_ok=True)
    np.savez(q / "topo.npz", go=go, xyz=xyz)
    for key in KEYS[:9]:
        M = sensor(tag, key)
        assert views()[key][2] == 1.6, key
        photo = source(key, 3840)
        samples, weight = sampled(M, xyz, norm, photo)
        # Reject sparse blown highlights and cloud contamination close
        # to the silhouette in the twilight observations.
        weight *= 1.0 - smooth(63.0, 104.0, samples[:, :, 2].astype("f"))
        count = ((go * weight) > 0.51).sum()
        np.savez(q / (key + ".npz"), rgb=samples, weight=weight)
        print(key, int(count), flush=True)


if __name__ == "__main__":
    import sys

    stock(*sys.argv[1:])
