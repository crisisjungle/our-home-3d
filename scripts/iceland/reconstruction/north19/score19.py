"""Compare films' texture energy, position and unmatched global colour under fixed survey lenses."""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from depth import backproject
from geo import axes

from field19 import Ground, blur, depth

views = json.loads(Path("views19.json").read_bytes())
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


def compare(folders):
    land = Ground(True).points(-873, 976, 1240, 2920, 1.0)[::-1].copy().astype("f")
    out = {}
    for key, view in views.items():
        if key.startswith("control"):
            orig = cv2.imread(f"base/{key}.jpg").astype("f")
            out[key] = {}
            for name in folders:
                V = cv2.imread(f"{name}/{key}.jpg").astype("f")
                delta = np.abs(V - orig)
                out[key][name] = {
                    "mean": round(float(delta.mean()), 6),
                    "fraction_over_4": round(float((delta.max(2) > 4).mean()), 6),
                }
            print(key, out[key])
            continue
        if not (Path("ref") / (key + ".jpg")).exists() or key.startswith(
            ("edge", "spur")
        ):
            continue
        P = sensor(view[0])
        Z = depth(land, P, w, h)
        E, N, H = backproject(P, Z).transpose(2, 0, 1)
        use = (E > -461) & (E < 561) & (N > 1908) & (N < 2680) & (Z < 9500)
        use[:22, :] = False
        use[-22:, :] = False
        use[:, :22] = False
        use[:, -22:] = False
        use = cv2.erode(np.uint8(use), np.ones((13, 13), "u1")) > 0
        zones = {
            "spur": use & (H > 38.0) & (H < 194.0) & (E > 3) & (E < 456),
            "plain": use & (H > 3.5) & (H < 42.0),
            "side": use & (H > 26) & (H < 209) & (E < 42),
        }
        store = {k: {} for k in zones}

        def channels(tag, key=key):
            rgb = cv2.imread(f"{tag}/{key}.jpg")[:, :, ::-1].astype("f")
            r, g, b = rgb.transpose(2, 0, 1)
            y = np.log(0.3 * r + 0.59 * g + 0.11 * b + 20.0)
            fine = y - blur(y, 2.0)
            wide = y - blur(y, 22.0)
            medium = blur(y, 2.0) - blur(y, 9.0)
            leaf = blur((g - r) / (g + r + 23.0), 3.0)
            texture = blur(abs(medium), 6.0)
            return rgb, fine, medium, wide, leaf, texture

        def corr(a, b, m):
            if np.std(a[m]) < 0.00001:
                return 0.0
            return round(float(np.corrcoef(a[m], b[m])[0, 1]), 4)

        ref = channels("ref")
        for name in ["base", *folders]:
            game = channels(name)
            for z, m in zones.items():
                if m.sum() < 1100:
                    continue
                stats = [corr(a, b, m) for a, b in zip(ref[1:], game[1:])]
                d = {
                    "n": int(m.sum()),
                    **dict(zip(["fine", "medium", "wide", "green", "texture"], stats)),
                    "mean_rgb": np.mean(game[0][m], 0).round(1).tolist(),
                    "mean_ref": np.mean(ref[0][m], 0).round(1).tolist(),
                }
                store[z][name] = d
                if z == "spur" or z == "side" and key.startswith("air"):
                    print(key, z, name, *stats, flush=True)
        out[key] = store
    return out


if __name__ == "__main__":
    result = compare(sys.argv[1:])
    Path("score-" + sys.argv[-1] + ".json").write_text(json.dumps(result, indent=2))
