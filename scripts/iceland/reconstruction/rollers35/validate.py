"""Check actual, indexed seams and the changed footprint of the high stage."""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree


def files(root, key):
    meta = json.loads((root / (key + ".json")).read_text())
    x = np.fromfile(root / (key + ".vtx"), "f4").reshape(-1, 9)
    t = np.fromfile(root / (key + ".tri"), "u4").reshape(-1, 3)
    p = np.fromfile(root / (key + ".pos"), "f4").reshape(-1, len(x), 3)
    assert len(x) == meta["vertices"] and len(t) == meta["triangles"]
    assert len(p) == len(meta["times"]) == 19 and np.isfinite(p).all()
    return x, t, p, meta["times"]


def boundary(t):
    sides = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    edges, count = np.unique(np.sort(sides, axis=1), axis=0, return_counts=True)
    return edges[count == 1]


def shared(flow, pool):
    f, t, a, times = flow
    p, r, b, other = pool
    assert times == other
    fe, pe = boundary(t), boundary(r)
    h, k = np.unique(fe), np.unique(pe)
    ds, ix = cKDTree(p[k, :3]).query(f[h, :3])
    row, idx = h[ds < 1e-5], k[ix[ds < 1e-5]]
    keys = dict(zip(row, idx, strict=True))
    fs = {tuple(sorted([keys[i], keys[j]])) for i, j in fe if i in keys and j in keys}
    ps = set(map(tuple, pe.tolist()))
    assert len(row) == len(np.unique(idx)) == 47 and len(fs) == 46 and fs <= ps
    gap = float(np.abs(a[:, row] - b[:, idx]).max())
    assert gap < 1e-5
    return {"vertices": len(row), "segments": len(fs), "max_gap_m": gap}


def affected(key, now, old):
    f, t, a, times = now
    g, u, b, other = old
    assert times == other and np.array_equal(f, g) and np.array_equal(t, u)
    delta = a - b
    report = {"max_delta_m": float(np.abs(delta).max())}
    assert np.abs(delta[:, :, :2]).max() < 1e-5 and delta.min() > -1e-5
    if key[-1] != "2":
        assert report["max_delta_m"] < 1e-5
        return report
    # Test the full indexed triangles touching each displaced vertex at
    # every sampled instant, including unchanged neighbours. brinkFloor
    # has one lower plateau just south of the roller.
    mask = np.abs(delta[:, :, 2]).max(0) > 1e-5
    assert np.any(mask) and report["max_delta_m"] < 0.66
    if key == "flow2":
        assert np.all(f[mask, 5] == 0) and f[mask, 6].max() < 0
    tri = t[mask[t].any(1)]
    points = a[:, tri]
    e, n, z = points.transpose(3, 0, 1, 2)
    assert e.min() >= -6.91 and e.max() < 1.89 and n.max() < -1.5
    south = n.min(2) < -10.97
    assert not np.any(south & ((n.min(2) < -14.34) | (e.min(2) < -5.3)))
    clearance = float(np.min(np.where(south, 20.56, 21.36) - z.max(2)))
    assert clearance > 0.58
    report.update(
        vertices=int(mask.sum()),
        triangles=len(tri),
        highest_m=float(z.max()),
        min_reserve_m=clearance,
    )
    return report


def verify(root, prior=None):
    result = {}
    for stage in "012":
        keys = ("flow" + stage, "pool" + stage)
        pair = [files(root, key) for key in keys]
        result["join" + stage] = shared(*pair)
        if prior is not None:
            for key, now in zip(keys, pair, strict=True):
                result[key] = affected(key, now, files(prior, key))
    return result


if __name__ == "__main__":
    print(json.dumps(verify(*map(Path, sys.argv[1:])), indent=2))
