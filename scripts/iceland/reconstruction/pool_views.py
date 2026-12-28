"""Recover two original, low elevation wide-angle views of the upper pool.

Resection in native pixel coordinates with two weak radial distortion terms.
This is a local coordinate system. Far silhouettes and fascia marks serve
as diagnostics, not absolute survey controls. Tests exclude spatial cells
from resection in the new camera, with the earlier 84/135 solution fixed.
Overlapping crops are subsampled together, never counted as new cameras.
"""

import json

import cv2
import numpy as np
from alcove_views import SIZE, join, matrix, posts135, sam, score, screen, single
from elbow_views import EAST, OUT, M, cross, flip, series
from geo import axes, decompose
from scipy.optimize import least_squares
from tie import camera

DIMS = {**SIZE, 76: (4496, 3000), 24: (5472, 3648)}
MATCHES = {
    (76, 135): "pa pb pc pd pe qa qb qc qd qe qy",
    (76, 84): "pg ph pi qm qn qo qp",
    (76, 83): "pj pk",
    (76, 24): "pt pq qf qg qh qi",
    (135, 24): "pu qj qk ql",
}
FAR_76 = "pf qz"
FAR_24 = "pr ps"
DIVIDER = "qs qt qu qv qw"
POSTS = np.array([[756, 1194], [480, 1177], [150, 1191], [503, 1206]], float)


def persp(k, p):
    return camera(p, DIMS[k])


def warp(k, p, x):
    if k not in (24, 76):
        return x
    c = np.array(DIMS[k]) * 0.5
    z = x - c
    r = np.sum(z * z, axis=-1, keepdims=True) / (c[0] * c[0])
    return z * (1.0 + r * (p[7] + r * p[8])) + c


def rect(k, p, x):
    if k not in (24, 76):
        return x
    y = x
    for _ in range(5):
        y = y + x - warp(k, p, y)
    return y


def ideal(k, p, u):
    return np.column_stack([rect(k, p, u[:, :2]), u[:, 2:]])


def fixed():
    refit = json.loads((OUT / "calibration.json").read_text())["refit"]
    return {**M, 135: matrix(135, np.array(refit["pose"]))}


def recovered():
    data = json.loads((OUT / "oblique.json").read_text())["fit"]
    p = {k: np.array(data[str(k)]["model"]) for k in [76, 24]}
    return {**fixed(), **{k: persp(k, v) for k, v in p.items()}}, p


def test_cell(u):
    return (u[:, 0] // 104 + u[:, 1] // 91 * 3) % 5 == 3


def tie_points(k, P, models):
    # Match pixels in the intermediate view. Do not reuse the current
    # camera to triangulate the control to which it will be compared.
    controls = []
    if k == 76:
        a, b = 135, 84
        joins = [(EAST, MATCHES[76, 135])]
    else:
        a, b = 76, 135
        joins = [(MATCHES[76, 135], MATCHES[76, 24]), (FAR_76, FAR_24)]
    for ab, ak in joins:
        u = single(series(ab, 0.28, 0.96), 3.0)
        w = ideal(a, models.get(a), u)
        z = cross(w, P[a], P[b])
        ok = abs(sam(w, P[a], P[b])) < 2.5
        v, r = join(
            u,
            series(ak, 0.26, 1.05),
            1.51,
            cols=slice(2, 4) if k == 76 else slice(0, 2),
        )
        y = r[:, :2] if k == 76 else r[:, 2:4]
        good = ok & v
        controls.append(np.c_[z[good], y[good]])
    x = np.vstack(controls)
    ij = np.unique(
        (x[:, 3:5] // (8 if k == 76 else 12)).astype(int), axis=0, return_index=True
    )[1]
    return x[ij]


def initial(k, x):
    f = {76: 2110.0, 24: 3185.0}[k]
    c, d = np.array(DIMS[k]) * 0.5
    cv2.setRNGSeed(717)
    ok, r, t, _ = cv2.solvePnPRansac(
        np.ascontiguousarray(x[:, :3]),
        np.ascontiguousarray(x[:, 3:5]),
        np.array([[f, 0.0, c], [0.0, f, d], [0.0, 0.0, 1.0]]),
        None,
        flags=cv2.SOLVEPNP_EPNP,
        iterationsCount=680,
        reprojectionError=15.0,
    )
    if not ok:
        raise ValueError(f"Resection failed in {k}")
    A = cv2.Rodrigues(r)[0]
    p = np.r_[-A.T @ t[:, 0], decompose(A), f]

    def err(p):
        return (screen(persp(k, p), x[:, :3]) - x[:, 3:5]).ravel()

    o = least_squares(err, p, loss="cauchy", f_scale=5.0, x_scale="jac", max_nfev=180).x
    return np.r_[o, 0.0, 0.0]


def measurements(k, models):
    if k == 76:
        obs = [
            (135, MATCHES[76, 135], 17, 1.42),
            (135, FAR_76, 20, 2.15),
            (84, MATCHES[76, 84], 14, 0.51),
            (83, MATCHES[76, 83], 16, 0.93),
            (84, "py pw", 21, 1.31),
            (83, "pz", 19, 1.42),
        ]
    else:
        obs = [
            (135, MATCHES[135, 24], 21, 0.96),
            (135, "pv", 27, 1.9),
            (76, MATCHES[76, 24], 21, 0.92),
            (76, FAR_24, 29, 1.52),
        ]
    out = []
    for b, key, step, s in obs:
        u = series(key, 0.31, 0.96)
        if k == 24:
            u = flip(u)
        u = single(u, step)
        u[:, 2:4] = rect(b, models.get(b), u[:, 2:4])
        out.append((b, u, s, key.split()[0]))
    return out


def resect(k, P, models, block):
    x = tie_points(k, P, models)
    ctrl = ~test_cell(x[:, 3:]) if block else np.ones(len(x), bool)
    pp = initial(k, x[ctrl])
    obs = measurements(k, models)

    def residual(p, stats=False):
        A = persp(k, p)
        values = []
        metrics = {}
        for b, u, s, name in obs:
            a = ideal(k, p, u)
            e = sam(a, A, P[b])
            if stats:
                metrics[name + "-" + str(b)] = score(e[test_cell(u)] if block else e)
            else:
                values.append((e[~test_cell(u)] if block else e) / s)
        t = warp(k, p, screen(A, x[:, :3])) - x[:, 3:5]
        peak = warp(k, p, screen(A, np.array([[238, 1452, 463]]))) - (
            [2711, 533] if k == 76 else [2539, 970]
        )
        if k == 76:
            post = warp(k, p, screen(A, posts135()[:4, :3])) - POSTS
            values.append(
                post.ravel() / [31.0, 13.0, 31.0, 13.0, 39.0, 21.0, 39.0, 21.0] * 3.0
            )
            if stats:
                metrics["bridge"] = score(np.linalg.norm(post, axis=1))
        if stats:
            metrics["cycle"] = score(np.linalg.norm(t[~ctrl] if block else t, axis=1))
            metrics["summit_diagnostic"] = np.round(peak.ravel(), 2).tolist()
            return metrics
        values.append(t[ctrl].ravel() / (2.85 if k == 76 else 4.15))
        values.append(
            (p - pp) / [1.4, 1.4, 0.71, 0.054, 0.042, 0.033, 84.0, 0.014, 0.018]
        )
        return np.concatenate(values)

    f = least_squares(
        residual, pp, x_scale="jac", loss="soft_l1", f_scale=1.62, max_nfev=95
    )
    if not f.success:
        raise ValueError(f.message)
    p = f.x
    at = [
        *p[:3],
        *(p[:3] + 65 * axes(*p[3:6])[2]),
        np.rad2deg(2 * np.arctan(0.5 * DIMS[k][1] / p[6])),
        -p[5],
    ]
    report = {
        "control_count": len(x),
        "model": p.tolist(),
        "image": DIMS[k],
        "eye_target_vfov_roll": np.round(at, 7).tolist(),
        "initial": residual(pp, True),
        "after": residual(p, True),
    }
    return p, report


def solve():
    report = {}
    cv2.setNumThreads(2)
    for block in [True, False]:
        label = "block" if block else "fit"
        report[label] = {}
        P = fixed()
        models = {}
        for k in (76, 24):
            p, r = resect(k, P, models, block)
            models[k] = p
            P[k] = persp(k, p)
            print(label, k, r["control_count"], np.round(p, 5))
            print(
                "before/after",
                [
                    (
                        key,
                        round(q["absolute_q50_q90"][0], 3),
                        round(r["after"][key]["absolute_q50_q90"][0], 3),
                    )
                    for key, q in r["initial"].items()
                    if "diagnostic" not in key
                ],
            )
            report[label][k] = r
    (OUT / "oblique.json").write_text(json.dumps(report, indent=2) + "\n")


if __name__ == "__main__":
    solve()
