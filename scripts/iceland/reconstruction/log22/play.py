"""Reproject the play-set guides from opposite sides. Input pixels are
measured in uncropped 1000x750 and 1000x667 versions of owner 14/15.
No photographs are needed to repeat the calculation.
"""

import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

V = json.loads(Path(__file__).with_name("play-views.json").read_text())
cams = [np.array(V[k][0]) for k in ["site14July", "site15July"]]
hh = [750, 667]


def mtx(a, H):
    e, n, h, x, y, z, fov, roll = a
    d = np.array([x - e, y - n, z - h])
    d /= np.linalg.norm(d)
    r = np.cross(d, [0, 0, 1])
    r /= np.linalg.norm(r)
    u = np.cross(r, d)
    a, b = np.cos(roll), np.sin(roll)
    f = H * 0.5 / np.tan(np.deg2rad(fov * 0.5))
    M = np.array(
        [(a * r + b * u) * f + 499.5 * d, (b * r - a * u) * f + (H * 0.5 - 0.5) * d, d]
    )
    return np.column_stack((M, -M @ [e, n, h]))


P = [mtx(a, h) for a, h in zip(cams, hh)]


def project(z, i, p=P):
    m = p[i]
    q = np.asarray(z) @ m[:, :3].T + m[:, 3]
    return q[..., :2] / q[..., 2:]


# Silhouette of the two edges in 14, and skyward/underside in 15.
guides = [
    np.array(
        [
            [650, 575],
            [624, 545],
            [594, 520],
            [567, 506],
            [537, 494],
            [511, 489],
            [473, 491],
            [441, 496],
            [417, 501],
        ],
        float,
    ),
    np.array(
        [
            [554, 588],
            [533, 561],
            [508, 538],
            [480, 517],
            [457, 505],
            [435, 501],
            [413, 501],
            [396, 505],
            [380, 516],
        ],
        float,
    ),
    np.array(
        [[660, 451], [666, 439], [672, 428], [680, 419], [691, 413], [699, 412]], float
    ),
    np.array(
        [[725, 462], [737, 449], [749, 435], [757, 429], [766, 424], [771, 424]], float
    ),
]
# Geometry is parameterized in metres with end offsets relative to ground.
initial = np.array(
    [-0.253, -72.414, 642.054, 1.302, 0.531, 24.918378, 25.015337, 0.296, 0]
)


def make(p, t, x):
    a, e, n, half, width, y0, y1, rise, asym = p
    z = t * half
    x = np.full_like(t, x * width)
    h = y0 + (y1 - y0) * (0.5 + 0.5 * t) + (rise + asym * t) * np.cos(np.pi * 0.5 * t)
    return np.c_[
        e - x * np.cos(a) + z * np.sin(a), n + x * np.sin(a) + z * np.cos(a), h
    ]


def samples(p):
    t = np.linspace(-1.0, 1.0, 131)
    return [project(make(p, t, (-1, 1)[i % 2]), i // 2) for i in range(4)]


def residual(p):
    a = []
    for i, line in enumerate(samples(p)):
        d = guides[i][:, None, :] - line[None, :-1, :]
        q = np.diff(line, axis=0)
        v = np.clip(np.sum(d * q[None, :, :], axis=-1) / np.sum(q * q, axis=-1), 0, 1)
        u = d - v[..., None] * q
        a.append(np.min(np.linalg.norm(u, axis=-1), axis=1))
    return a


def solve(block=True):
    sig = np.array([0.067, 0.091, 0.076, 0.074, 0.066, 0.057, 0.068, 0.191, 0.157])
    if block:
        sig[:7] = 1.0e-6

    def cost(p):
        return np.r_[np.hstack(residual(p)) / 4.2, (p - initial) / sig]

    fit = least_squares(cost, initial, loss="soft_l1", x_scale="jac")
    return fit.x


def compare(p):
    print(p.round(4).tolist(), [round(float(np.mean(a)), 2) for a in residual(p)])


lidobs = np.array(
    [
        [[418.0, 458], [313, 466], [268, 460], [369, 453]],
        [[476.0, 462], [601, 494], [501, 561], [360, 501]],
    ]
)
base = np.array([-72.637, 646.23, -0.22, 1.375, 1.228, 25.453185, 0.0, 0.0])
q = np.array([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]])


def lid(p, t=q):
    e, n, a, w, d, h, u, v = p
    x, z = t[:, 0] * w, t[:, 1] * d
    return np.c_[
        e - x * np.cos(a) + z * np.sin(a),
        n + x * np.sin(a) + z * np.cos(a),
        h + x * u + z * v,
    ]


def fit(
    obs=lidobs,
    b=base,
    S=(0.17, 0.17, 0.25, 0.091, 0.09, 0.093, 0.111, 0.111),
    sig=3.6,
    P=P,
):
    def residual(p):
        xyz = lid(p)
        r = np.array([project(xyz, i, P) for i in range(2)]) - obs
        scales = np.array(
            [
                [[1, 1.66], [1.14, 1.24], [1.53, 1.14], [1.71, 1.26]],
                [[1.18, 0.97], [1.0, 0.92], [1.0, 0.87], [0.95, 1.16]],
            ]
        )
        return np.r_[(r / scales / sig).ravel(), (p - b) / S]

    return least_squares(residual, b, loss="soft_l1").x


if __name__ == "__main__":
    for label, p in [
        ("old", initial),
        ("new", np.r_[initial[:7], 0.453, 0.081]),
        ("fixed feet", solve()),
        ("moving feet", solve(False)),
    ]:
        print("bridge", label)
        compare(p)
    z = -0.058
    lid_now = np.array(
        [
            -72.637 + np.sin(-0.22) * z,
            646.23 + np.cos(-0.22) * z,
            -0.22,
            1.461,
            1.209,
            25.426185,
            -0.054,
            -0.011,
        ]
    )
    for label, p in [("old", base), ("new", lid_now), ("fit", fit())]:
        corners = lid(p)
        residuals = [
            np.linalg.norm(project(corners, i) - lidobs[i], axis=1) for i in range(2)
        ]
        print(
            "lid",
            label,
            p.round(5).tolist(),
            "mean",
            [round(float(d.mean()), 2) for d in residuals],
            "max",
            round(float(np.max(residuals)), 2),
        )
