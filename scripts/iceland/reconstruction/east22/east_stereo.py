"""Try ten view pairs. Results are for diagnosis and do not displace the wall."""

from itertools import combinations

import cv2
import numpy as np
from depth import centre
from scipy.ndimage import gaussian_filter, uniform_filter
from source import original

from chart import normals, proj, remap, sample_chart, shot, viewport

train = ["south81", "south82", "bay97", "bay168", "bay170"]


def photo_chart(k, q, nrm, valid, offsets):
    raw = original(k)
    y = cv2.cvtColor(raw, cv2.COLOR_RGB2GRAY).astype("f")
    if k.startswith("bay"):
        # Remove some JPEG noise before resampling.
        y = cv2.GaussianBlur(y, (3, 3), 0.57)
    M, depthmap = shot(k)
    pts = q.reshape(-1, 3)
    P = viewport(k)
    uvz = proj(pts, M).reshape(q.shape)
    ray = centre(M) - q
    ray /= np.linalg.norm(ray, axis=-1, keepdims=True)
    incidence = np.sum(ray * nrm, axis=-1)
    keep = (
        valid
        & (incidence > 0.118)
        & (np.abs(remap(depthmap, uvz) - uvz[:, :, 2]) < 2.6)
    )
    num = q @ P[:, :3].T + P[:, 3]
    warped = []
    for shift in offsets:
        s = num + shift * P[:, 0]
        uv = s[:, :, :2] / s[:, :, 2:]
        raw = remap(y, uv)
        warped.append(raw)
    intensity = np.stack(warped)
    grain = gaussian_filter(intensity, (0, 0.8, 0.8)) - gaussian_filter(
        intensity, (0, 5.1, 5.1)
    )
    g = gaussian_filter(intensity, (0, 1.45, 1.45))
    dy, dx = np.gradient(g, axis=(1, 2))
    intensity = 0.45 * grain + 0.55 * (g - gaussian_filter(g, (0, 11, 11)))
    return {
        "w": keep.astype("f") * np.minimum(incidence / 0.35, 1.0),
        "y": intensity,
        "dx": dx,
        "dy": dy,
    }


def lncc(a, b, v, x=11, y=19):
    def box(q):
        return uniform_filter(q, (1, x, y))

    w = box(v[None])
    f = lambda q: box(v * q) / np.maximum(w, 0.001)
    ma = f(a)
    mb = f(b)
    ab = f(a * b) - ma * mb
    aa = np.maximum(0.009, f(a * a) - ma**2)
    bb = np.maximum(0.009, f(b * b) - mb**2)
    return ab / np.sqrt(aa * bb), np.sqrt(aa), np.sqrt(bb)


def correspondence(a, b, offsets):
    w = np.minimum(a["w"], b["w"]).astype("f")
    avg = uniform_filter(w, (11, 19))
    lum, ca, cb = lncc(a["y"], b["y"], w)
    grad = 0.0
    for f in ("dx", "dy"):
        grad = grad + 0.5 * lncc(a[f], b[f], w)[0]
    cost = lum * 0.69 + grad * 0.31
    ix = np.argmax(cost, axis=0)
    i, j = np.indices(avg.shape)
    best = cost[ix, i, j]
    # ZNCC second peak outside a 2m exclusion.
    peak = np.max(
        np.where(np.abs(np.arange(len(offsets))[:, None, None] - ix) > 4, cost, -1.0),
        axis=0,
    )
    diff = best - peak
    curvature = (
        best
        - cost[np.maximum(0, ix - 1), i, j]
        + best
        - cost[np.minimum(len(offsets) - 1, ix + 1), i, j]
    )
    par = (
        0.5
        * (
            cost[np.minimum(len(offsets) - 1, ix + 1), i, j]
            - cost[np.maximum(0, ix - 1), i, j]
        )
        / np.maximum(0.001, curvature)
    )
    disp = offsets[ix] + np.clip(par, -0.5, 0.5) * (offsets[1] - offsets[0])
    ref = cost[len(offsets) // 2]
    mask = (
        (ix >= 2)
        & (ix < len(offsets) - 2)
        & (avg > 0.51)
        & (w > 0.21)
        & (best > 0.48)
        & (diff > 0.057)
        & (ca[ix, i, j] > 0.66)
        & (cb[ix, i, j] > 0.66)
    )
    conf = mask * best * np.clip(diff / 0.19, 0, 1.0)
    return np.stack([disp, conf, best, ref, diff]).astype("f")


def collect():
    offsets = np.arange(-10.0, 10.01, 0.5)
    q, valid = sample_chart()
    nrm = normals(q[:, :, 0], q[:, :, 1])
    pairs = {}
    views = {}
    for k in train:
        views[k] = photo_chart(k, q, nrm, valid, offsets)
    for p, qk in combinations(train, 2):
        d = correspondence(views[p], views[qk], offsets)
        a = d[1] > 0
        if a.any():
            print(
                p,
                qk,
                a.sum(),
                np.round(np.percentile(d[0][a], [10, 25, 50, 75, 90]), 1),
                "corr",
                np.median(d[2][a]).round(2),
                "base",
                np.median(d[3][a]).round(2),
            )
        pairs[p + "_" + qk] = d
    np.savez_compressed("correlations.npz", **pairs)


def report():
    pairs = np.load("correlations.npz")
    q, valid = sample_chart()
    z = q[:, :, 2]
    n = q[:, :, 1]
    for lo, hi in [(282, 300), (300, 318), (318, 331), (331, 345), (345, 360)]:
        print("H", lo, hi)
        for k, d in pairs.items():
            ok = (
                (d[1] > 0.19) & (n >= 1174) & (n <= 1262) & (z >= lo) & (z < hi) & valid
            )
            if ok.sum() < 32:
                continue
            rows = []
            for b in (1174, 1196, 1218, 1240):
                window = ok & (n >= b) & (n < b + 22)
                rows.append(
                    round(float(np.median(d[0][window])), 2)
                    if window.sum() > 19
                    else None
                )
            print(k, ok.sum(), np.round(np.percentile(d[0][ok], [20, 50, 80]), 1), rows)
