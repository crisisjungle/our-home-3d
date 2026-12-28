"""Lens and skyline checks independent of the reprojection objective."""

import sys
from functools import lru_cache

import cv2
import numpy as np
from bundle32 import W, basis32
from check31 import KEYS
from depth import backproject, depth
from rays31 import source


@lru_cache(None)
def block(tag):
    with np.load(W / (tag + ".npz")) as f:
        return {k: f[k] for k in ("eyes", "r", "lens", "tags")}


def sensor(tag, key):
    a = block(tag)
    i = list(a["tags"]).index(key)
    f, cx, cy, *coeff = a["lens"]
    r = a["r"][i]
    c = a["eyes"][i]
    K = np.array([[f, 0, cx], [0, f, cy], [0, 0, 1.0]])
    return K @ np.c_[r, -r @ c], c, K, np.array(coeff)


def distort(P, K, d):
    u = (P[..., 0] - K[0, 2]) / K[0, 0]
    v = (P[..., 1] - K[1, 2]) / K[1, 1]
    q = u * u + v * v
    k1, k2, p1, p2 = d
    m = 1 + k1 * q + k2 * q * q
    w = u * m + 2 * p1 * u * v + p2 * (q + 2 * u * u)
    h = v * m + p1 * (q + 2 * v * v) + 2 * p2 * u * v
    return np.stack([K[0, 2] + K[0, 0] * w, K[1, 2] + K[1, 1] * h], -1)


def uv(cam, X):
    M, c, K, d = cam
    q = (X - c) @ M[:, :3].T
    return distort(q[..., :2] / q[..., 2:], K, d)


def check(tags, keys=KEYS[:9]):
    G = basis32().points(-36, 748, 732, 2020, 1.0)[::-1].copy().astype("f")
    result = {}
    for key in keys:
        img = source(key, 2400)
        old = sensor("matches", key)
        z = depth(G, old[0], 2400, 1350)
        ix = np.arange(2400)
        iy = np.argmax(z < 2900, axis=0)
        xyz = backproject(old[0], z)
        lev = xyz[iy, ix, 2]
        part = (iy > 40) & (iy < 530) & (lev > 228) & (lev < 480.0)
        x = ix[part]
        y = iy[part]
        signs = cv2.GaussianBlur(img[:, :, 2].astype("f"), (5, 5), 1.09)
        delta = (
            signs[y + np.arange(-33, 31)[:, None], x]
            - signs[y + np.arange(-30, 34)[:, None], x]
        )
        edge = y + np.argmax(delta, axis=0) - 31.5
        screen = xyz[::6, ::6][z[::6, ::6] < 2800]
        shelf = np.stack(
            [
                np.mean(screen[(screen[..., 2] > a) & (screen[..., 2] < b)], axis=0)
                for a, b in [
                    (44, 120),
                    (152, 209),
                    (232, 270),
                    (312, 342),
                    (362, 423),
                    (424, 459),
                ]
            ]
        )
        for tag in tags:
            cam = sensor(tag, key)
            A = uv(cam, shelf) - uv(old, shelf)
            M, _c, K, d = cam
            zz = depth(G, M, 2400, 1350)
            yy = np.argmax(zz < 2900, axis=0)
            pt = distort(np.stack([ix + 0.5, yy], 1), K, d)
            dh = np.interp(x + 0.5, *pt.T) - edge
            keep = (delta.max(0) > 37.0) & (abs(dh) < 29)
            hs = lev[part][keep]
            ds = dh[keep]
            crest = ds[hs > 387.0]
            result.setdefault(tag, []).append(
                [
                    np.abs(ds).mean(),
                    ds.mean(),
                    np.median(abs(ds)),
                    np.abs(crest).mean(),
                    np.mean(crest),
                    *A.ravel(),
                ]
            )
    for tag, y in result.items():
        v = np.mean(y, axis=0)
        print(tag, v[:5].round(2), v[5:].reshape(-1, 2).round(2).tolist(), flush=True)
    return result


if __name__ == "__main__":
    check(sys.argv[1:])


def silhouette():
    """Point-to-contour residuals in five of the nine camera frames.
    The tangent is not observed and never supplies a constraint.
    """
    file = W / "outline.npz"
    if not file.exists():
        out = {}
        G = basis32().points(-36, 748, 732, 2020, 0.5)[::-1].copy().astype("f")
        for key in KEYS[:9:2]:
            photo = source(key, 2400)
            M, _c, _K, _d = sensor("matches", key)
            z = depth(G, M, 2400, 1350)
            ix = np.arange(2400)
            iy = np.argmax(z < 2900, axis=0)
            xyz = backproject(M, z)[iy, ix]
            lev = xyz[:, 2]
            part = (iy > 40) & (iy < 530) & (lev > 240) & (lev < 479.0)
            x = ix[part]
            y = iy[part]
            blue = cv2.GaussianBlur(photo[:, :, 2].astype("f"), (5, 5), 1.09)
            di = (
                blue[y + np.arange(-33, 31)[:, None], x]
                - blue[y + np.arange(-30, 34)[:, None], x]
            )
            edge = y + np.argmax(di, axis=0) - 31.5
            valid = di.max(0) > 42
            sm = np.interp(x, x[valid], edge[valid])
            v = cv2.GaussianBlur(sm[:, None].astype("f"), (1, 31), 4.4).reshape(-1)
            dv = np.gradient(v, x)
            normal = np.c_[-dv, np.ones_like(dv)]
            normal /= np.linalg.norm(normal, axis=1, keepdims=True)
            selected = valid & (x % 9 == 4) & (np.abs(dv) < 2.9)
            out[key] = np.c_[xyz[x], x + 0.5, edge + 0.5, normal][selected]
        np.savez(file, **out)
        return out
    with np.load(file) as f:
        return dict(f)
