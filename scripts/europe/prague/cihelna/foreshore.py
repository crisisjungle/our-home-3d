"""Foreshore below the park on TaK cihelna-07.

The water plane here is y=40 mm in the scene datum. Intersect the rays
of the wet/dry edge in a 1016 x 465 inspection window (crop in original
pixels: 1020,934 - 2400,1566). Measure the foot and apparent extent of
twenty clearly resolved fragments, projecting to an approximate slope
between the irregular waterline and the toe beneath the granite stairs.
The final column estimates rotation, in turns. This is a single view,
so thickness and hidden facets are reconstructions.
"""

import numpy as np, json
from pathlib import Path
import sys

path = Path(sys.argv[1])
steps = json.loads((path / "riverSteps.json").read_text())
view = steps["views"]["07"]


def unit(q):
    return q / np.linalg.norm(q)


up = np.array(view["up"])
eye = np.array(view["eye"])
front = unit(np.array(view["target"]) - eye)
across = np.cross(front, up)
F = view["h"] * 0.5 / np.tan(np.deg2rad(view["fov"]) * 0.5)


def ray(u, v):
    uv = np.array([1020.0, 934.0]) + np.array([u, v]) * 1380 / 1016
    return front * F + across * (uv[0] - 1200) + up * (814 - uv[1])


def surf(d, h):
    p = eye + d * ((h - eye[1]) / d[1])
    dx, dz = p[[0, 2]] - steps["origin"]
    return np.hypot(dx, dz), np.arctan2(dz, dx)


dry = np.array(
    [
        [9, 165],
        [54, 173],
        [105, 188],
        [177, 211],
        [227, 233],
        [283, 268],
        [317, 292],
        [377, 310],
        [412, 309],
        [474, 332],
        [524, 354],
        [617, 370],
        [717, 409],
        [850, 436],
        [951, 462],
    ]
)
wet = [surf(ray(*m), 0.04) for m in dry]


def coast(t):
    return np.interp(t, np.array(wet)[::-1, 1], np.array(wet)[::-1, 0])


def ground(r, t):
    return 0.04 + (0.485 - 0.04) * (coast(t) - r) / (coast(t) - 28.615)


rocks = [
    [17, 134, 29, 21, 0.14],
    [28, 117, 29, 26, 0.17],
    [34, 96, 28, 16, 0.18],
    [63, 163, 37, 23, 0.12],
    [74, 181, 26, 17, 0.10],
    [159, 193, 36, 23, 0.18],
    [217, 214, 34, 26, 0.26],
    [270, 239, 34, 28, 0.1],
    [237, 232, 28, 16, 0.08],
    [249, 260, 46, 29, 0.15],
    [296, 254, 48, 49, 0.35],
    [306, 289, 59, 40, 0.19],
    [311, 221, 52, 38, 0.17],
    [364, 215, 54, 48, 0.29],
    [384, 291, 62, 41, 0.19],
    [581, 219, 53, 42, 0.25],
    [781, 264, 71, 62, 0.19],
    [811, 342, 94, 74, 0.15],
    [726, 384, 47, 31, 0.23],
    [698, 327, 46, 28, 0.3],
]


def rock(m):
    u, v, w, h, t = m
    d = ray(u, v - 2)
    y = 0.235
    for _ in range(30):
        r, a = surf(d, y)
        y = 0.68 * y + 0.32 * ground(r, a)
    k = (y - eye[1]) / d[1] * 1380 / 1016
    return np.round([r, a, y, w * k, h * k, t], 4).tolist()


if __name__ == "__main__":
    out = dict(water=np.round(wet, 5).tolist(), blocks=[rock(m) for m in rocks])
    (path / "foreshore.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(len(wet), "waterline controls", len(rocks), "loose stones")
