"""Check the position of the red shell behind the start plate. Optional
recalibration needs the local measurement reference interno-meridiana-1.jpg
(328 x 437). No pixels are written or transferred to the atlas.
"""

from survey import projection, at, survey
from field import pattern, atlas
from scipy.optimize import least_squares, minimize
import cv2 as cv, numpy as np, sys

img = cv.imread(sys.argv[1])
assert img.shape[:2] == (437, 328)
W = 328
H = 437
ctls = [
    ((0.176, -0.244), (106, 100)),
    ((-0.176, -0.244), (195, 111)),
    ((0.306, 0), (55, 150)),
    ((-0.306, 0), (247, 166)),
    ((0.191, 0.244), (90, 214)),
    ((-0.191, 0.244), (221, 221)),
    ((0, 0), (154, 159)),
]
edges = [(258, 91, 104, 211, 225), (318, 89, 105, 216, 231), (403, 82, 103, 223, 241)]


def deviation(c):
    p = projection(c)
    return np.array([at(p, *a) - b for a, b in ctls])


def lines(c):
    q = np.linalg.inv(projection(c))
    return np.array(
        [
            ((x * q[0, 0] + q[0, 1] * y + q[0, 2]) - a * (q[2, 0] * x + q[2, 1] * y + q[2, 2]))
            / (q[0, 0] - a * q[2, 0])
            for y, *row in edges
            for x, a in zip(row, [0.191, 0.148, -0.148, -0.191])
            if x
        ]
    )


def obj(c):
    x, y, z, yaw, pitch, roll, f, cx, cy = c
    return np.r_[
        (y - 1.47) / 0.31,
        (f - 537) / 210,
        (cx - 164) / 12,
        (cy - 218.5) / 18,
        roll / 0.21,
        deviation(c).ravel() / 3.0,
        lines(c) / 1.6,
    ]


def fit():
    c = [0.04, 1.34, -1.0, -0.09, 0.86, 0.02, 496, 164, 218]
    return least_squares(obj, c, loss="soft_l1", f_scale=1.2).x


def err(c):
    c0 = c[:9]
    res = obj(c0)
    x, d = c[9:11]
    p = projection(c0)
    centres = np.array([at(p, x, d) - [282, 302]])
    return np.r_[res, centres.ravel() / 3]


def sample(c):
    c0 = c[:9]
    q = np.linalg.inv(projection(c0))
    U, V = np.meshgrid(np.arange(0, W, 3), np.arange(0, H, 3))
    v = q @ np.stack([U.ravel(), V.ravel(), np.ones(U.size)])
    x, d = v[:2] / v[2]
    keep = abs(x) > np.where(d < -0.24, 0.03, 0.201 + 0.114 * np.clip((0.246 - abs(d)) / 0.246, 0, 1))
    return x[keep], d[keep], img[V.ravel()[keep], U.ravel()[keep]]


def sig(u):
    u = u.astype(np.float32)
    q = np.stack([u.mean(axis=1) / 65, (u[:, 2] - u[:, 0]) / 51], axis=1)
    return q - q.mean(axis=0)


def cost(c, blur, report=False):
    x, d, target = sample(c)
    m = pattern(c[9:14], blur, x, d)
    q = sig(m[:, 0, :]) - sig(target)
    add = np.sum(np.log(1 + (err(c) / 2) ** 2))
    if report:
        print("m", np.mean(np.log(1 + q**2)), "add", add)
    return (
        np.mean(np.log(1 + q**2))
        + 0.002 * add
        + np.sum(np.square((c[9:] - [-0.32, 0.51, 1.74, 1.74, 0.00]) / [0.13, 0.13, 0.095, 0.095, 0.044]))
        * 0.009
    )


start = np.r_[fit(), -0.32, 0.51, 1.74, 1.74, 0.0]
for sigm in [18, 12, 8, 6]:
    blur = cv.GaussianBlur(atlas.astype(np.float32), (0, 0), sigm)
    scale = np.array([0.08, 0.16, 0.14, 0.078, 0.061, 0.058, 65.0, 9, 9, 0.1, 0.1, 0.08, 0.08, 0.04])

    def calc(ds):
        return cost(start + scale * ds, blur)

    r = minimize(calc, np.zeros(len(start)), method="Powell", options={"maxiter": 14, "xtol": 0.001})
    start = start + scale * r.x
    print(r.fun, r.nfev, start)
c = start
c0 = c[:9]
print("error", deviation(c0).round(2), lines(c0).round(2))

print("Observed south field", c[9:])
assert np.max(np.abs(c[9:] - survey["southernField"])) < 0.011
