"""Rectify the camera crops at the southern edge of Kirkjufellsfoss.

The first three views constrain the normal discharge. Higher water in
May (#135) is checked separately. #24 is another angle at a different
exposure and discharge. Bright coverage measures visible white water
after tone mapping, not instantaneous mass flow.
"""

import argparse
import json
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from facet_check import cameras, distort, image, params
from spray_wall import undistort

P = Path("work/arc28")
cams = [32, 36, 99, 76, 135, 24, 84]
SITES = {
    32: (725, 966, 1479, 2068),
    36: (214, 2102, 1338, 3596),
    99: (55, 1937, 1534, 3937),
    76: (750, 1454, 1537, 2523),
    135: (838, 1359, 2037, 3016),
    24: (-97, 213, 2242, 3620),
    84: (1696, 1784, 2192, 2481),
}
W, H = 960, 1280


@lru_cache
def box(k):
    a, b, c, d = SITES[k]
    xy = undistort(k, np.array([[a, b], [a, d], [c, b], [c, d]], float))
    width = np.max(np.ptp(xy, 0) / [W, H]) * 1.035
    x, y = xy.mean(0) - 0.5 * width * np.array([W, H])
    return x, y, width


def pose(k):
    f = params(k)
    p = cameras()[k]
    cx, cy = p[:2, :3] @ p[2, :3]
    l, t, w = box(k)
    fy = np.linalg.norm(p[1, :3] - cy * p[2, :3])
    f[6] = float(np.degrees(2 * np.arctan(0.5 * H * w / fy)))
    f[8] = float((cx - l) / (W * w) - 0.5)
    f[9] = float((cy - t) / (H * w) - 0.5)
    return np.round(f, 9).tolist()


def prepare():
    f = P / "riverref"
    f.mkdir(exist_ok=True, parents=True)
    data = {}
    for k in cams:
        d = pose(k)
        data[f"river{k}"] = [d, d, 2]
        y, x = np.mgrid[0:H, 0:W]
        l, t, w = box(k)
        uv = np.stack([l + (x + 0.5) * w, t + (y + 0.5) * w], 2).reshape(-1, 2)
        coords = distort(k, uv).reshape(H, W, 2)
        img = cv2.remap(image(k), (coords - 0.5).astype("f"), None, cv2.INTER_LANCZOS4)
        cv2.imwrite(str(f / f"river{k}.jpg"), img, [1, 98])
    (P / "river.json").write_text(json.dumps(data, indent=1))


def white(a):
    y = np.mean(a.astype("f"), 2)
    u = a.min(-1)
    return np.clip((y - 108) / 68, 0, 1) * np.clip((u - 75) / 61, 0, 1)


def ranges(k):
    return {
        36: (193, 934, 227, 519),
        76: (198, 952, 336, 582),
        99: (207, 942, 143, 432),
        135: (251, 965, 326, 624),
        24: (386, 919, 201, 455),
    }[k]


def band(k):
    lo, hi, left, right = ranges(k)
    for y in np.linspace(lo, hi, 10):
        t = (y - lo) / (hi - lo)
        if k == 76:
            l = left + round(t * 105)
            r = right + round(t * 115)
        elif k == 99:
            l = left + round(t * 42)
            r = right + round(t * 61)
        elif k == 135:
            l = left
            r = right - round(t * 36)
        elif k == 24:
            l = left
            r = right + round(t * 91)
        else:
            l = left
            r = right + round(8 * t)
        yield round(y), l, r


def line(f, k):
    a = white(cv2.imread(str(f)))
    for i, (y, l, r) in enumerate(band(k)):
        patch = a[y - 31 : y + 31, l:r]
        w = patch.sum(0)
        x = np.arange(l, r) + 0.5
        total = max(w.sum(), 1)
        m = x @ w / total
        sigma = np.sqrt(((x - m) ** 2) @ w / total)
        bounds = np.interp(np.array([0.05, 0.95]) * total, w.cumsum(), x)
        yield [y, m, *bounds, sigma, total / len(patch), patch.mean()]


def pattern(k, f):
    a = cv2.imread(str(f))
    v = white(a)
    g = a.mean(2)
    y, x = np.mgrid[:1280, :960]
    tail = {
        36: (409, 1050, 346, 149),
        76: (658, 1090, 292, 161),
        99: (368, 1110, 321, 139),
        135: (523, 1109, 285, 132),
        24: (444, 1116, 294, 149),
    }[k]
    a, b, d, e = tail
    r = ((x - a) / d) ** 2 + ((y - b) / e) ** 2
    cuts = []
    for s in [r < 0.44, (r > 0.44) & (r < 1), (r > 1) & (r < 2.25)]:
        cuts.extend([v[s].mean() * 100.0, g[s].mean(), g[s].std()])
    return np.array(cuts)


def summary(k, tag):
    key = tag + ("-2" if k in [135, 24] else "-1")
    parent = P / ("riverref" if tag == "ref" else "river-" + key)
    files = sorted(parent.glob(f"river{k}*.jpg"))
    if not files:
        raise FileNotFoundError(parent / f"river{k}.jpg")
    H = np.stack([np.array(list(line(f, k))) for f in files])
    c = H.mean(0)
    ref = np.array(list(line(P / "riverref" / f"river{k}.jpg", k)))
    a = np.abs(c[:, 1:4] - ref[:, 1:4])
    b = c[:, 5] / np.maximum(1, ref[:, 5])
    m = np.mean([pattern(k, f) for f in files], axis=0)
    return np.r_[
        np.mean(a[:, 0]),
        np.mean(a[:, 1:]),
        b[:5].mean() * 100,
        b[5:].mean() * 100,
        np.abs(b - 1).mean() * 100,
        H[:, :, 1].std(0).mean(),
        m,
    ]


def report(versions):
    fields = [
        "axisPx",
        "edgesPx",
        "topWhiteRatioPct",
        "bottomWhiteRatioPct",
        "whiteErrorPct",
        "stdPx",
        "impactWhitePct",
        "impactY",
        "impactStd",
        "rimWhitePct",
        "rimY",
        "rimStd",
        "outsideWhitePct",
        "outsideY",
        "outsideStd",
    ]
    results = {}
    for k in [36, 76, 99, 135, 24]:
        results[k] = {}
        for tag in ["ref"] + versions:
            vals = summary(k, tag)
            results[k][tag] = dict(zip(fields, np.round(vals, 3).tolist()))
            print(k, tag, "axis, edges and white mass (pct)", vals[:5].round(1))
    (P / "water-check.json").write_text(json.dumps(results, indent=1) + "\n")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("versions", nargs="*")
    cli.add_argument("--prepare", action="store_true")
    args = cli.parse_args()
    if args.prepare or not args.versions:
        prepare()
    if args.versions:
        report(args.versions)
