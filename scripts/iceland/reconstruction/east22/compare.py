"""Brightness ratios and local texture structure on independent sensor crops."""

from pathlib import Path

import cv2
import numpy as np
from depth import backproject, centre, depth
from PIL import Image

from chart import masks, meta, normals, raster22, settings


def samples(k):
    p = settings[k]
    M = np.diag([0.8, 0.8, 1.0]) @ np.array(p["P"])
    d = depth(raster22(), M, 1280, 720)
    X = backproject(M, d)
    edge = cv2.erode((d < 8500).astype("u1"), np.ones((26, 26), "u1")) > 0
    edge &= (
        cv2.dilate(d, np.ones((3, 3), "u1")) - cv2.erode(d, np.ones((3, 3), "u1"))
    ) < np.maximum(9.0, 0.009 * d)
    e, n, h = X.transpose(2, 0, 1)
    # Exclude pixels lying beyond the original calibrated viewport, plus a
    # support radius for the 21px blur used by the band-pass comparison.
    r = settings[k]["region"]
    sensor_height = meta[k]["size"][1]
    if sensor_height < r[1] + r[3]:
        edge[max(0, int((sensor_height - r[1]) * 720 / r[3]) - 54) :] = False
    edge &= (e > 277) & (e < 390) & (n >= 1148) & (n < 1296) & (h > 265) & (h < 363)
    y, x = np.where(edge[::2, ::2])
    x *= 2
    y *= 2
    v = X[y, x, :]
    normal = normals(*v.T[:2])
    eye = centre(M)
    direction = eye - v
    fr = (np.sum(direction * normal, axis=1) / np.linalg.norm(direction, axis=1)) > 0.11
    i, j, pts, normal = y[fr], x[fr], v[fr], normal[fr]
    e, n, h = pts.T
    a, _b, _up = normal.T
    r, t = masks(pts, normal)
    ok = (e > 305) & (e < 375) & (n > 1177) & (n < 1266) & (a > 0.4)
    areas = {
        "rock": r,
        "turf": t,
        "top": ok & (h > 319) & (h < 330),
        "seam": ok & (h > 302) & (h < 311),
        "toe": ok & (h > 287) & (h < 296),
        "shade": ok & (h > 285) & (h < 325) & (n < 1212),
        "slope": ok & (h > 270) & (h < 352),
    }
    return i, j, pts, areas


def read_img(p):
    raw = np.asarray(
        Image.open(p).resize((1280, 720), Image.Resampling.LANCZOS), np.float32
    )
    return raw @ np.array([0.2126, 0.7152, 0.0722], "f")


def compare(k, roots):
    i, j, _pts, a = samples(k)
    sums = {}
    for root in roots:
        y = read_img(Path(root) / (k + ".jpg"))
        z = y[i, j]
        light = np.log(y + 18)
        f = cv2.GaussianBlur(light, (0, 0), 3.5)
        delta = 100 * (f - cv2.GaussianBlur(light, (0, 0), 18))
        med = lambda p, q: float(np.median(p[q])) if np.any(q) else 0.0
        z0 = delta[i, j]
        bright = {key: med(z, value) for key, value in a.items()}
        contrast = {key: med(np.abs(z0), value) for key, value in a.items()}
        sums[root] = {
            "y": bright,
            "band": contrast,
            "ratio": bright["rock"] / max(bright["turf"], 1.0),
        }
    mask = a["slope"]
    ref = read_img(Path("photo") / (k + ".jpg"))
    cy = settings[k]["region"][3]
    source_pixels = max(1.0, 720 / cy * 0.69)

    def details(z):
        v = np.log(z + 18)
        return (
            cv2.GaussianBlur(v, (0, 0), max(3.0, source_pixels))
            - cv2.GaussianBlur(v, (0, 0), 21)
        )[i, j]

    lag = details(ref)
    values = []
    for root in roots:
        y = read_img(Path(root) / (k + ".jpg"))
        b = details(y)
        s = {
            key: round(float(np.corrcoef(lag[value], b[value])[0, 1]), 4)
            if value.sum() > 50
            else None
            for key, value in a.items()
        }
        sums[root]["corr"] = s
        values.append(y[i, j])
    gs = []
    if "nogs" in roots and "base" in roots:
        d = np.abs(values[roots.index("base")] - values[roots.index("nogs")])
        gs = [float(np.mean(d[q])) for q in [a["rock"], a["turf"], mask]]
    return {
        "count": {key: int(m.sum()) for key, m in a.items()},
        "regions": sums,
        "gs": gs,
    }


def report(out, roots):
    print(
        "        key   rock/turf px  ratio     rock     turf   slope corr   seam ctr    toe ctr"
    )
    for k, p in out.items():
        r = p["regions"]
        sc = p["count"]
        rgb = lambda area, f, r=r: ",".join(f"{r[key][f][area]:3.0f}" for key in roots)
        print(
            f"{k:>11}",
            str(sc["rock"]) + "/" + str(sc["turf"]),
            ",".join("{:.2f}".format(r[key]["ratio"]) for key in roots),
            rgb("rock", "y"),
            rgb("turf", "y"),
            ",".join("%+.2f" % (r[key]["corr"]["slope"] or 0) for key in roots[1:]),
            rgb("seam", "band"),
            rgb("toe", "band"),
        )
    print("across eligible images")
    for group in ("rock", "turf", "top", "seam", "toe", "shade", "slope"):
        vals = []
        for k, p in out.items():
            if p["count"][group] < 150:
                continue
            vals.append([p["regions"][root]["corr"][group] for root in roots[1:]])
        print(group, len(vals), np.round(np.median(vals, 0), 3))
    print(
        "GS on-off MAE", np.nanmedian([p["gs"] for p in out.values()], axis=0).round(2)
    )
