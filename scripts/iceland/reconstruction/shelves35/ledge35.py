"""Extend the rock beneath the last supported rows of crowning grass.

The western side of block 68 is visible in 84 and 68 with a relatively
short stereo baseline. Trust those pixels below the grass but keep the
83/84 surface where the better baseline saw the top. Camera 137 is an
independent comparison here and all the image poses are left alone.
"""

import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from depth import triangle_depth
from evaluate35 import scene
from geometry34 import centre, obs, screen
from ledge_pairs import pairs
from relief34 import EDGE, SOURCE, W, chart, export, location, smooth
from rig34 import matrices
from scipy.ndimage import gaussian_filter
from stereo35 import cross, keep, sam, stable


def clouds():
    sets = defaultdict(list)
    poses = matrices()
    for file, i, j, a, b in pairs():
        q = obs(file, i, j, a, b)
        q = q[(q[:, 4] > 0.33) & (q[:, 5] < 0.77)]
        if not len(q):
            continue
        A = poses[i]
        B = poses[j]
        p = cross(q[:, :4], A, B)
        r = sam(q, A, B)
        x, y, z = p.T
        ok = (x > 66.83) & (x < 71.33) & (y > -9.15) & (y < -3.25) & (z > 3.71) & (z < 9.4)
        ok &= stable(A, B, p, 3.91) & (abs(r) < 1.15)
        if np.any(ok):
            sets[i, j].append(np.column_stack((p[ok], q[ok], r[ok])))
    samples = {}
    for pair, groups in sets.items():
        q = np.vstack(groups)
        q = q[np.argsort(0.74 * q[:, 8] - q[:, 7])]
        samples[pair] = q[keep(q[:, 3:5], 1.78)]
    return samples


def build(sets):
    assert EDGE, "Set ICELAND_SOD_EDGE=1. Keep original survey separate."
    W.mkdir(exist_ok=True, parents=True)
    full = np.load(SOURCE / "relief.npz")
    grid = full["grid"]
    S, V, R = chart(grid)
    weight = np.zeros_like(R)
    cap = np.zeros_like(R)
    q = sets[84, 68]

    def locate(p):
        s, v, r = chart(p)
        i = np.rint((s - S[0, 0]) / 0.05).astype(int)
        j = np.rint((v - V[0, 0]) / 0.05).astype(int)
        return i, j, r

    i, j, r = locate(sets[83, 84])
    ok = (i >= 0) & (j >= 0) & (i < R.shape[1]) & (j < R.shape[0])
    np.add.at(cap, (j[ok], i[ok]), 1)
    anchor = gaussian_filter(np.minimum(1.0, cap), 1.18)
    i, j, r = locate(q)
    ok = (i >= 0) & (j >= 0) & (i < R.shape[1]) & (j < R.shape[0])
    i = i[ok]
    j = j[ok]
    r = r[ok]
    q = q[ok]
    rr = R.copy()
    for ell in [3.2, 1.96, 1.33, 0.8]:
        lam = (q[:, 7] ** 1.25) * np.exp(-0.71 * q[:, 9] ** 2 - 0.37 * q[:, 8] ** 2)
        lam /= 1 + ((r - rr[j, i]) / 0.131) ** 2
        den = np.zeros_like(R)
        z = np.zeros_like(R)
        np.add.at(z, (j, i), r * lam)
        np.add.at(den, (j, i), lam)
        counts = np.minimum(1.0, den / 0.3)
        d = gaussian_filter(counts, ell)
        mean = gaussian_filter(z / np.maximum(den, 1.0e-7) * counts, ell)
        rr = (mean + 0.018 * rr) / (0.018 + d)
        weight = np.maximum(weight, smooth(0.029, 0.34, d))
    edge = (
        smooth(4.48, 4.82, S) * smooth(6.2, 5.62, S) * smooth(4.39, 4.97, V) * smooth(6.71, 6.15, V)
    )
    w = edge * smooth(0.0, 0.78, gaussian_filter(weight, 1.12)) * (1 - smooth(0.006, 0.17, anchor))
    mm = np.rint(1000 * (R + w * np.clip(rr - R, 0.0, 0.36))).astype("<i2")
    change = mm.astype(float) - np.rint(R * 1000.0)
    print(
        "supports",
        len(i),
        "cells",
        len(np.unique(i + j * 161)),
        "guard",
        len(sets[83, 84]),
        "changed",
        np.sum(change > 0),
        "mm",
        change.max(),
    )
    assert np.sum(change > 0) > 64 and change.max() <= 360
    fitted = location(S, V, mm * 0.001)
    export(mm, W / "sod.json")
    np.savez_compressed(W / "relief.npz", grid=fitted, weight=w)


def assess(sets, folders):
    poses = matrices()
    for (i, j), cloud in sets.items():
        # Use the same native 5 px grid for overlapping crops. Retain
        # only the final metre of the lip, excluding the main wall.
        q = cloud[(cloud[:, 0] > 67.06) & (cloud[:, 7] > 0.36)]
        if len(q) < 250:
            continue
        q = q[keep(q[:, 3:5], 5.0)]
        if len(q) < 20:
            continue
        P = poses[i].copy()
        origin = q[:, 3:5].min(0) - 8
        P[:2] -= origin[:, None] * P[2]
        uv = q[:, 3:5] - origin
        x, y = np.int32(uv).T
        w, h = x.max() + 8, y.max() + 8
        r = np.column_stack((uv, np.ones(len(q)))) @ np.linalg.inv(P[:, :3]).T
        out = []
        for folder in folders:
            d = None
            for t in scene(Path(folder)):
                d = triangle_depth(t, P, w, h, d)
            xyz = centre(P) + d[y, x, None] * r
            err = np.linalg.norm(screen(poses[j], xyz) - q[:, 5:7], axis=1)
            out.append(np.round(np.percentile(err, [50, 90]), 3).tolist())
        print(i, j, len(q), out)


if __name__ == "__main__":
    sets = clouds()
    if len(sys.argv) > 1:
        assess(sets, sys.argv[1:])
    else:
        build(sets)
