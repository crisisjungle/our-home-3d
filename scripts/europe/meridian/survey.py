"""Calibrate the two opposing views of the first nave bay.

Origin for horizontal coordinates is the meeting of the Leo and Gemini
corners. X points east, D north. Z in the camera pose points south.
The independent Brera control measurements are in measurements.json.
"""

import sys, json
from pathlib import Path
from math import sin, cos, atan2, degrees, tan
import numpy as np
from scipy.optimize import least_squares

here = Path(__file__).resolve().parent
web = here.parents[2] / "web/europe/inside/meridian"
survey = json.loads((web / "measurements.json").read_text())
sys.path.insert(0, str(here.parent / "aisles"))
from meridiana import CAM, projection, at

KAM = [
    0.81648825,
    1.42407099,
    0.52926802,
    3.23761925,
    0.52504991,
    0.01314511,
    1310.99371,
    637.94303,
    856.888608,
]
# Kamaras east and west tablets relative to Gemini ground
ctls = [
    ((0.184, 0.26509), (149.6, 1592.7)),
    ((0.0124, 0.26509), (0, 1579)),
    ((-0.184, 4.83), (516.17, 497.3)),
    ((-0.0104, 4.83), (559.1, 498)),
    ((-0.184, 4.565), (504.67, 516.83)),
    ((-0.0104, 4.565), (549.6, 517.3)),
    ((0.184, 4.83), (605.83, 498.67)),
    ((0.0104, 4.83), (561.7, 498.2)),
    ((0.184, 5.095), (613.5, 481.33)),
    ((0.0104, 5.095), (570.66, 480.8)),
]
edges = [
    (1576, None, None, 123, 160),
    (1500, None, None, 155, 191),
    (1320, None, 17, 234, 266),
    (1150, 93, 121, 309, 336),
    (1000, None, None, 375, 398),
    (875, 272, 292, 431, 451),
    (743, 355, 373, 489, 505),
    (622, 436, 449, 543, None),
    (526, 497, 508, 585, 596),
    (480, 527, 536, 605, 614),
    (418, 566, 574, 632, 640),
    (365, 599, 607, 655, 661),
]


def deviation(c):
    p = projection(c)
    return np.array([at(p, *u) - v for u, v in ctls])


def lines(c):
    q = np.linalg.inv(projection(c))
    return np.array(
        [
            ((x * q[0, 0] + q[0, 1] * y + q[0, 2]) - a * (q[2, 0] * x + q[2, 1] * y + q[2, 2]))
            / (q[0, 0] - a * q[2, 0])
            for y, *row in edges
            for x, a in zip(row, [-0.191, -0.148, 0.148, 0.191])
            if x
        ]
    )


def obj(c):
    x, y, z, yaw, pitch, roll, f, cx, cy = c
    return np.r_[
        (y - 1.5) / 0.31,
        (f - 1184) / 124,
        (cx - 640) / 28,
        (cy - 853.5) / 28,
        roll / 0.053,
        deviation(c).ravel() / 2.0,
        lines(c) / 1.1,
    ]


def fit():
    c = [1.02, 1.61, 1.3, 3.25, 0.744, 0.06, 1196, 640, 853]
    return least_squares(obj, c, loss="huber", f_scale=1.4).x


def profile(d):
    stations = np.array(survey["stations"])
    slope = tan(np.deg2rad(survey["bearingArcsec"] / 3600))
    return (
        slope * d - 0.001 * np.interp(d, stations[:, 0], stations[:, 1]),
        0.001 * np.interp(d, stations[:, 0], stations[:, 2]),
    )


def camera(c, w, h):
    x, y, z, yaw, pitch, roll, f, cx, cy = c[:9]
    X, Z = survey["origin"]
    d = survey["markers"][1][0]
    dx, dy = profile(d)
    eye = [X + x + dx, y + dy, Z - d + z]
    target = [eye[0] + sin(yaw) * y / tan(pitch), dy, eye[2] + cos(yaw) * y / tan(pitch)]
    return {
        "camera": {"eye": np.round(eye, 7).tolist(), "target": np.round(target, 7).tolist()},
        "roll": -roll,
        "shift": round(1 - 2 * cy / h, 8),
        "hShift": round(1 - 2 * cx / w, 8),
        "fov": round(degrees(2 * atan2(h / 2, f)), 7),
    }


if __name__ == "__main__":
    c = fit()
    er = np.sqrt(np.mean(np.sum(deviation(c) ** 2, axis=1)))
    line = np.sqrt(np.mean(lines(c) ** 2))
    print(
        "Kamaras 1280 x 1707, RMS per point",
        round(er, 4),
        "px,",
        len(lines(c)),
        "edges, horizontal RMS",
        round(line, 4),
    )
    print("Kamaras", camera(KAM, 1280, 1707))
    print("Alaexis", camera(CAM, 818, 818 * 4 / 3))
    assert er < 1.51 and line < 0.71
    assert np.max(np.abs(c - KAM)) < 0.001
