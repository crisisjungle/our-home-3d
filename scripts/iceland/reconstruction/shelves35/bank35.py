"""Blend the small meadow above the channel into the existing bank.

A high easting/elevation discontinuity had formed where an old river
cut stopped along a single column. Refit the exposed turf from the
oblique cameras, avoiding the full width of the active water and the
paved walk. The oblique pair and the NÁTT plan have different scales
and offsets. Anchor the oblique crest in the walker's frame and carry
the colour of the nadir meadow onto its unobserved back, fading the
local shift to zero at the trail. This is not a surveyed bare-earth DEM.
"""

import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np
import rasterio
from colour35 import paint
from geometry34 import centre
from matches35 import VERIFY, W
from register35 import cache, registered
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from stereo35 import cross, sam, stable

SOURCE = Path("refs/newangles/shelves-local.tif")
WEST = 45.0
SOUTH = -13.5
WIDTH, HEIGHT = 18.0, 9.0
PITCH = 12
# Traced over the raw imagery, in the DEM's frame. Follow the river
# side of the clumps, not the dark reflection just downstream.
EDGE = np.array(
    [
        [45, -9.98],
        [45.75, -9.05],
        [46.9, -9.08],
        [48.58, -7.57],
        [49.76, -7.74],
        [50.07, -7.46],
        [50.68, -6.48],
        [51.5, -5.97],
        [52.58, -5.08],
        [53.9, -4.94],
        [54.61, -5.36],
        [55.64, -5.19],
        [56.57, -5.24],
        [57.32, -4.43],
        [58.33, -3.79],
        [59.15, -3.81],
        [61.66, -3.34],
        [63.74, -2.34],
    ]
)
# Low current shore on the game river surface. Keep a margin over the
# first approach strip and over the outermost curved lane of the jet.
WET = np.array(
    [
        [45.0, -7.53],
        [48.0, -6.91],
        [50.0, -6.38],
        [53.0, -5.81],
        [55.0, -5.39],
        [56.3, -5.36],
        [57.13, -5.35],
        [58.0, -5.58],
        [58.88, -5.91],
        [59.52, -5.41],
        [60.74, -4.57],
        [61.48, -4.26],
        [62.77, -3.67],
    ]
)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def surface_data():
    cameras = registered()
    rows = []
    for (i, j), q in cache().items():
        if j in VERIFY:
            continue
        a, b = cameras[i], cameras[j]
        p = cross(q[:, :4], a, b)
        e, n, h = p.T
        r = sam(q, a, b)
        ok = stable(a, b, p, 6.0) & (abs(r) < 1.06) & (q[:, 4] > 0.3) & (q[:, 5] < 0.87)
        ok &= (e > 45.4) & (e < 53.31) & (n > -12.47) & (n < -6.71) & (h > 8.73) & (h < 11.61)
        w = q[:, 4] ** 1.18 * np.exp(-0.74 * r * r - 0.63 * q[:, 5] ** 2)
        rows.append(np.c_[p[ok], w[ok], np.full(ok.sum(), 1000 * i + j)])
    return np.vstack(rows)


def path(e):
    return np.interp(e, [44, 48, 52.94, 61.48, 65.05], [-19.4, -18.75, -16.55, -10.96, -9.91])


def plan(e, n):
    m = smooth(-12.89, -9.56, n) * smooth(46.0, 49.49, e) * smooth(62.67, 54.1, e)
    x = e + m * 2.06
    # Vary the shore tie by easting. A single translation samples the
    # channel and leaves the ramp facing upstream with no colour support.
    mapped = np.interp(x, *EDGE.T) - 0.114
    shore = np.interp(e, *WET.T)
    high = 2.48 + 0.63 * smooth(48.0, 53.69, e)
    den = np.maximum(1.0, shore + 10.71)
    slope = np.clip((mapped + 10.71 - high * m) / den, 0.25, 1.09)
    lower = mapped + np.minimum(0.0, n - shore) * slope
    q = smooth(-11.53, -9.63, n)
    nz = (n + high * m) * (1 - q) + lower * q
    nz = np.minimum(nz, mapped)
    return x, nz


def colors():
    with rasterio.open(SOURCE) as src:
        raw = src.read().transpose(1, 2, 0)
        T = src.transform
        assert raw.shape == (653, 1162, 4) and np.all(raw[:, :, 3] == 255)
    # Do not project the rope, the paved walk or visitors onto the bank.
    i, j = np.meshgrid(np.arange(src.width) + 0.5, np.arange(src.height) + 0.5)
    x = T.c + T.a * i
    n = T.f + T.e * j
    r, g, b = raw[:, :, :3].astype("f").transpose(2, 0, 1)
    l = 0.27 * r + 0.59 * g + 0.14 * b
    green = smooth(0.06, 0.41, (g - b) / (g + 16)) * smooth(-0.264, 0.11, (g - r) / (l + 18))
    earth = (l > 31) & (l < 212) & (g > b * 1.06)
    land = (n < np.interp(x, *EDGE.T) - 0.04) & (n > path(x) + 1.38)
    land &= ~((x > 60.23) & (x < 61.65) & (n < -10.24))
    mask = land & earth
    dist, ix = distance_transform_edt(~mask, return_indices=True)
    assert np.sum(land & (b > 1.35 * g)) == 0
    mean = gaussian_filter(l, 16.0)
    hi = l - gaussian_filter(l, 1.35)
    key = 112.0 + 0.59 * (mean - 129.0) + 1.04 * (l - mean) + 0.55 * hi
    rgb = np.stack(
        [
            key + 0.79 * (r - l) + 4 * green,
            key + 0.83 * (g - l) + 2 * green,
            key + 0.92 * (b - l) - 4 * green,
        ],
        axis=-1,
    )
    rgb = rgb[tuple(ix)]
    green = green[tuple(ix)]
    # The foreground oblique meadow is more tightly curved than the plan.
    # Preserve high-frequency albedo but keep the back of the mound muted.
    soil = smooth(147.0, 185.0, mean) * (1 - green)
    quality = smooth(31.0, 1.0, dist)
    field = np.dstack([rgb, green, soil, quality])
    width, height = 1152, 576
    v, u = np.mgrid[:height, :width]
    x, y = plan(WEST + (u + 0.5) / 64, SOUTH + HEIGHT - (v + 0.5) / 64)
    uv = [(y - T.f) / T.e - 0.5, (x - T.c) / T.a - 0.5]
    sampled = np.stack(
        [map_coordinates(a, uv, order=1, mode="nearest") for a in field.transpose(2, 0, 1)], axis=-1
    )
    return sampled


def headroom(samples, shape):
    """Protect the ray from each source to its observation. Use a
    per-cell lower quantile, as isolated depth outliers would cut spikes
    into the bank. The active water and the walking path are protected
    separately. These rays are never cast at run time.
    """
    hits = []
    for k, pose in registered().items():
        if k in VERIFY:
            continue
        _e, n, _h, w, pair = samples.T
        q = ((pair // 1000 == k) | (pair % 1000 == k)) & (w > 0.37)
        data = samples[q, :3]
        if len(data) < 64:
            continue
        # Keep the highest-confidence observation per small cell.
        order = np.argsort(-w[q])
        key = np.floor(data[order] * 38).astype("i")
        _, ids = np.unique(key[:, 0] * 2000000 + key[:, 1] * 1000 + key[:, 2], return_index=True)
        p = data[order[ids]]
        delta = centre(pose) - p
        for f in np.arange(0.16, 15.4, 0.114):
            a = p + delta * (f / delta[:, :1])
            x, y = np.rint((a[:, :2] - [WEST, SOUTH]) * PITCH).astype(int).T
            ok = (x >= 0) & (x < shape[1]) & (y >= 0) & (y < shape[0])
            if not np.any(ok):
                break
            hits.append(np.c_[y[ok] * shape[1] + x[ok], a[ok, 2]])
    samples = np.vstack(hits)
    groups, z = samples.T
    order = np.lexsort((z, groups))
    i, j, n = np.unique(groups[order], return_index=True, return_counts=True)
    ok = n >= 6
    ceiling = np.zeros(shape, dtype="f")
    ceiling.flat[i[ok].astype(int)] = z[order[(j + np.floor(0.011 * n).astype(int))[ok]]]
    den = gaussian_filter(np.float32(ceiling > 0), 1.44)
    height = gaussian_filter(ceiling, 1.44) / np.maximum(den, 0.00001)
    return height, smooth(0.011, 0.38, den)


def shape(folder):
    grid = np.fromfile(folder / "ground.bin", "f").reshape(41, 101, 4)
    assert list(grid[0, 0, :2]) == [40.0, -15.0]
    pts = surface_data()
    N, E = np.mgrid[0 : round(HEIGHT * PITCH) + 1, 0 : round(WIDTH * PITCH) + 1] / PITCH
    E += WEST
    N += SOUTH
    z = map_coordinates(grid[:, :, 2], [(N + 15) * 2, (E - 40) * 2], order=1)
    data = colors()
    v, u = [(SOUTH + HEIGHT - N) * 64 - 0.5, (E - WEST) * 64 - 0.5]
    rgb, green, soil, quality = np.split(
        np.stack(
            [map_coordinates(a, [v, u], order=1, mode="nearest") for a in data.transpose(2, 0, 1)],
            axis=2,
        ),
        [3, 4, 5],
        axis=2,
    )
    green, soil, quality = [a[:, :, 0] for a in (green, soil, quality)]
    shield = smooth(-0.02, 0.33, np.interp(E, *WET.T) - N)
    trail = smooth(1.07, 1.91, N - path(E))
    band = smooth(
        0.0, 0.59, np.minimum.reduce([E - WEST, WEST + WIDTH - E, N - SOUTH, SOUTH + HEIGHT - N])
    )
    region = shield * trail * band * smooth(62.85, 59.7, E)
    e, n, h, w, pair = pts.T
    uy = np.rint((n - SOUTH) * PITCH).astype(int)
    ux = np.rint((e - WEST) * PITCH).astype(int)
    weights = np.zeros_like(E)
    ix = uy * E.shape[1] + ux
    key = ix.astype(np.int64) * 1000000 + pair.astype(np.int64)
    _, label = np.unique(key, return_inverse=True)
    weight = w / np.maximum(0.25, np.bincount(label, w)[label])

    def rasterize(f):
        return np.bincount(ix, f, minlength=E.size).reshape(E.shape)

    target = z.copy()
    for i, blur in enumerate([4.54, 2.71, 1.61, 1.38, 0.91]):
        d = h - target[uy, ux]
        tol = 0.19 if i > 0 else 0.74
        confident = weight / (1 + (d / tol) ** 2) * np.where(d > 0, 1.0, 0.61)
        den = gaussian_filter(rasterize(confident), blur)
        a = gaussian_filter(rasterize(confident * h), blur)
        target = (a + 0.024 * target) / (den + 0.024)
        weights = np.maximum(weights, smooth(0.055, 0.43, den))
    mask = region * gaussian_filter(smooth(0.03, 0.92, quality), 1.58)
    smoothed = gaussian_filter(green, 1.46)
    rough = 0.5 + 0.24 * np.sin(E * 4.61 + N * 2.73) + 0.26 * np.cos(0.93 * E - 7.94 * N)
    cushion = (
        0.011
        + 0.073 * smoothed * rough
        - 0.011 * soil
        + 0.019 * smoothed * np.sin(9.34 * E - 8.69 * N)
    )
    # Surrounding pixels supply only a roughness prior. Even with
    # vegetation, never raise the paved track or the adjacent active water.
    bright = rgb.mean(2)
    dust = 0.00073 * (bright - gaussian_filter(bright, 2.5))
    up = cushion + dust + (0.052 + 0.081 * rough) * smoothed * smooth(0.16, 0.94, smoothed)
    influence = gaussian_filter(weights, 2.65)
    crest = gaussian_filter(target * weights, 2.65) / np.maximum(0.00001, influence)
    base = gaussian_filter(z, 0.71)
    raised = base + (crest - base) * smooth(0.038, 0.31, influence)
    rise = np.clip(raised - z, -0.47, 1.32)
    cap, guard = headroom(pts, z.shape)
    measured = gaussian_filter(target, 1.13)
    hill = raised + (measured - raised) * smooth(0.43, 0.86, gaussian_filter(weights, 0.93))
    roughness = mask * up * (1.0 - 0.76 * weights)
    raw = hill + (mask - 0.64) * 0.137 + roughness
    # Fill the low support between the measured crest and the curved
    # stone revetment. Never close the protected oblique sight lines.
    reach = smooth(0.09, 0.51, guard) * (1.0 - smooth(0.02, 0.34, influence))
    bank = 9.49 - 0.051 * (E - 48) - 0.26 * smooth(55.0, 58.36, E)
    extension = gaussian_filter(np.minimum(cap - 0.143, bank) * reach, 1.68)
    blend = gaussian_filter(reach, 1.68)
    fill = extension / np.maximum(0.0001, blend) + 0.43 * roughness - 0.047
    raw += smooth(0.09, 0.67, blend) * np.maximum(0.0, fill - raw)
    # Preserve clearance to the near-side rays. Allow extra grass room
    # where the reconstructed surface has no direct sample.
    proximity = smooth(0.007, 0.38, influence)
    trim = raw + smooth(0.0, 0.49, guard) * np.minimum(
        cap - raw - 0.021 - 0.069 * (1.0 - proximity), 0.0
    )
    altitude = z - 0.134 + region * (0.134 + trim - z)
    altitude = np.minimum(altitude, z + 1.46)
    # The rear turf ridge is seen in profile. Estimate an upper envelope
    # only where the stereo match has local support above the lower slope.
    high = (e > 46.46) & (e < 51.6) & (n < -10.45) & (w > 0.31) & (h > 10.51)
    order = np.lexsort((h[high], ix[high]))
    ii, jj, counts = np.unique(ix[high][order], return_index=True, return_counts=True)
    qh = np.zeros_like(E)
    bits = counts >= 3
    qh.flat[ii[bits]] = h[high][order[jj + np.floor(0.95 * counts).astype(int)]][bits]
    support = gaussian_filter(np.float32(qh > 0), 1.59)
    top = gaussian_filter(qh, 1.59) / np.maximum(1.0e-6, support)
    envelope = gaussian_filter(
        np.maximum(top, altitude) * smooth(0.01, 0.11, support), 1.43
    ) / np.maximum(1.0e-6, gaussian_filter(smooth(0.01, 0.11, support), 1.43))
    lift = smooth(0.001, 0.053, support)
    aim = top * lift + (envelope - 0.045) * (1.0 - lift)
    extend = gaussian_filter(np.float32(qh > 0), 4.19)
    border = smooth(0.003, 0.057, extend) * region * smooth(-10.59, -11.19, N)
    altitude += border * np.clip(aim + 0.32 * lift - altitude, 0.0, 0.64)

    mm = np.rint(altitude * 1000).astype("<i2")
    model = np.stack([E, N, mm * 0.001], axis=2).astype("f")
    merged, painted = paint(folder, model, data, pts)
    r, g, b = merged.transpose(2, 0, 1)
    plant = smooth(11.0, 52.0, np.minimum(r, g) - b) * smooth(-25.0, 3.0, g - r)
    g = map_coordinates(plant, [(N - SOUTH) * 64 - 0.5, u], order=1, mode="nearest")
    a = map_coordinates(painted, [(N - SOUTH) * 64 - 0.5, u], order=1, mode="nearest")
    green = green + (g - green) * a
    mask = np.maximum(mask, a * region)

    # Encode by rows, local millimetres. Vegetation is a texture-derived
    # likelihood. The aerial view constrains no vertical displacement.
    def encode(a):
        return base64.b64encode(zlib.compress(a.tobytes(), 9)).decode("ascii")

    aux = (
        np.uint16(np.rint(green * 31))
        | (np.uint16(np.rint(soil * 15)) << 5)
        | (np.uint16(np.rint(mask * 15)) << 9)
    ).astype("<u2")
    mm[:, 1:] = mm[:, 1:] - mm[:, :-1]
    meta = {
        "w": z.shape[1],
        "h": z.shape[0],
        "e": WEST,
        "n": SOUTH,
        "pitch": PITCH,
        "mm": encode(mm),
        "cover": encode(aux),
        "samples": len(pts),
        "cells": len(np.unique(ix)),
        "multi": int((rasterize(weight) > 1.11).sum()),
    }
    (W / "terrace35.json").write_text(json.dumps(meta, separators=(",", ":")) + "\n")
    print(
        meta["samples"],
        meta["cells"],
        meta["multi"],
        np.percentile((altitude - z)[mask > 0.85], [0, 50, 95, 100]).round(2),
    )
    cv2.imwrite(
        str(W / "bank35.jpg"),
        np.uint8(np.clip(np.dstack([mask, weights, rise + 0.34])[::-1] * 255, 0, 255)),
    )


if __name__ == "__main__":
    import sys

    shape(Path(sys.argv[1]))
