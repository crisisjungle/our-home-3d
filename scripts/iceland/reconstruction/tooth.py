"""Measure the narrow shoulder from below, both sides and downstream.

A silhouette under spray can be a lower bound. We sample the visible
outer edges separately from the interior matches and keep sensors with
long-exposure streaks out of the moss colours. Pixel triples describe
row and visible limits, in units of a 462-wide undistorted-size preview
of the original 'outcrop' frame including its lens distortion.
"""

import numpy as np
from nose_views import single
from tooth_match import CROPS, pairs
from tooth_views import lens

BAND = {
    32: [
        (76, 228, 256),
        (84, 193, 278),
        (96, 196, 284),
        (119, 198, 291),
        (166, 205, 303),
        (199, 211, 308),
        (228, 221, 305),
        (255, 232, 300),
        (282, 231, 297),
        (327, 238, 304),
        (357, 243, 303),
        (371, 253, 298),
    ],
    36: [
        (76, 232, 270),
        (80, 224, 277),
        (99, 214, 283),
        (125, 216, 303),
        (161, 216, 315),
        (190, 221, 324),
        (212, 222, 328),
        (240, 223, 318),
        (260, 224, 307),
        (285, 230, 304),
        (314, 230, 310),
        (341, 230, 315),
        (360, 229, 313),
    ],
    99: [
        (72, 224, 255),
        (83, 210, 266),
        (110, 211, 278),
        (151, 214, 289),
        (191, 217, 304),
        (219, 209, 313),
        (246, 212, 308),
        (266, 210, 300),
        (295, 207, 295),
        (344, 211, 307),
        (355, 220, 304),
    ],
    24: [
        (49, 145, 161),
        (58, 144, 186),
        (68, 145, 195),
        (86, 147, 191),
        (110, 150, 209),
        (133, 152, 214),
        (166, 156, 226),
        (201, 162, 235),
        (224, 166, 230),
        (245, 170, 222),
        (253, 180, 208),
    ],
    76: [
        (82, 164, 180),
        (90, 147, 192),
        (122, 155, 213),
        (160, 163, 227),
        (192, 167, 241),
        (220, 170, 247),
        (251, 173, 239),
        (275, 185, 230),
        (302, 205, 239),
        (339, 214, 245),
    ],
    145: [
        (66, 220, 263),
        (80, 204, 255),
        (112, 196, 250),
        (146, 193, 231),
        (187, 178, 219),
        (202, 175, 217),
        (226, 179, 220),
        (266, 185, 208),
        (303, 184, 208),
        (324, 186, 202),
    ],
    106: [
        (72, 153, 221),
        (77, 145, 242),
        (87, 139, 249),
        (101, 137, 251),
        (121, 142, 252),
        (146, 144, 255),
        (166, 143, 257),
        (187, 135, 258),
        (201, 142, 259),
        (233, 144, 260),
        (260, 147, 261),
        (274, 150, 244),
    ],
    68: [
        (72, 148, 218),
        (84, 139, 242),
        (110, 134, 246),
        (157, 129, 253),
        (191, 120, 252),
        (222, 112, 256),
        (274, 123, 258),
        (315, 135, 263),
    ],
    83: [
        (68, 144, 222),
        (97, 131, 241),
        (119, 127, 244),
        (174, 116, 245),
        (247, 146, 250),
        (300, 139, 249),
    ],
}


def local(k, q):
    x, y, r, _ = CROPS["outcrop"][str(k)]
    return (q - [x, y]) * (462.0 / (r - x))


def boundary(k, q):
    x, y = q.T
    b = np.array(BAND[k])
    return np.minimum.reduce(
        (
            x - np.interp(y, *b.T[:2]),
            np.interp(y, b[:, 0], b[:, 2]) - x,
            y - b[0, 0],
            b[-1, 0] - y,
        )
    )


def records(margin=4, threshold=0.24):
    pts = {}
    for a, b, u, v, f in pairs():
        if not f.exists():
            continue
        with np.load(f) as d:
            if not np.array_equal([u, v], [d["a"], d["b"]]):
                raise ValueError("Stale crop")
            q = d["xy"].astype("d")
            keep = (d["certainty"] >= threshold) & (d["fb"] < 1.48)
            keep &= (boundary(a, local(a, q[:, :2])) >= margin) & (
                boundary(b, local(b, q[:, 2:4])) >= margin
            )
            if not keep.any():
                continue
            z = np.c_[q, d["certainty"], d["fb"]][keep]
            pts.setdefault((a, b), []).append(z)
    result = {}
    for (a, b), p in pts.items():
        q = single(np.vstack(p), 1.8)
        z = np.c_[lens(a, q[:, :2], True), lens(b, q[:, 2:4], True), q[:, 4:]]
        result[a, b] = z
        result[b, a] = z[:, [2, 3, 0, 1, 4, 5]]
    return result
