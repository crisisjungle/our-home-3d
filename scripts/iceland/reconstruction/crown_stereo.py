"""Aerial and ground constraints on the thickness of the summit cliffs.

The launch-side and down-ridge views have substantial parallax with respect
to the oblique land cameras. Estimate the height residual, not the full
height, in the local terrain frame. Reserve the hike view for validation.
"""

import json
import sys

import cv2
import numpy as np
from albedo import ramp
from crown_views import SOUTH, WORK, camera_set, reference
from depth import backproject, depth
from geo import ROOT, Ground
from south_stereo import range_search, reciprocal

PAIRS = [("Bei", "Vac"), ("Bei", "99"), ("Vac", "99"), ("Vac", "82"), ("Bei", "82")]


def view(k, G):
    im = reference(k)
    scale = {"Bei": 1.0, "Vac": 1.0, "99": 1.0, "82": 0.52}[k]
    P = np.diag([scale, scale, 1.0]) @ camera_set()[k]
    reduced = cv2.resize(im, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    tile = G[::9, ::9]
    S = tile[(tile[:, :, 2] > 148) & (tile[:, :, 1] < 1618)]
    q = S @ P[:, :3].T + P[:, 3]
    uv = q[:, :2] / q[:, 2:]
    l, t = np.maximum(0, uv.min(0).astype(int) - 46)
    r, b = uv.max(0).astype(int) + 47
    P[:2] -= P[2] * np.array([[l], [t]])
    a = reduced[t:b, l:r].astype("f")
    d = depth(G, P, *a.shape[::-1])
    X = backproject(P, d).astype("f")
    X[d > 3400] = 0
    sigma = {"Bei": 1.32, "Vac": 0.79, "82": 0.78, "99": 1.13}[k]
    I = cv2.GaussianBlur(a, (0, 0), sigma) - cv2.GaussianBlur(a, (0, 0), 14.0)
    I /= np.sqrt(cv2.GaussianBlur(I * I, (0, 0), 11.0) + 1.71)
    return P, d, X, I


def dense(g, directory):
    grid = g.points(-100, 674, 727, 1984, 0.5)[::-1].copy().astype("f")
    data = {k: view(k, grid) for k in ("Bei", "Vac", "99", "82")}
    windows = {"Vac": 17, "Bei": 23, "99": 21, "82": 21}
    for k, j in PAIRS:
        a, b = data[k], data[j]
        L = range_search(a, b, k, j, summit_window=windows[k])
        R = range_search(b, a, j, k, summit_window=windows[j])
        reciprocal(L, R, b[0], g, k, j, directory)


# Crop of the 0.5 m southern lattice. Keep the boundary well outside the
# supports. row 0 = 1590 m north and column 0 = 0 m east.
H, W = 1461, 1211


def blur(a, sigma):
    return cv2.GaussianBlur(a, (0, 0), sigma, borderType=cv2.BORDER_CONSTANT)


def projected_pair(k, j, directory):
    data = np.load(directory / f"depth{k}-{j}.npz")
    e, n, z = data["points"].T
    c = data["weight"] * ramp(1.36, 0.28, data["error"])
    dz = data["delta"]
    c *= ramp(7.1, 4.03, abs(dz)) * ramp(184.0, 254.0, z) * ramp(459.0, 443.0, z)
    u, v = e * 2, (1590 - n) * 2
    use = (u > 3) & (u < W - 4) & (v > 3) & (v < H - 4) & (c > 0.021)
    u, v, c, dz = [r[use] for r in (u, v, c, dz)]
    x, y = u.astype("i"), v.astype("i")
    # Distribute sub-pixel samples to adjacent nodes. Avoid counting a
    # magnified foreground patch as many independent observations.
    field = np.zeros((3, H, W), "f")
    for i in (0, 1):
        for l in (0, 1):
            a = c * (1 - abs(u - (x + i))) * (1 - abs(v - (y + l)))
            for f, b in zip(field, (a, a * dz, a * dz * dz)):
                np.add.at(f, (y + l, x + i), b)
    mass, first, second = field
    avg = first / np.maximum(0.0001, mass)
    spread = np.maximum(0.0, second / np.maximum(0.0001, mass) - avg * avg)
    weight = np.minimum(1.0, mass) * ramp(4.87, 0.29, spread)
    den = blur(weight, 3.2)
    pilot = blur(weight * avg, 3.2) / np.maximum(den, 0.014)
    close = (avg - pilot) / 1.48
    weight /= 1 + close**2
    conf = blur(weight, 1.8)
    val = blur(avg * weight, 1.8) / np.maximum(0.0021, conf)
    return val, ramp(0.009, 0.24, conf)


def estimate(g, directory):
    F, C = [np.stack(items) for items in zip(*(projected_pair(k, j, directory) for k, j in PAIRS))]
    # Use robust scale across baselines. Ground views with weak angles of
    # convergence influence the solution less. Repeated origins do not make
    # an independently calibrated control.
    for a, b in ((0, 1), (0, 4), (0, 2), (2, 3), (1, 4)):
        keep = (C[a] > 0.32) & (C[b] > 0.32)
        print(
            "overlap",
            PAIRS[a],
            PAIRS[b],
            keep.sum(),
            np.round(np.percentile(abs(F[a] - F[b])[keep], [50, 85]), 2),
        )
    C *= np.array([1.0, 0.91, 0.75, 0.64, 0.75], dtype="f")[:, None, None]
    w = C
    for _ in range(3):
        z = (F * w).sum(0) / np.maximum(0.002, w.sum(0))
        w = C / np.sqrt(1.0 + ((F - z) / 1.08) ** 2)
    total = w.sum(0)
    mean = (F * w).sum(0) / np.maximum(0.002, total)
    sig = np.sqrt((w * (F - mean) ** 2).sum(0) / np.maximum(0.002, total))
    # Suppress camera registration drift at long wavelengths and taper at
    # the edge of the solved region. Keep discontinuities under control
    # between high and low confidence areas.
    reliable = ramp(1.59, 0.42, sig)
    mass = reliable * ramp(0.019, 0.93, total)
    coarse = blur(mass * mean, 26.0) / np.maximum(0.033, blur(mass, 26.0))
    trend = blur(mass * mean, 3.7) / np.maximum(0.055, blur(mass, 3.7))
    weight = mass * (0.51 + 0.49 * ramp(0.75, 1.66, total))
    residual = trend + 0.71 * np.clip(mean - trend, -1.01, 1.01) - 0.34 * coarse
    remap = blur(weight * residual, 1.94)
    raw = np.clip(remap, -3.36, 3.36)
    # Protect the surveyed altitude and insulate the reverse cliff, the
    # low farms, and the adjoining north-facing reconstruction.
    _, n, y = g.points(0.0, W * 0.5, 1590.0 - (H - 1) * 0.5, 1590.1, 0.5)[::-1].transpose(2, 0, 1)
    delta = (
        raw * ramp(184.0, 244.0, y) * ramp(454.0, 440.0, y) * ramp(1555.0, 1495.0, n) * ramp(877.0, 930.0, n)
    )
    delta = np.ascontiguousarray(delta, "f")
    print(
        "grid",
        int((total > 0.18).sum()),
        int((weight > 0.48).sum()),
        "strong",
        int((weight > 0.71).sum()),
        "dz",
        np.round(np.percentile(delta[weight > 0.48], [1, 10, 50, 90, 99]), 2),
    )
    np.savez_compressed(directory / "residual.npz", delta=delta, confidence=weight, coverage=total)
    return delta


def apply(data, delta, gain=1.0):
    from south_stereo import modify

    return modify(data, delta, gain)


def reconstruct(readback=False):
    # Re-intersect, partly relax and rematch on corrected triangles. Always
    # quantise the total correction against the same immutable parent.
    WORK.mkdir(exist_ok=True, parents=True)
    cv2.setNumThreads(4)
    base = json.loads((SOUTH / "ridge.json").read_text())
    out = base
    total = np.zeros((H, W), "f")
    for i, gain in enumerate((1.21, 1.03, 0.83, 0.69)):
        directory = WORK / f"cycle{i}" if i else WORK
        directory.mkdir(exist_ok=True)
        g = Ground()
        g.details(out)
        if not readback:
            dense(g, directory)
        total = np.clip(total + gain * estimate(g, directory), -4.52, 4.52)
        out = apply(base, total)
        print("iteration", i, flush=True)
    (WORK / "candidate.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    return out


if __name__ == "__main__":
    out = reconstruct("cached" in sys.argv)
    if "publish" in sys.argv:
        target = ROOT / "web/iceland/detail.json"
        # The west and trail tiles are independent downstream updates.
        # Keep them even when publishing again after rebuilding the rock.
        current = json.loads(target.read_text())
        prior = json.loads((SOUTH / "ridge.json").read_text())
        independent = {"myrarhyrna", "gate", "tread"}

        def mountain(rows):
            return [r for r in rows if r["kind"] not in independent]

        if mountain(current) not in (mountain(prior), mountain(out)):
            raise ValueError("Publish only over the matching southern model")
        change = {r["kind"]: r for r in mountain(out)}
        updated = [change.get(r["kind"], r) for r in current]
        target.write_text(json.dumps(updated, separators=(",", ":")) + "\n")
