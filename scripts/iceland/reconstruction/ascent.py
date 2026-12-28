"""Short eroded track at the gate, below the first steep grassy terrace.

Calibrated on the hiking photo by David Yarian. Two post bases can be
intersected on the mesh. At the skyline that intersection is ambiguous.
Estimate the crest from the angular heights of a few similar posts and
ease it into the coarse grid. Do not extrapolate that correction farther
up the hill. The other side of the knoll and obscured stretches of track
are inferred. Not suitable for hiking or navigation.
"""

import base64
import json
import sys
import zlib

import cv2
import numpy as np
from albedo import ramp
from crown_views import LENSES
from geo import ROOT, Ground
from tie import camera

WEB = ROOT / "web/iceland"
LATTICE = (2176, 2144, 608, 1904, -38.0, 166.0, 0.125)
# These are measurements on a crop of the preview resized to 1200x900.
PIXELS = [[730, 392, 280], [658, 185, 119], [639, 104, 62], [622, 97, 67], [614, 97, 71]]
RIBBON = [
    [220, 497],
    [261, 455],
    [234, 396],
    [301, 359],
    [419, 318],
    [527, 302],
    [541, 252],
    [540, 216],
    [515, 176],
    [531, 153],
    [568, 132],
    [577, 112],
    [577, 101],
    [573, 91],
]


def lens():
    K = LENSES["Yar"]
    pose = np.array(K["pose"])
    M = camera(pose, K["size"])
    M[:2] -= M[2] * np.array([[330], [400]])
    return pose[:3], np.linalg.inv(M[:, :3])


def observations(g, points):
    c, inv = lens()
    xy = np.array(points)
    uv = np.c_[xy, np.ones(len(xy))]
    rays = uv @ inv.T
    shift = np.arange(2.0, 87.0, 0.025)
    v = c[:, None] + shift[None, :] * rays[:, :, None]
    e, n, z = v.transpose(1, 0, 2)
    diff = z - g.height(e, n)
    signs = diff < 0
    row = np.argmax(signs, axis=1)
    return c + shift[row, None] * rays, signs.any(1)


def model(g):
    c, inv = lens()
    pts, ok = observations(g, [p[:2] for p in PIXELS])
    assert all(ok[:2])
    posts = []
    for i, (u, b, t) in enumerate(PIXELS):
        base = inv @ [u, b, 1]
        top = inv @ [u, t, 1]
        if i < 2:
            foot = pts[i]
            dist = (foot - c)[:2] @ top[:2] / np.sum(top[:2] ** 2)
            height = (c + dist * top - foot)[2]
        else:
            height = 0.96
            dist = np.linalg.lstsq(np.column_stack((top, -base)), [0, 0, height], rcond=None)[0][1]
            foot = c + base * dist
        posts.append([*foot, height])
    return np.array(posts)


def bank(posts, g):
    # A small modification on the existing 4 m nodes, before the foot of
    # the finer grid. No changing vertices beneath the road or the gate.
    x, y, z, _ = posts.T
    target = z - g.height(x, y)
    east, north = -24, 560
    e, n = np.meshgrid(np.arange(east, 89, 4), np.arange(north, 415, -4))
    dx = e - 23.3
    dn = n - 478.0
    across = 0.865 * dx - 0.502 * dn
    along = 0.502 * dx + 0.865 * dn
    stops = 0.502 * (x - 23.3) + 0.865 * (y - 478.0)
    z = np.interp(
        along, np.r_[-35.0, stops, 23.0, 36.0, 60.0], np.r_[0.0, 0.0, 0.0, target[2:], 1.32, 0.72, 0.0]
    )
    z *= ramp(24.0, 6.0, abs(across))
    z = cv2.GaussianBlur(z, (3, 3), 0.63)
    z *= ramp(-16.0, -8.0, along) * ramp(58.0, 43.0, along)
    q = np.rint(z / 0.012).astype("i1")
    assert q.min() >= 0 and not np.any(q[[0, -1]]) and not np.any(q[:, [0, -1]])
    print("gate rise", int(np.count_nonzero(q)), round(q.max() * 0.012, 2))
    return {
        "kind": "gate",
        "e": east,
        "n": north,
        "nx": q.shape[1],
        "ny": q.shape[0],
        "pitch": 4,
        "parent": 2,
        "unit": 0.012,
        "offsets": base64.b64encode(zlib.compress(q.tobytes(), 9)).decode(),
    }


def worn_section():
    # The top few centimetres are indistinguishable in the DEM. Model
    # patchy erosion beneath the tread and a broken turf lip, retaining
    # the exact edge vertices where the 25 cm inset meets the 4 m grid.
    pitch = 0.25
    u, v = np.meshgrid(np.arange(-12, 44.01, pitch), np.arange(516.0, 427.99, -pitch))
    d = track_distance(u, v)
    rng = np.random.default_rng(28771)

    def variation(length):
        q = cv2.GaussianBlur(rng.standard_normal(u.shape), (0, 0), length / pitch)
        return np.tanh(q / q.std())

    shoulder = variation(1.2)
    rough = variation(0.29)
    cuts = variation(0.18)
    hoof = ramp(1.22, 0.05, abs(v - 464.6)) + 0.61 * ramp(1.5, 0.26, abs(v - 467.0))
    wear = ramp(0.27, -0.37, d + 0.12 * cuts)
    bank = (
        0.097 * np.exp(-(((d - 0.27 + 0.048 * cuts) / 0.51) ** 2)) * (0.69 + 0.42 * shoulder + 0.35 * rough)
    )
    field = 0.038 * shoulder + 0.021 * rough + 0.009 * cuts
    erosion = -wear * (0.078 + 0.051 * rough + 0.103 * hoof + 0.026 * cuts)
    margin = np.minimum.reduce([u + 12, 44 - u, 516 - v, v - 428])
    shape = (bank + field + erosion) * ramp(0.0, 3.8, margin)
    q = np.clip(np.rint(shape / 0.0025), -126, 126).astype("i1")
    assert not np.any(q[[0, -1]]) and not np.any(q[:, [0, -1]])
    return {
        "kind": "tread",
        "e": -12,
        "n": 516,
        "nx": q.shape[1],
        "ny": q.shape[0],
        "pitch": pitch,
        "parent": 2,
        "unit": 0.0025,
        "offsets": base64.b64encode(zlib.compress(q.tobytes(), 9)).decode(),
    }


def apply(data):
    base = [r for r in data if r["kind"] not in ("gate", "tread")]
    g = Ground()
    g.details(base)
    poles = model(g)
    tile = bank(poles, g)
    g.details([tile])
    path, ok = observations(g, RIBBON)
    print("sightlines on grass", np.count_nonzero(ok), len(ok))
    print("post offsets", (g.height(*poles[:, :2].T) - poles[:, 2]).round(2))
    print("reference route", path[ok].round(2))
    return base + [tile, worn_section()]


def track_field():
    """Distance to bare soil in the along-fence frame, at 12.5 cm.
    Share locations and widths with the instance exclusion test."""
    _, _, w, h, west, north, pitch = LATTICE
    u, v = np.meshgrid(west + pitch * (0.5 + np.arange(w)), north - pitch * (0.5 + np.arange(h)))
    u = u.astype("f")
    v = v.astype("f")
    length = np.hypot(0.868, 0.497)
    e = 8.0 + (0.868 * u + 0.497 * v) / length
    n = 455.0 + (-0.497 * u + 0.868 * v) / length
    least = track_distance(e, n)
    fall = ramp(1.0, 5.0, n - 400) * ramp(164.0, 128.0, v)
    value = (1.0 - np.clip(0.22 + least * 0.77, 0.0, 1.0)) * fall
    return cv2.GaussianBlur(value, (0, 0), 0.54)


def track_distance(e, n):
    from itertools import pairwise

    a = json.loads((WEB / "ascent.json").read_text())
    least = np.full_like(e, 7.0)
    for (x, y, r), (X, Y, R) in pairwise(a["track"]):
        ix = (e > min(x, X) - 3) & (e < max(x, X) + 3) & (n > min(y, Y) - 3) & (n < max(y, Y) + 3)
        p, q = e[ix] - x, n[ix] - y
        dx, dy = X - x, Y - y
        t = np.clip((p * dx + q * dy) / (dx * dx + dy * dy), 0.0, 1.0)
        dist = np.hypot(p - t * dx, q - t * dy) - (r + t * (R - r))
        least[ix] = np.minimum(least[ix], dist)
    return least


if __name__ == "__main__":
    path = WEB / "detail.json"
    new = apply(json.loads(path.read_text()))
    if "publish" in sys.argv:
        path.write_text(json.dumps(new, separators=(",", ":")) + "\n")
