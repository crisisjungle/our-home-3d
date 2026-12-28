import cv2
import numpy as np
from geo import decompose
from scipy.optimize import least_squares

from held24 import G, K, axes, centre, depth, describe, fixed, read

q = read("held.json")
src = K / "refs/field13/originals/g141.jpg"
xy, desc, shape, T = describe(src)
P = T @ np.array(q["close141"])
a = P[2, :3]
f = np.linalg.norm(P[0, :3] - shape[1] * 0.5 * a)
rot = np.vstack([(P[:2, :3] - np.outer([960.0, 720.0], a)) / f, a])
eye = centre(P)
pose = np.array([*eye, *decompose(rot), f, 0.0])
print("init", pose)
grid = G.points(-139, 636, 528, 2060, 0.91)[::-1].astype("f")


def project(z, X):
    _e, _n, _h, a, b, c, F, k = z
    pt = (X - z[:3]) @ axes(a, b, c).T
    p = pt[:, :2] / pt[:, 2:]
    return (1.0 + k * np.sum(p * p, axis=1, keepdims=True)) * F * p + [960.0, 720.0]


def match(key):
    m = fixed[key]
    src = K / m["source"]
    ov, od, sz, L = describe(src)
    x, y, w, h = m["crop"]
    P2 = (
        L
        @ np.array([[w / 1600.0, 0, x], [0, h / 900.0, y], [0, 0, 1.0]])
        @ np.array(m["P"])
    )
    z = depth(grid, P2, *sz[::-1])
    bf = cv2.BFMatcher(cv2.NORM_L2)
    pairs = bf.knnMatch(desc, od, k=2)
    rev = bf.match(od, desc)
    selected = [
        u
        for u, v in pairs
        if u.distance < 0.897 * v.distance and rev[u.trainIdx].trainIdx == u.queryIdx
    ]
    a = xy[[r.queryIdx for r in selected]]
    b = ov[[r.trainIdx for r in selected]]
    v, u = np.int32(b[:, ::-1]).T
    rr = z[v, u]
    pts = (np.c_[b * rr[:, None], rr] - P2[:, 3]) @ np.linalg.inv(P2[:, :3]).T
    kernel = np.ones((9, 9), "u1")
    span = (cv2.dilate(z, kernel) - cv2.erode(z, kernel))[v, u]
    pred = project(pose, pts)
    delta = np.linalg.norm(pred - a, axis=1)
    valid = (
        (delta <= 51)
        & (span < 91)
        & (rr < 5000)
        & (rr > 60)
        & (pts[:, 2] > 61)
        & (pts[:, 2] < 420)
    )
    print(
        key,
        len(selected),
        valid.sum(),
        np.round(np.percentile((pred - a)[valid], [20, 50, 80], axis=0), 1)
        if valid.any()
        else [],
    )
    return np.c_[pts[valid], a[valid]]


results = {k: match(k) for k in ["Yar", "south98", "south99", "south82", "south81"]}
samples = np.vstack([x for x in results.values() if len(x) > 4])


def fun(par):
    pred = project(par, samples[:, :3])
    r = (par - pose) / [4.6, 4.6, 2, 0.08, 0.06, 0.04, 58, 0.017]
    return np.r_[
        (pred - samples[:, 3:]).ravel(), r, (par[2] - G.height(*par[:2]) - 1.65) * 5
    ]


sol = least_squares(fun, pose, loss="soft_l1", x_scale="jac").x
print("sol", sol)
for k, d in results.items():
    if len(d) > 0:
        err = lambda p, d=d: np.linalg.norm(project(p, d[:, :3]) - d[:, 3:], axis=1)
        print(
            k,
            np.round(np.percentile(err(pose), [20, 50, 80]), 2),
            np.round(np.percentile(err(sol), [20, 50, 80]), 2),
        )
