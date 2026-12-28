"""Check the mitres, stem, and brass axis on the 2007 northern wall plate.
Coordinates refer to da302-1920.jpg (1280 × 1098). The inherited plate
width .779 m is a scale prior. The camera and height are estimated.
"""

import numpy as np
from scipy.optimize import least_squares


def project(c, pts):
    x, y, z, a, p, b, f, u, v = c[:9]
    right = np.array([-np.cos(a), 0, np.sin(a)])
    forward = np.array([np.sin(a) * np.cos(p), np.sin(p), np.cos(a) * np.cos(p)])
    up = np.cross(right, forward)
    R = right * np.cos(b) + up * np.sin(b)
    U = up * np.cos(b) - right * np.sin(b)
    q = pts - [x, y, z]
    return np.column_stack([u + f * (q @ R) / (q @ forward), v - f * (q @ U) / (q @ forward)])


def calc(c):
    x = 0.3895
    h = c[9]
    pts = [
        [-x, 0, 0],
        [x, 0, 0],
        [-x, -h, 0],
        [x, -h, 0],
        [0, -0.061, 0.001],
        [0, -h + 0.018, 0.001],
        [-0.225, -h, 0],
        [-0.166, -h + 0.052, 0],
        [0.225, -h, 0],
        [0.166, -h + 0.052, 0],
    ]
    pixels = [
        [190, 86],
        [1042, 131],
        [128, 1035],
        [1165, 1032],
        [628, 154],
        [658, 1008],
        [357, 1035],
        [434, 969],
        [953, 1033],
        [874, 969],
    ]
    return project(c, np.array(pts)) - pixels


def obj(c):
    x, y, z, a, p, b, f, u, v, h = c
    reg = np.array(
        [
            x / 0.41,
            (y + 1.29) / 0.277,
            (a - np.pi) / 0.174,
            b / 0.118,
            (f - 1820) / 440,
            (u - 640) / 26,
            (v - 549) / 22,
            (h - 0.794) / 0.05,
        ]
    )
    return np.r_[reg, calc(c).ravel() / 3.0]


c0 = [-0.131, -1.25, 1.5, 3.068, 0.542, 0.02, 2050, 640, 549, 0.81]
res = least_squares(obj, c0)
c = res.x
print(c)
print(calc(c))
print(np.mean(np.sum(calc(c) ** 2, axis=1)) ** 0.5)
x, y, z, a, p, b, f, u, v, h = c
X = 7.061216 + 0.001828 - 0.004
Y = 2.9 - 0.00949
Z = -28.71446
print(
    "camera",
    np.round([X + x, Y + y, Z + z], 7),
    "target",
    np.round([X + x + np.sin(a), Y + y + np.tan(p), Z + z + np.cos(a)], 7),
    "roll",
    b,
    "hShift",
    1 - u / 640,
    "shift",
    1 - v / 549,
    "FOV",
    np.rad2deg(2 * np.arctan(549 / f)),
)

assert abs(c[9] - 0.854867) < 0.0001 and np.mean(np.sum(calc(c) ** 2, axis=1)) ** 0.5 < 3.25
