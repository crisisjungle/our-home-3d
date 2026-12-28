"""Fit the five cameras to the upper pool and measure candidate ENU points.

Keep #24 fixed, regularise #76 at 36 metric sites, and refine the other
three poses and focal lengths locally. The held camera pixels are an
internal diagnostic. Crops and repeated observations are not independent
survey control. The water and parts hidden by spray are not reconstructed.
"""

import json
from functools import lru_cache
from itertools import combinations

import numpy as np
from alcove_views import sam, screen, single
from elbow_views import cross
from nose_views import space
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from tooth_views import cam, lens

from peat_match import WORK, pairs


def data(step=1.55, min_cert=0.225):
    sets = {}
    for i, j, u, v, f in pairs():
        with np.load(f) as d:
            if not np.array_equal([u, v], [d["a"], d["b"]]):
                raise ValueError(f"Stale match {f}")
            p = np.c_[d["xy"], d["certainty"], d["fb"]]
            sets.setdefault((i, j), []).append(p[(p[:, 4] > min_cert) & (p[:, 5] < 1.175)])
    out = {}
    for (i, j), p in sets.items():
        q = single(np.vstack(p), step).astype("d")
        if len(q) == 0:
            continue
        q[:, :2] = lens(i, q[:, :2], True)
        q[:, 2:4] = lens(j, q[:, 2:4], True)
        out[i, j] = q
    return out


S = [24, 76, 99, 32, 36]


def initial():
    return {k: j.copy() for k, j in cam().items() if k in S}


M = initial()


@lru_cache(None)
def raw(a, b):
    file = WORK / f"q{a}-{b}.npy"
    if file.exists():
        return np.load(file).astype("d")
    reverse = WORK / f"q{b}-{a}.npy"
    return np.load(reverse).astype("d")[:, [2, 3, 0, 1, 4, 5]]


@lru_cache(None)
def obs(a, b):
    q = raw(a, b)
    return q[(q[:, 4] > 0.30) & (q[:, 5] < 1.053)]


@lru_cache(None)
def tree(a, b):
    return cKDTree(obs(a, b)[:, :2])


@lru_cache(None)
def tri(a, b, c):
    q = obs(a, b)
    dist, idx = tree(a, c).query(q[:, :2], distance_upper_bound=1.6)
    d, j = tree(b, c).query(q[:, 2:4], distance_upper_bound=1.6)
    mask = (dist < 1.6) & (d < 1.6)
    q = q[mask]
    q1 = obs(a, c)[idx[mask]]
    q2 = obs(b, c)[j[mask]]
    ok = np.linalg.norm(q1[:, 2:4] - q2[:, 2:4], axis=-1) < 2.74
    return np.c_[q, 0.5 * (q1[:, 2:4] + q2[:, 2:4])][ok]


def hold(x):
    return ((np.floor(x[:, 0] / 78) + np.floor(x[:, 1] / 55) * 2) % 5) == 1


def align(k, v):
    m = M[k]
    c = np.linalg.solve(m[:, :3], -m[:, 3])
    P = m.copy()
    A = P[:, :3]
    # Small local pose and focal corrections for inconsistent crops.
    strength = 0.17 if k == 76 else 1.0
    scale = np.array([0.55, 0.66, 0.37]) * strength
    c += scale * v[:3]
    principal = A[:2] @ A[2]
    A[:2] += (A[:2] - principal[:, None] * A[2]) * 0.014 * strength * v[6]
    P[:, :3] = A @ Rotation.from_rotvec(0.011 * v[3:6] * strength).as_matrix()
    P[:, 3] = -P[:, :3] @ c
    return P


def seed(a, b, c):
    q = single(tri(a, b, c), 9.0)
    x = cross(q, M[a], M[b])
    e, n, h = x.T
    good = (
        (e > 4)
        & (e < 27)
        & (n > 5)
        & (n < 23)
        & (h > 10.39)
        & (h < 20.6)
        & (abs(sam(q, M[a], M[b])) < 1.89)
    )
    x = x[good]
    z = q[good, 6:]
    mask = hold(q[good, :2])

    def f(v):
        return np.r_[(screen(align(c, v), x[~mask]) - z[~mask]).ravel(), v * 2.0]

    v = np.zeros(7)
    for tol in [3.4, 0.8]:
        v = least_squares(f, v, loss="cauchy", ftol=1e-6, f_scale=tol).x
    print(
        "seed",
        a,
        b,
        c,
        len(q),
        len(x),
        v.round(3),
        np.percentile(np.linalg.norm(screen(align(c, v), x[mask]) - z[mask], axis=1), [50, 90]).round(2),
        flush=True,
    )
    return v


def matrix(v):
    return {24: M[24], **{k: align(k, u) for k, u in zip(S[1:], v.reshape(-1, 7), strict=True)}}


SITES = np.array(
    [[x, y, z] for x in (5.0, 12.0, 18.0, 25.0) for y in (7.0, 13.0, 20.0) for z in (11.5, 14.8, 19.2)]
)
PRIOR = np.c_[screen(M[24], SITES), screen(M[76], SITES)]


def prior(v):
    a = align(76, v[:7])
    y = PRIOR
    p = cross(y, M[24], a)
    return np.r_[
        (v.reshape(-1, 7) * [0.96, 0.94, 1.6, 1.56, 1.71, 1.2, 1.3]).ravel(),
        ((p - SITES) * np.array([620.0, 931.0, 190.0])).ravel(),
    ]


def prep(v):
    schedule = []
    m = matrix(v)
    for n in [2, 3]:
        for ks in combinations(S, n):
            q = tri(*ks) if n == 3 else obs(*ks)
            z = single(q, (31.0 if n == 2 else 21.0))
            ks = list(ks)
            uv = (np.c_[z[:, :4], z[:, 6:]] if n == 3 else z[:, :4]).reshape(-1, n, 2)
            x = space(np.stack([m[k] for k in ks]), uv)
            e, y, h = x.T
            keep = (e > 4) & (e < 27.8) & (y > 5.4) & (y < 23.6) & (h > 10.27) & (h < 20.9)
            if len(z[keep]) < 24:
                continue
            holdout = hold(uv[keep, 0])
            schedule.append((ks, uv[keep], holdout))
    return schedule


def fit(schedule, v):
    def residual(v, test=False, detail=False):
        m = matrix(v)
        rows = [] if test else [prior(v) * 0.61]
        for ks, uv, leave in schedule:
            p = uv[leave if test else ~leave]
            a = np.stack([m[k] for k in ks])
            x = space(a, p)
            r = np.stack([screen(q, x) for q in a], 1) - p
            if detail:
                print(ks, len(x), np.percentile(np.linalg.norm(r, axis=-1), [50, 90]).round(3))
            if test:
                rows.append(np.linalg.norm(r, axis=-1).ravel())
            else:
                rows.append(r.ravel() * min(1.0, (449 / len(r)) ** 0.5))
        return np.hstack(rows)

    for tol in (1.0, 0.33):
        out = least_squares(residual, v, loss="soft_l1", ftol=3.0e-6, f_scale=tol, max_nfev=45)
        v = out.x
        print("cost", out.cost, "nfev", out.nfev, v.round(2).reshape(-1, 7), flush=True)
    a = residual(np.zeros_like(v), True)
    b = residual(v, True, True)
    stats = {
        "n": len(a),
        "before": np.percentile(a, [50, 90]).tolist(),
        "after": np.percentile(b, [50, 90]).tolist(),
    }
    print(stats)
    (WORK / "align.json").write_text(json.dumps({"v": v.tolist(), "stats": stats}))
    return v


def calibrated():
    v = np.array(json.loads((WORK / "align.json").read_text())["v"])
    return matrix(v)


def measure():
    m = calibrated()
    rows = []
    for a, b in combinations(S, 2):
        q = raw(a, b)
        A = m[a]
        B = m[b]
        x = cross(q, A, B)
        e, n, z = x.T
        delta = np.stack(
            [
                np.linalg.norm(screen(A, x) - q[:, :2], axis=1),
                np.linalg.norm(screen(B, x) - q[:, 2:4], axis=1),
            ],
            1,
        )
        err = delta.mean(1)
        low = np.linalg.solve(A[:, :3], -A[:, 3])
        high = np.linalg.solve(B[:, :3], -B[:, 3])
        u, v = low - x, high - x
        angle = np.linalg.norm(np.cross(u, v), axis=1) / np.maximum(
            1.0e-7, np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1)
        )
        filt = (
            (err < 1.07)
            & (q[:, 4] > 0.248)
            & (angle > 0.058)
            & (e > 3.0)
            & (e < 29.0)
            & (n > 4.8)
            & (n < 24.15)
            & (z > 10.31)
            & (z < 20.85)
        )
        w = (np.clip(angle / 0.221, 0.15, 1) ** 1.42) * q[:, 4] ** 1.18 * np.exp(-((err / 0.69) ** 2))
        rows.append(np.c_[x, w][filt].astype("f"))
        print(
            a,
            b,
            np.sum(filt),
            np.sum(filt & (e < 7) & (n > 8) & (n < 16)),
            np.percentile(angle[filt], [10, 90]).round(3),
            flush=True,
        )
    data = np.vstack(rows)
    np.save(WORK / "surface.npy", data)
    print("total", len(data))


if __name__ == "__main__":
    for (i, j), q in data().items():
        np.save(WORK / f"q{i}-{j}.npy", q.astype("f"))
    v = np.concatenate([np.zeros(7)] + [seed(24, 76, k) for k in S[2:]])
    fit(prep(v), v)
    measure()
