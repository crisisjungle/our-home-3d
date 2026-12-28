"""Reconstruct the Donal view from dry banks and the skyline. Run at the cache root."""

import json
import os
import subprocess
import sys
from itertools import combinations
from pathlib import Path

import cv2
import numpy as np
from alcove_match import check, model, save
from geo import Ground
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from throat_views import calibrated_wall
from tooth_views import IMAGES, lens

WORK = Path(os.environ.get("ROLLERS_DIR", "work/rollers35"))
FRAME = WORK / "f30.png"
CLIP = Path("refs/video/clips/Donal-5254508.mp4")
SHA = "9f116f7f5df09503988ed2e8f7c5d32dc7f34ba614eccaba8cf8ee7905c97fa2"
s = np.array(
    [
        -0.2875147847922091,
        -19.0,
        23.371710592020456,
        12.54929424887838,
        -1.7833997942028725,
        40.7,
        0.0,
    ]
)
keys = (76, 36, 99, 32)
groups = ("slope", "path", "wall")


def reference():
    check(CLIP, SHA)
    WORK.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(CLIP),
            "-vf",
            r"select=eq(n\,30)",
            "-frames:v",
            "1",
            str(FRAME),
        ],
        check=True,
    )


def match():
    reference()
    windows = json.loads(Path(__file__).with_name("windows.json").read_text())
    for k in keys:
        check(*IMAGES[k])
    net = model(os.environ.get("MATCH_DEVICE", "cpu"), size=(392, 672), up=(528, 912))
    for tag, (k, src, dst) in windows.items():
        save(net, WORK / (tag + ".npz"), FRAME, IMAGES[k][0], src, dst)


def obs(group, k):
    f = WORK / (group + str(k) + ".npz")

    with np.load(f) as d:
        m = (d["fb"] < 1.18) & (d["certainty"] > 0.22)
        if m.sum() < 5:
            return None
        x = d["xy"][m].astype(float)
        l, t, r, b = d["a"]
        y = np.floor(
            (x[:, :2] - np.array([l, t])) * [912 / (r - l), 528 / (b - t)]
        ).astype(int)
        id = y[:, 0] + 1024 * y[:, 1]
        u = lens(k, x[:, 2:], True)
        return id, np.c_[x[:, :2], u, d["certainty"][m], d["fb"][m]]


def triang(k, j, u, v):
    T = A[k]
    S = A[j]
    a = -np.linalg.solve(T[:, :3], T[:, 3])
    b = -np.linalg.solve(S[:, :3], S[:, 3])
    r = np.c_[u, np.ones(len(u))] @ np.linalg.inv(T[:, :3]).T
    s = np.c_[v, np.ones(len(v))] @ np.linalg.inv(S[:, :3]).T
    r /= np.linalg.norm(r, axis=1)[:, None]
    s /= np.linalg.norm(s, axis=1)[:, None]
    h = (r * s).sum(1)
    t = (r @ (b - a) - h * (s @ (b - a))) / (1 - h * h)
    z = (h * (r @ (b - a)) - s @ (b - a)) / (1 - h * h)
    P = a + t[:, None] * r
    S = b + z[:, None] * s
    return 0.5 * (P + S), np.linalg.norm(P - S, axis=1), np.sqrt(1 - h * h)


def pairs(group):
    w = {k: obs(group, k) for k in keys}
    out = []
    for k, j in combinations(keys, 2):
        if w[k] is None or w[j] is None:
            continue
        _, i, t = np.intersect1d(w[k][0], w[j][0], return_indices=True)
        if not len(i):
            continue
        y, z = w[k][1][i], w[j][1][t]
        assert np.max(np.abs(y[:, :2] - z[:, :2])) < 0.05
        P, d, a = triang(k, j, y[:, 2:4], z[:, 2:4])
        e, n, h = P.T
        m = (
            (d < 0.102)
            & (a > 0.057)
            & (e > -13)
            & (e < 45)
            & (n > -14)
            & (n < 52)
            & (h > 8)
            & (h < 28)
        )
        c = (
            np.sqrt(y[:, 4] * z[:, 4])
            * (1.0 - 0.27 * (y[:, 5] + z[:, 5]))
            * np.minimum(1, a / 0.137)
            * np.exp(-d / 0.067)
        )
        T = np.c_[y[:, :2], P, d, a, c, np.full(len(i), k), np.full(len(i), j)][m]
        out.append(T)

    if not out:
        return
    T = np.vstack(out)
    return T


def axes(q):
    e, n, z, u, v, f, r = q[:7]
    cu, su, cv, sv, cr, sr = np.cos(np.deg2rad([u, u - 90, v, v - 90, r, r - 90]))
    F = np.array([su * cv, cu * cv, sv])
    R = np.array([cu, -su, 0])
    U = np.cross(R, F)
    R, U = R * cr + U * sr, -R * sr + U * cr
    C = np.array([e, n, z])
    return C, F, R, U, 540.0 / np.tan(0.5 * np.deg2rad(f))


def view(q):
    C, F, *_ = axes(q)
    return [*C.tolist(), *(C + 40 * F).tolist(), q[5], float(np.deg2rad(q[6]))]


def image(q, P):
    C, F, R, U, f = axes(q)
    v = P - C
    uv = np.c_[(v @ R) / (v @ F), -(v @ U) / (v @ F)]
    return np.array([960, 540]) + f * uv


def residual(q, t):
    return image(q, t[:, 2:5]) - t[:, :2]


def norm(q, t):
    return np.linalg.norm(residual(q, t), axis=1)


def ties(w0=0.19, sep=5):
    b = []
    for i, g in enumerate(groups):
        d = pairs(g)
        d = d[d[:, 7] > w0]
        x, y, _e, n, h = d.T[:5]
        bank = (
            ((x > 900) & (y < 771))
            | ((x > 1133) & (y < 972))
            | ((y < 702) & (x > 410))
            | ((x < 412) & (y < 692))
        )
        d = d[bank & (n > 1.8) & (n < 32) & (h > 10.8)]
        d = d[np.argsort(-d[:, 7])]
        b.append(np.c_[d, np.full(len(d), i)])
    q = np.vstack(b)
    q = q[np.argsort(-q[:, 7])]
    _, i = np.unique(np.floor(q[:, :2] / sep).astype(int), axis=0, return_index=True)
    return q[i]


def skyline(q, ps):
    r = image(q, ps)
    x = r[:, 0].round().astype(int)
    m = (x >= 0) & (x < 1920)
    peak = np.full(1920, 9999.0)
    np.minimum.at(peak, x[m], r[m, 1])
    sel = np.flatnonzero(m & (r[:, 1] <= peak[np.clip(x, 0, 1919)] + 1.0e-6))
    sel = sel[np.argsort(x[sel])]
    return ps[sel], r[sel]


def dense(q):
    center, uv = skyline(q, mesh)
    x, _y = uv.T
    m = (x > 170) & (x < 1680)
    r = (np.indices((7, 7)).reshape(2, -1).T - 3) * 0.56
    l = center[m, None, :2] + r
    e, n = l.reshape(-1, 2).T
    return np.c_[e, n, g.height(e, n)]


def edges(src):
    y = (cv2.imread(str(src), 0)[:536, :] < 151).argmax(axis=0)
    z = gaussian_filter1d(y.astype(float), 1.41)
    x = np.arange(295, 1500)
    return np.c_[x + 0.5, z[x]]


def refine(q, t):
    T = edges(FRAME)
    tree = cKDTree(T)
    ps = mesh
    for i in range(11):
        if i in (4, 8):
            ps = dense(q)
        xyz, uv = skyline(q, ps)
        mask = (uv[:, 0] > 312) & (uv[:, 0] < 1480)
        uv, xyz = uv[mask], xyz[mask]
        _d, k = tree.query(uv)
        p = T[k]
        slope = T[np.minimum(k + 6, len(T) - 1)] - T[np.maximum(k - 6, 0)]
        normals = (
            np.c_[-slope[:, 1], slope[:, 0]] / np.linalg.norm(slope, axis=1)[:, None]
        )

        def prior(x):
            return (x - s) / np.array([3.0, 4.0, 1.6, 2.0, 1.7, 2.5, 0.81])

        def res(x, xyz=xyz, p=p, normals=normals):
            ray = image(x, xyz) - p
            r = (ray * normals).sum(1)
            return r

        z = t[norm(q, t) < [177, 120, 95, 75, 61, 54, 45, 40, 35, 30, 30][i]]

        def f(x, z=z, res=res):
            return np.r_[
                res(x),
                0.4 * np.sqrt(z[:, 7, None]).ravel().repeat(2) * residual(x, z).ravel(),
                np.tile(prior(x)[:3], 24),
            ]

        q = least_squares(f, q, loss="soft_l1", f_scale=max(1.0, 5.0 - i * 0.59)).x
    _u, v = skyline(q, ps)
    dx = cKDTree(v).query(T)[0]
    return q, np.percentile(dx, [50, 75, 90, 95])


def fit():
    global A, g, mesh
    A = calibrated_wall()
    g = Ground(True)
    mesh = g.points(-580.0, 1270.0, 540.0, 2100.0, 2.0).reshape(-1, 3)
    mesh = mesh[mesh[:, 2] > 13.0]
    t = ties()
    result = {}
    for name, rows, test in (
        ("all", t, t),
        ("left", t[t[:, 0] < 900], t[t[:, 0] >= 900]),
        ("right", t[t[:, 0] >= 900], t[t[:, 0] < 900]),
    ):
        q, k = refine(s, rows)
        result[name] = {
            "used": len(rows),
            "scored": len(test),
            "params": q.tolist(),
            "view": view(q),
            "sky_px": k.tolist(),
            "bank_px": np.percentile(norm(q, test), [50, 75, 90, 95]).tolist(),
        }
        print(
            name,
            len(rows),
            len(test),
            q.round(4),
            "sky",
            k.round(2),
            "bank",
            np.round(result[name]["bank_px"], 2),
        )
    (WORK / "fit.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "match":
        match()
    elif cmd == "frame":
        reference()
    elif cmd == "fit":
        fit()
    else:
        raise SystemExit("use frame, match, or fit")
