"""Depth gate low and middle summer flanks before comparing world-space daylight."""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from depth import backproject, depth
from measure import G, H, W, surfaces
from score import groups

np.set_printoptions(precision=2, suppress=True)
runs = [
    "south98",
    "south82",
    "south99",
    "south100",
    "south101",
    "south81",
    "fallA",
    "fallK",
    "fallD",
    "Bei",
    "Vac",
    "pub6",
]
controls = json.loads(Path("fieldposes.json").read_bytes())
runs += ["close141", "summer108"]


def region(p):
    M = np.array(p["P"])
    d = None
    for template in surfaces():
        d = depth(template, M, W, H, d)
    world = np.float32(backproject(M, d))
    h, w = d.shape
    v, u = np.mgrid[:h, :w]
    x, y, z = world.transpose(2, 0, 1)
    good = (
        (x > -191)
        & (x < 663)
        & (y > 91)
        & (y < 1693)
        & (z > 4)
        & (z < 468)
        & (d > 65)
        & (d < 4100)
    )
    discontinuity = cv2.dilate(d, np.ones((9, 9), "u1")) - cv2.erode(
        d, np.ones((9, 9), "u1")
    )
    good &= (discontinuity < 92) & (u > 20) & (u < w - 20) & (v > 20) & (v < h - 20)
    good &= (z > 44) | ((x > 41) & (x < 421) & (y > 126) & (y < 939))
    good = cv2.erode(good.astype("u1"), np.ones((5, 5), "u1")) > 0
    return good, world


def colours(img):
    b, g, r = img.astype("f").transpose(2, 0, 1)
    y = r * 0.2126 + g * 0.7152 + b * 0.0722
    return np.stack([y, g - r, b - r, b - g], -1)


def samples(k, tag, extra=(), stride=2):
    good, world = region(controls[k])
    rr = np.arange(W)[None, :]
    cc = np.arange(H)[:, None]
    good &= ((rr + cc * 2) % stride == 0) & (cc % stride == 0)
    if k in ("south99", "south100", "fallK", "fallA", "fallD", "summer108"):
        good &= (rr > 0.235 * W) | (cc < H * 0.245)
    if k in ("fallK", "fallA", "fallD", "summer108"):
        good &= (world[:, :, 2] > 33) | (world[:, :, 1] > 623)
    images = [cv2.imread(str(Path(f, k + ".jpg"))) for f in ("reference", tag, *extra)]
    for im in images:
        if im is None:
            raise FileNotFoundError(k)
        good &= im.max(axis=-1) > 9
    xyz = world[good]
    e, n, h = xyz.T
    step = 3.0
    normal = np.stack(
        [
            G.height(e - step, n) - G.height(e + step, n),
            G.height(e, n - step) - G.height(e, n + step),
            np.full_like(h, 2.0 * step),
        ],
        -1,
    )
    normal /= np.linalg.norm(normal, axis=1, keepdims=True)
    vals = np.stack([colours(im)[good] for im in images], axis=1)
    return xyz, normal, vals


def masks(xyz, norm):
    e, n, h = xyz.T
    east, _north, up = norm.T
    active = (n < 1383) & (e < 495) & (e > -46)
    low = active & (h < 148)
    mid = active & (h > 148) & (h < 294)
    bottom = (e > 57) & (e < 409) & (h > 4) & (h < 43) & (n < 869)
    return {
        "farTurf": bottom & (n > 406),
        "nearTurf": bottom & (n <= 406),
        "apron": low & (h > 35) & (h < 75),
        "base": low & (h > 75) & (h < 114),
        "break": low & (h > 114),
        "lip": mid & (h < 186),
        "lowerMoss": mid & (h >= 186) & (h < 241) & (up > 0.65),
        "upperMoss": mid & (h >= 241) & (up > 0.65),
        "lowerRock": mid & (h >= 186) & (h < 241) & (up <= 0.65),
        "upperRock": mid & (h >= 241) & (up <= 0.65),
        "peak": active & (h > 300) & (h < 391),
        "crown": active & (h >= 391),
        "eastFoot": low & (h > 45) & (east > 0.23),
        "westFoot": low & (h > 45) & (east < -0.23),
        "frontFoot": low & (h > 45) & (np.abs(east) < 0.23),
        "eastFace": mid & (east > 0.23),
        "westFace": mid & (east < -0.23),
        "frontFace": mid & (np.abs(east) < 0.23),
        "full": active & (h > 48) & (h < 300),
    }


def vector(v):
    a = v[:, :, 0]
    lo, hi = np.percentile(a, [10, 90], axis=0)
    avg = v.mean(0)
    return np.column_stack([avg[:, :3], lo, hi, hi - lo, np.std(a, axis=0)]).T


def summary(bundle, keys):
    allrows = {
        zone: [
            entry[zone] for k, entry in bundle.items() if k in keys and zone in entry
        ]
        for zone in {z for b in bundle.values() for z in b}
    }

    def pretty(y):
        return "/".join(str(int(np.round(t))) for t in y)

    for key in (
        "farTurf",
        "nearTurf",
        "apron",
        "base",
        "break",
        "lip",
        "lowerMoss",
        "upperMoss",
        "lowerRock",
        "upperRock",
        "peak",
        "crown",
        "eastFoot",
        "frontFoot",
        "westFoot",
        "eastFace",
        "frontFace",
        "westFace",
        "full",
    ):
        rows = allrows.get(key, [])
        if not rows:
            continue
        metric = np.median(np.stack(rows), axis=0)
        print(key, len(rows), *[pretty(r) for r in metric])


def run(tag, extra=()):
    data = {}
    for k in runs:
        if not all(Path(q, k + ".jpg").is_file() for q in (tag, *extra)):
            continue
        xyz, norm, vals = samples(k, tag, extra)
        fields = masks(xyz, norm)
        data[k] = {
            z: vector(vals[m]).tolist() for z, m in fields.items() if m.sum() >= 127
        }
    Path(extra[-1] if extra else tag, "terrain.json").write_text(
        json.dumps(data, indent=1)
    )
    return data


if __name__ == "__main__":
    d = run(sys.argv[1], sys.argv[2:])
    print("Y G-R B-R P10 P90 spread SD")
    for g in ("south", "falls", "high"):
        print(g)
        summary(d, groups[g])
    for key in runs:
        print(key)
        summary(d, [key])
