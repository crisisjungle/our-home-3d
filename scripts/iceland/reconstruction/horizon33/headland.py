"""Triangulate actual far-shore survey samples. No input photographs.

Select vertices on horizons viewed from several positions in the flight
volume. Use the unmodified cell centre coordinates even on ridges; weighted
height or bearing-adjusted vertices break near-crest parallax.
"""

import base64
import hashlib
import json
import zlib

import cv2
import numpy as np
from block import W, crop
from scipy.spatial import Delaunay

# 6371 km sphere with a constant terrestrial refraction estimate k = .13.
K = 6371000 / 0.87
RANGE = (23400, 132000)
BEARING = (-55, 65)
cv2.setNumThreads(2)


def trace(a, eye, az):
    e, n, h = eye
    out = []
    for ang in np.array_split(np.deg2rad(az), max(1, (len(az) + 383) // 384)):
        d = np.arange(*RANGE, 50, dtype=np.float32)
        i = (79000 + e + np.sin(ang[:, None]) * d) / 50
        j = (138000 - n - np.cos(ang[:, None]) * d) / 50
        mask = (i >= 0) & (i < 3640) & (j >= 0) & (j < 2476)
        ij = np.array([i, j]).astype("f")
        z = cv2.remap(a, ij[0], ij[1], cv2.INTER_LINEAR)
        projection = (z - h) / d - d / (2 * K)
        projection[~mask] = -1.0
        hit = projection.argmax(1)
        u = np.arange(len(hit))
        out.append(
            np.column_stack(
                (i[u, hit], j[u, hit], projection[u, hit], z[u, hit], d[hit])
            )
        )
    return np.vstack(out)


def line(g, faces, eye, az, ref=None):
    # A projected triangle reaches its largest slope on one of its edges.
    _e, _n, _h = eye
    p = g * [50.0, 50.0, 1.0] - np.asarray(eye)
    p[:, 2] -= (p[:, 0] ** 2 + p[:, 1] ** 2) / (2 * K)
    edges = np.unique(
        np.sort(np.column_stack((faces.ravel(), np.roll(faces, 1, 1).ravel())), 1),
        axis=0,
    )
    x, y, z = p.T
    t = np.degrees(np.arctan2(x, y))
    step = az[1] - az[0]
    i = (t - az[0]) / step
    lo = np.ceil(i[edges].min(1)).astype(int).clip(0, len(az))
    hi = (np.floor(i[edges].max(1)).astype(int) + 1).clip(0, len(az))
    span = (hi - lo).clip(min=0)
    keys = np.repeat(np.arange(len(edges)), span)
    m = np.arange(len(keys)) + lo[keys] - (span.cumsum() - span)[keys]
    a, b = edges[keys].T
    u, v = np.sin(np.deg2rad(az[m])), np.cos(np.deg2rad(az[m]))
    ya = x[a] * v - y[a] * u
    yb = x[b] * v - y[b] * u
    f = ya / (ya - yb)
    d = (x[a] + f * (x[b] - x[a])) * u + (y[a] + f * (y[b] - y[a])) * v
    slopes = (z[a] + f * (z[b] - z[a])) / d
    slopes[d < 23200] = -1.0
    out = np.full(len(az), -1.0)
    np.maximum.at(out, m, slopes)
    if ref is None:
        return out
    # Where Delaunay has bridged a notch, put back a real survey
    # point on the offending projected edge before retriangulation.
    marked = (out[m] == slopes) & (out[m] - ref[m] > 0.000193)
    xyz = g[a[marked], :2] + f[marked, None] * (g[b[marked], :2] - g[a[marked], :2])
    gx, gy = np.rint(xyz).astype(int).T
    return (2760 - gy) * 3641 + gx + 1580


def anchor(a, eye, spacing):
    hits = trace(a, eye, np.arange(*BEARING, spacing))
    hits = hits[hits[:, 3] >= 9]
    i, j = hits[:, :2].astype(int).T
    samples = np.stack(
        [(j + dj) * 3641 + i + di for dj, di in [(0, 0), (1, 0), (0, 1), (1, 1)]]
    )
    return samples[a.ravel()[samples].argmax(0), np.arange(len(i))]


def build(a):
    points = [
        anchor(a, (0, 0, h), s) for h, s in [(93, 0.033), (395, 0.059), (1140, 0.073)]
    ]
    for e, n in [(3600, 0), (-3600, 0), (0, 3400), (0, -3650)]:
        for h in (100, 880):
            points.append(anchor(a, (e, n, h), 0.113))
    # Coarser mass and foot of the mountains. Large triangles over water
    # are clipped with additional shore samples.
    j, i = np.mgrid[0:2476:42, 0:3641:42]
    points.append((j * 3641 + i).ravel())
    from scipy.ndimage import maximum_filter, minimum_filter

    i0 = np.arange(0, 3641, 12)
    j0 = np.arange(0, 2477, 12)
    island = a[j0[:, None], i0]
    thick = maximum_filter(island, size=5) > 49
    shore = (minimum_filter(island, size=3) < 10) & thick & (island < 21)
    points.append((j0[:, None] * 3641 + i0)[shore])
    idx = np.unique(np.concatenate(points))
    j, i = np.divmod(idx, 3641)
    E = i * 50 - 79000
    N = 138000 - j * 50
    radius = np.hypot(E, N)
    sel = (
        (radius >= 22400)
        & (radius < 135000)
        & (np.abs(np.rad2deg(np.arctan2(E, N)) - 4) < 61)
    )
    g = np.stack([E[sel] // 50, N[sel] // 50, np.rint(a.ravel()[idx[sel]])], -1).astype(
        np.int32
    )
    # Reinsert a few hundred cells marking deep gaps between peaks.
    scans = []
    for eye in [(0, 0, 90), (0, 0, 645), (2280, -1990, 170), (-2350, 1450, 1080)]:
        az = np.arange(-51, 44, 0.0292)
        hit = trace(a, eye, az)
        ref = np.maximum(hit[:, 2], -np.sqrt(2 * eye[2] / K))
        scans.append((eye, az, ref))
    for _ in range(5):
        faces = Delaunay(g[:, :2]).simplices
        extra = [line(g, faces, eye, az, ref) for eye, az, ref in scans]
        idx = np.unique(np.concatenate([idx[sel], *extra]))
        j, i = np.divmod(idx, 3641)
        sel = np.ones(len(i), bool)
        g = np.stack([i - 1580, 2760 - j, np.rint(a[j, i])], -1).astype(np.int32)
    faces = Delaunay(g[:, :2]).simplices
    # Do not bridge the excluded part of the DEM nor small skerries.
    d = g[faces, :2] - g[np.roll(faces, 1, axis=1), :2]
    faces = faces[((d * d).sum(-1).max(-1) < 73**2) & (g[faces, 2].max(-1) >= 14)]
    idx, flat = np.unique(faces.ravel(), return_inverse=True)
    g = g[idx]
    faces = flat.reshape(-1, 3)
    # Rotate the face order to improve compression of local indices.
    faces = faces[
        np.arange(len(faces))[:, None], (faces.argmin(1)[:, None] + np.arange(3)) % 3
    ]
    faces = faces[np.lexsort((faces[:, 1], faces[:, 0]))]
    return g, faces


def encode(g, f):
    assert len(g) < 65536

    def delta(m):
        return np.diff(m.T, axis=1, prepend=0).astype("<u2").tobytes()

    raw = delta(g) + delta(f)
    print(
        "vertices",
        len(g),
        "triangles",
        len(f),
        "bytes",
        len(raw),
        "checksum",
        hashlib.sha256(raw).hexdigest(),
    )
    field = {
        "radius": round(K),
        "vertices": len(g),
        "triangles": len(f),
        "data": base64.b64encode(zlib.compress(raw, 9)).decode(),
    }
    return json.dumps(field, separators=(",", ":")) + "\n"


if __name__ == "__main__":
    a = crop()
    g, f = build(a)
    (W / "headland.json").write_text(encode(g, f))
    np.savez(W / "headland.npz", g=g, f=f)
