"""Re-estimate the camera of the CC0 Nikon 40mm frame for a whole-sky check only."""

import hashlib
import json
import os
from pathlib import Path

import cv2
import numpy as np
from depth import depth
from geo import Ground, axes
from scipy.optimize import least_squares

K = Path(os.environ["K"])
B = Path(os.environ["B"])
cv2.setNumThreads(2)
cv2.setRNGSeed(90)


def read(p):
    return json.loads(Path(p).read_bytes())


obs = read(Path(__file__).with_name("hold101.json"))
assert hashlib.sha256((K / obs["file"]).read_bytes()).hexdigest() == obs["sha256"]
sensors = read(B / "peak23/cameras.json")
width = 2000
ground = Ground(True)
slope = ground.points(-158, 611, 571, 2080, 0.75)[::-1].copy().astype("f")


def full(q):
    x, y, w, h = q["crop"]
    return np.array([[w / 1600.0, 0, x], [0, h / 900.0, y], [0, 0, 1.0]]) @ np.array(
        q["P"]
    )


def describe(path):
    y = cv2.imread(str(K / path), 0)
    scale = width / y.shape[1]
    resized = cv2.resize(
        y, (width, round(scale * y.shape[0])), interpolation=cv2.INTER_AREA
    )
    scaleY = resized.shape[0] / y.shape[0]
    y = cv2.createCLAHE(2.0, (18, 12)).apply(resized)
    k, d = cv2.SIFT_create(nfeatures=8350, contrastThreshold=0.018).detectAndCompute(
        y, None
    )
    uv = np.array([p.pt for p in k]) + 0.5
    return uv, np.sqrt(d / d.sum(1, keepdims=True)), np.diag([scale, scaleY, 1.0]), y


f0 = np.array(obs["f0"])


def project(params, p):
    _E, _N, _H, yaw, pitch, roll, f, k1, dx, dy = params
    z = (p - params[:3]) @ axes(yaw, pitch, roll).T
    uv = z[:, :2] / z[:, 2:]
    return f * uv * (1.0 + k1 * np.sum(uv**2, axis=1, keepdims=True)) + [
        width * 0.5 + dx,
        width * 9.0 / 32 + dy,
    ]


a, d, T, raw = describe(obs["file"])


def tie(key):
    q = sensors[key]
    v, m, L, r = describe(q["source"])
    p = L @ full(q)
    z = depth(slope, p, *r.shape[::-1])
    matcher = cv2.BFMatcher(cv2.NORM_L2)
    pairs = matcher.knnMatch(d, m, k=2)
    reverse = matcher.match(m, d)
    good = [
        u
        for u, v0 in pairs
        if u.distance < v0.distance * 0.806
        and reverse[u.trainIdx].trainIdx == u.queryIdx
    ]
    s = np.array([v[x.trainIdx] for x in good])
    t = np.array([a[x.queryIdx] for x in good])
    y, x = np.int32(s[:, ::-1]).T
    dep = z[y, x]
    xyz = (np.c_[s * dep[:, None], dep] - p[:, 3]) @ np.linalg.inv(p[:, :3]).T
    ok = (dep > 1) & (dep < 6800) & (xyz[:, 2] > 50) & (xyz[:, 2] < 462)
    jump = (cv2.dilate(z, np.ones((7, 7), "u1")) - cv2.erode(z, np.ones((7, 7), "u1")))[
        y, x
    ]
    delta = project(f0, xyz) - t
    keep = ok & (jump < 44.0) & (np.linalg.norm(delta, axis=1) < 65)
    print(key, len(good), keep.sum(), np.round(np.median(delta[keep], 0), 2))
    return np.c_[xyz[keep], t[keep]]


q = {k: tie(k) for k in ["south98", "south99", "south82"]}


def fit(rows):
    x = rows[:, :3]
    uv = rows[:, 3:]

    def fun(f):
        residual = (project(f, x) - uv).ravel()
        altitude = f[2] - ground.height(*f[:2])
        reg = (f - f0) / np.array(
            [36.0, 48.0, 10.0, 0.22, 0.18, 0.073, 160, 0.14, 19.0, 24.0]
        )
        return np.r_[residual, reg, (altitude - 1.9) * 2]

    f = least_squares(
        fun, f0, loss="soft_l1", f_scale=1.24, max_nfev=160, x_scale="jac"
    ).x
    return f


f1 = fit(np.vstack([q[k] for k in ["south98", "south99"]]))


def report(f):
    errors = {}
    for k, d in q.items():
        if len(d) < 2:
            continue
        err = np.linalg.norm(project(f, d[:, :3]) - d[:, 3:], axis=1)
        errors[k] = [len(err), *np.round(np.percentile(err, [25, 50, 80, 95]), 3)]
    print(f.round(4), errors)
    return errors


before = report(f0)
after = report(f1)
print("height above", f1[2] - ground.height(*f1[:2]))
Path("hold101.json").write_text(
    json.dumps(
        {
            "file": obs["file"],
            "sha256": obs["sha256"],
            "source": obs["source"],
            "author": obs["author"],
            "license": obs["license"],
            "width": width,
            "before": before,
            "after": after,
            "f0": f0.tolist(),
            "f1": f1.tolist(),
        },
        indent=1,
    )
)
