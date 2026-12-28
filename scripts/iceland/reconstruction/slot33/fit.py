"""Triangulate the apparent drop in a short side channel from two views.

Pixels use the calibrated 1152 by 648 windows, origin top left. These are
manual observations of a changing water line, not static terrain tracks.
"""
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

VIEWS = json.loads(Path(__file__).with_name("views.json").read_text())
CAMERAS = ["westG", "west83", "west84", "west106", "west68"]
OBSERVED = {
    "head": [(294, 102), (335, 116), (472, 135), (430, 137), (411, 126)],
    "toe": [(270, 151), (330, 162), (466, 184), (414, 183), (395, 190)],
}
# sideSlot centre line, before bank offset, stage and waves, rounded to 1 cm.
MODEL = {"head": [55.24, -.11, 8.54], "toe": [56.05, -.27, 7.76]}


def project(name, point):
    cam = VIEWS[name][0]
    eye = np.array(cam[:3])
    forward = np.array(cam[3:6]) - eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 0, 1])
    right /= np.linalg.norm(right)
    up = np.cross(right, forward)
    roll, dx, dy = (cam[7:] + [0, 0, 0])[:3]
    c, s = np.cos(roll), np.sin(roll)
    right, up = c*right+s*up, -s*right+c*up
    v = point - eye
    focal = 324 / np.tan(.5*np.deg2rad(cam[6]))
    return np.array([1152*(.5+dx), 648*(.5+dy)]) + np.array([v@right, -v@up])*focal/(v@forward)


def solve(key):
    def residual(point):
        return np.vstack([project(name, point) for name in CAMERAS]) - OBSERVED[key]

    def fit(n):
        return least_squares(lambda p: residual(p)[:n].ravel(), [55., -.1, 8.],
                             loss="soft_l1", f_scale=6.).x

    def report(point):
        return {"enh": np.round(point, 3).tolist(),
                "error_px": np.linalg.norm(residual(point), axis=1).round(2).tolist()}

    return {"two_views": report(fit(2)), "with_west84": report(fit(3)), "centre": report(MODEL[key])}


if __name__ == "__main__":
    print(json.dumps({"cameras": CAMERAS, **{key: solve(key) for key in OBSERVED}}, indent=1))
