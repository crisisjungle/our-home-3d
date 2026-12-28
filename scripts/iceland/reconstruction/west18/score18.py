"""Compare films' texture energy, position and unmatched global colour under fixed survey lenses."""

import json
from pathlib import Path

import cv2
import numpy as np
from depth import backproject, depth
from geo import axes

from field18 import Ground, blur

views = json.loads(Path("views18.json").read_bytes())
w, h = 1600, 900


def sensor(view):
    e, n, z, te, tn, tz, fov, roll, cx, cy = view
    focal = h / (2 * np.tan(0.5 * np.deg2rad(fov)))
    d = np.array([te - e, tn - n, tz - z], float)
    d /= np.linalg.norm(d)
    R = axes(np.arctan2(d[0], d[1]), np.arcsin(d[2]), -roll)
    K = np.array(
        [[focal, 0.0, w * (0.5 + cx)], [0.0, focal, h * (0.5 + cy)], [0.0, 0.0, 1.0]]
    )
    return K @ np.column_stack([R, -R @ np.array([e, n, z])])


def spatial(k, g):
    P = sensor(views[k][0])
    z = depth(g, P, w, h)
    x, y, d = backproject(P, z).transpose(2, 0, 1)
    use = (x > -166) & (x < 173) & (y > 1330) & (y < 1980) & (d > 95) & (d < 422)
    use &= ((x < 55) | (y > 1452)) & ((x < 49) | (y < 1907))
    use[0:28, :] = False
    use[-28:, :] = False
    use[:, :28] = False
    use[:, -28:] = False
    return cv2.erode(use.astype("u1"), np.ones((11, 11), "u1")).astype(bool)


def image(branch, k):
    im = cv2.imread(str(Path(branch) / (k + ".jpg")), cv2.IMREAD_COLOR)
    return np.float32(im[:, :, ::-1])


def corr(a, b):
    return round(float(np.corrcoef(a, b)[0, 1]), 5)


def evalpairs(base, branches):
    g = Ground(True).points(-320, 605, 963, 2240, 1.0)[::-1].copy().astype("f")
    output = {}
    for key in [
        "bench65",
        "run65",
        "real65",
        "real7654",
        "real7717",
        "real7655",
        "real3639",
    ]:
        select = spatial(key, g)
        print(key, select.sum(), flush=True)
        records = {"cells": int(select.sum())}
        terms = {}
        for tag in ["ref", *branches]:
            for sun in ["", "Sun"] if key.endswith("65") and tag != "ref" else [""]:
                if not (Path(tag) / (key + sun + ".jpg")).exists():
                    continue
                rgb = image(tag, key + sun)
                lum = rgb[:, :, 0] * 0.299 + rgb[:, :, 1] * 0.587 + rgb[:, :, 2] * 0.114
                s = np.log(lum + 20.0)
                f = s - blur(s, 2.0)
                m = s - blur(s, 7.0)
                b = s - blur(s, 25.0)
                # Similar absolute changes at a scale of 6–25 screen pixels persist
                # across a reversal of solar azimuth, unlike raw grey levels.
                a = blur(abs(f), 7.0)
                q = blur(abs(m), 10.0)
                r = blur(abs(b), 21.0)
                vals = [v[select] for v in (a, q, r, b, f)]
                if tag == "ref":
                    terms = vals
                    target = rgb[select]
                    continue
                actual = rgb[select]
                rows = {
                    "energy_r": [corr(u, v) for u, v in zip(terms[:3], vals[:3])],
                    "luma_r": corr(terms[3], vals[3]),
                    "detail_r": corr(terms[4], vals[4]),
                    "hf_abs": round(float(np.mean(abs(vals[4]))), 5),
                    "ref_hf_abs": round(float(np.mean(abs(terms[4]))), 5),
                    "rgb_abs_mean": round(float(np.mean(abs(target - actual))), 4),
                }
                print("  ", tag + sun, list(rows.values()))
                records[tag + sun] = rows
        output[key] = records
    for key in ["controlSouth", "controlEast", "controlFalls"]:
        a = image(base, key)
        output[key] = {}
        for branch in branches:
            d = abs(a - image(branch, key))
            stats = {
                "mean": round(float(np.mean(d)), 6),
                "fraction_over_4": round(float(np.mean(d.max(2) > 4)), 6),
                "p99_max": np.percentile(d.max(2), [99, 100]).round(3).tolist(),
            }
            output[key][branch] = stats
            print(key, branch, stats)
    return output
