"""Connect the aerial block to independent ground photos via small patches.

Depth tests and masks are evaluated before matching. The photo under the
nominal pixel gives a displacement, not a new landmark in the DEM. The
third image and entire spatial subsets are reserved for comparison.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from bundle32 import W
from check31 import KEYS
from depth import backproject, centre, depth
from rays31 import source
from ridge import sensor, uv

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "peak23"))
from align import detail, mesh, normals, refit

SITES = ["south82", "south99", "south98"]


def offset(x):
    v = x[1]
    return 0.5 * (x[2] - x[0]) / max(1.0e-5, 2 * v - x[2] - x[0])


def patches(frm, pred, valid, P, d, r=28, range_=12):
    h, w = frm.shape
    j = np.arange(-r, r + 1)
    y0, x0 = np.meshgrid(j, j, indexing="ij")
    hann = np.outer(np.hanning(2 * r + 1), np.hanning(2 * r + 1)).astype("f")
    N = r + range_
    for y in range(N, h - N, r + 5):
        for x in range(N, w - N, r + 5):
            ix = (y + y0, x + x0)
            mask = hann * valid[ix]
            if mask.sum() < r * r * 0.61:
                continue
            obs = pred[ix]
            m1 = (mask * obs).sum() / mask.sum()
            q1 = mask * (obs - m1)
            norm = np.sum(q1 * obs)
            if norm < 0.003**2 * mask.sum():
                continue
            target = frm[y - N : y + N + 1, x - N : x + N + 1]

            def cov(a, b):
                return cv2.matchTemplate(a, b, cv2.TM_CCORR)

            score = cov(target, q1) / np.sqrt(
                1e-6
                + norm
                * np.maximum(
                    0.0001, cov(target**2, mask) - cov(target, mask) ** 2 / mask.sum()
                )
            )
            v, u = np.unravel_index(np.argmax(score), score.shape)
            peak = score[v, u]
            if peak < 0.495 or not (min(u, v) > 0 and max(u, v) < 2 * range_):
                continue
            dy = offset(score[v - 1 : v + 2, u])
            dx = offset(score[v, u - 1 : u + 2])
            score[max(0, v - 3) : v + 4, max(0, u - 3) : u + 4] = -1.0
            if np.max(score) > peak - 0.065:
                continue
            a = u - range_ + dx
            b = v - range_ + dy
            # Locate the centre of patch contrast within the valid surface.
            power = q1**2
            yy, xx = np.unravel_index(np.argmax(power), power.shape)
            X = d[y + yy - r, x + xx - r]
            yield [*X, *[x + xx - r + 0.5 + a, y + yy - r + 0.5 + b], peak]


def lift(key):
    A, _c, _K, _q = sensor("matches", key)
    image = cv2.cvtColor(source(key, 2400), cv2.COLOR_RGB2GRAY)
    t = A @ np.array([204.0, 1135.0, 227.0, 1.0])
    i, j = np.rint(t[:2] / t[2]).astype(int)
    left = max(0, i - 817)
    top = max(0, j - 592)
    im = image[top : j + 732, left : i + 818]
    P = A.copy()
    P[:2] -= P[2] * np.array([[left], [top]])
    z = depth(mesh(), P, *im.shape[::-1])
    land = z < 3500.0
    z[~land] = 1.0
    xyz = backproject(P, z).astype("f")
    e, n, h = xyz.transpose(2, 0, 1)
    nor = normals(e, n, 1.8)
    ray = centre(P).astype("f") - xyz
    ray /= np.linalg.norm(ray, axis=-1, keepdims=True)
    body = (
        land
        & (e > 5.0)
        & (e < 544.0)
        & (n > 720.0)
        & (n < 1655.0)
        & ((ray * nor).sum(-1) > 0.17)
        & (h > 75.0)
        & (h < 459.0)
    )
    body &= (
        abs(cv2.dilate(z, np.ones((5, 5), "u1")) - cv2.erode(z, np.ones((5, 5), "u1")))
        < 18.0
    )
    frame = detail(np.log(im.astype("f") + 26.0))
    out = {}
    for tag in SITES:
        ref, ok = refit(xyz, nor, tag, Path("."))
        test = cv2.erode((ok & body).astype("u1"), np.ones((7, 7), "u1"))
        block = np.array(list(patches(frame, detail(ref), test, P, xyz)))
        if not len(block):
            continue
        block[:, 3:5] += [left, top]
        out[key + tag] = block
    return out


def collect():
    data = {}
    for key in KEYS[:9]:
        part = lift(key)
        print(key, {k: len(v) for k, v in part.items()}, flush=True)
        data.update(part)
    np.savez(W / "links.npz", **data)


def groups(tags):
    with np.load(W / "links.npz") as f:
        for label in f.files:
            key, photo = label[:4], label[4:]
            z = f[label]
            # The two fit images are used only on even spatial checkerboard
            # squares. All other matches are evaluated without changing the fit.
            sel = (np.floor(z[:, 0] / 33) + np.floor(z[:, 1] / 37)) % 2 == 0
            yield key, photo, z, sel & (photo != SITES[2])


def assess(tags):
    full = []
    for key, photo, z, train in groups(tags):
        residual = np.stack(
            [uv(sensor(tag, key), z[:, :3]) - z[:, 3:5] for tag in tags], axis=0
        )
        full.append((residual, z[:, 2], train))
    q, h, train = [
        np.concatenate(t, axis=-2 if i == 0 else 0) for i, t in enumerate(zip(*full))
    ]
    print("pairs", train.sum(), (~train).sum())
    for i, tag in enumerate(tags):
        d = np.linalg.norm(q[i], axis=1)
        print(
            tag,
            np.round(
                [
                    np.median(d[train]),
                    np.median(d[~train]),
                    np.percentile(d[~train], 90),
                ],
                2,
            ),
            [
                np.round(np.median(d[~train & (h >= a) & (h < b)]), 2).item()
                for a, b in [(75, 158), (158, 236), (236, 319), (319, 383), (383, 462)]
            ],
        )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        collect()
    else:
        assess(sys.argv[1:])
