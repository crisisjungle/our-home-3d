"""Refine exposed eastings on the sloping flake above the upper pool.

The wall is overhung and cannot be represented by a height field. Cast
rays along the east axis on the actual triangle indices and update only
the vertices local to depth observations. The 2021 lip, grass roots, wrap
and water contact are fixed. Photos of the bank from below are held out.
Run on the unmodified export produced by elbow.py + overlook-mesh.cjs.
"""

import base64
import json
import zlib

import numpy as np
from banks import smooth
from depth import centre
from elbow import MATCHES, WEB, prior, samples
from elbow_color import chart
from facet_views import DIR, cameras, links
from nose_views import cross, sam
from scipy.sparse import coo_matrix, csr_matrix, diags
from scipy.sparse.linalg import spsolve

CREDIT = (
    " Additional flake geometry based on Lee Vilenski, Grundarfjörður waterfall, Iceland "
    "(CC BY-SA 4.0), Thomas Heins, Kirkjufell (55443825831) (CC BY 4.0), and "
    "Joe deSousa, Mt. Kirkjufell, Grundarfjörður, Iceland (45524177525) (CC0)."
)


def measurements():
    points = []
    M = cameras()
    for (a, b), p in links(1.57, 0.254, 0.94, 6.0):
        # Symmetric point to epipolar line distance in native pixels.
        ep = np.sqrt(
            (sam(p, M[a], M[b]) ** 2 + sam(p[:, [2, 3, 0, 1]], M[b], M[a]) ** 2) / 2
        )
        xyz = cross(p, M[a], M[b])
        e, n, h = xyz.T
        va, vb = xyz - centre(M[a]), xyz - centre(M[b])
        cos = np.sum(va * vb, axis=1) / (
            np.linalg.norm(va, axis=1) * np.linalg.norm(vb, axis=1)
        )
        sn = np.sqrt(np.maximum(0.000001, 1.0 - cos * cos))
        take = (
            (e > 1.16)
            & (e < 4.63)
            & (n > -19.0)
            & (n < -11.4)
            & (h > 13.46)
            & (h < 20.46)
        )
        take &= (abs(e - prior(n, h)) < 1.223) & (sn > 0.044) & (ep < 1.672)
        cells = np.flatnonzero(take)
        if not len(cells):
            continue
        weight = sn * p[:, 4] * np.exp(-0.49 * (ep**2 + p[:, 5] ** 2))
        extra = np.column_stack(
            [np.full(len(p), a), np.full(len(p), b), ep, sn, weight]
        )
        points.append(np.c_[xyz[cells], extra[cells]])
    return np.concatenate(points).astype("f")


def triangles(g):
    v = np.arange(g.shape[0] * g.shape[1]).reshape(g.shape[:2])
    row = v[:-1, :-1].ravel()
    nx = g.shape[1]
    return np.vstack(
        [
            np.column_stack([row, row + 1, row + nx]),
            np.column_stack([row + nx, row + 1, row + 1 + nx]),
        ]
    )


def operator(grid, z):
    # Acceleration by 10 cm north/up bins, with a separate entry for
    # each face touching the query bin. Keep the easternmost intersection.
    idx = triangles(grid)
    cells = grid.reshape(-1, 3)[idx].astype(float)
    q = z[:, 1:3].astype(float)
    low = np.floor(q.min(0) * 10.0).astype(int)
    span = np.floor(q.max(0) * 10.0).astype(int) + 1 - low
    key = (np.floor(q * 10.0).astype(int) - low) @ np.array([span[1], 1])
    order = np.argsort(key, kind="stable")
    group, first, size = np.unique(key[order], return_index=True, return_counts=True)
    uv = cells[:, :, 1:]
    a = np.maximum(np.floor(np.min(uv, 1) * 10).astype(int) - low, 0)
    b = np.minimum(np.floor(np.max(uv, 1) * 10).astype(int) + 1 - low, span)
    count = np.maximum(b - a, 0)
    n = count.prod(1)
    row = np.repeat(np.arange(len(n)), n)
    k = np.arange(len(row)) - (n.cumsum() - n)[row]
    at = a[row] + np.stack([k // count[row, 1], k % count[row, 1]], 1)
    code = at @ np.array([span[1], 1])
    by = np.argsort(code)
    start = np.searchsorted(code[by], group)
    end = np.searchsorted(code[by], group, side="right")
    p, x, y = np.moveaxis(uv, 1, 0)
    u = x - p
    v = y - p
    det = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
    ok = np.abs(det) > 1.0e-11
    east = cells[:, :, 0]
    winner = np.full(len(z), -1)
    wt = np.zeros((len(z), 3))
    for i, c, f, t in zip(first, size, start, end, strict=True):
        cut = row[by[f:t]]
        cut = cut[ok[cut]]
        if not len(cut):
            continue
        ids = order[i : i + c]
        dx, dy = np.moveaxis(q[ids, None, :] - p[cut], 2, 0)
        s = (dx * v[cut, 1] - dy * v[cut, 0]) / det[cut]
        t = (dy * u[cut, 0] - dx * u[cut, 1]) / det[cut]
        a, b, d = east[cut].T
        depth = np.where(
            (s >= -1.0e-7) & (t >= -1.0e-7) & (s + t <= 1.0000001),
            a + (b - a) * s + (d - a) * t,
            -np.inf,
        )
        best = depth.argmax(1)
        r = np.arange(c)
        hits = np.isfinite(depth[r, best])
        winner[ids[hits]] = cut[best[hits]]
        wt[ids, 1:] = np.c_[s[r, best], t[r, best]]
    wt[:, 0] = 1.0 - wt[:, 1] - wt[:, 2]
    wt[winner < 0] = 0.0
    return csr_matrix(
        (wt.ravel(), idx[winner].ravel(), 3 * np.arange(len(z) + 1)),
        shape=(len(z), grid.shape[0] * grid.shape[1]),
    )


def fit(g, q):
    xyz = g.reshape(-1, 3)
    e, n, h = xyz.T
    # Stay clear of the corner between the upper shelf, wet pocket,
    # water and old soil chart. Keep all grass roots fixed.
    gate = (
        smooth(-17.94, -16.78, n)
        * smooth(-11.84, -12.54, n)
        * smooth(13.83, 14.34, h)
        * smooth(19.22, 18.86, h)
    )
    active = gate > 0.001
    a = operator(g, q)
    base = a @ e
    vmask = (abs(q[:, 0] - base) < 0.243) & (a @ active.astype(float) > 0.001)
    mat = a[vmask][:, active]
    gap = q[vmask, 0] - base[vmask]
    # Cap repeated points on a single chip. Approximate inverse depth
    # variance using squared sine of the convergence angle. Give the
    # original fixed southern reference (#76) additional weight.
    w = q[vmask, 7].astype(float)
    w *= q[vmask, 6] / 0.48
    w *= np.where((q[vmask, 3] == 76) | (q[vmask, 4] == 76), 1.6, 0.61)
    mass = mat.T @ w
    inv = 1.0 / np.maximum(1.0, mass / 11.8)
    w *= mat @ inv
    edge = triangles(g)
    i = np.r_[edge[:, 0], edge[:, 1], edge[:, 2]]
    j = np.r_[edge[:, 1], edge[:, 2], edge[:, 0]]
    # Regularize displacement within one stone, only weakly across
    # a rupture. Outside the solve region zero displacement is fixed.
    k = 0.48 / (1.0 + ((e[i] - e[j]) / 0.053) ** 2)
    penalty = coo_matrix(
        (np.r_[k, k, -k, -k], (np.r_[i, j, i, j], np.r_[i, j, j, i])),
        shape=(len(e), len(e)),
    ).tocsr()
    penalty = penalty[active][:, active] + diags(0.139 + 0.328 / (gate[active] + 0.028))
    delta = np.zeros(active.sum())
    for sigma in [0.073, 0.041, 0.024, 0.017, 0.013]:
        residual = gap - mat @ delta
        weights = w / (1.0 + (residual / sigma) ** 2)
        normal = mat.T @ mat.multiply(weights[:, None]) + penalty
        delta = spsolve(normal.tocsc(), mat.T @ (gap * weights))
    out = np.zeros_like(e)
    # Keep 35 percent of the original range. The two #24 comparison
    # pairs were used for this choice and are tuning checks.
    out[active] = 0.65 * np.clip(delta, -0.112, 0.112) * gate[active]
    out = np.rint(out * 1000.0).astype("i1")
    area = (
        (q[:, 1] > -16.76)
        & (q[:, 1] < -12.54)
        & (q[:, 2] > 14.34)
        & (q[:, 2] < 18.86)
        & (base > 0.0)
    )
    new = base + a @ (out * 0.001)
    return out.reshape(g.shape[:2]), {
        "all": len(q),
        "core": int(area.sum()),
        "used": int(vmask.sum()),
        "updated": int(np.count_nonzero(out)),
        "maximum_mm": int(abs(out).max()),
        "before": np.quantile(abs((base - q[:, 0])[area]), [0.5, 0.9])
        .round(5)
        .tolist(),
        "after": np.quantile(abs((new - q[:, 0])[area]), [0.5, 0.9]).round(5).tolist(),
    }


def validation(g, d):
    out = {}
    for pair in [(76, 24), (135, 24)]:
        _, q, _err = samples(*pair, MATCHES[pair], 0.25, 1.03, 3, 2.04)
        e, n, h = q.T
        valid = (
            (n > -16.76)
            & (n < -12.54)
            & (h > 14.34)
            & (h < 18.86)
            & (e > 1.35)
            & (e < 4.73)
        )
        q = q[valid]
        a = operator(g, q)
        base = a @ g[:, :, 0].ravel()
        keep = base > 0.0
        new = base + a @ (d.ravel() * 0.001)

        def stats(z, q=q, keep=keep):
            return np.quantile(abs((z - q[:, 0])[keep]), [0.5, 0.9]).round(5).tolist()

        out[str(pair)] = {
            "rays": len(q),
            "hits": int(keep.sum()),
            "before": stats(base),
            "after": stats(new),
        }
    return out


def run():
    p = WEB / "elbow.json"
    obj = json.loads(p.read_text())
    if "facets" in obj:
        raise ValueError(
            "Regenerate unrefined elbow.py and overlook-mesh.cjs outputs first"
        )
    g = chart()
    q = measurements()
    d, report = fit(g, q)
    report["validation"] = validation(g, d)
    print(report)
    (DIR / "fit.json").write_text(json.dumps(report, indent=1) + "\n")
    (DIR / "offsets.bin").write_bytes(d.tobytes())
    obj["facets"] = base64.b64encode(zlib.compress(d.tobytes(), 9)).decode()
    obj["credit"] += CREDIT
    (DIR / "elbow.json").write_text(json.dumps(obj, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    run()
