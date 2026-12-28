"""Project the registered Commons originals onto the preserved ground layers."""

import json
import os
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from depth import depth, frontal, visibility
from east22.source import original
from peak23.chart import G
from scipy.ndimage import gaussian_filter

B = Path(os.environ["B"])
cams = json.loads((B / "peak23/cameras.json").read_bytes())
training = ["bay97", "bay166", "bay170", "south81", "south82"]


def frame(key):
    return np.ascontiguousarray(original(key)[:, :, ::-1])


def save(path, data):
    Path(path).write_text(json.dumps(data, indent=1, separators=(",", ":")) + "\n")


def blur(img, s):
    return cv2.GaussianBlur(img, (0, 0), s)


def smooth(img, sigma, w=None):
    return (
        blur(img, sigma)
        if w is None
        else blur(img * w, sigma) / np.maximum(1e-4, blur(w, sigma))
    )


@lru_cache
def surfaces():
    levels = []
    for step, a, b, c, d in [
        (160, -20000, 20001, -20000, 20001),
        (22, -4800, 4801, -4800, 4801),
        (4, -1200, 1201, -880, 2801),
        (1.5, -220, 650, 500, 2170),
    ]:
        p = G.points(a, b, c, d, step)
        # Only use coarse terrain outside the higher-detail footprints.
        if step == 160:
            r = (np.abs(p[:, :, 0]) < 4590) & (np.abs(p[:, :, 1]) < 4590)
        if step == 22:
            r = (np.abs(p[:, :, 0]) < 1178) & (p[:, :, 1] > -858) & (p[:, :, 1] < 2778)
        if step == 4:
            r = (
                (p[:, :, 0] > -215)
                & (p[:, :, 0] < 645)
                & (p[:, :, 1] > 505)
                & (p[:, :, 1] < 2165)
            )
        if step != 1.5:
            p[r, 2] = -120
        levels.append(p[::-1].copy().astype("f"))
    return levels


def footprint():
    p = G.points(232.5, 648.0, 688.5, 1968.0, 1.0).astype("f")
    norm = frontal(p)
    h = p[:, :, 2]
    good = (h > 8) & (h < 260) & (norm[:, :, 2] > 0.435)
    return p, norm, good


def upper(p, norm, key, good):
    meta = cams[key]
    src = frame(key)
    fH, fW = src.shape[:2]
    l, t, w, h = meta["crop"]
    m = np.array(meta["P"])
    # Work at native horizontal resolution, without oversampling the source.
    k = min(w / 1600.0, 1.85)
    M = m.copy()
    M[0:2] *= k
    Z = None
    for grid in surfaces():
        Z = depth(grid, M, round(1600 * k), round(900 * k), Z)
    wt, x, y = visibility(p, norm, M, Z, 3.0, 8.0)
    u, v = x * w / (1600.0 * k) + l, y * h / (900.0 * k) + t
    if meta.get("distortion"):
        mu, mv = u - 0.5 * fW, v - 0.5 * fH
        kr = meta["distortion"] * (mu**2 + mv**2) / (max(fW, fH) ** 2)
        u += mu * kr
        v += mv * kr
    M = np.hypot(*np.gradient(u))
    J = np.hypot(*np.gradient(v))
    # Limit high frequency observations where the pixels are stretched.
    sv = abs(
        np.gradient(u, axis=1) * np.gradient(v, axis=0)
        - np.gradient(u, axis=0) * np.gradient(v, axis=1)
    ) / np.maximum(0.03, np.hypot(M, J))
    wt *= np.clip((sv - 0.10) / 0.42, 0.0, 1.0)
    raw = cv2.GaussianBlur(src, (0, 0), 0.71)
    rgb = cv2.remap(raw, np.float32(u - 0.5), np.float32(v - 0.5), cv2.INTER_CUBIC)[
        :, :, ::-1
    ].astype("f")
    boundary = cv2.erode(np.uint8(wt > 0.11), np.ones((5, 5), "u1"))
    mask = np.float32(good * wt * boundary)
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722], "f")
    sat = (rgb[:, :, 1] - rgb[:, :, 2]) / (Y + 12)
    L = np.log(Y + 11)
    high = smooth(L, 0.84, mask) - smooth(L, 3.0, mask)
    med = smooth(L, 3.0, mask) - smooth(L, 14.0, mask)
    low = smooth(L, 14.0, mask) - smooth(L, 34.0, mask)
    chroma = smooth(sat, 1.8, mask) - smooth(sat, 19.0, mask)
    threshold = mask > 0.23
    if threshold.sum() > 1:
        print(
            key,
            "area",
            np.count_nonzero(threshold),
            "L",
            np.percentile(Y[threshold], [15, 50, 85]).round(1),
            "detail",
            np.std(np.stack([high, med, low, chroma])[:, threshold], axis=1).round(3),
            flush=True,
        )
    return np.stack((mask, Y, high, med, low, chroma))


def east_strip(n0=980, n1=1370, z0=111, z1=174, scale=3):
    z, n = np.mgrid[z1 : z0 : -1.0 / scale, n0 : n1 : 1.0 / scale].astype("f")
    lo = np.full_like(n, 340)
    hi = np.full_like(n, 645)
    for _ in range(15):
        e = 0.5 * (lo + hi)
        y = G.height(e, n)
        lo = np.where(y >= z, e, lo)
        hi = np.where(y >= z, hi, e)
    e = 0.5 * (lo + hi)
    good = abs(G.height(e, n) - z) < 0.1
    return np.stack([e, n, z], -1), good


def ptab(k):
    src = frame(k)
    t = cams[k]
    assert not t.get("distortion")
    a, b, w, h = t["crop"]
    A = np.array([[w / 1600, 0, a], [0, h / 900, b], [0, 0, 1.0]])
    P = A @ np.array(t["P"])
    return src, P


def project_raw(p, im, P):
    q = p @ P[:, :3].T + P[:, 3]
    u, v = np.float32(q[:, :, :2] / q[:, :, 2:]).transpose(2, 0, 1)
    return cv2.remap(im, u - 0.5, v - 0.5, cv2.INTER_CUBIC)


def photo_plane(k, p):
    im, P = ptab(k)
    return project_raw(p, im, P)


def local_lum(c):
    return c @ np.array([0.0722, 0.7152, 0.2126], "f")


def highpass(c, scale=3):
    L = np.log(12.0 + local_lum(c))
    return gaussian_filter(L, 0.562 * scale) - gaussian_filter(L, 5.57 * scale)


contacts = [
    ("A", 1067.0, 1119.0, 143.44, 0.068),
    ("B", 1248.0, 1284.0, 140.56, 0.015),
    ("C", 1250.0, 1289.0, 148.1, 0.002),
    ("D", 1216.0, 1239.0, 152.8, -0.052),
    ("E", 1110.0, 1126.0, 140.0, 0.089),
]
# Local vertical offsets in chart metres. Material alignment only.
shifts = {
    "bay97": -1.75,
    "bay166": 0.04,
    "bay170": 0.47,
    "bay168": -0.91,
    "bay172": 0.05,
}
