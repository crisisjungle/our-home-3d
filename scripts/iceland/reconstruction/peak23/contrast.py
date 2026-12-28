"""Inspect local correlation, grass brightness and the top-left skyline at fixed poses."""

import json
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from chart import HERE
from chart import G as g
from depth import backproject, depth
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter


def read(p):
    return json.loads((HERE / p).read_bytes())


@lru_cache
def raster():
    return g.points(42.0, 518.0, 983.0, 1799.0, 0.5)[::-1].copy().astype("f")


def masks(k, tests):
    M = np.array(tests[k]["P"])
    d = depth(raster(), M, 1600, 900)
    keep = cv2.erode((d < 8100).astype("u1"), np.ones((29, 29), "u1")) > 0
    keep &= (
        cv2.dilate(d, np.ones((3, 3), "u1")) - cv2.erode(d, np.ones((3, 3), "u1"))
    ) < np.maximum(8.0, 0.006 * d)
    ii, jj = np.where(keep[::2, ::2])
    ii *= 2
    jj *= 2
    X = backproject(M, d)[ii, jj, :]
    e, n, h = X.T
    eps = 1.8
    dx = (g.height(e + eps, n) - g.height(e - eps, n)) / (eps * 2.0)
    dy = (g.height(e, n + eps) - g.height(e, n - eps)) / (eps * 2.0)
    norm = np.stack([-dx, -dy, np.ones_like(dx)], axis=-1)
    norm /= np.linalg.norm(norm, axis=-1, keepdims=True)
    ray = np.asarray(tests[k]["eye"]) - X
    ray /= np.linalg.norm(ray, axis=1, keepdims=True)
    valid = (ray * norm).sum(axis=1) > 0.15
    valid &= (e > 112) & (e < 357) & (n > 1124) & (n < 1610) & (h >= 314) & (h <= 463)
    ii, jj, e, n, h, norm = [p[valid] for p in (ii, jj, e, n, h, norm)]
    _a, _b, up = norm.T
    top = (h >= 395) & (h <= 456)
    central = (h >= 327) & (h <= 453) & (e > 138) & (e < 324) & (n < 1556)
    mask = {
        "upper": central,
        "crown": top & (n < 1546),
        "steps": central & (h >= 358) & (h < 424),
        "high": (h >= 423) & (n < 1567),
        "bright": central & (h < 413) & (up > 0.655),
        "cliffs": central & (up < 0.48),
        "shoulder": (e > 171)
        & (e < 232)
        & (n > 1382)
        & (n < 1540)
        & (h > 405)
        & (h < 457),
        "lips": (e > 200) & (e < 246) & (n > 1416) & (n < 1483) & (h > 433) & (h < 450),
        "wall": (e >= 234)
        & (e < 303)
        & (n >= 1260)
        & (n < 1450)
        & (h >= 335)
        & (h <= 422),
        "toe": (h < 345) & (e < 213) & (n >= 1250) & (n < 1450),
    }
    return ii, jj, {key: m for key, m in mask.items() if m.sum() >= 150}


def measure(key, roots, tests):
    y, x, masks_ = masks(key, tests)
    result = {name: {"count": int(mask.sum())} for name, mask in masks_.items()}
    refs = []
    # One sensor pixel is a larger footprint on the phone than in the 58 mm plate.
    blur_sigma = max(1.85, 0.95 * 900.0 / tests[key]["crop"][3])
    for root, tag in roots:
        path = Path(root, key + ".jpg")
        if not path.exists():
            raise FileNotFoundError(path)
        z = np.array(
            Image.open(path).resize((1600, 900), Image.Resampling.LANCZOS), np.float32
        )
        gray = z @ np.array([0.2126, 0.7152, 0.0722], "f")
        chrom = z[:, :, 1] - z[:, :, 2]
        f = np.log(gray + 18.0)

        def blur(a, src=f):
            return cv2.GaussianBlur(src, (0, 0), a)

        a = blur(blur_sigma)
        b = blur(max(blur_sigma * 1.65, 6.0))
        c = blur(21.0)
        values = [(a - b)[y, x], (b - c)[y, x], (a - c)[y, x]]
        if not refs:
            refs = values
        for name, mask in masks_.items():
            v = gray[y, x][mask]
            color = chrom[y, x][mask]
            corr = [np.corrcoef(q[mask], p[mask])[0, 1] for q, p in zip(refs, values)]
            amplitude = [np.mean(abs(q[mask])) * 100.0 for q in values]
            numbers = [
                *np.percentile(v, [10, 50, 90, 97]),
                np.percentile(color, 85),
                *corr,
                *amplitude,
            ]
            fields = [
                "y10",
                "y",
                "y90",
                "y97",
                "saturation85",
                "fine",
                "middle",
                "cross",
                "fineContrast",
                "middleContrast",
                "contrast",
            ]
            result[name][tag] = dict(zip(fields, np.round(numbers, 4).tolist()))
    return result


@lru_cache
def rimmesh():
    return g.points(56.0, 445.0, 1070.0, 1760.0, 0.5)[::-1].copy().astype("f")


def shot(k):
    M = np.array(read("close-cameras.json")[k]["P"])
    return M, depth(rimmesh(), M, 1600, 900)


def image(p):
    return np.asarray(Image.open(p).resize((1600, 900)), np.float32)


def hit(im, xy, n):
    d = np.arange(-103.0, 103.01, 0.75)
    coords = xy[:, None] + d[None, :, None] * n[:, None]
    filtered = cv2.GaussianBlur(im, (0, 0), 2.66)
    value = cv2.remap(
        filtered,
        coords.astype("f"),
        None,
        cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_REPLICATE,
    )
    curve = np.linalg.norm(value[:, 6:] - value[:, :-6], axis=2)
    curve /= 1.0 + 0.7 * (d[None, 3:-3] / 67.0) ** 2
    index = np.argmax(curve, axis=1)
    return d[3:-3][index], curve[np.arange(len(xy)), index]


def collect(k, src):
    M, d = shot(k)
    valid = d < 1.0e4
    X = backproject(M, d)
    sd = distance_transform_edt(~valid) - distance_transform_edt(valid)
    vy, vx = np.gradient(gaussian_filter(sd, 5.13))
    yy, xx = np.where((sd > -1.25) & (sd < -0.72))
    xy = np.c_[xx, yy]
    n = np.c_[vx[yy, xx], vy[yy, xx]]
    n /= np.maximum(0.001, np.linalg.norm(n, axis=1, keepdims=True))
    xyz = X[yy, xx]
    e, b, z = xyz.T
    ok = (
        (xx > 60)
        & (xx < 1540)
        & (yy > 65)
        & (yy < 835)
        & (b > 1150)
        & (b < 1685)
        & (e > 98)
        & (e < 380)
        & (z > 349)
        & (z < 469)
    )
    n = n[ok]
    xyz = xyz[ok]
    xy = xy[ok]
    if len(n) < 10:
        return None
    s, w = hit(image("photo/" + k + ".jpg"), xy, n)
    v, c = hit(image(src / "initial" / (k + ".jpg")), xy, n)
    mask = (w > 27) & (c > 27) & (abs(v) < 8)
    p = xyz @ M[:, :3].T + M[:, 3]
    J = (
        (M[:2][None, :, :3] - xy[:, :, None] * M[2, None, :3])
        / p[:, 2, None, None]
        * n[:, :, None]
    ).sum(1)
    dist = (s - v) / np.linalg.norm(J, axis=-1)
    table = np.c_[xy, xyz, n, s, v, w, c, dist, J]
    return table[mask]


def describe(k, t):
    e, n, z = t[:, 2:5].T
    keep = (z >= 370) & (z <= 462) & (e < 233) & (n < 1560) & (abs(t[:, 11]) < 13)
    if keep.sum() < 7:
        return
    print(k, keep.sum())
    for h in np.arange(370, 463, 10):
        m = keep & (z >= h) & (z < h + 10)
        if m.sum() < 10:
            continue
        print(
            h,
            m.sum(),
            np.median(np.c_[e, n][m], 0).round(1),
            np.percentile(t[m, 11], [15, 50, 85]).round(2),
            np.median(t[m, -3:], 0).round(1),
        )
