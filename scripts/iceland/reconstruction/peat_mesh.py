"""Physical turf lip and talus. No current viewing ray enters the chart.

The oblique coordinate t = north + 1.9 * (elevation - 11) can represent
the rolled edge and a shallow undercut. Unsupported points converge to
profile controls instead of spanning the eroding bank with a flat wall.
All coordinates are in local metres, float32 samples are little endian.
"""

import base64
import json
import zlib

import numpy as np
from scipy.ndimage import (
    binary_dilation,
    gaussian_filter,
    gaussian_filter1d,
    map_coordinates,
    minimum_filter,
)

from peat_match import WORK


def ground(e, n):
    return map_coordinates(ground_grid, [(25 - n) / 0.05, (e - 3) / 0.05], order=1, mode="nearest")


def filtered():
    d = np.load(WORK / "surface.npy", mmap_mode="r")
    e, n, h, w = d[:, :4].T
    slope = np.minimum(np.maximum((n - 9.99) * 0.71 + 10.91, 11.1), 20.76)
    band = (h < np.maximum(10.76, slope + 2.37)) & (h > np.maximum(10.59, slope - 2.75))
    cliff = (e < 5.85) & (n < 14.8) | ((e < 6.2 + (n - 14.2) * 0.54) & (n > 14.16) & (n < 18.61))
    clip = (e > 5) & (e < 28.0) & (n > 7.4) & (n < 22.4) & band & ~cliff
    return d[(w > 0.017) & clip]


beta = 1.9
e0 = 5.25
t0 = 6.4
pitch = 0.068
dy = 0.088
W = 315
H = 384
E, T = np.meshgrid(np.arange(W) * pitch + e0, np.arange(H) * dy + t0)


def level(n, z):
    return n + beta * (z - 11.0)


def north(t, z):
    return t - beta * (z - 11.0)


def filter2(a, x, y):
    return gaussian_filter(a, (y / dy, x / pitch))


def sample(a, e, t):
    return map_coordinates(a, [(t - t0) / dy, (e - e0) / pitch], order=1, mode="nearest")


def put(data):
    xyz = data[:, :3]
    e, n, h = xyz.T
    t = level(n, h)
    j = np.rint((t - t0) / dy).astype(int)
    i = np.rint((e - e0) / pitch).astype(int)
    use = (i >= 0) & (j >= 0) & (i < W) & (j < H)
    return np.flatnonzero(use), i[use], j[use]


# Explicit crest controls: north, top, base from dry stereo and the 2021 orthophoto.
LIP = np.asarray(
    [
        [5.3, 12.9, 13.12, 12.27],
        [6.6, 13.44, 13.26, 12.21],
        [7.06, 13.52, 13.19, 12.23],
        [7.7, 13.45, 13.16, 12.27],
        [8.17, 13.61, 13.23, 12.44],
        [8.7, 13.78, 13.22, 12.59],
        [9.07, 13.76, 13.27, 12.61],
        [9.29, 13.72, 13.21, 12.58],
        [9.54, 13.84, 13.21, 12.64],
        [9.69, 13.91, 13.37, 12.68],
        [9.81, 13.97, 13.35, 12.65],
        [10.27, 14.0, 13.23, 12.49],
        [10.53, 14.04, 13.23, 12.55],
        [10.68, 13.97, 13.13, 12.54],
        [11.08, 14.05, 13.08, 12.44],
        [11.46, 14.02, 13.01, 12.39],
        [11.67, 14.03, 12.85, 12.43],
        [12.12, 13.98, 12.69, 12.31],
        [12.56, 14.02, 12.76, 12.37],
        [12.98, 13.97, 12.59, 12.21],
        [13.27, 13.96, 12.49, 12.06],
        [13.6, 13.71, 12.32, 11.94],
        [14.24, 13.67, 12.40, 11.96],
        [14.56, 13.49, 12.49, 11.91],
        [14.94, 13.67, 12.62, 12.11],
        [15.45, 14.23, 12.81, 12.24],
        [15.71, 14.48, 13.06, 12.32],
        [15.92, 14.69, 13.22, 12.43],
        [16.14, 15.09, 13.56, 12.61],
        [16.48, 15.32, 13.76, 12.79],
        [16.64, 15.24, 13.64, 12.88],
        [16.92, 15.31, 13.47, 12.81],
        [17.11, 15.47, 13.68, 12.58],
        [17.36, 15.55, 13.71, 12.40],
        [17.75, 15.58, 13.66, 12.43],
        [18.06, 15.47, 13.56, 12.35],
        [18.38, 15.31, 13.48, 12.33],
        [18.67, 15.28, 13.67, 12.21],
        [18.84, 15.29, 13.78, 12.26],
        [19.21, 15.25, 13.78, 12.17],
        [19.62, 15.19, 13.76, 12.15],
        [19.82, 14.97, 13.49, 12.16],
        [19.94, 14.92, 13.36, 12.13],
        [20.12, 14.96, 13.49, 12.12],
        [20.3, 15.03, 13.64, 12.09],
        [20.52, 14.98, 13.71, 12.16],
        [20.85, 14.83, 13.62, 12.12],
        [21.18, 14.62, 13.58, 12.11],
        [21.43, 14.56, 13.46, 12.02],
        [21.61, 14.38, 13.36, 12.08],
        [21.95, 14.16, 13.26, 12.09],
        [22.12, 14.06, 13.52, 12.36],
        [22.3, 13.93, 13.56, 12.59],
        [22.64, 13.79, 13.49, 12.66],
        [23.12, 13.57, 13.32, 12.74],
        [23.45, 13.44, 13.24, 12.73],
        [23.66, 13.33, 13.14, 12.61],
        [24.12, 13.08, 12.89, 12.46],
        [24.66, 12.87, 12.72, 12.23],
        [25.46, 12.38, 12.60, 11.99],
        [26.8, 11.93, 12.36, 11.77],
    ]
)
SHORE = np.array(
    [
        [5.3, 9.7],
        [6.05, 10.02],
        [7.0, 10.57],
        [7.83, 11.09],
        [8.53, 11.47],
        [9.42, 12.04],
        [9.99, 12.32],
        [10.94, 12.66],
        [11.31, 12.68],
        [12.0, 12.31],
        [12.9, 12.06],
        [13.25, 11.81],
        [13.63, 11.5],
        [14.17, 10.27],
        [14.5, 9.03],
        [14.74, 8.29],
        [15.38, 6.71],
        [26.0, 6.52],
    ]
)
HIGH = np.array(
    [
        [5.3, 16.4, 18.13, 19.36, 20.47],
        [7.4, 15.3, 16.88, 18.92, 20.16],
        [8.0, 15.1, 16.48, 18.39, 20.1],
        [9.0, 15.01, 16.4, 18.43, 19.9],
        [10.0, 14.71, 16.19, 17.83, 19.61],
        [11.0, 14.64, 16.01, 17.63, 19.56],
        [12.0, 14.53, 15.91, 17.3, 19.31],
        [14.0, 14.31, 15.62, 16.8, 18.56],
        [16.0, 14.18, 15.49, 16.52, 18.18],
        [17.0, 14.12, 15.22, 16.37, 17.95],
        [18.0, 13.98, 15.19, 16.3, 17.74],
        [20.0, 14.22, 15.25, 16.19, 17.45],
        [22.0, 14.42, 15.26, 16.02, 17.17],
        [24.0, 14.58, 15.41, 15.88, 16.91],
        [26.8, 14.58, 15.34, 16.1, 16.96],
    ]
)


def smooth(a, b, x):
    q = np.clip((x - a) / (b - a), 0, 1)
    return q * q * (3 - 2 * q)


def ridge(e):
    return np.array([np.interp(e, LIP[:, 0], v) for v in LIP.T[1:]])


def shore(e):
    return np.interp(e, SHORE[:, 0], SHORE[:, 1])


def prior_section(e, t):
    d, z, w = ridge(e)
    r = np.clip((z - w) / 0.85, 0.24, 1.0)
    drop = np.minimum((z - w) * 0.67, 0.35)
    # A shallow recess under the living mat, followed by the rolled turf.
    path = np.array(
        [
            [-0.8, w - 0.24],
            [-0.34, w],
            [0.13 * r, w + 0.29 * (z - w)],
            [0.22 * r, z - drop],
            [0.157 * r, z - drop * 0.52],
            [0.048 * r, z - 0.076 * r],
            [-0.051 * r, z - 0.026 * r],
            [-0.081 * r, z + 0.045 * r],
            [-0.056 * r, z + 0.078 * r],
            [0.16 * r, z + 0.18 * r],
        ]
    )
    path[:, 0] += d
    edge = shore(e)
    # On the gravel island, the water edge has already turned away from
    # the cliff. Keep low talus below the square rock, not at scarp level.
    fan = smooth(13.76, 15.54, e)
    base1 = min(w - 0.28, 11.76)
    base2 = min(w - 0.29, 12.031)
    left = [
        [edge - 1.23, 9.69],
        [edge - 0.51, 10.44],
        [edge, 10.96],
        [edge + 0.32, 11.43],
        [edge + 0.67, 11.55],
        [edge + 1.06, 11.64],
        [min(d - 1.01, edge + 2.11), (1.0 - fan) * (w - 0.28) + fan * base1],
        [d - 1.31, (1.0 - fan) * (w - 0.29) + fan * base2],
    ]
    if e > 14.87:
        left.extend([[10.51, 11.705], [11.74, 11.79], [12.72, 11.82]])
    right = [
        [n, np.interp(e, HIGH[:, 0], h)] for n, h in zip([16, 18, 20, 22.5], HIGH.T[1:], strict=True)
    ]

    def conv(x):
        n, h = np.array(x).T
        return np.c_[level(n, h), h]

    mid = conv(path)
    a, b = conv(left), conv(right)
    a = a[a[:, 0] < mid[0, 0] - 0.1]
    b = b[b[:, 0] > mid[-1, 0] + 0.4]
    p = np.vstack([a, mid, b])
    p = p[np.argsort(p[:, 0])]
    return np.interp(t, p[:, 0], p[:, 1])


def prior():
    return np.stack([prior_section(e, T[:, 0]) for e in E[0]], axis=1)


def select():
    d = filtered()
    e, n, h, _w = d[:, :4].T
    k = level(n, h)
    # Prevent frontal stone observations from defining the earth surface.
    block = ((e - 16.93) / 0.75) ** 2 + ((n - 12.6) / 0.95) ** 2 < 1.0
    cap = (n - 13.9) * 0.43 + 6.79 - 0.44 * smooth(18, 19.7, n)
    mask = (e > 5.48) & (e < 26.48) & (n > 7.6) & (n < 22.36) & (k > t0) & (k < T[-1, 0])
    slope = cap - 0.39 * smooth(11, 14, n)
    mask &= (e > slope) & (n > shore(e) - 0.32)
    p = sample(prior(), e, k)
    mask &= ~block & (abs(h - p) < 0.56)
    return d[mask]


def fit(data):
    ok, i, j = put(data)
    p = prior()
    e, n, h, w = data[ok, :4].T
    t = level(n, h)
    delta = h - sample(p, e, t)
    r0 = np.exp(-((abs(delta) / 0.39) ** 3))
    x = r0 * w
    out = np.zeros_like(p)
    res = np.zeros_like(p)

    def hist(q, a, b):
        s = np.zeros(E.shape, "f")
        np.add.at(s, (j, i), q)
        return filter2(s, a, b)

    for a, b, sigma in [
        (0.61, 0.93, 0.243),
        (0.238, 0.31, 0.177),
        (0.144, 0.183, 0.116),
        (0.086, 0.113, 0.076),
        (0.055, 0.064, 0.048),
    ]:
        mass = hist(x, a, b)
        smooth0 = hist(x * delta, a, b) / (mass + 0.00031)
        strength = smooth(0.006, 0.119, mass)
        out += strength * (smooth0 - out)
        res = mass
        diff = delta - sample(out, e, t)
        x = r0 * w * np.exp(-((abs(diff) / sigma) ** 1.72))
    c = sample(out, e, t)
    # Reintroduce only details that survive the local error check.
    for s in [1.0, 0.82]:
        error = delta - c
        x = r0 * w * np.exp(-((abs(error) / 0.078) ** 1.32))
        a = 0.041
        b = 0.053
        mass = hist(x, a, b)
        res = mass
        out += 0.51 * s * hist(x * error, a, b) / (mass + 0.044)
        c = sample(out, e, t)
    measured = p + out
    l, z, _g = ridge(E)
    r = level(l, z)
    seam = np.exp(-(((T - r) / 0.65) ** 2)) * smooth(6.9, 7.9, E) * smooth(25.0, 23.1, E)
    measured += 0.79 * seam * (p - measured)
    return measured, res


def surface_wrt_n(z, east, norths):
    e = east
    n = norths
    rows = sample(z, *np.meshgrid(e, T[:, 0]))
    grid = np.zeros((len(n), len(e)), float)
    for i, row in enumerate(rows.T):
        xp = np.minimum.accumulate(north(T[:, 0], row)[::-1])[::-1]
        grid[:, i] = np.interp(n, xp, row)
    return grid


def transition():
    s = shore(E[0])
    start = np.maximum(7.52, s - 1.23)
    est = base_level(E[0], start) - 0.16
    t0 = level(start, est)
    a = gaussian_filter1d(np.maximum(6.82, t0), 2.3)
    end = np.maximum(s + 0.08, 10.01)
    b = gaussian_filter1d(np.maximum(11.31, end), 2.3)
    a = np.minimum(b - 1.8, a)
    return smooth(a, b, T)


def constrain(rolled, z, base, alpha):
    # Keep the oblique grid near-isometric. A vertical step can locally
    # overhang only within the surveyed torn lip and the broken rocks.
    torn = np.exp(-(((T - rolled) / 0.85) ** 4))
    near = np.exp(-(((T - 14.19) / 2.21) ** 4))
    wet = smooth(14.42, 11.41, T)
    lower = -0.273 + wet * 0.105
    upper = 0.418 + 0.297 * torn + 0.079 * near
    side = 0.58 + 0.08 * torn + 0.19 * near
    dy = T[1, 0] - T[0, 0]
    dx = E[0, 1] - E[0, 0]
    active = smooth(0.015, 0.146, alpha)
    mask = smooth(0.0, 0.183, z - base) * active
    pilot = gaussian_filter(z, (1.1, 1.52))
    z = z + 0.81 * wet * mask * (pilot - z)
    y = z.copy()
    for _ in range(24):
        y1 = y.copy()
        y1[1:] = np.minimum(y1[1:], y[:-1] + dy * upper[1:])
        y1[:-1] = np.minimum(y1[:-1], y[1:] - dy * lower[:-1])
        y1[:, 1:] = np.minimum(y1[:, 1:], y[:, :-1] + dx * side[:, 1:])
        y1[:, :-1] = np.minimum(y1[:, :-1], y[:, 1:] + dx * side[:, :-1])
        y2 = y.copy()
        y2[1:] = np.maximum(y2[1:], y[:-1] + dy * lower[1:])
        y2[:-1] = np.maximum(y2[:-1], y[1:] - dy * upper[:-1])
        y2[:, 1:] = np.maximum(y2[:, 1:], y[:, :-1] - dx * side[:, 1:])
        y2[:, :-1] = np.maximum(y2[:, :-1], y[:, 1:] - dx * side[:, :-1])
        y += active * ((0.53 * y1 + 0.47 * y2) - y)
    return y


def packed(x):
    return base64.b64encode(zlib.compress(x.tobytes(), 9)).decode()


def westside(n):
    return np.interp(
        n,
        [10.0, 12.5, 13.5, 14.0, 14.5, 15.5, 16.4, 17.3, 18.1, 19.5],
        [5.39, 5.39, 5.39, 5.56, 5.59, 5.99, 6.27, 7.02, 7.19, 7.59],
    )


# Shoulder beside the northern path. The N22–23 m shelf in the side
# photos and the open view of the upper pool in Manuelarosi's reverse
# photo constrain the turn of this slope. Its tread is an interpolation,
# aligned to the 2021 orthophoto, with no camera input at runtime.
CREST_N = np.array([20.45, 21.0, 21.5, 22.0, 22.5, 23.0, 23.5, 24.0, 25.0])
CREST_H = np.array([18.25, 18.32, 18.67, 18.97, 19.25, 19.505, 19.857, 19.91, 19.96])


def shoulder(x, y, height, chart=False):
    # Same slope limit in both lattices. Intersect at fixed chart t
    # rather than offsetting the peat horizontally as it descends.
    trend = -0.091 * (x - 12.0)
    bend = 0.169 * (x - 12.0)
    if chart:
        n = north(y, height)
        limit = np.interp(y - beta * trend - bend, level(CREST_N, CREST_H), CREST_H)
    else:
        n = y
        limit = np.interp(n - bend, CREST_N, CREST_H)
    fade = smooth(9.52, 11.58, x) * smooth(16.31, 12.38, x)
    fade *= smooth(20.53, 21.19, n) * smooth(26.5, 24.81, n)
    return height + fade * np.minimum(0.0, limit + trend - height)


def seat(crest=False):
    # Lower only the samples protruding through the measured veil. Preserve the
    # water floor and the path alignment. Lattice is native (0.5 m).
    e = np.arange(5.5, 26.6, 0.5)
    n = np.arange(26.5 if crest else 23.5, 11.95, -0.5)
    x, y = np.meshgrid(e, n)
    lid = surface_wrt_n(z0, e, n)
    ground0 = ground(x, y)
    risk = minimum_filter(lid, size=3)
    base = lid - 0.25 - 0.44 * (lid - risk)
    rim = np.interp(x, [5.5, 8.0, 9.43, 14.0, 17.0, 26.5], [21.4, 22.0, 22.43, 23.09, 23.29, 23.29])
    fade = smooth(11.99, 12.98, y) * smooth(rim, rim - 1.12, y) * smooth(25.99, 23.53, x)
    fade *= smooth(westside(y) + 0.21, westside(y) + 1.12, x)
    # The undercut is deeper than its upper silhouette.
    brow, _cap, toe = ridge(x)
    inside = smooth(-0.7, 0.12, y - brow) * smooth(1.1, 0.21, y - brow)
    base = np.minimum(base, base + inside * (toe - 0.21 - base))
    cut = fade * np.minimum(0.0, base - ground0)
    if crest:
        cut = shoulder(x, y, ground0 + cut) - ground0
    d = np.rint(cut / 0.002).astype("<i2")
    nx = len(e)
    ny = len(n)
    data = {
        "e": e[0],
        "n": n[0],
        "pitch": 0.5,
        "nx": nx,
        "ny": ny,
        "unit": 0.002,
        "correction": packed(d),
    }
    return data, d * 0.002


def base_level(e, n):
    data, delta = seat_data, seat_delta
    xi = (e - data["e"]) * 2
    yi = (data["n"] - n) * 2
    # Native split from NE to SW.
    i = np.clip(np.floor(xi).astype(int), 0, delta.shape[1] - 2)
    j = np.clip(np.floor(yi).astype(int), 0, delta.shape[0] - 2)
    u = xi - i
    v = yi - j
    v00 = delta[j, i]
    v10 = delta[j, i + 1]
    v01 = delta[j + 1, i]
    v11 = delta[j + 1, i + 1]
    slope = np.where(
        u + v <= 1.0,
        (1.0 - u - v) * v00 + u * v10 + v * v01,
        (u + v - 1.0) * v11 + (1.0 - v) * v10 + (1.0 - u) * v01,
    )
    return ground(e, n) + np.where((u >= 0) & (u <= 1) & (v >= 0) & (v <= 1), slope, 0.0)


def buried():
    q = np.arange(4.5, 25.01, 0.02)
    x, y = np.meshgrid(E[0], q)
    h = base_level(x, y) - 0.15
    t = level(y, h)
    # Intersect the oblique local coordinate with the underside of the
    # native surface, travelling from below. Retain the deepest crossing.
    out = np.zeros_like(E)
    for i, c in enumerate(t.T):
        out[:, i] = np.interp(T[:, i], np.minimum.accumulate(c[::-1])[::-1], h[:, i])
    return out


def build(z):
    base = buried()
    # Suppress isolated spikes before measuring distance to the seam.
    brow, cap, _toe = ridge(E)
    rolled = level(brow, cap)
    track = filter2(z, 0.104, 0.109)
    z = z + 0.225 * (track - z)
    z = np.clip(z, track - 0.082, track + 0.082)
    rough = filter2(z, 0.291, 0.568)
    n = north(T, rough)
    inlet = transition()
    alpha = smooth(westside(n), westside(n) + 0.87, E) * smooth(26.51, 23.41, E)
    upper = np.interp(E, [5.5, 8.0, 9.43, 14.0, 17.0, 26.5], [21.65, 22.35, 22.61, 23.19, 23.41, 23.47])
    alpha *= smooth(upper, upper - 1.28, n) * smooth(T[-1, 0] - 0.19, T[-1, 0] - 1.06, T) * inlet
    alpha = filter2(alpha, 0.044, 0.071)
    alpha[:4] = 0.0
    alpha[-4:] = 0.0
    alpha[:, :4] = 0.0
    alpha[:, -4:] = 0.0
    # A little fissuring along the torn edge. Away from the rim,
    # residual structure comes from the locally registered stereo pairs.
    rng = np.random.default_rng(37117)
    q = rng.normal(size=E.shape)
    y = filter2(q, 0.072, 0.088)
    lip = np.exp(-(((T - rolled) / 0.51) ** 2))
    z += (0.026 * y + 0.005 * q) * lip
    bank = base + alpha * (z - base)
    bank = constrain(rolled, bank, base, alpha)
    n = north(T, bank)
    true = base_level(E, n)
    bank = np.where(alpha < 0.00025, np.minimum(bank, true - 0.18), bank)
    n = north(T, bank)
    # Cull exterior cells after leaving an underground connector around
    # the complete silhouette. Quantization is at two millimetres.
    code = np.rint((bank - 11.0) / 0.002).astype("<i2")
    mask = alpha > 0.00025
    inside = binary_dilation(mask, iterations=2)
    bank = 11.0 + 0.002 * code
    n = north(T, bank)
    active = binary_dilation(inside, iterations=1)
    true = base_level(E, n)
    delta = bank - true
    boundary = active & ~inside
    assert not active[[0, -1], :].any() and not active[:, [0, -1]].any(), (
        "boundary",
        np.argwhere(active[:, [0, -1]])[:3],
    )
    assert delta[boundary].max() < -0.061, delta[boundary].max()
    return np.dstack([E, n, bank]), active, alpha, delta


def grid_payload(mesh, active):
    code = np.rint((mesh[:, :, 2] - 11.0) / 0.002).astype("<i2")
    code[~active] = np.iinfo(np.int16).min
    dif = np.diff(code, axis=1, prepend=np.zeros((H, 1), "<i2")).astype("<i2")
    return {
        "e": e0,
        "t": t0,
        "dx": pitch,
        "dt": dy,
        "slope": beta,
        "nx": W,
        "ny": H,
        "offset": 11.0,
        "unit": 0.002,
        "heights": packed(dif),
    }


if __name__ == "__main__":
    ground_grid = np.fromfile(WORK / "ground.bin", "<f4").reshape(501, 551)
    data = select()
    z0, support = fit(data)
    seat_data, seat_delta = seat()
    grid, active, alpha, delta = build(z0)
    np.savez(WORK / "grid.npz", grid=grid, active=active, alpha=alpha, delta=delta)
    # Preserve the original sample chart and its vegetation seed sequence.
    # Only the delivery mesh and the pilot's clearance use the final grade.
    z0 = shoulder(E, T, z0, chart=True)
    seat_data, seat_delta = seat(crest=True)
    grid, active, alpha, delta = build(z0)
    np.savez(WORK / "graded.npz", grid=grid, active=active)
    survey = {"grid": grid_payload(grid, active), "seat": seat_data}
    (WORK / "profile.json").write_text(json.dumps(survey))
    print(
        "Stereo candidates retained", len(data), "nodes with local support", int((support > 0.045).sum())
    )
