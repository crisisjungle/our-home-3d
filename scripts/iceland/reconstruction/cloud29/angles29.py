"""Project overlapping sky observations into one north-referenced angular grid."""

from pathlib import Path

import cv2
import numpy as np

from sight29 import HERE, G, centre, file, raw, read

P = {int(k): np.array(v) for k, v in read(HERE / "native29.json").items()}


def sec(s):
    h, m, t = map(int, s.split()[-1].split(":"))
    return t + 60 * (m - 36) + 3600 * (h - 13) - 38


T = {
    v["idx"]: sec(v["shot"])
    for v in read(HERE / "sources.json")["photos"]
    if v["idx"] in P
}


def grid(az0=-167, az1=-8, lo=1, hi=40, step=0.1):
    az, el = np.meshgrid(np.arange(az0, az1, step), np.arange(hi, lo, -step))
    a, w = np.radians([az, el])
    v = np.stack([np.sin(a) * np.cos(w), np.cos(a) * np.cos(w), np.sin(w)], -1)
    return az, el, v


az, el, rays = grid()


def smooth(t, a, b):
    v = np.clip((t - a) / (b - a), 0, 1)
    return v * v * (3 - 2 * v)


def horizon(c):
    r = np.r_[
        np.arange(18, 200, 3),
        np.arange(200, 800, 8),
        np.arange(800, 4080, 18),
        np.arange(4080, 7500, 30),
        np.arange(7500, 12000, 51),
    ]
    a = np.radians(az[0])
    d = np.stack([np.sin(a), np.cos(a)], -1)
    e, n = (c[:2] + d[:, None, :] * r[None, :, None]).transpose(2, 0, 1)
    h = np.maximum(0, G.height(e, n)) - c[2]
    return np.degrees(np.arctan((h / r[None, :]).max(axis=1)))


def source(k, horizon_mask=True):
    c = centre(P[k])
    image = cv2.imread(str(file(k)))
    uv = rays @ P[k][:, :3].T
    p = uv[..., :2] / np.maximum(1.0e-6, uv[..., 2:])
    p = np.clip(p, -5000.0, 5000.0)
    if k > 169:
        p = raw(np.clip(p, [-128, -128], [3392, 2576]))
    xy = np.float32(p - 0.5)
    arr = cv2.remap(image, xy, None, cv2.INTER_LINEAR)
    w = np.min(np.concatenate([p, np.array([3264, 2448]) - p], -1), axis=-1)
    score = smooth(w, 5, 359)
    if horizon_mask:
        score *= smooth(el - horizon(c), 0.37, 0.83)
    return arr, np.float32(score)


def opacity(img):
    b, g, r = img.astype("f").transpose(2, 0, 1)
    sat = (b - r) / (b + r + 20.0)
    # In this direction the B-R separation increases rapidly with elevation.
    sky = 0.169 + 0.332 * smooth(el, 4, 28)
    val = smooth(sat / sky, 0.876, 0.102)
    val *= smooth(g, 48, 112)
    return np.float32(val)


def extract(keys):
    Path("obs").mkdir(exist_ok=True)
    for k in keys:
        arr, wt = source(k)
        np.savez_compressed(
            f"obs/{k}.npz", alpha=np.uint8(opacity(arr) * 255), mask=np.uint8(wt * 255)
        )
