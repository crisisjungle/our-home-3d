"""Measure silhouette gradients and cross-check the binary terrain contour."""

import json
from pathlib import Path

import cv2
import numpy as np
from depth import backproject, depth
from geo import Ground
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

from chart import HERE, baseline, names, read, shot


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


def collect(k):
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
        & (b > 1108)
        & (b < 1340)
        & (e > 260)
        & (e < 436)
        & (z > 265)
        & (z < 364)
    )
    n = n[ok]
    xyz = xyz[ok]
    xy = xy[ok]
    if len(n) < 10:
        return None
    s, w = hit(image("photo/" + k + ".jpg"), xy, n)
    v, c = hit(image("base/" + k + ".jpg"), xy, n)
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


def trial(name="trial"):
    s = np.load("sil.npz")
    rows = {}
    for k, t in s.items():
        ok = (
            (t[:, 4] > 327)
            & (t[:, 4] < 352)
            & (t[:, 2] > 258)
            & (t[:, 2] < 328)
            & (t[:, 3] > 1178)
            & (t[:, 3] < 1246)
        )
        u = t[ok]
        if len(u) < 20:
            continue
        z0 = abs(u[:, 7] - u[:, 8])
        d, g = hit(image(name + "/" + k + ".jpg"), u[:, :2], u[:, 5:7])
        z = abs(u[:, 7] - d)
        clean = (g > 25) & (abs(d) < 32)
        stat = lambda a, clean=clean: np.round(
            np.percentile(a[clean], [25, 50, 75, 90]), 3
        ).tolist()
        rank = np.linalg.norm(u[:, 12:15], axis=1)
        rows[k] = {
            "base_px": stat(z0),
            "new_px": stat(z),
            "base_m": stat(z0 / rank),
            "new_m": stat(z / rank),
            "points": int(clean.sum()),
            "total": len(clean),
            "better": int(np.sum(z + 0.5 < z0)),
            "worse": int(np.sum(z > z0 + 0.5)),
        }
        print(k, *rows[k].values())
    Path(name, "silcheck.json").write_text(json.dumps(rows, indent=1))


def bounds():
    g2 = Ground()
    g2.details(baseline + [read("east-turn.json")])
    mesh = g2.points(118.0, 580.0, 770.0, 1700.0, 0.5)[::-1].copy().astype("f")
    tests = read(HERE / "ledge-data.json")["views"]
    for k in names:
        M, d = shot(k)
        d1 = depth(mesh, M, 1600, 900)
        old = d < 8e3
        new = d1 < 8e3
        lost = old & ~new
        gained = ~old & new
        if not (lost | gained).any():
            print(k, "unchanged")
            continue
        print(
            k,
            lost.sum(),
            gained.sum(),
            "widest columns",
            np.max(lost.sum(0)),
            "widest rows",
            np.max(lost.sum(1)),
        )
        if k not in tests:
            continue
        v = np.asarray(tests[k]["samples"])
        if v.size < 5:
            continue
        u = v[(v[:, 4] > 327) & (v[:, 4] < 352)]
        if len(u) < 10:
            continue
        shift = distance_transform_edt(~new) - distance_transform_edt(~old)
        d0 = u[:, 7] - u[:, 8]
        predicted = d0 + shift[u[:, 1].astype(int), u[:, 0].astype(int)]
        print(
            " exposure-independent px",
            np.percentile(abs(d0), [25, 50, 75]),
            "=>",
            np.percentile(abs(predicted), [25, 50, 75]),
            "improved/worse",
            ((abs(predicted) + 0.5) < abs(d0)).sum(),
            (abs(predicted) > abs(d0) + 0.5).sum(),
        )
