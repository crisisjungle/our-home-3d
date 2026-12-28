"""Fit the downstream bank as a height field in a tilted frame.

s is tangent to the diagonal edge of the rapid. In a vertical cut, v is
the intercept of a line inclined toward the overhang. This represents
both the grassy top and the undercut with no seams in the middle. All
figures are metres in a local model, not absolute survey elevations.
"""

import base64
import json
import os
import zlib
from pathlib import Path

import cv2
import numpy as np
from geo import ROOT
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from ties import W as SOURCE

# The outer turn is a local refit. It consumes the original fit but writes
# an independent chart, masks, colours and checkpoint for comparisons.
EDGE = os.environ.get("ICELAND_SOD_EDGE") == "1"
W = Path("work/shelves35/sod") if EDGE else SOURCE

WEB = ROOT / "web/iceland"
LO = -1.5
BASE = 1.8
SIZE = 8
STEP = 1 / 64
CELLS = 512
Q = 2**-0.5
DIP = 0.55
# s, v at rim, r at rim, r at centre of face, outermost point of the
# shaded foot. The last column is a continuation, hidden in the pool.
SECTIONS = np.array(
    [
        [-1.50, 5.15, -0.52, -0.78, -1.22],
        [-1.11, 5.18, 0.17, -0.06, -0.73],
        [-0.73, 5.59, 0.18, 0.05, -0.88],
        [-0.40, 5.80, 0.02, -0.12, -0.96],
        [-0.13, 6.31, -0.04, -0.14, -1.21],
        [0.27, 6.44, -0.07, -0.03, -0.61],
        [0.67, 6.53, -0.06, -0.02, -0.53],
        [0.97, 6.60, -0.09, -0.26, -0.68],
        [1.30, 7.06, -0.07, -0.38, -0.78],
        [1.65, 7.18, -0.06, -0.42, -0.7],
        [2.0, 7.15, 0.02, -0.31, -0.62],
        [2.45, 7.14, 0.12, -0.13, -0.46],
        [3.09, 7.08, 0.29, -0.04, -0.29],
        [3.61, 7.03, 0.38, 0.12, -0.21],
        [4.14, 6.96, 0.55, 0.24, -0.2],
        [4.49, 7.02, 0.74, 0.34, -0.16],
        [4.75, 7.17, 0.87, 0.54, -0.06],
        [5.24, 7.22, 0.94, 0.63, 0.21],
        [5.57, 7.26, 0.93, 0.71, 0.21],
        [6.50, 7.36, 0.50, 0.54, 0.08],
    ]
)


def smooth(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3.0 - 2.0 * u)


def chart(x):
    e, n, h = x[..., 0] - 63, x[..., 1] + 3, x[..., 2]
    r = Q * (e + n)
    return Q * (e - n), h - DIP * r, r


def location(s, v, r):
    return np.stack((63 + Q * (r + s), -3 + Q * (r - s), v + DIP * r), axis=-1)


def coordinates(n=CELLS):
    v, s = np.mgrid[: n + 1, : n + 1] * (SIZE / n)
    return s + LO, v + BASE


def edges(s):
    return tuple(np.interp(s, SECTIONS[:, 0], x) for x in SECTIONS.T[1:])


def prior(s, v):
    top, brow, front, foot = edges(s)
    d = top - v
    wall = front + (foot - front) * smooth(4.93, 3.28, v)
    wall += (brow - front) * smooth(1.0, 0.13, d)
    # Two small protrusions immediately above the first drop.
    wall += 0.234 * np.exp(-(((s - 0.4) / 0.41) ** 4) - ((v - 5.47) / 0.29) ** 4)
    # Trace the crown back to clumps at a higher level in the bank.
    hood = smooth(0.14, 1.16, s) * smooth(4.5, 3.99, s)
    ledge = smooth(3.1, 4.78, s)
    turn = 0.92 + 0.28 * (1.0 - hood)
    shelf = brow + np.minimum(0.0, d) * turn
    shelf -= hood * 0.41 * smooth(0.02, -0.4, d)
    shelf += ledge * 0.09 * smooth(-0.6, -1.31, d)
    depth = wall * (1 - smooth(0.08, -0.04, d)) + shelf * smooth(0.08, -0.04, d)
    # Extend the skirt under the terrain at all four boundaries.
    return depth - 0.15 * smooth(3.6, 1.96, v)


def data():
    cloud = np.load(SOURCE / "cloud.npy")
    s, v, r = chart(cloud)
    w, i, j, a, b = cloud[:, 3:8].T
    valid = ((a == 1) | (a == 3)) & ((b == 1) | (b == 3))
    valid &= (s > LO + 0.17) & (s < LO + SIZE - 0.22) & (v > BASE + 0.16) & (v < BASE + SIZE - 0.24)
    good = np.nonzero(valid & (w > 0.102))[0]
    # Suppress gross mismatches on the shiny front and background sky.
    deviation = abs(prior(s[good], v[good]) - r[good])
    t = good[deviation < 0.685]
    return s[t], v[t], r[t], w[t], (i[t] * 256 + j[t]).astype(int)


def sample(arr, s, v):
    return map_coordinates(arr, [(v - BASE) / STEP, (s - LO) / STEP], order=1, mode="nearest")


def noise(spec, shape, stretch=1):
    rng = np.random.default_rng(20261220 + int(spec * 977))
    a = gaussian_filter(rng.standard_normal(shape), [spec * stretch, spec])
    return np.clip(a / a.std(), -2.9, 2.9)


def relief():
    S, V = coordinates()
    base = prior(S, V)
    work = base.copy()
    s, v, r, w, group = data()
    i = np.floor((s - LO) / STEP).astype(int)
    j = np.floor((v - BASE) / STEP).astype(int)
    # Each pair receives a saturating vote at each resolution element.
    # The overlapping crops and densely textured pixels are not treated
    # as independent observations.
    n = CELLS + 1
    t, g = np.unique(group, return_inverse=True)
    fx, fy = (s - LO) / STEP - i, (v - BASE) / STEP - j
    bins = (g * n + j) * n + i
    N = len(t) * n * n

    def sum_image(values):
        result = np.zeros(N)
        for a, b in [(0, 0), (0, 1), (1, 0), (1, 1)]:
            result += np.bincount(
                bins + a + b * n,
                weights=values * (fx if a else 1 - fx) * (fy if b else 1 - fy),
                minlength=N,
            )
        return result.reshape(len(t), n, n)

    # A coarse fit for the rear face first, then iteratively reweight
    # thin cells using the updated residual rather than a flat wall.
    for sigma, gate in [(9.1, 0.38), (4.9, 0.23), (2.41, 0.156), (1.2, 0.096), (0.68, 0.063)]:
        delta = r - sample(work, s, v)
        robust = w / (1 + (delta / gate) ** 2)
        weight = sum_image(robust)
        factor = 1.0 / (1 + weight / 1.63)
        sup = np.sum(weight * factor, axis=0)
        corr = np.sum(sum_image(robust * delta) * factor, axis=0)
        smoothW = gaussian_filter(sup, sigma)
        work += gaussian_filter(corr, sigma) / (smoothW + 0.034)
    residual = r - sample(work, s, v)
    keep = (abs(residual) < 0.13) & (w > 0.19)
    print("selected", len(r), "under 13 cm & confidence", keep.sum())
    print("fit residual, not hold", np.round(np.percentile(abs(residual), [10, 50, 90, 99]), 4))
    mask = sum_image(w * keep)
    count = np.sum(mask > 0.17, axis=0)
    support = np.minimum(1.0, np.sum(mask, axis=0))
    dist = distance_transform_edt(count == 0) * STEP
    print("distinct cells supported", np.sum(count > 0), np.sum(count > 1))
    # Keep the outer surface continuous on the bare sections where no
    # pair sees through the water. Only the interior has measured detail.
    brow = edges(S)[0]
    density = smooth(0, 0.27, dist)
    detail = (
        0.011 * noise(0.76, S.shape, 1.49)
        + 0.015 * noise(2.11, S.shape, 1.21)
        + 0.012 * noise(4.91, S.shape, 1.91)
    )
    fracture = 0.044 * noise(6.74, S.shape, 2.06) + 0.019 * noise(1.19, S.shape, 3.51)
    work += detail * (0.27 + 0.73 * density) + density * fracture * (
        1.0 - smooth(0.0, 0.28, V - brow)
    )
    # The path beyond the brow is the original surveyed ground.
    side = np.maximum(smooth(-1.03, -1.5, S), smooth(5.6, 6.47, S))
    upper = smooth(7.86, 9.75, V)
    work -= 0.97 * side + upper * (0.91 + 1.41 * smooth(2.87, -0.5, S))
    work -= 0.65 * smooth(3.27, 1.92, V)
    work = gaussian_filter(work, 0.77)
    return work, count, support


def release_grid(work, stride=3):
    size = round(CELLS / stride)
    s, v = coordinates(size)
    soft = gaussian_filter(work, stride * 0.271)
    data = np.rint(sample(soft, s, v) * 1000).astype("<i2")
    return data, location(s, v, data * 0.001)


def triangles(grid):
    a = grid[:-1, :-1].reshape(-1, 3)
    b = grid[:-1, 1:].reshape(-1, 3)
    c = grid[1:, :-1].reshape(-1, 3)
    d = grid[1:, 1:].reshape(-1, 3)
    return np.stack([np.stack([a, c, b], axis=1), np.stack([b, c, d], axis=1)], axis=1).reshape(
        -1, 3, 3
    )


def export(data, path):
    # Predict horizontal differences before deflate.
    raw = np.diff(data, axis=1, prepend=np.zeros_like(data[:, :1])).astype("<i2").tobytes()
    rec = {
        "rows": data.shape[0],
        "start": LO,
        "toe": BASE,
        "extent": SIZE,
        "slope": DIP,
        "mm": base64.b64encode(zlib.compress(raw, 9)).decode("ascii"),
    }
    path.write_text(json.dumps(rec, separators=(",", ":")) + "\n")


def mesh():
    f = np.load(W / "relief.npz")
    return f["grid"], triangles(f["grid"])


if __name__ == "__main__":
    work, count, support = relief()
    field, grid = release_grid(work, 3.2)
    export(field, W / "sod.json")
    s, v = coordinates()
    shade = np.stack(
        [np.clip(0.5 + t, 0.0, 1.0) for t in np.gradient(work * 14)]
        + [np.clip(0.5 + work * 0.37, 0, 1)],
        axis=2,
    )
    cv2.imwrite(str(W / "relief.png"), np.uint8(shade[::-1] * 255))
    cv2.imwrite(str(W / "mask.png"), np.uint8(support[::-1] * 255))
    np.savez_compressed(W / "relief.npz", work=work, count=count, support=support, grid=grid)
