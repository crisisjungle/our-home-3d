"""Two street views from White Swan's Cihelná 103/3 site.

Only line measurements are retained. Vertical lines in the two published
photographs have been corrected, so allow a shifted principal point. Scale
and spacing of the upper register come from the measured street elevation.
sw31 is 1600 x 1068. sw37 is 1920 x 1280. The second set of marks uses the
upper left of a 947 px crop at x = 651 displayed at 722 px width.
"""

from scipy.optimize import least_squares
import numpy as np
import sys
from pathlib import Path
import json

# Stacked windows, top centre and bottom centre of each opening.
station = (
    np.array([3.337, 5.246, 7.055, 8.999, 10.863, 12.773, 14.688, 16.564, 18.493, 21.359, 23.979, 27.496])
    + 0.137
)
# Jamb left/right, top, sill. Do not use the drainpipe as a window.
older = [
    [0, 210, 314, 269, 624],
    [1, 386, 461, 287, 603],
    [2, 512, 574, 325, 588],
    [4, 686, 726, 364, 573],
    [5, 747, 775, 381, 569],
    [6, 794, 818, 393, 564],
    [7, 836, 856, 406, 558],
    [8, 871, 887, 410, 555],
    [9, 920, 934, 424, 550],
    [10, 951, 962, 431, 546],
    [11, 988, 998, 441, 543],
]
# The doorway is set back less than the casements.
door = [3, 602, 664, 462, 880]
second = [
    [4, 411, 478, 156, 455],
    [5, 515, 544, 260, 468],
    [6, 564, 582, 310, 475],
    [7, 595, 607, 353, 478],
    [8, 614, 622, 371, 482],
]


def project(p, u, y, d=0.0):
    a, h, b, f, yaw, v, offset = p
    t = np.deg2rad(yaw)
    depth = np.sin(t) * (u - a) + np.cos(t) * (b - d)
    lat = np.cos(t) * (u - a) - np.sin(t) * (b - d)
    return np.stack(np.broadcast_arrays(offset + f * lat / depth, v - f * (y - h) / depth), axis=-1)


def plane(p, x, y, d=0):
    a, h, b, f, yaw, v, offset = p
    t = np.deg2rad(yaw)
    m = (x - offset) / f
    u = a + (np.sin(t) + np.cos(t) * m) / (np.cos(t) - m * np.sin(t)) * (b - d)
    return np.stack([u, h + (v - y) * (np.sin(t) * (u - a) + np.cos(t) * (b - d)) / f], axis=-1)


def fit():
    x0 = np.r_[
        [-1.58, 8.21, 3.15, 1287, 67, 511, 800],
        [8.155, 8.11, 1.774, 948, 61, 625, 960],
        station,
        [8.311, 10.188, 0.982, 6.644, 9.344, 1.091],
    ]
    sig = np.r_[
        [2.45, 0.248, 2.09, 589, 19, 135, 33],
        [1.18, 0.227, 1.16, 493, 22, 127, 55],
        np.full(len(station), 0.156),
        [0.182, 0.178, 0.083, 0.121, 0.153, 0.109],
    ]

    def r(x, check=False):
        A = x[:7]
        B = x[7:14]
        bounds = x[14:-6]
        h, t, w, lo, hi, width = x[-6:]
        residual = []

        def marks(p, data, top, bottom, W, d=0):
            for row in data:
                i, a, b, y, z = row
                v = bounds[i]
                left, right = project(p, np.array([v - W * 0.5, v + W * 0.5]), top, d)[:, 0]
                ty, by = project(p, v, np.array([top, bottom]), d)[:, 1]
                if p is B:
                    left, right, ty, by = (
                        (left - 651) * 722 / 947,
                        (right - 651) * 722 / 947,
                        ty * 722 / 947,
                        by * 722 / 947,
                    )
                wt = 1 if p is A else 1.25
                residual.extend(
                    np.array([a - left, b - right, y - ty] + ([] if z is None else [z - by])) * wt
                )

        marks(A, older, t, h, w)
        marks(B, second, t, h, w)
        marks(A, [door], hi, lo, width, 0.047)
        marks(B, [[3, 65, 342, 147, None]], hi, lo, width, 0.047)
        if check:
            return np.array(residual)
        return np.r_[residual, (x - x0) * 4.0 / sig]

    p = least_squares(r, x0, loss="soft_l1", f_scale=3.7, max_nfev=1000)
    return p.x, r(p.x, True)


def fixture(x):
    # Keep this check separate from the calibration windows. Intersect
    # the two rays at the bracket, luminous centre and finial, then check
    # the model's shared axis in both photographs (native resolutions).
    A, B = x[:7], x[7:14]
    for point, pixel, model in [
        ("backplate", [787, 516, 1379, 555], [13.968, 8.944, 0.0]),
        ("light", [858, 458, 1484, 464], [13.968, 9.45, 0.597]),
        ("finial", [858, 380, 1484, 358], [13.968, 8.993 + 0.883 * 1.286, 0.597]),
    ]:

        def error(p):
            return np.r_[project(A, *p), project(B, *p)] - pixel

        p = least_squares(error, model)
        print(
            point, p.x.round(4), "model px", np.linalg.norm(error(model).reshape(-1, 2), axis=1).round(2)
        )


if __name__ == "__main__":
    x, r = fit()
    q = x.round(4).tolist()
    geometry = {
        "row": q[14:-6],
        "sill": q[-6],
        "lintel": q[-5],
        "width": q[-4],
        "door": dict(sill=q[-3], lintel=q[-2], width=q[-1]),
    }
    print("Weighted fit", len(r), np.round(np.percentile(np.abs(r), [50, 90, 100]), 3))
    # Upper window sills were not included in either photograph's fit.
    # Compare on the output camera. The openings nearest the photograph's
    # edge have the largest error and remain in the check.
    upper = np.array(
        [
            [4, 706, 92],
            [5, 763, 126],
            [6, 807, 161],
            [7, 845, 195],
            [8, 881, 213],
            [9, 929, 247],
            [10, 958, 272],
            [11, 993, 296],
        ]
    )
    pred = project(x[:7], x[14 + upper[:, 0]], 12.118)
    print(
        "Upper sill check", np.percentile(np.linalg.norm(upper[:, 1:] - pred, axis=1), [50, 100]).round(2)
    )
    fixture(x)
    print("Cameras", q[:7], q[7:14])
    Path(sys.argv[1]).write_text(json.dumps(geometry, separators=(",", ":")) + "\n")
