"""Build the separate relief on the sloped lid of the Visconti tomb.

Coordinates are hand measurements on SIRBeC SUP-3a060-0000146, a
1280 x 1008 positive. No photograph is resampled into the relief.
The profiles are interpretations in mm, constrained by the low silhouette
in 6926 and 3303. See visconti_review.py for camera and plane checks.
"""

from pathlib import Path
import argparse
import struct
import numpy as np
from scipy.spatial import Delaunay
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, maximum_filter

# Sections are traced along X, with the far edge first. Positive y runs
# towards the front inscription. Register independently from its flutes.
H0, D0 = 4.706302, 0.342818
H1, D1 = 4.197, 1.011
L = np.hypot(D1 - D0, H1 - H0)
Y0, X0 = 305, 154
Y, X = np.mgrid[Y0:508, X0:1142].astype(float)


def ease(t):
    u = np.clip(t, 0.0, 1.0)
    return u * u * (3.0 - 2.0 * u)


def bell(t):
    return np.exp(-np.minimum(45.0, t * t))


def band(rows, edge=2.1, half=0.49, along=X, across=Y):
    """Smooth transverse barrel, with a narrow bevel to the bed."""
    rows = np.array(rows, float)
    l, r = rows[0, 0], rows[-1, 0]
    a = np.clip(along, l, r)
    # The usual section is perpendicular to the long axis.
    if along is X:
        shape = PchipInterpolator(rows[:, 0], rows[:, 1:])(a[0])
        low, high, skirt, core = shape.T
    else:
        low, high, skirt, core = np.moveaxis(
            PchipInterpolator(rows[:, 0], rows[:, 1:])(a), -1, 0
        )
    t = 2 * (across - low) / np.maximum(high - low, 0.2) - 1
    bevel = np.minimum.reduce([along - l, r - along, across - low, high - across])
    return (skirt + core * (np.maximum(0, 1.0 - t * t) ** half)) * ease(
        0.5 + bevel / edge
    )


def pebble(x, y, a, b, h, rot=0.0, exp=0.58):
    c, s = np.cos(rot), np.sin(rot)
    r = ((c * (X - x) + s * (Y - y)) / a) ** 2 + ((c * (Y - y) - s * (X - x)) / b) ** 2
    return h * np.maximum(0.0, 1 - r) ** exp


def trace(points, width=1.35, amp=1.0, sigma=0.0):
    """Convex arrises and incised lines with rounded ends. Optional
    weights, in the third column, taper each end independently."""
    knots = np.array(points, float)
    pad = int(np.ceil(width * 3 + sigma * 3))
    a, b = np.floor(knots[:, :2].min(axis=0)).astype(int) - pad - [X0, Y0]
    c, d = np.ceil(knots[:, :2].max(axis=0)).astype(int) + pad - [X0 - 1, Y0 - 1]
    section = np.s_[max(0, b) : d, max(0, a) : c]
    u, v = X[section], Y[section]
    answer = np.zeros_like(X)
    if u.size == 0:
        return answer
    out = np.zeros_like(u)
    for p, q in zip(knots, knots[1:]):
        dx, dy = (q - p)[:2]
        t = np.clip(((u - p[0]) * dx + (v - p[1]) * dy) / (dx * dx + dy * dy), 0.0, 1.0)
        d2 = (u - p[0] - t * dx) ** 2 + (v - p[1] - t * dy) ** 2
        g = (p[2] + (q[2] - p[2]) * t) if p.size > 2 else 1.0
        out = np.maximum(out, g * np.exp(-d2 / (width * width)))
    answer[section] = amp * (gaussian_filter(out, sigma) if sigma else out)
    return answer


def fold(points, width, shoulder, cut, side=1):
    # A shoulder on one side of the valley leaves a rounded ridge
    # and a narrow fillet. Return smoothly to the garment at both ends.
    p = np.array(points, float)
    if len(p) > 2:
        at = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1))]
        p = PchipInterpolator(at, p)(np.linspace(0, at[-1], min(15, len(p) * 3)))
    d = np.gradient(p[:, :2], axis=0)
    q = p.copy()
    q[:, :2] += (
        np.c_[d[:, 1], -d[:, 0]]
        / np.linalg.norm(d, axis=1)[:, None]
        * side
        * width
        * 0.91
    )
    return trace(q, width, shoulder, 0.42) - trace(p, width * 0.57, cut, 0.39)


def raise_over(a, b, r=0.84):
    # Soft union. Avoid a non-zero offset in flat parts of the lid.
    x = np.maximum(a, b)
    return (
        x
        + 0.25
        * r
        * ease(np.minimum(a, b) / r)
        * np.maximum(0, 1 - np.abs(a - b) / r) ** 2
    )


def cushion():
    cloth = band(
        [
            [242, 395, 456, 0, 3],
            [255, 370, 479, 2, 7],
            [284, 354, 496, 3, 14],
            [312, 354, 498, 4, 16],
            [346, 357, 495, 4, 15],
            [410, 355, 499, 2, 11],
            [430, 381, 478, 1, 5],
            [446, 398, 466, 0, 2],
        ]
    )
    # Fringed ends turn up either side of the cap. The upper and lower
    # corners follow different outlines in the positive.
    for p in [
        [
            [282, 367, 0.25],
            [309, 356, 1],
            [341, 359, 0.91],
            [365, 360, 0.48],
            [412, 355, 0.11],
        ],
        [
            [273, 470, 0.3],
            [301, 476, 0.91],
            [340, 473, 1],
            [383, 477, 0.84],
            [411, 490, 0.1],
        ],
    ]:
        cloth += fold(p, 4.0, 4.0, 3.0)
    for i in range(4):
        cloth += trace(
            [
                [324, 357 + 5 * i, 0.12],
                [358, 362 + 4 * i, 0.82],
                [395, 361 + 4 * i, 0.14],
            ],
            1.22,
            1.89,
        )
        cloth += trace(
            [
                [305, 480 + 4 * i, 0.23],
                [336, 477 + 4 * i, 0.85],
                [388, 481 + 3 * i, 0.12],
            ],
            1.35,
            1.91,
        )
    cloth -= trace([[287, 359], [293, 380], [301, 394]], 2.16, 5.1)
    cloth -= trace([[278, 458], [285, 471], [291, 483]], 2.23, 3.37)
    cloth += trace(
        [[301, 470], [327, 465], [359, 466], [407, 474], [418, 487]], 2.0, 3.9
    )
    return cloth


def head():
    # Split mitre with a projecting central peak, girth band and two
    # sloping seams, followed by the forehead and the tapered cheeks.
    mitre = band(
        [
            [278, 410, 424, 2, 5],
            [288, 400, 444, 6, 8],
            [313, 391, 454, 5, 12],
            [339, 390, 459, 11, 15],
            [359, 397, 458, 10, 18],
        ]
    )
    peak = band(
        [
            [297, 414, 416, 10, 6],
            [310, 404, 425, 13, 10],
            [322, 397, 434, 16, 11],
            [332, 393, 446, 14, 15],
            [336, 391, 460, 15, 17],
            [344, 391, 459, 17, 17],
            [360, 395, 453, 20, 15],
        ],
        2.4,
    )
    mitre = raise_over(mitre, peak)
    mitre += trace([[297, 416, 0.25], [323, 416, 0.74], [342, 415, 1.0]], 1.65, 2.45)
    mitre += trace([[303, 421, 0.23], [318, 422, 0.89], [339, 423, 0.83]], 1.14, 1.99)
    mitre -= trace([[346, 391], [341, 400], [339, 410]], 1.53, 4.2)
    mitre -= trace([[336, 423], [336, 438], [336, 459]], 1.65, 4.5)
    leather = trace([[356, 395], [353, 407], [351, 426], [350, 451], [351, 458]], 1.93)
    mitre += leather * 4.3

    head = band(
        [
            [348, 400, 452, 10, 13],
            [354, 397, 456, 12, 20],
            [364, 400, 457, 15, 21],
            [375, 400, 458, 14, 21],
            [386, 401, 458, 16, 21],
            [393, 404, 458, 12, 21],
            [400, 407, 455, 13, 21],
            [414, 412, 448, 10, 21.5],
            [424, 414, 440, 6, 23],
            [428, 418, 432, 5, 15],
            [432, 423, 428, 4, 5],
        ],
        edge=2.0,
    )
    head += pebble(394, 411, 13, 8, 2.0, 0.28) + pebble(394, 439, 14, 10, 3.0, -0.06)
    head -= pebble(382, 408, 9, 7, 5.0, 0.12) + pebble(383, 433, 10, 12, 5.0, -0.12)
    head += pebble(380, 407, 4, 7, 2.0, 0.07) + pebble(381, 432, 5, 9, 2.1, -0.07)
    # Eyebrows and closed lids curve away from the bridge of the nose.
    for brow, lid in [
        (
            [[377, 418, 0.45], [372, 412, 1], [371, 405, 1], [374, 400, 0.2]],
            [[380, 402, 0.21], [381, 409, 1], [381, 415, 0.42]],
        ),
        (
            [[376, 419, 0.36], [371, 425, 1], [369, 436, 1], [370, 443, 0.22]],
            [[379, 422, 0.29], [381, 430, 1], [380, 438, 0.93], [378, 442, 0.25]],
        ),
    ]:
        head += trace(brow, 2.65, 3.85)
        head -= trace(lid, 1.15, 3.55)
    nose = [
        [372, 418, 0],
        [381, 419, 0.55],
        [392, 420, 0.91],
        [396, 421, 1.0],
        [400, 423, 0.11],
    ]
    head += trace(nose, 4.86, 8.84)
    head += pebble(397.5, 421.2, 5.17, 4.68, 4.64)
    for y in [416, 427]:
        head += pebble(396.6, y, 4.76, 3.2, 4.11)
        head -= pebble(399.4, y, 1.86, 2.03, 4.29, 0.44)
    head -= trace([[399, 429, 1], [403, 434, 0.64], [408, 438, 0.1]], 1.7, 2.14)
    head -= trace([[400, 415, 1], [404, 412, 0.73], [408, 411, 0.18]], 1.42, 2.0)
    head += trace([[402, 423], [406, 424]], 1.8, 1.4)
    for lip, width, amp in [
        (
            [
                [406, 414, 0.3],
                [407, 419, 0.9],
                [406, 423, 0.73],
                [407, 426, 1],
                [406, 431, 0.3],
            ],
            1.9,
            4.12,
        ),
        ([[410, 414, 0.1], [411, 420, 1], [410, 425, 1], [408, 431, 0.1]], 1.7, 4.46),
        (
            [[408, 414, 0.2], [409, 420, 1], [408, 426, 1], [407, 431, 0.42]],
            1.24,
            -4.49,
        ),
        ([[415, 418, 0.25], [415, 425, 1], [414, 430, 0.21]], 2.15, -2.68),
    ]:
        head += trace(lip, width, amp)
    head += pebble(421, 425, 7.54, 11.45, 3.79, 0.05)
    neck = band(
        [
            [390, 413, 451, 5, 8],
            [419, 403, 453, 4, 11],
            [447, 393, 465, 5, 14],
            [461, 411, 438, 2, 9],
        ],
        edge=3.4,
    )
    # Keep shadows from the seams inside their corresponding solid.
    return raise_over(raise_over(head, mitre), neck)


def limbs():
    # Soles, shoes and the thin fold of the hem over their insteps.
    feet = np.zeros_like(Y)
    for n in range(2):
        y = 390 if n == 0 else 457
        side = -1 if n == 0 else 1
        b = band(
            [
                [895, y - 12, y + 17, 6, 9],
                [921, y - 23, y + 26, 7, 14],
                [949, y - 14, y + 14, 9, 16],
                [971, y - 12, y + 12, 6, 14],
                [990, y - 6, y + 7, 3, 7],
                [1001, y - 4, y + 6, 1, 4],
            ]
        )
        tip = band(
            [
                [918, y - 8, y + 4, 1, 6],
                [933, y - 10, y + 8, 9, 13],
                [969, y - 11, y + 9, 7, 14],
                [1006, y - 5, y + 5, 2, 7],
            ],
            across=Y - side * (X - 918) * 0.338,
        )
        feet = raise_over(feet, np.maximum(b, tip))
        feet += pebble(959, y + side * 18, 18.6, 10.3, 15.3, 0.3)
        feet -= trace([[949, y - 5, 0.3], [963, y - 1, 1], [977, y, 0.2]], 3.0, 5.93)
        for j in range(3):
            feet += trace(
                [
                    [938, y + side * (9 - j * 12), 0.1],
                    [975, y + side * (20 - j * 9), 1],
                    [1008, y + side * (26 - j * 10), 0.15],
                ],
                2.5,
                4.4,
            )
    sole = band(
        [
            [937, 396, 449, 4, 8],
            [960, 389, 456, 7, 4],
            [983, 389, 456, 6, 4],
            [1006, 393, 454, 2, 5],
        ]
    )
    sole += trace([[940, 412], [992, 411]], 2.14, 6.98) + trace(
        [[940, 436], [991, 435]], 3.05, 6.41
    )
    return raise_over(feet, sole)


def cross(x, y, dx, dy=10, turn=0):
    u = X - x
    v = Y - y - u * turn
    d = np.maximum(
        np.minimum(dx - abs(u), 1.54 + 0.038 * abs(u) - abs(v)),
        np.minimum(dy - abs(v), 1.65 + 0.043 * abs(v) - abs(u)),
    )
    return ease(0.6 + d * 0.79) * 3.45 - bell((d + 0.98) * 0.69) * 2.3


def tunic():
    vest = band(
        [
            [427, 412, 441, 4, 7],
            [443, 380, 469, 5, 12],
            [467, 366, 491, 5, 15],
            [507, 359, 496, 8, 17],
            [542, 354, 500, 10, 16],
            [574, 352, 502, 9, 16],
            [608, 352, 502, 10, 15],
            [639, 354, 502, 8, 15],
            [674, 354, 501, 9, 15],
            [718, 354, 499, 9, 14],
            [761, 359, 496, 8, 14],
            [800, 365, 496, 8, 14],
            [859, 372, 495, 7, 14],
            [881, 375, 494, 6, 13],
            [917, 376, 494, 7, 15],
            [931, 379, 492, 6, 14],
            [936, 400, 491, 4, 12],
            [939, 463, 489, 2, 9],
        ]
    )
    env = ease((vest - 2) / 11.0)
    # Near the feet the upper and lower skirts are interrupted by little
    # triangular returns in the moulding. The hem is not a vertical edge.
    vest += env * fold(
        [
            [910, 378, 0.25],
            [923, 383, 1],
            [931, 430, 0.71],
            [933, 464, 0.53],
            [938, 492, 0.24],
        ],
        2.1,
        3.5,
        3.3,
    )
    for seam in [
        [[692, 372, 0.28], [771, 376, 0.95], [816, 389, 0.7], [878, 415, 0.11]],
        [[691, 374, 0.21], [755, 388, 1], [805, 409, 0.76], [873, 415, 0.11]],
        [[728, 380, 0.17], [765, 397, 1], [807, 414, 0.25]],
        [[756, 386, 0.18], [784, 414, 0.82], [799, 418, 0.21]],
        [[714, 456, 0.14], [771, 451, 0.94], [804, 440, 0.82], [826, 434, 0.17]],
        [[673, 471, 0.15], [755, 460, 0.8], [797, 449, 0.84], [848, 434, 0.06]],
        [[762, 459, 0.13], [809, 447, 1], [837, 434, 0.2]],
        [[777, 465, 0.13], [807, 456, 0.87], [852, 438, 0.84], [882, 429, 0.04]],
        [[819, 459, 0.17], [844, 447, 0.89], [864, 438, 0.17]],
    ]:
        vest += env * fold(seam, 3.97, 3.7, 3.9)
    vest += env * trace([[670, 454], [703, 454], [740, 437]], 2.24, 4.51)
    vest += trace(
        [[690, 466, 0.1], [755, 463, 1], [821, 463, 1], [846, 455, 0.36]], 3.21, 3.69
    )
    vest -= trace([[883, 433, 0.12], [886, 455, 1], [887, 462, 0.55]], 1.79, 5.8)
    vest += trace([[738, 379, 0.51], [747, 388, 1], [753, 406, 0.83]], 3.5, 3.74)
    # Edges of the two falling mantles.
    vest += env * fold(
        [[651, 360, 0.42], [743, 360, 1], [800, 365, 0.93], [837, 371, 0.35]],
        5.72,
        4.81,
        3.12,
    )
    vest += env * fold(
        [[557, 448, 0.21], [693, 469, 0.83], [821, 478, 1], [920, 492, 0.19]],
        6.2,
        4.17,
        4.48,
    )
    vest += env * fold(
        [[549, 452, 0.11], [661, 478, 0.84], [740, 485, 1], [861, 497, 0.2]],
        6.7,
        4.95,
        4.8,
    )
    vest += env * fold(
        [[622, 468, 0.34], [737, 489, 1], [810, 496, 0.13]], 4.04, 3.15, 3.85
    )
    for i in range(4):
        vest += env * fold(
            [
                [564, 454, 0.14],
                [586 + i * 9, 466, 0.8],
                [605 + i * 14, 485, 0.91],
                [619 + i * 12, 500, 0.09],
            ],
            3.84,
            3.48,
            4.22,
        )
    # Ruffled collar, with its scalloped edge below the chin.
    for a in np.linspace(-1.12, 1.14, 12):
        x, y = 424 + 48 * np.cos(a), 422 + 46 * np.sin(a)
        vest += env * fold(
            [
                [428 + 9 * np.cos(a), 425 + 26 * np.sin(a), 0.16],
                [x - 9, y, 0.87],
                [x + 19, y + 5 * np.sin(a), 0.31],
            ],
            2.17,
            3.0,
            3.3,
        )
    vest += env * trace(
        [[428, 433], [444, 420], [451, 425], [464, 414], [471, 418]], 1.68, 3.98
    )
    arc = [
        [435 + 33 * np.cos(a), 421 + 43 * np.sin(a)]
        for a in np.linspace(-1.28, 1.40, 26)
    ]
    vest -= env * trace(arc, 2.0, 4.19)
    # Pleats either side of the vertical strip across the breast.
    for i in range(7):
        vest += env * fold(
            [
                [482 + 14 * i, 388, 0.19],
                [494 + 12 * i, 397 + np.cos(i), 0.97],
                [502 + 11.5 * i, 415, 0.48],
            ],
            4.2,
            5.16,
            5.88,
            -1,
        )
        vest += env * fold(
            [
                [488 + 14 * i, 430, 0.14],
                [489 + 11.7 * i, 443 + np.sin(i), 1.0],
                [477 + 12 * i, 452, 0.81],
                [468 + 13 * i, 460, 0.11],
            ],
            3.96,
            5.12,
            5.69,
            1,
        )
    for i in range(6):
        vest += env * fold(
            [
                [470 + 17 * i, 359, 0.19],
                [490 + 14 * i - i * 0.65, 366 + 0.7 * i, 0.62 + 0.31 * np.sin(i)],
                [499 + 13 * i + 2 * np.sin(i), 382, 0.94],
                [526 + 10 * i, 397, 0.13],
            ],
            5.0,
            4.64,
            5.86,
        )
        vest += env * fold(
            [
                [510 + 9 * i, 449, 0.22],
                [492 + 13 * i, 459, 0.86],
                [477 + 11 * i, 475 + i, 0.92],
                [469 + 12 * i, 500, 0.2],
            ],
            4.75,
            4.13,
            5.64,
        )
    # Pallium, its transversal bar, then the strip between the hands
    # and folds. Their creases are cut into single continuous sections.
    breast = band(
        [
            [458, 387, 451, 13, 8],
            [470, 381, 455, 16, 14],
            [484, 377, 460, 15, 17],
            [492, 394, 444, 15, 15],
            [497, 407, 435, 13, 15],
        ],
        edge=1.96,
        half=0.44,
    )
    breast += cross(478, 394, 10, 9, -0.23) + cross(477, 443, 10, 9, 0.49)
    vest = raise_over(vest, breast)
    front = band(
        [
            [474, 407, 434, 25, 5],
            [496, 407, 434, 30, 4],
            [526, 408, 434, 28, 5],
            [568, 410, 436, 26, 4],
            [588, 412, 436, 23, 4],
        ],
        edge=1.91,
        half=0.42,
    )
    front += cross(545, 422, 18, 12, 0.04)
    skirt = band(
        [
            [667, 414, 433, 12, 8],
            [706, 410, 434, 21, 5],
            [744, 407, 433, 23, 4],
            [786, 403, 433, 22, 4],
            [843, 403, 430, 19, 6],
            [918, 404, 432, 17, 4],
        ],
        edge=2.2,
        half=0.34,
    )
    skirt += cross(706, 422, 15, 12, -0.04) + cross(798, 417, 15, 12, -0.018)
    return raise_over(vest, np.maximum(front, skirt))


def arms():
    # Sleeves open like fans at the elbows. The hand reaching towards
    # the high fluting is uppermost at their crossing.
    lower = band(
        [
            [561, 376, 392, 8, 7],
            [573, 358, 404, 10, 14],
            [589, 353, 421, 14, 16],
            [616, 352, 441, 16, 16],
            [641, 360, 459, 15, 14],
            [663, 371, 452, 10, 11],
            [696, 386, 408, 5, 6],
        ]
    )
    for i in range(4):
        u = 580 + 7 * i
        lower += fold(
            [
                [u, 399 + i * 4, 0.14],
                [u + 10, 377 + i * 6, 0.93],
                [u + 39, 357 + i * 8, 0.77],
                [u + 64, 354 + i * 7, 0.21],
            ],
            3.94,
            4.13,
            4.92,
        )
    outer = band(
        [
            [561, 447, 454, 12, 11],
            [575, 431, 460, 14, 14],
            [591, 411, 461, 18, 16],
            [610, 402, 465, 19, 17],
            [624, 411, 461, 16, 18],
            [646, 445, 458, 13, 8],
            [656, 453, 456, 12, 4],
        ],
        edge=2.4,
    )
    for i in range(3):
        outer += fold(
            [
                [585, 429 + i * 8, 0.12],
                [605, 433 + i * 9, 0.95],
                [626, 444 + i * 8, 0.35],
            ],
            3.28,
            3.78,
            3.75,
            -1,
        )
    fingersB = band(
        [
            [610, 400, 424, 16, 10],
            [632, 411, 450, 24, 10],
            [646, 416, 451, 24, 10],
            [662, 424, 459, 21, 10],
            [676, 437, 464, 17, 11],
            [689, 450, 462, 14, 6],
        ],
        edge=2.1,
    )
    for j in range(3):
        fingersB += fold(
            [
                [635, 418 + j * 9, 0.14],
                [653, 433 + j * 8, 0.91],
                [666, 442 + j * 8, 1],
                [682 - j * 3, 453 + j * 6, 0.45],
            ],
            2.7,
            4.1,
            6.44,
        )
    fingersB += trace([[636, 438, 0.21], [644, 454, 0.78], [645, 459, 0.37]], 2.54, 4.2)
    palm = band(
        [
            [595, 420, 438, 17, 16],
            [608, 404, 444, 25, 15],
            [626, 393, 450, 30, 12],
            [636, 392, 433, 31, 14],
            [650, 381, 419, 30, 14],
            [660, 382, 411, 28, 12],
            [666, 388, 409, 24, 9],
        ],
        edge=1.91,
    )
    palm += pebble(620, 426, 10, 8, 3.3, -0.52)
    thumb = band(
        [
            [602, 406, 428, 28, 5],
            [620, 387, 410, 28, 14],
            [636, 375, 398, 22, 17],
            [642, 374, 384, 22, 12],
        ],
        edge=1.68,
    )
    palm = raise_over(palm, thumb)
    # Distinct lengths and curved pads. Wrap the shallow grooves around
    # the knuckles rather than drawing dark lines down the whole hand.
    for j, (x0, y0, x1, y1) in enumerate(
        [
            (642, 388, 668, 372),
            (646, 395, 678, 375),
            (650, 402, 678, 384),
            (652, 409, 669, 397),
        ]
    ):
        w = 4.93 - j * 0.25
        pts = [
            [x0 - 5, y0 + 2, 0.57],
            [x0, y0, 1],
            [x0 + 12, y0 - 7, 1],
            [x1, y1, 0.85],
        ]
        roll = trace(pts, w * 1.41, 43 - j * 1.15)
        roll = 17.1 * ease(roll / 14.0) + roll * 0.61
        roll += trace([[x0 + 11, y0 - 10], [x0 + 14, y0 - 6]], 1.19, 1.76)
        palm = raise_over(palm, roll)
    band0 = [[637, 389, 0.46], [643, 397, 0.95], [653, 406, 0.98], [657, 412, 0.36]]
    palm += fold(band0, 1.6, 2.47, 3.72)
    for j in range(5):
        palm += fold(
            [
                [633 - j * 4, 394 + j * 3, 0.15],
                [638 - j * 4, 402 + j * 4, 0.94],
                [645 - j * 4, 409 + j * 5, 0.24],
            ],
            1.51,
            2.98,
            3.89,
        )
    palm += fold(
        [[606, 410, 0.21], [622, 416, 0.84], [634, 430, 0.94], [637, 435, 0.29]],
        1.94,
        2.88,
        3.6,
    )
    palm += fold(
        [[599, 423, 0.36], [616, 429, 1.0], [626, 440, 0.38]], 2.12, 3.26, 3.64
    )
    return raise_over(raise_over(lower, fingersB), raise_over(outer, palm))


def braid():
    # Outer row behind the head and the circular cross. Peaks measured
    # along y=337. At the mitre the ring takes the place of two hollows.
    section = np.clip((Y - 320.5) / 36.0, 0.0, 1.0)
    width = 2.2
    yfac = ease((Y - 318.5) / 5.0) * ease((359.0 - Y) / 6.0)
    spine = np.zeros_like(X)
    for ribs in [
        [294, 316, 337, 353],
        [
            417,
            430,
            451,
            475,
            497,
            516,
            539,
            559,
            582,
            604,
            626,
            649,
            674,
            698,
            718,
            744,
            766,
            788,
            810,
            834,
            857,
            883,
            903,
            927,
        ],
    ]:
        s = X - 7.9 * (1 - section) + 5.1 * section + 3.8 * np.sin(np.pi * section)
        edge = ease((s - ribs[0]) / width) * ease((ribs[-1] - s) / width)
        a = np.interp(s, ribs, np.arange(len(ribs)))
        concave = (0.5 - 0.5 * np.cos(2 * np.pi * (a + 0.070))) ** 0.29
        ch = 1.0 - concave * np.sin(section * np.pi) ** 0.55
        spine += edge * yfac * (3.0 + 10.55 * ch)
    spine += trace(
        [[271, 309], [400, 309], [602, 310], [912, 310], [994, 310]], 2.12, 7.36
    )
    spine += trace(
        [[311, 316], [480, 317], [596, 318], [906, 318], [979, 317]], 2.32, 8.11
    )
    # Circular cross on the far side of the bishop's head.
    r = np.hypot((X - 390) / 26.0, (Y - 334) / 19.0)
    ring = 16.4 * bell((r - 1.0) / 0.17)
    ring += trace([[370, 336, 0.25], [389, 335, 0.97], [413, 334, 0.34]], 2.49, 13.4)
    ring += trace([[392, 316, 0.37], [389, 335, 1.0], [387, 351, 0.28]], 2.8, 12.34)
    ring += pebble(390, 335, 4.45, 4.2, 4.3)
    ornament = raise_over(ring, pebble(451, 315, 9.45, 7.69, 15.26))
    # Only the tips of these folds protrude into the upper channels.
    for x, sign in [(305, 1), (855, 1), (861, -1), (934, 1)]:
        y = 405 - 50 * sign if sign > 0 else 495
        ornament += trace(
            [
                [x - 30, y + sign * 6, 0.1],
                [x, y - sign * 8, 1.0],
                [x + 16, y + sign * 4, 0.2],
            ],
            2.03,
            7.35,
        )
    # Follow the projecting cuff and the parallel cuts at the right end
    # without assigning an identity to this partially hidden ornament.
    end = band(
        [
            [920, 331, 335, 2, 4],
            [930, 325, 342, 4, 7],
            [963, 327, 350, 7, 7],
            [991, 331, 348, 6, 7],
            [996, 337, 341, 3, 9],
        ]
    )
    for j in range(4):
        end -= trace(
            [[920, 326 + 5 * j], [949, 330 + 5 * j], [966, 330 + 6 * j]], 1.4, 5.26
        )
    end += trace([[986, 328], [998, 331], [1001, 341], [995, 352]], 4.5, 8.33)
    ornament = raise_over(ornament, end)
    return raise_over(spine, ornament)


def effigy():
    model = np.maximum(braid(), cushion())
    for f in (head, limbs, tunic, arms):
        model = raise_over(model, f())
    # Keep the edge at the lip flush with the front face.
    model *= ease((Y - 305) / 3.0) * ease((506 - Y) / 6.0)
    model = gaussian_filter(np.maximum(0.0, model), 0.69)
    assert np.isfinite(model).all() and model.max() < 57.0
    return model


def plane():
    """Distribute the points on the inclined plane in metres. The
    high view has enough elevation to see relief. Correct the projected
    location using a softened depth surface so no section doubles back."""
    from scipy.ndimage import map_coordinates

    h = effigy()
    v, u = np.mgrid[:209, :1025] / np.array([208.0, 1024.0])[:, None, None]
    r = v / (1 + 0.1032 * (1 - v))
    col = 176.81 - 47.43 * r + (938.43 + 96.21 * r) * u
    row = 304.83 + 201.69 * r
    uv = np.array([row - Y0, col - X0])
    smooth = gaussian_filter(h, 6.0)
    # A 10 mm rise moves the traced silhouette 2.3 pixels upward.
    dh = map_coordinates(smooth, uv, order=1, mode="nearest")
    dh *= ease((row - 304.83) / 11.0) * ease((506.52 - row) / 12.0)
    uv[0] -= 0.227 * dh
    uv[1] -= 0.038 * dh * (2 * u - 1)
    m = np.min(np.diff(uv[0], axis=0))
    assert m > 0.13, m
    height = map_coordinates(h, uv, order=1, mode="constant")
    height[[0, -1], :] = 0
    height[:, [0, -1]] = 0
    return height


def light(h):
    """Sixteen horizon profiles around every point in the carving.
    Use illumination-independent occlusion and a grazing component
    from the lit side. Dynamic room lights act on the 3D normals too."""
    dy = L * 1000 / 208
    dx = 2846.0 / 1024
    cover = np.zeros_like(h)
    a, b = np.gradient(h, dy, dx)
    for theta in np.arange(16) * (np.pi / 8):
        rise = np.zeros_like(h)
        for distance in [4.0, 7.0, 11.0, 17.0, 27.0, 44.0, 66.0, 97.0, 137.0]:
            u = int(np.rint(distance * np.cos(theta) / dx))
            v = int(np.rint(distance * np.sin(theta) / dy))
            offset = np.roll(h, (-v, -u), axis=(0, 1)) - h
            if u < 0:
                offset[:, :-u] = 0
            elif u > 0:
                offset[:, -u:] = 0
            if v < 0:
                offset[:-v, :] = 0
            elif v > 0:
                offset[-v:, :] = 0
            tangent = (offset - 0.17) / np.hypot(dy * v, dx * u)
            rise = np.maximum(rise, tangent)
        cover += rise / np.sqrt(1 + rise * rise) / 16
    n = np.sqrt(a * a + b * b + 1)
    directional = (-1.21 * b + 0.22 * a + 0.51) / n
    shade = (1.03 - 0.88 * cover) * (
        0.425 + 0.143 * self_shadow(h) + 0.73 * np.maximum(-0.26, directional)
    )
    return np.clip(shade, 0.112, 1.554), -b / n, -a / n


def self_shadow(h):
    return np.minimum(h / 22, 1.0)


def tessellate(h, shade):
    """Progressive error refinement. Interior vertices are selected
    against the original 1025 by 209 samples, including thin creases.
    Only the outer rim is forced to the uncarved lid."""
    yy, xx = np.indices(h.shape, dtype=np.int32)
    xy = np.ascontiguousarray(np.c_[xx.ravel(), yy.ravel()] * [1.0, 1.431])
    samples = np.stack([h, shade * 5.3], axis=-1).reshape(-1, 2)
    keep = (xx % 12 == 0) | (xx == 1024)
    keep = keep & ((yy % 9 == 0) | (yy == 208))
    for count in [3150, 5800, 7900, 7300, 2900, 0]:
        ids = np.flatnonzero(keep)
        tri = Delaunay(xy[ids])
        index = tri.find_simplex(xy)
        assert index.min() >= 0
        t = tri.transform[index]
        r = xy - t[:, 2, :]
        q = np.einsum("...ij,...j->...i", t[:, :2, :], r)
        alpha = np.c_[q, 1 - q.sum(axis=1)]
        approx = np.einsum(
            "...j,...jk->...k", alpha, samples[ids[tri.simplices[index]]]
        )
        error = np.abs(approx - samples)
        score = (error[:, 0] + error[:, 1]).reshape(keep.shape)
        if count == 0:
            print(
                "Interpolation, mm median, p95, p99 and maximum",
                np.percentile(error[:, 0], [50, 95, 99, 100]).round(3),
            )
            break
        peak = maximum_filter(score, size=3)
        local = (peak == score) & (score > 0.16)
        if local.sum() < count:
            local = score > 0.16
        ix = np.flatnonzero(local)
        win = ix[np.argsort(-score.ravel()[ix], kind="stable")[:count]]
        keep.ravel()[win] = True
    # Vertex order on the south wall reverses the X direction. Reverse
    # winding for the top surface so that all normals face the nave.
    return ids, tri.simplices[:, [0, 2, 1]]


def write(target):
    height = plane()
    value, nx, ny = light(height)
    ids, faces = tessellate(height, value)
    assert len(ids) < 65535 and len(faces) < 65535
    # Three unsigned 16 bit words, then two signed and two unsigned bytes.
    # X and Y are grid positions. H in micrometres relative to the slope.
    yy, xx = np.indices(height.shape)
    data = np.zeros((len(ids), 10), dtype=np.uint8)
    for offset, field in enumerate((xx, yy, height * 1000)):
        data[:, 2 * offset : 2 * offset + 2] = (
            np.rint(field.ravel()[ids]).astype("<u2").view("u1").reshape((-1, 2))
        )
    for offset, field in enumerate((nx, ny)):
        data[:, 6 + offset] = (
            np.rint(field.ravel()[ids] * 126.0).astype("i1").view("u1")
        )
    data[:, 8] = np.rint(value.ravel()[ids] * 163.0).astype("u1")
    out = (
        struct.pack("<4sHH", b"V02A", len(ids), len(faces))
        + data.tobytes()
        + faces.astype("<u2").tobytes()
    )
    print(target, len(ids), "vertices", len(faces), "triangles", len(out), "bytes")
    target.write_bytes(out)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    write(parser.parse_args().output)
