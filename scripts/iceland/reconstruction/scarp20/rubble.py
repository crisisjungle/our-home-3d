"""Exposed basalt sections, fresh collapse and small gravel.

The named controls are centres, widths and visible heights in the
1192 by 596 undistorted local registration sheets of photo 99. The last
column estimates plant cover. Rear shapes and the individually inferred
stones below 30 cm have no independent multi-view height control.
"""

from functools import lru_cache

import numpy as np
from depth import backproject, triangle_depth
from peat_material import blur, lum, ortho, to8
from peat_registration import calibrated
from scipy.ndimage import map_coordinates, maximum_filter
from scipy.spatial.transform import Rotation

from scarp import cast, encode

CRAG = [
    # Young lichen against the dark eroded buttress.
    (149, 196, 81, 65, 0.13),
    (131, 162, 47, 44, 0.18),
    (180, 221, 36, 41, 0.12),
    (163, 266, 56, 61, 0.16),
    (197, 260, 31, 45, 0.08),
    (231, 352, 54, 58, 0.12),
    (266, 347, 52, 44, 0.21),
    (247, 399, 45, 104, 0.15),
    (280, 396, 34, 99, 0.11),
    (227, 431, 36, 96, 0.11),
    (200, 391, 21, 78, 0.08),
    (237, 226, 48, 75, 0.13),
    (266, 206, 29, 28, 0.22),
    (294, 257, 52, 88, 0.12),
    (341, 247, 45, 89, 0.16),
    (363, 250, 53, 113, 0.11),
    (389, 268, 33, 76, 0.11),
    (416, 237, 25, 54, 0.28),
    (422, 275, 26, 36, 0.11),
    (440, 230, 27, 25, 0.15),
    (486, 211, 46, 34, 0.44),
    (522, 216, 27, 39, 0.21),
    (555, 209, 49, 58, 0.18),
    (542, 203, 17, 26, 0.37),
    (579, 196, 42, 35, 0.24),
    (603, 236, 43, 49, 0.13),
    (621, 265, 46, 51, 0.06),
    (605, 296, 28, 44, 0.08),
    (636, 261, 20, 31, 0.11),
    (671, 207, 36, 35, 0.32),
    (694, 224, 37, 60, 0.27),
    (719, 210, 38, 35, 0.16),
    (724, 246, 29, 37, 0.23),
    (774, 227, 55, 36, 0.24),
    (781, 256, 46, 30, 0.13),
    (819, 237, 40, 35, 0.21),
    (846, 244, 27, 36, 0.36),
    (948, 318, 47, 42, 0.36),
    (984, 345, 63, 55, 0.22),
    (1007, 316, 33, 43, 0.35),
    (1037, 266, 48, 37, 0.31),
    (1066, 313, 54, 41, 0.36),
    (1114, 298, 46, 37, 0.36),
    (1159, 300, 48, 51, 0.23),
]
SOIL = [
    # Dark floor with a central spine of bleached broken stone.
    (243, 248, 34, 51, 0.19),
    (261, 271, 31, 27, 0.1),
    (291, 312, 50, 34, 0.13),
    (345, 284, 17, 15, 0.05),
    (377, 276, 17, 13, 0.05),
    (405, 286, 22, 11, 0.05),
    (567, 319, 43, 55, 0.07),
    (590, 309, 47, 57, 0.08),
    (621, 287, 54, 41, 0.18),
    (619, 253, 27, 19, 0.13),
    (659, 269, 20, 16, 0.07),
    (670, 285, 31, 25, 0.16),
    (685, 303, 25, 29, 0.1),
    (691, 284, 42, 41, 0.24),
    (738, 301, 41, 38, 0.22),
    (767, 284, 42, 38, 0.2),
    (788, 303, 41, 34, 0.1),
    (670, 333, 45, 34, 0.21),
    (601, 344, 35, 43, 0.11),
    (621, 359, 50, 38, 0.11),
    (650, 364, 29, 28, 0.23),
    (700, 362, 47, 26, 0.28),
    (765, 359, 41, 48, 0.36),
    (805, 348, 30, 19, 0.32),
    (811, 379, 33, 37, 0.36),
    (859, 377, 46, 28, 0.51),
    (899, 405, 39, 25, 0.46),
    (539, 385, 41, 64, 0.09),
    (493, 362, 60, 35, 0.09),
    (562, 425, 52, 43, 0.09),
    (611, 427, 34, 32, 0.24),
    (653, 424, 42, 41, 0.15),
    (682, 409, 48, 56, 0.17),
    (703, 410, 48, 59, 0.15),
    (728, 433, 35, 26, 0.23),
    (743, 403, 26, 19, 0.11),
    (781, 436, 45, 54, 0.38),
    (823, 431, 46, 39, 0.27),
    (853, 432, 37, 43, 0.36),
    (875, 467, 72, 32, 0.23),
    (932, 467, 38, 30, 0.18),
    (957, 462, 48, 42, 0.16),
    (1010, 453, 35, 28, 0.25),
    (1104, 412, 36, 27, 0.31),
    (1151, 416, 28, 34, 0.23),
    (304, 384, 69, 66, 0.07),
    (353, 358, 47, 53, 0.05),
    (432, 398, 52, 48, 0.08),
    (476, 433, 44, 38, 0.12),
    (547, 467, 33, 37, 0.1),
    (581, 488, 36, 33, 0.07),
    (602, 512, 45, 47, 0.05),
    (632, 519, 38, 26, 0.04),
    (674, 490, 34, 40, 0.09),
    (707, 468, 27, 29, 0.14),
    (753, 482, 38, 26, 0.17),
    (791, 494, 41, 28, 0.1),
    (833, 495, 47, 39, 0.1),
    (881, 521, 38, 36, 0.08),
    (932, 509, 53, 35, 0.08),
]

ROWS = 10
SIDES = 14
# Uniform dimensions for both poles and the duplicated circumferential seam.
COLS = 16
TILE = (93, 61)


@lru_cache(None)
def matrix(k):
    return calibrated()[k]


def crop(tag):
    P = matrix(99).copy()
    off, scale = (
        ([2271.0888, 1757.9851], 1.0605614)
        if tag == "head"
        else ([3079.5712, 2257.9672], 1.2505164)
    )
    P[:2] = (P[:2] - np.array(off)[:, None] * P[2]) / scale
    return P


def surface(g):
    args = (4.0, 3.0, 0.0125, 0.0125, 2252, 1774)
    h = cast(g, "TKECR", *args)
    wet = cast(g, "WJ", *args)

    def z(e, n, water=False):
        return map_coordinates(
            wet if water else h, [(n - args[1]) / args[3], (e - args[0]) / args[2]], order=1
        )

    return z


def marks(g):
    # Recover the first visible dry contact, including projecting boulders.
    out = []
    for tag, points in [("head", CRAG), ("foot", SOIL)]:
        P = crop(tag)
        d = None
        for k in "TERKC":
            d = triangle_depth(g[k], P, 1192, 596, d)
        cloud = backproject(P, d)
        f = np.linalg.norm(P[0, :3] - P[2, :3] * (P[0, :3] @ P[2, :3]))
        for u, v, w, h, moss in points:
            pt = cloud[v, u]
            e, n, _y = pt
            if e >= 26.6 and n < 9.4:
                continue
            if n < 4.64 or e < 5.68 or e > 29:
                continue
            length = d[v, u] / f
            out.append((pt, 0.514 * w * length, 0.566 * h * length, moss, tag))
    return out


def pebble_marks(contact):
    # Prefer the high-contrast spots and preserve dark interstices between
    # groups instead of filling the entire shore with a random grid.
    pitch = 0.016
    e0 = 20.67
    n0 = 11.91
    im = ortho(pitch, e0, n0, 26.5, 4.85)[:, :, :3].astype("f")
    y = lum(im)
    z = blur(y, 1.38)
    score = (z - blur(y, 7.1)) * 0.85 + z * 0.21
    peak = (maximum_filter(score, 9) == score) & (score > 26.0) & (y < 218.0)
    j, i = np.where(peak)
    ix = np.argsort(-score[j, i], kind="stable")
    rng = np.random.default_rng(75141)
    out = []
    for k in ix:
        e = e0 + (i[k] + 0.5) * pitch
        n = n0 - (j[k] + 0.5) * pitch
        if e > 26.27 or n < 5.12 or n > 11.45:
            continue
        if e < 21.2 + 0.12 * (8 - n):
            continue
        if e < 21.98 and n < 6.35:
            continue
        r = np.clip((score[j[k], i[k]] / 47.0) * 0.122 * rng.uniform(0.66, 1.23), 0.052, 0.197)
        if any((a - e) ** 2 + (b - n) ** 2 < (1.12 * (r + s)) ** 2 for (a, b, _), s, *_ in out):
            continue
        h = contact(np.array([e]), np.array([n]))[0]
        if contact(np.array([e]), np.array([n]), True)[0] > h - 0.26:
            continue
        out.append(([e, n, h], r, r * rng.uniform(0.58, 0.9), rng.uniform(0.05, 0.23), "gravel"))
        if len(out) >= 236:
            break
    return out


def form(rng, rx, rn, rh, tag):
    # The local polyhedron is the intersection of a p-norm unit ball and
    # oblique fracture planes. The long axis is tilted in both planes.
    phi, theta = np.meshgrid(np.linspace(0.0, np.pi * 2, SIDES + 1), np.linspace(0.0, np.pi, ROWS))
    # Increasing azimuth walks counter-clockwise and increasing latitude
    # goes downwards. From the outside the order is down then east.
    direction = np.stack(
        [np.cos(phi) * np.sin(theta), np.sin(phi) * np.sin(theta), np.cos(theta)], 2
    )
    degree = rng.uniform(3.45, 6.31)
    q = np.sum(abs(direction) ** degree, axis=2) ** (1.0 / degree)
    for j in range(10):
        v = rng.normal(size=3)
        v = v / np.linalg.norm(v)
        q = np.maximum(q, direction @ v / rng.uniform(0.75, 1.16))
    raw = direction / q[:, :, None]
    raw *= np.clip(1.0 + rng.normal(0, 0.029, (ROWS, SIDES + 1, 1)), 0.91, 1.09)
    raw[:, -1] = raw[:, 0]
    raw[0] = raw[0, 0]
    raw[-1] = raw[-1, 0]
    tilt = rng.uniform([-0.28, -0.28, -0.79], [0.32, 0.31, 0.83])
    scale = [rx, rn, rh]
    raw = raw @ Rotation.from_rotvec(tilt).as_matrix().T
    raw *= scale / (raw.max((0, 1)) - raw.min((0, 1))) * 2.0
    return raw


def blocks(g):
    z = surface(g)
    anchors = marks(g)
    lower = pebble_marks(z)
    rng = np.random.default_rng(154392)
    out = []
    moss = []
    major = 0
    for point, r, h, cover, tag in anchors + lower:
        e, n, y = point
        minor = tag == "gravel"
        deep = r * rng.uniform(0.62, 0.95)
        if tag == "head":
            h *= 0.76
            deep *= 1.29
        if tag == "foot":
            h *= 0.91
        shape = form(rng, r, deep, h, tag)
        # Preserve the height of a surveyed crown. Reconstruct the split
        # faces in front of it and sink each lower pole into the bank.
        dy = -h * {"head": 0.208, "foot": 0.109, "gravel": 0.069}[tag]
        shift = -deep * {"head": 0.42, "foot": 0.204, "gravel": 0.046}[tag]
        shape += np.array([e, n - shift, y + dy])
        depth = min(0.007 if minor else 0.028, 0.33 * h)
        foot = shape[ROWS // 2 :, :, :].reshape(-1, 3)
        penetration = foot[:, 2] - z(foot[:, 0], foot[:, 1])
        fraction = 0.088 if not minor else 0.16
        gap = np.quantile(penetration, fraction) + depth
        if gap > 0.0:
            shape[:, :, 2] -= gap
        # Metric positions in the compact asset. Keep the duplicated poles
        # exactly coincident after quantising.
        if np.max(shape[:, :, 2] - z(shape[:, :, 0], shape[:, :, 1])) <= 0.026:
            continue
        out.append(np.rint(shape * 1000) * 0.001)
        moss.append(cover)
        major += int(not minor)
    print("fresh blocks", len(anchors), "visible clasts", len(out), flush=True)
    return np.stack(out).astype("f"), np.array(moss, "f"), major


def faces(pts):
    a = pts[:, :-1, :-1]
    b = pts[:, 1:, :-1]
    c = pts[:, :-1, 1:]
    d = pts[:, 1:, 1:]
    return np.stack(
        [a[:, 1:], b[:, 1:], c[:, 1:], c[:, :-1], b[:, :-1], d[:, :-1]], axis=3
    ).reshape(-1, 3, 3)


def pack(pts, moss, major):
    d = np.rint(pts * 1000).astype("<i2")
    dd = np.diff(d, axis=2, prepend=np.zeros((len(d), ROWS, 1, 3), "<i2")).astype("<i2")
    return {
        "count": len(d),
        "major": major,
        "rows": ROWS,
        "sides": SIDES,
        "cols": COLS,
        "size": TILE,
        "points": encode(dd),
        "moss": encode(to8(moss * 255.0)),
    }
