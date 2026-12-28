"""Estimate the crossing of the two high sight lines with the southern exposures.

These three external views are measurement references only.  No image content
enters the materials or the Gaussian training set.  The camera origin, in
particular the launch height of the drone, is an estimate in the local
coordinate frame. Shore marks and silhouettes alone underdetermine the
distance. Solve them jointly with patches visible across the crown.
"""

import hashlib
import json
import sys
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
import scipy.ndimage as ndi
from depth import backproject, centre, depth
from geo import ROOT, Ground, axes, project
from scipy.optimize import least_squares
from tie import camera, gather

WORK = Path("work/crags")
SOUTH = Path("work/cross11")
LENSES = json.loads(Path(__file__).with_name("crown-views.json").read_text())
PICKS = list(LENSES)
LINKS = [
    ("Vac", "Bei"),
    ("Bei", "Vac"),
    ("Vac", "99"),
    ("Bei", "99"),
    ("Yar", "99"),
    ("Yar", "82"),
    ("Yar", "Bei"),
    ("Vac", "82"),
    ("Bei", "82"),
]


@lru_cache
def terrain():
    g = Ground()
    g.details(json.loads((SOUTH / "ridge.json").read_text()))
    return g, g.points(-100, 674, 727, 1984, 0.5)[::-1].copy().astype("f")


@lru_cache
def reference(k):
    if k in LENSES:
        v = LENSES[k]
        path = Path(v["path"])
        if hashlib.sha256(path.read_bytes()).hexdigest() != v["sha256"]:
            raise ValueError(f"Check the uncropped reference {path}")
    else:
        path = Path(json.loads((SOUTH / "raw.json").read_text())[k]["file"])
    im = cv2.imread(str(path), 0)
    if im is None:
        raise FileNotFoundError(path)
    return im


def camera_set(params=None):
    if params is None:
        params = np.array([v["pose"] for v in LENSES.values()])
    other = json.loads((SOUTH / "raw.json").read_text())
    out = {k: np.array(other[k]["P"]) for k in ("82", "99")}
    for k, x in zip(PICKS, params):
        h, w = reference(k).shape
        s = LENSES[k]["size"]
        out[k] = np.diag([w / s[0], h / s[1], 1]) @ camera(x, s)
    return out


def game_pose(k, p):
    height = LENSES[k]["size"][1]
    return [*p[:3], *(p[:3] + 1000 * axes(*p[3:6])[2]), np.rad2deg(2 * np.arctan(height / (2 * p[6]))), -p[5]]


def correspondences(mats, k, l, r=18, spacing=17, search=38):
    a, b = reference(k), reference(l)
    p = mats[k]
    z = depth(terrain()[1], p, *a.shape[::-1])
    i, j = np.nonzero(z < 3000)
    y, x = max(0, i.min() - 50), max(0, j.min() - 50)
    region = np.s_[y : i.max() + 52, x : j.max() + 52]
    M = p.copy()
    M[:2] -= p[2] * np.array([[x], [y]])
    xyz = backproject(M, z[region]).astype("f")
    xyz[z[region] > 3500] = 10000
    # Rounding can put a pixel of the padded strip on the focal plane of
    # the other camera. Such pixels are outside the distance test.
    with np.errstate(invalid="ignore", divide="ignore"):
        hits, _ = gather(
            xyz,
            z[region],
            a[region],
            b,
            mats[l].astype("f"),
            spacing,
            r,
            search,
            min_height=130,
            min_score=0.49,
        )
    if len(hits) < 5:
        raise ValueError((k, l, "insufficient ties"))
    uv = hits[:, :3] @ p[:, :3].T + p[:, 3]
    return np.c_[uv[:, :2] / uv[:, 2:], hits[:, 3:6]]


def rays(M, points):
    K = M[:, :3]
    R = np.column_stack([points, np.ones(len(points))]) @ np.linalg.inv(K).T
    return centre(M), R, np.linalg.norm(np.cross(K[0], K[2]))


def intersect(A, B, H):
    """Closest points of two rays. Return midpoint, signed epipolar
    error in approximately native pixels, and vertical deviation in m."""
    a, u, f = rays(A, H[:, :2])
    b, v, w = rays(B, H[:, 2:4])
    h = b - a
    uu, vv, uv = [(i * j).sum(1) for i, j in [(u, u), (v, v), (u, v)]]
    x, y = u @ h, v @ h
    den = np.maximum(uu * vv - uv * uv, 1.0e-8)
    s = (vv * x - uv * y) / den
    t = (uv * x - uu * y) / den
    C = (a + b + u * s[:, None] + v * t[:, None]) * 0.5
    err = np.cross(u, v) @ h / np.sqrt(den * ((s / f) ** 2 + (t / w) ** 2))
    ref = ndi.map_coordinates(
        terrain()[1][..., 2],
        [(1983.5 - C[:, 1]) * 2, (C[:, 0] + 100) * 2],
        order=1,
        mode="nearest",
        output=np.float64,
    )
    return C, err, C[:, 2] - ref


@lru_cache
def shore_marks():
    s = dict(json.loads((ROOT / "web/iceland/map.json").read_text())["shores"])
    marks = [
        (947806437, 87),
        (7993023, 100),
        (7993023, 80),
        (947806434, 6),
        (947806437, 76),
        (1560785126, 0),
        (947806437, 72),
        (947806434, 143),
    ]
    return np.array([[*s[k][i], 0] for k, i in marks], float)


def prior(st, initial):
    # Static rock tips are more reliable than beach contacts on the spit.
    a, b, c = st
    anchors = shore_marks()
    u = np.array(
        [[1007, 358], [230, 199], [232, 267], [864, 353], [923, 381], [152, 337], [1014, 431], [195, 321]]
    )
    v = np.array([[1091, 448], [290, 241], [922, 428], [1019, 472], [122, 396]])
    return np.r_[
        ((project(a, anchors, 1200, 800) - u) / np.array([7, 15, 13, 6, 9, 5, 16, 36])[:, None]).ravel(),
        (a[6] - 934) / 36,
        (400 + a[6] * np.tan(a[4] - 0.013) - 48) / 15,
        (a[5] - 0.009) / 0.007,
        (b - initial[1]) / [32, 48, 17, 0.08, 0.054, 0.023, 56],
        (c - [4, 448, 23.7, 0.227, 0.199, 0, 1315]) / [4.7, 4.7, 3.4, 0.14, 0.16, 0.068, 48],
        (
            (project(b, anchors[[0, 1, 3, 4, 5]], 1100, 721) - v) / np.array([9, 13, 13, 14, 15])[:, None]
        ).ravel(),
        (360.5 + b[6] * np.tan(b[4] - 0.012) - 144) / 7,
        (a - initial[0]) / [42, 46, 27, 0.1, 0.055, 0.028, 67],
        (c[2] - terrain()[0].height(c[0:1], c[1:2])[0] - 1.54) / 0.74,
    ]


def skyline(A, k):
    h, w = reference(k).shape
    d = depth(terrain()[1][::3, ::3].copy(), A, w, h)
    left, right, scl, cut = LENSES[k]["skyline"]
    v = cv2.imread(LENSES[k]["path"])[:, :, 0]
    t = ndi.gaussian_filter1d(ndi.median_filter(np.argmax(v < cut, axis=0).astype(float), 5), 2.0)
    x = np.arange(round(w * left), round(w * right), 5)
    y = np.argmax(d[:, x] < 2900, axis=0)
    X = backproject(A, d)[y, x]
    dy = np.gradient(t)[x]
    uv = np.c_[x + 0.5, t[x] + 0.5]
    ok = (abs(dy) < 3) & (X[:, 2] > 170) & (abs(t[x] - y) < 68)
    normals = np.c_[-dy[ok], np.ones(ok.sum())] / (scl * np.sqrt(1 + dy[ok, None] ** 2))
    return X[ok], uv[ok], normals


def fit():
    state = np.array([v["initial"] for v in LENSES.values()])
    for i, config in enumerate([(18, 17, 38), (19, 13, 27), (17, 10, 17)]):
        initial = state.copy()
        mats = camera_set(initial)
        H = {(k, l): correspondences(mats, k, l, *config) for k, l in LINKS}
        for lim in [5, 3, 2, 1, 1] if i == 0 else [2, 1.3, 0.93, 1]:
            ref = {k: skyline(mats[k], k) for k in PICKS}

            def residual(flat, initial=initial, ref=ref, H=H, lim=lim):
                st = flat.reshape(-1, 7)
                P = camera_set(st)
                arr = [prior(st, initial)]
                for k, (X, t, w) in ref.items():
                    q = X @ P[k][:, :3].T + P[k][:, 3]
                    arr.append(np.sum((q[:, :2] / q[:, 2:] - t) * w, axis=1) / 2.85)
                for (k, l), h in H.items():
                    _, a, b = intersect(P[k], P[l], h)
                    w = np.clip((h[:, 4] - 0.48) * 3.41, 0.113, 1.0) / np.sqrt(max(len(h) / 171, 1))
                    arr.extend([a * w / (1.92 * lim**0.52), b * w / (3.29 * lim**0.53)])
                return np.concatenate(arr)

            result = least_squares(
                residual, state.ravel(), x_scale="jac", loss="cauchy", max_nfev=35, ftol=2e-6
            )
            state = result.x.reshape(3, 7)
            mats = camera_set(state)
        print(i, "ties", sum(map(len, H.values())), "cost", result.cost, state.round(5), flush=True)
    return state


if __name__ == "__main__":
    cv2.setNumThreads(3)
    WORK.mkdir(exist_ok=True, parents=True)
    st = fit() if "solve" in sys.argv else np.array([v["pose"] for v in LENSES.values()])
    views = {LENSES[k]["tag"]: [game_pose(k, p)] * 2 + [2] for k, p in zip(PICKS, st)}
    (WORK / "views.json").write_text(json.dumps(views, indent=2) + "\n")
    print(st)
