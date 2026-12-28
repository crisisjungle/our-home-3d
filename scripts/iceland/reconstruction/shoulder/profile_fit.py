"""Fit one masked vertical update to fixed, independently calibrated shoulder profiles."""

import hashlib
import json
from pathlib import Path

import numpy as np
from geo import ROOT, Ground
from scipy.ndimage import laplace
from scipy.optimize import minimize
from scipy.spatial import cKDTree


def digest(mat):
    return hashlib.sha256(mat.tobytes()).hexdigest()


def read(p):
    return json.loads(Path(p).read_bytes())


def write(p, v):
    Path(p).write_text(json.dumps(v, separators=(",", ":")))


def ramp(a, b, x):
    v = np.clip((x - a) / (b - a), 0.0, 1.0)
    return v * v * (3.0 - 2.0 * v)


spec = {
    "kind": "south-shoulder",
    "parent": 7,
    "e": 255,
    "n": 1416,
    "pitch": 0.5,
    "nx": 55,
    "ny": 133,
    "unit": 0.06,
}


def inputs(samples, detail=None):
    g = Ground()
    data = read(detail or ROOT / "web/iceland/detail.json")
    g.details([p for p in data if p["kind"] != spec["kind"]])
    assert g.layers[7][:3] == (0.5, 108, 1960)
    x, y = np.meshgrid(np.arange(255, 282.1, 0.5), np.arange(1416, 1349.9, -0.5))
    h = g.height(x, y).astype("d")
    assert np.all(h == g._at(g.layers[7], x, y))
    pts = np.c_[x.ravel(), y.ravel(), h.ravel()]
    d = cKDTree(np.array(samples["anchors"])[:, :2]).query(pts[:, :2])[0]
    return pts, d, h.shape


def field(pts, d, fade, side):
    e, n, h = pts.T
    # Limit the upper shoulder to the continuation of the surveyed crest,
    # with a tighter taper against the already observed climber-side rim.
    narrow = ramp(1399.0, 1411.0, n)
    ed = ramp(0.0, side - (side - 1.3) * narrow, e - 255.0) * ramp(0.0, side, 282.0 - e)
    nd = ramp(0.0, 6.0, n - 1350.0) * ramp(0.0, 3.55, 1416.0 - n)
    cap = (
        460.66 + 0.32 * np.minimum(n - 1411.0, 0.0) - 0.08 * np.maximum(e - 259.0, 0.0)
    )
    # Height taper only next to the crest, not further downslope.
    cap = cap + 6.5 * ramp(1390.0, 1378.0, n)
    guard = 1.0 - ramp(265.0, 270.0, e) * ramp(1394.0, 1407.0, n)
    mask = (
        ed
        * nd
        * ramp(423.0, 431.0, h)
        * np.clip((cap - h) / 7.2, 0.0, 1.0)
        * ramp(0.65, fade, d)
        * guard
    )
    x, y = np.meshgrid(np.arange(256, 282, 4), np.arange(1354, 1416, 5))
    xx = x.ravel()[None, :]
    yy = y.ravel()[None, :]
    b = np.exp(-0.5 * (((e[:, None] - xx) / 4.3) ** 2 + ((n[:, None] - yy) / 6.5) ** 2))
    return b * (mask / b.sum(1))[:, None], x.shape


def table(pts, samples):
    arrays = []
    for key in samples["train"]:
        view = samples["views"][key]
        P = np.array(view["P"])
        A = np.array(view["rows"])
        A = A[(A[:, 8] > 424) & (A[:, 8] < 459) & (A[:, 9] > 0)]
        pix = A[:, :2]
        axis = A[:, 2:4]
        q = pts @ P[:, :3].T + P[:, 3]
        xy = q[:, :2] / q[:, 2:]
        jac = (P[:2, 2] - xy * P[2, 2]) / q[:, 2:]
        U = xy[None, :, 0] - pix[:, None, 0] - 0.5
        V = xy[None, :, 1] - pix[:, None, 1] - 0.5
        nx, ny = axis.T[:, :, None]
        base = nx * U + ny * V
        side = -ny * U + nx * V
        j0 = nx * jac[:, 0] + ny * jac[:, 1]
        j1 = -ny * jac[:, 0] + nx * jac[:, 1]
        penalty = 0.25
        origin = base - penalty * side**2
        gain = j0 - 2.0 * penalty * side * j1
        bend = -penalty * j1**2
        at = np.clip(-0.5 * gain / np.minimum(-1.0e-10, bend), 0.0, 7.5)
        best = origin + at * (gain + at * bend)
        idx = np.argpartition(-best, 620, axis=1)[:, :620]
        c0, c1, c2 = [np.take_along_axis(a, idx, axis=1) for a in (origin, gain, bend)]
        # The old raster may protrude a fraction of a pixel beyond this subset.
        shift = np.maximum(c0.max(1), np.minimum(0.0, A[:, 4]) - 0.75)
        target = np.clip(A[:, 5] - A[:, 4] - 0.76 * view["bias"], 0.0, 12.0)
        arrays.append(
            (
                idx,
                c0 - shift[:, None],
                c1,
                c2,
                target,
                np.full(len(A), 1.0 / len(A) / len(samples["train"])),
            )
        )
    return tuple(map(np.vstack, zip(*[a[:4] for a in arrays]))) + tuple(
        map(np.concatenate, zip(*[a[4:] for a in arrays]))
    )


def fit(pts, d, shape, samples, a):
    b, kshape = field(pts, d, a.fade, a.side)
    idx, c0, c1, c2, target, weights = table(pts, samples)
    M = len(pts)

    def evaluate(w):
        h = b @ w
        z = h[idx]
        score = c0 + z * (c1 + z * c2)
        # Soft maximum across outward projections. Normal residues use a Huber-like loss.
        temp = 0.31
        pmax = score.max(1)
        ex = np.exp(np.maximum(-60.0, (score - pmax[:, None]) / temp))
        total = ex.sum(1)
        residual = pmax + temp * np.log(total) - ref - target
        rho = np.sqrt(1.0 + (residual / 3.0) ** 2)
        loss = 18.0 * np.sum(weights * (rho - 1.0))
        ds = weights * 2.0 * residual / rho / total
        dx = ds[:, None] * ex * (c1 + 2.0 * z * c2)
        grad = np.bincount(idx.ravel(), dx.ravel(), minlength=M)
        hh = h.reshape(shape)
        # .5 m lattice. Suppress steep new faces and abrupt bends independent of coverage.
        dhx = np.diff(hh, axis=1) * 2.0
        dhy = np.diff(hh, axis=0) * 2.0
        L = laplace(hh) * 4.0
        loss += a.slope * (np.sum(dhx**2) + np.sum(dhy**2)) / M + a.curve * np.mean(
            L**2
        )
        grad += 2.0 / M * (-a.slope * L + a.curve * 4.0 * laplace(L)).ravel()
        coeff = w.reshape(kshape)
        loss += 0.014 * np.mean(w * w) + 0.093 * (
            np.sum(np.diff(coeff, axis=0) ** 2) + np.sum(np.diff(coeff, axis=1) ** 2)
        ) / len(w)
        der = b.T @ grad + (2.0 / len(w)) * (0.014 * w - 0.093 * laplace(coeff).ravel())
        return loss, der

    init = np.full(b.shape[1], 3.7)
    ref = c0.max(1)
    ref = ref + 0.31 * np.log(
        np.exp(np.maximum(-60.0, (c0 - ref[:, None]) / 0.31)).sum(1)
    )
    sol = minimize(
        evaluate,
        init,
        jac=True,
        bounds=[(0.0, a.cap)] * len(init),
        method="L-BFGS-B",
        options={"maxiter": 160, "ftol": 1e-9},
    )
    if not sol.success:
        print("WARNING", sol.message)
    print("loss", round(sol.fun, 5), "niter", sol.nit)
    return (b @ sol.x).reshape(shape)


def limit(pts, shape, samples):
    # For protected directions, find the first height that would project past
    # the old skyline in the local normal frame, with no use of target images.
    cap = np.full(len(pts), 7.45)
    for key in samples["guard"]:
        view = samples["views"][key]
        P = np.array(view["P"])
        A = np.array(view["rows"])
        q = pts @ P[:, :3].T + P[:, 3]
        xy = q[:, :2] / q[:, 2:]
        jac = (P[:2, 2] - xy * P[2, 2]) / q[:, 2:]
        U = xy[None, :, 0] - A[:, None, 0] - 0.5
        V = xy[None, :, 1] - A[:, None, 1] - 0.5
        nx, ny = A[:, 2:4].T[:, :, None]
        side = -ny * U + nx * V
        c = nx * U + ny * V - 0.22 * side**2
        j0 = nx * jac[:, 0] + ny * jac[:, 1]
        j1 = -ny * jac[:, 0] + nx * jac[:, 1]
        b = j0 - 0.44 * side * j1
        a = 0.22 * j1**2
        floor = np.maximum(c.max(1), A[:, 4] - 0.13)
        c = floor[:, None] - c
        valid = (b > 0.0) & (b * b > 4 * a * c)
        item = np.full_like(c, 7.45)
        item[valid] = 2 * c[valid] / (b[valid] + np.sqrt((b * b - 4 * a * c)[valid]))
        cap = np.minimum(cap, item.min(0))
    # Avoid hard kinks at camera protection boundaries.
    from scipy.ndimage import gaussian_filter, minimum_filter

    cap = cap.reshape(shape)
    low = gaussian_filter(minimum_filter(cap, size=3), 1.5)
    return np.minimum(cap, low)


def smooth(pts, d, shape, h, samples):
    e, n, old = pts.T
    e, n, old, dist = [z.reshape(shape) for z in (e, n, old, d)]
    # A free grid solves the narrow crest tie-in after broad coefficient fitting.
    # Suppress new uphill-facing creases, preserve local roughness on the shoulders.
    edge = (
        ramp(0.0, 1.5, 282.0 - e) * ramp(0.0, 2.5, 1416.0 - n) * ramp(0.65, 3.2, dist)
    )
    cap = np.minimum(7.45 * edge, np.maximum(460.7 - old, 0.0))
    cap *= ramp(422.0, 430.0, old) * (
        1.0 - ramp(265.0, 270.0, e) * ramp(1394.0, 1407.0, n)
    )
    cap = np.minimum(cap, limit(pts, shape, samples))
    cap[:, 0] = 0.0
    cap[-1] = 0.0
    alpha = ramp(1381.0, 1403.0, n) * ramp(270.0, 261.0, e)
    hinge = ramp(1388.0, 1406.0, n) * ramp(268.0, 257.0, e)
    front = ramp(1401.0, 1410.0, n) * ramp(1416.0, 1412.0, n)
    wish = (
        460.7 - 0.305 * np.maximum(1411.0 - n, 0.0) - 0.14 * np.maximum(e - 260.0, 0.0)
    )
    goal = h + front * ramp(266.0, 261.0, e) * np.clip(wish - old - h, 0.0, 7.0)
    alpha *= ramp(0.0, 0.8, cap)

    def measure(v):
        q = v.reshape(shape)
        face = old + q
        jump = q - goal
        prior = 1.0 + 1.65 * front * ramp(265.0, 260.0, e)
        lapq = laplace(q)
        lap = laplace(face)
        dX = np.diff(face, axis=1)
        dY = np.diff(face, axis=0)
        # The support climbs north to the plateau. Avoid an unintended second lip.
        xpen = np.maximum(0.0, dX - 0.11)
        ypen = np.maximum(0.0, dY - 0.12)
        wx = hinge[:, 1:]
        wy = hinge[1:, :]
        f = (
            np.sum(prior * jump**2)
            + 3.5 * np.sum((1.0 - alpha) * lapq**2)
            + 6.0 * np.sum(alpha * lap**2)
        )
        f += 22.0 * (np.sum(wx * xpen**2) + np.sum(wy * ypen**2))
        g = (
            prior * jump
            + 3.5 * laplace((1.0 - alpha) * lapq)
            + 6.0 * laplace(alpha * lap)
        )
        dx = 22.0 * wx * xpen
        dy = 22.0 * wy * ypen
        g[:, 1:] += dx
        g[:, :-1] -= dx
        g[1:] += dy
        g[:-1] -= dy
        return f, 2.0 * g.ravel()

    sol = minimize(
        measure,
        goal.ravel(),
        jac=True,
        bounds=list(zip(np.zeros(cap.size), cap.ravel())),
        method="L-BFGS-B",
        options={"maxiter": 250, "ftol": 1e-9},
    )
    print("smooth", round(sol.fun, 2), sol.nit, sol.success)
    return sol.x.reshape(shape)


def report(pts, d, shape, field):
    _e, _n, h = pts.T
    h = h.reshape(shape)
    delta = field.ravel()
    assert not np.any(delta[(d < 0.6) | (h.ravel() >= 461.0)])
    assert not np.any(field[[0, -1], :]) and not np.any(field[:, [0, -1]])
    assert np.max((h + field)[field > 0]) < 460.75
    grad = lambda z: np.hypot(*np.gradient(z, 0.5))
    slopes = np.percentile(grad(field), [90, 95, 99, 100])
    k = delta.argmax()
    print(
        "nodes",
        sum(delta > 0),
        "protected",
        sum(d == 0),
        "max",
        delta[k],
        pts[k],
        "grad",
        np.round(slopes, 2),
        "minmax ground",
        h.min(),
        h.max(),
    )
    return {
        "nodes": int(sum(delta > 0)),
        "anchors": int(sum(d == 0)),
        "max": float(delta[k]),
        "at": pts[k].tolist(),
        "slope": np.round(slopes, 4).tolist(),
        "source_sha": digest(h.astype("<f4")),
    }
