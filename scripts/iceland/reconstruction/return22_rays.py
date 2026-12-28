"""Orthographic rays on the merged directed wall and pier meshes.
The acceleration structure is a grid in N,Z. No heights are resampled.
"""

from pathlib import Path
import os
import numpy as np
from return22_match import PAIRS

raw = Path(os.getenv("RETURN_DIR", "work/return22"))


def mesh(tag, name):
    return np.fromfile(tag / f"{name}.bin", "<f4").reshape(-1, 3, 3)


def cast(triangles, nz):
    # Group rays by decimetre. Intersect only triangles whose North/Up
    # bounding boxes meet the group's cell. Use exact barycentric weights.
    scale = 10.0
    low = np.floor(nz.min(0) * scale).astype(int)
    bound = np.floor(nz.max(0) * scale).astype(int) + 1 - low
    pq = np.floor(nz * scale).astype(int) - low
    ids = pq[:, 0] * bound[1] + pq[:, 1]
    order = np.argsort(ids, kind="stable")
    groups, first, sizes = np.unique(ids[order], return_index=True, return_counts=True)
    r = triangles[:, :, [1, 2]].astype("d")
    a = np.maximum(np.floor(np.min(r, axis=1) * scale).astype(int) - low, 0)
    b = np.minimum(np.floor(np.max(r, axis=1) * scale).astype(int) - low + 1, bound)
    span = np.maximum(b - a, 0)
    cells = span.prod(1)
    ix = np.repeat(np.arange(len(r)), cells)
    row = np.arange(len(ix)) - (cells.cumsum() - cells)[ix]
    x = a[ix, 0] + row // span[ix, 1]
    y = a[ix, 1] + row % span[ix, 1]
    seen = x * bound[1] + y
    sort = np.argsort(seen, kind="stable")
    begin = np.searchsorted(seen[sort], groups)
    end = np.searchsorted(seen[sort], groups + 1)
    candidates = ix[sort]
    p, q, t = r.transpose(1, 0, 2)
    u = q - p
    v = t - p
    det = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
    valid = np.abs(det) > 1e-11
    den = np.where(valid, det, 1.0)
    h = triangles[:, :, 0].astype("d")
    e = np.full(len(nz), np.nan)
    for start, size, left, right in zip(first, sizes, begin, end):
        cuts = candidates[left:right]
        cuts = cuts[valid[cuts]]
        if len(cuts) == 0:
            continue
        idx = order[start : start + size]
        dx, dy = np.moveaxis(nz[idx, None, :] - p[cuts], 2, 0)
        m = (dx * v[cuts, 1] - dy * v[cuts, 0]) / den[cuts]
        n = (dy * u[cuts, 0] - dx * u[cuts, 1]) / den[cuts]
        a, b, c = h[cuts].T
        out = np.where(
            (m >= -1e-7) & (n >= -1e-7) & (m + n < 1.0000001), a + (b - a) * m + (c - a) * n, -np.inf
        )
        e[idx] = out.max(axis=1)
    e[~np.isfinite(e)] = np.nan
    return e


def report(tag):
    out = {}
    regions = {
        "broad": (13.1, 20.7, 3.0, 10.5),
        "face": (13.97, 18.2, 4.32, 8.84),
        "notch": (15.32, 18.2, 7.6, 8.84),
        "turn": (18.2, 20.7, 4.32, 8.84),
        "toe": (13.97, 20.7, 3, 4.32),
        "top": (13.97, 20.7, 8.84, 10.5),
    }
    surfaces = np.vstack([mesh(tag, "bank"), mesh(tag, "sill")])
    for kind, pairs in [("control", PAIRS[:5]), ("check", PAIRS[5:])]:
        q = np.concatenate([np.load(raw / f"s-{a}-{b}.npy")[:, :3] for a, b in pairs]).astype("d")
        q = q[(q[:, 0] > 57) & (q[:, 0] < 65)]
        e, n, z = q.T
        delta = cast(surfaces, q[:, 1:]) - e
        stats = {}
        for name, (n0, n1, z0, z1) in regions.items():
            v = delta[(n >= n0) & (n < n1) & (z >= z0) & (z < z1)]
            obs = v[np.isfinite(v)]
            q50, q90, q95 = np.quantile(np.abs(obs), [0.5, 0.9, 0.95]).round(4) if len(obs) else [None] * 3
            stats[name] = dict(
                total=len(v), hits=len(obs), missed=len(v) - len(obs), median=q50, p90=q90, p95=q95
            )
        print(tag, kind, [(k, v["total"], v["median"], v["p90"], v["missed"]) for k, v in stats.items()])
        # Nearly horizontal turf and crest surfaces need a vertical test.
        # Keep the horizontal misses visible in the report above as well.
        top = q[(q[:, 1] >= 13.97) & (q[:, 1] < 20.7) & (q[:, 2] >= 8.84) & (q[:, 2] < 10.5)]
        dz = cast(surfaces[:, :, [2, 0, 1]], top[:, :2]) - top[:, 2]
        valid = np.abs(dz[np.isfinite(dz)])
        stats["topVertical"] = dict(
            total=len(dz),
            hits=len(valid),
            missed=len(dz) - len(valid),
            median=float(np.median(valid)),
            p90=float(np.quantile(valid, 0.9)),
        )
        out[kind] = stats
    return out
