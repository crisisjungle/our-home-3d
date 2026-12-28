"""Independent height/depth chart for the overhang above the upper pool.

N,H are parameters on a nearly vertical wall. Positive range is east.
Use high and low images of the static outcrop, excluding water, people,
and the bridge. This surface does not extrapolate flow or the hidden bed.
Photo 24 is reserved for a geometric transfer check, never a range sample.
"""

import base64
import json
import zlib
from pathlib import Path

import numpy as np
from alcove_views import sam, screen, single
from banks import smooth
from elbow_views import CORNER, EAST, NORTH, OUT, cross, series
from geo import ROOT
from pool_views import DIMS, MATCHES, ideal, recovered, rect
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

WEB = ROOT / "web/iceland"
CREDIT = (
    "Kirkjufellsfoss, upper pool. CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ "
    "Triangulated, filtered and adapted from Jakub Hałun (Kirkjufellsfoss, Iceland, 20230505 1402 5192), "
    "Manuelarosi (Snæfellsnes 2025 02), CC BY-SA 4.0, photos by Joe deSousa and Koushik C, CC0. "
    "Profile registration to 2021 orthophotography, Náttúrufræðistofnun, CC BY 4.0. Gaps inferred."
)
WALL = np.array(
    json.loads(Path(__file__).with_name("brink-profile.json").read_text())["walls"][0]
)
LOW = -20.25
BOTTOM = 11.7
PITCH = 0.04
NY = 261
NX = 261
UNIT = 0.002
P, MODELS = recovered()


def samples(a, b, keys, c=0.27, d=1.0, step=2.65, tol=2.22):
    x = single(series(keys, c, d), step)
    u = ideal(a, MODELS.get(a), x)
    u[:, 2:4] = rect(b, MODELS.get(b), x[:, 2:4])
    v = sam(u, P[a], P[b])
    z = cross(u, P[a], P[b])
    keep = (abs(v) < tol) & np.all(np.isfinite(z), axis=1)
    return x[keep], z[keep], v[keep]


def scan():
    entries = []
    stats = {}
    for a, b, keys, weight, tol in [
        (76, 135, MATCHES[76, 135], 1.0, 1.94),
        (135, 84, EAST, 0.82, 1.53),
        (76, 84, MATCHES[76, 84], 0.87, 0.93),
        (76, 83, MATCHES[76, 83], 0.51, 1.92),
        (135, 145, CORNER, 0.88, 2.95),
        (84, 145, NORTH, 1.61, 1.53),
    ]:
        raw, z, r = samples(a, b, keys, tol=tol)
        e, n, h = z.T
        l = np.interp(n, *WALL.T[:2])
        height = np.interp(n, WALL[:, 0], WALL[:, 2])
        valid = (n > -19.48) & (n < -11.42) & (h > 13.3) & (h < height + 0.56)
        valid &= abs(e - l) < 1.34
        # Remove occluded spur samples and the back slope above the
        # near lip. Keep both lips of the deep notch in section.
        valid &= (e > 1.06) & (e < 4.81)
        t = np.flatnonzero(valid)
        uv = np.c_[n[t], h[t]]
        d, i = cKDTree(uv).query(uv, k=14, distance_upper_bound=0.23)
        med = np.nanmedian(np.r_[e[t], np.nan][i], axis=1)
        keep = (abs(e[t] - med) < 0.143) & (d[:, 5] < 0.107)
        m = t[keep]
        w = (
            weight
            * np.minimum(1.0, raw[m, 4] * 1.81)
            * np.exp(-0.47 * raw[m, 5] ** 2 - 0.45 * (r[m] / tol) ** 2)
        )
        entries.append(np.c_[z[m], w])
        stats[f"{a}-{b}"] = {"in_range": len(t), "retained": len(m)}
    return np.vstack(entries), stats


def prior(n, h):
    e = np.interp(n, *WALL.T[:2])
    # Shape of the ledge between observed sections. Two shadowed strips
    # underneath are weakly observed. Let both turn back into the bed.
    nose = smooth(-16.74, -14.68, n) * smooth(-11.48, -12.94, n)
    e += nose * (0.52 * smooth(17.68, 16.14, h) - 0.88 * smooth(15.94, 15.26, h))
    e -= 0.37 * smooth(14.27, 13.28, h)
    return e


def chart(pts):
    j, i = np.mgrid[:NY, :NX]
    n = LOW + PITCH * i
    h = BOTTOM + PITCH * j
    base = prior(n, h)
    e, y, z, weight = pts.T
    u = (y - LOW) / PITCH
    v = (z - BOTTOM) / PITCH
    ix = np.rint(u).astype(int)
    iy = np.rint(v).astype(int)
    support = np.zeros_like(base)
    residual = np.zeros_like(base)
    for sigma, limit, damping in [
        (10.0, 1.2, 0.015),
        (4.4, 0.48, 0.025),
        (2.1, 0.24, 0.018),
        (0.97, 0.099, 0.026),
        (0.64, 0.067, 0.049),
    ]:
        guess = map_coordinates(base + residual, [v, u], order=1, mode="nearest")
        delta = e - guess
        k = weight / (1 + (delta / limit) ** 2)

        def spread(a, sigma=sigma):
            g = np.bincount(iy * NX + ix, weights=a, minlength=NX * NY)
            return gaussian_filter(g.reshape(NY, NX), sigma)

        w = spread(k)
        residual += spread(k * delta) / (w + damping)
        if sigma == 2.1:
            support = smooth(0.027, 0.54, w)
    edge = smooth(-18.82, -17.47, n) * smooth(-10.68, -12.42, n)
    edge *= smooth(12.53, 14.07, h) * smooth(21.9, 20.72, h)
    main = smooth(-17.98, -16.51, n) * smooth(-11.23, -12.49, n)
    coverage = np.maximum(gaussian_filter(support, 6.31), support)
    fill = smooth(13.0, 14.21, h) * smooth(20.8, 20.1, h) * main
    gain = edge * np.maximum(smooth(0.032, 0.28, coverage), fill * 0.94)
    return base + residual, support, gain


def metrics(pts, v):
    e, y, z, _ = pts.T
    measured = map_coordinates(
        v, [(z - BOTTOM) / PITCH, (y - LOW) / PITCH], order=1, mode="nearest"
    )
    return {
        "samples": len(pts),
        "initial": np.percentile(abs(e - prior(y, z)), [50, 90]).round(5).tolist(),
        "fitted": np.percentile(abs(measured - e), [50, 90]).round(5).tolist(),
    }


def encode(e, s, w, north=LOW, bottom=BOTTOM, pitch=PITCH, credit=CREDIT):
    ny, nx = e.shape
    if not (s.shape == w.shape == e.shape and np.isfinite(e + s + w).all()):
        raise ValueError("Inconsistent surface or missing depth")
    depth = np.rint(e / UNIT).astype("<i2")
    depth[:, 1:] -= depth[:, :-1]
    depth[1:] -= depth[:-1]
    mask = np.rint(np.stack([w, s], -1) * 255).astype("u1")
    packed = zlib.compress(depth.tobytes() + mask.tobytes(), 9)
    return {
        "credit": credit,
        "north": north,
        "base": bottom,
        "step": pitch,
        "nx": nx,
        "ny": ny,
        "scale": UNIT,
        "cells": base64.b64encode(packed).decode(),
    }


def mesh(only=("wall", "turn", "floor")):
    data = np.fromfile("work/town/decks.bin", dtype="<f4").reshape(-1, 10)
    tags = {"wall": -3, "turn": -2, "floor": -1}
    p = (
        data[np.isin(data[:, 9], [tags[k] for k in only]), :9]
        .reshape(-1, 3, 3)[:, :, [0, 2, 1]]
        .copy()
    )
    p[:, :, 0] *= -1
    select = (
        (p[:, :, 0] > -0.5)
        & (p[:, :, 0] < 5.5)
        & (p[:, :, 1] > -21)
        & (p[:, :, 1] < -9)
    ).any(1)
    return p[select]


def check(triangles):
    from depth import triangle_depth

    out = {}
    for a, b, key in [
        (76, 135, MATCHES[76, 135]),
        (135, 84, EAST),
        (76, 24, MATCHES[76, 24]),
        (84, 145, NORTH),
        (135, 24, MATCHES[135, 24]),
    ]:
        _, z, _ = samples(a, b, key, 0.25, 1.03, 3, 2.04)
        mask = (
            (z[:, 0] > 1.5)
            & (z[:, 0] < 4.8)
            & (z[:, 1] > -19.0)
            & (z[:, 1] < -11.86)
            & (z[:, 2] > 13.6)
            & (z[:, 2] < 20.35)
        )
        z = z[mask]
        for k in (a, b):
            w, h = DIMS[k]
            uv = screen(P[k], z)
            x, y = np.floor(uv).astype(int).T
            valid = (x >= 0) & (x < w) & (y >= 0) & (y < h)
            buffer = triangle_depth(triangles, P[k], w, h)
            depth = buffer[y[valid], x[valid]]
            diff = depth - (z[valid] @ P[k][2, :3] + P[k][2, 3])
            exists = depth < 1e5
            err = abs(diff)
            out[f"{a}-{b}/{k}"] = {
                "rays": len(diff),
                "miss": int((~exists).sum()),
                "q50_q90_hit_m": np.percentile(err[exists], [50, 90]).round(4).tolist(),
                "fraction_10cm": round(float(np.mean(err < 0.1)), 4),
                "occluded17cm": round(float(np.mean(diff < -0.17)), 4),
            }
    return out


def run():
    points, counts = scan()
    live = (points[:, 1] > -17.36) & (points[:, 1] < -12.6) & (points[:, 2] < 20.34)
    test = (np.floor(points[:, 1] / 0.18) + 3 * np.floor(points[:, 2] / 0.18)) % 7 == 1
    err = metrics(points[test & live], chart(points[~test])[0])
    e, s, w = chart(points)
    record = encode(e, s, w)
    result = {
        "units": "metres",
        "pairs": counts,
        "retained": len(points),
        "spatial_blocks_18cm": err,
        "fit": metrics(points[live], e),
        "directly_supported_vertices": int(np.count_nonzero((s > 0.35) & (w > 0.72))),
    }
    print(result)
    (OUT / "depth.json").write_text(json.dumps(result, indent=2) + "\n")
    (WEB / "elbow.json").write_text(json.dumps(record, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    import sys

    if "check" in sys.argv:
        print(json.dumps(check(mesh()), indent=1))
    else:
        run()
