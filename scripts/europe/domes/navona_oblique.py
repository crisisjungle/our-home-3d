"""A constrained, off-axis study of Grandmont's d3_2 without moving either tower.

Coordinates in local metres and at 1200x800 from the 3888x2592 photo.
Training uses 15 sights spread across the church and foreground plus 24
points on the roof section. The remaining 23 marks do not enter the solve,
but were inspected when choosing alternatives, so these are reproduction
residuals, not an independent measure of accuracy. Keep the historical
landmark coordinates identical when testing both poses, in particular
the two clock centres on the original wall plane behind the new rims.
"""

import json

import numpy as np
from agone_roof import after, dome, tracks
from bernardo import pinhole
from intarsia import camera_axes
from navona_tower_checks import VIEWS
from scipy.optimize import least_squares

# Balls, clock centres, lantern, pediment, portal, arms, obelisk,
# column heads, tower windows, two apertures under the pediment,
# crosses, statue, plinths, side doors and the drum window.
data = np.array(
    [
        [1.63, 49.391, -17.46, 308, 177],
        [1.63, 49.391, 17.46, 829, 161],
        [-2.907, 21.15, -17.46, 224, 543],
        [-2.907, 21.15, 17.46, 879, 539],
        [16.02, 65, 0, 586, 134],
        [-1.209, 22.992, 0, 545, 543],
        [-1.209, 19.456, -6.365, 425, 593],
        [-1.209, 19.456, 6.365, 660, 592],
        [-0.123, 9.137, 0, 542, 744],
        [-0.672, 12.47, 0, 541, 690],
        [-28.5, 28.55, 17.4, 916, 74],
        [-28.5, 12.02, 17.4, 986, 482],
        [-3.162, 14.8, -12.93, 297, 653],
        [-3.162, 14.8, 12.93, 793, 652],
        [-2.93, 15.28, -17.46, 207, 641],
        [-2.93, 15.28, 17.46, 895, 640],
        [-1.085, 19.75, -1.354, 520, 591],
        [-1.085, 19.75, 1.354, 571, 591],
        [16.02, 67.267, 0, 586, 118],
        [1.63, 51.397, -17.46, 312, 158],
        [1.63, 51.397, 17.46, 825, 138],
        [-2.483, 26.76, 12.948, 781, 439],
        [-2.403, 24.299, -13.017, 308, 493],
        [0.322, 6.5233, -8.327, 364, 784],
        [0.322, 6.5233, 8.327, 713, 785],
        [-2.407, 23.02, -13.017, 302, 514],
        [-2.407, 23.02, 13.017, 786, 505],
    ],
    float,
)

_, _, camera = VIEWS["d3_2"]
x, y, z, u, v, t, f = camera
q0 = np.r_[
    x,
    y,
    z,
    np.arctan2(t - z, u - x),
    np.arctan2(v - y, np.hypot(u - x, t - z)),
    400 / np.tan(np.deg2rad(f / 2)),
    0.0,
    0.0,
    0.0,
]
points = data.copy()
points = np.vstack(
    [
        points,
        [
            [5, 27.08, 0, 561, 473],
            [5, 33.46, 0, 562, 393],
            [5, 36.72, 0, 565, 354],
            [5, 27.08, -1.81, 533, 473],
            [5, 27.08, 1.81, 591, 473],
            [5, 33.46, -1.81, 537, 393],
            [5, 33.46, 1.81, 589, 393],
            [1, 22.5, 8, 703, 534],
            [0.02, 15.9, 0, 543, 651],
            [16.02 - 3.1, 52.39, 0, 584, 229],
            [5.35, 39.85, 0, 565, 322],
        ],
    ]
)
training = np.r_[list(range(12)), 27, 28, 35]
tests = [i for i in range(len(points)) if i not in training]


def proj(q, xyz):
    return pinhole(q, xyz, 1200, 800) + q[7:9]


def res(q):
    return proj(q, points) - points[:, 3:]


def hood(q):
    # Same tangential surface and photographed limits as agone_roof.py,
    # retaining principal point shift and camera roll in the projection.
    r, h, g = dome(np.linspace(0, 1, 132), *after)
    theta = np.arctan2(q[2], q[0] - 16.02)
    co = (r + g * (q[1] - h)) / np.hypot(q[2], q[0] - 16.02)
    valid = co <= 1
    span = np.arccos(co[valid])
    errors = []
    for side in (1, -1):
        phi = theta + side * span
        xyz = np.c_[16.02 + r[valid] * np.cos(phi), h[valid], r[valid] * np.sin(phi)]
        trace = proj(q, xyz)[::-1]
        for y, left, right in tracks["d3_2"]:
            errors.append(np.interp(y, trace[:, 1], trace[:, 0]) - (left if side == 1 else right))
    return np.asarray(errors)


def fit():
    # A free solve puts the camera inside the building facing the church.
    # Keep 17 cm clearance from the first blocked strip, checked on foot.
    # 18 mm on the 400D is a soft focal-length prior only.
    prior = q0.copy()
    prior[1] = 1.87
    prior[5] = 1200 * 18 / 22.2
    sigma = np.r_[12, 0.53, 8, 0.24, 0.19, 74, 0.036, 80, 80]

    def error(q):
        return np.r_[res(q)[training].ravel(), (q - prior) * 6 / sigma, 0.32 * hood(q)]

    return least_squares(
        error,
        q0,
        loss="soft_l1",
        f_scale=22,
        x_scale="jac",
        bounds=(
            [-53.78, 1.55, -10, -0.57, 0.08, 720, -0.09, -250, -250],
            [-38, 2.64, 35, 0.79, 0.96, 1280, 0.09, 250, 250],
        ),
    ).x


def rms(d):
    return np.sqrt(np.mean(np.sum(np.square(d), axis=-1)))


def stats(q):
    f, u = camera_axes(q)
    camera = np.r_[q[:3], q[:3] + f * 100, np.degrees(2 * np.arctan(400 / q[5])), 0, u].round(7)
    shift = (-q[7:9] / [600, 400]).round(7)
    d = res(q)
    print(json.dumps({"camera": camera.tolist(), "hShift": float(shift[0]), "shift": float(shift[1])}))
    print("control", len(training), "reserve", len(tests), "all", len(d), "roof", len(hood(q)))
    print("radial RMS control / reserve / all", np.round([rms(d[training]), rms(d[tests]), rms(d)], 2))
    print("horizontal RMS, continuous dome", round(float(np.sqrt(np.mean(hood(q) ** 2))), 2))
    print(
        "tower balls and clocks / pilasters, window heads and vents / side doors / drum",
        np.round([rms(d[:4]), rms(d[12:18]), rms(d[23:25]), rms(d[29:34])], 2),
    )
    return d


if __name__ == "__main__":
    initial = stats(q0)
    solution = stats(fit())
    assert rms(solution[tests]) < rms(initial[tests])
    assert rms(solution[training]) < rms(initial[training])
