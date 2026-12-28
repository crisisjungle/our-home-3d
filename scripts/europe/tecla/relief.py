"""Paired-view depth constraints for Beretta's Santa Tecla relief.

The two photographs were made from opposite sides, with different flash
and ambient light. The depth of the relief cannot be read from brightness
alone. The measured point pairs, in the rectified 200 px/m images, are
triangulated using the recovered camera poses. Areas without texture are
constrained by the observed silhouette and estimated positions of adjacent
marble surfaces. Fine relief in the two foreground figures is approximate.
"""

import cv2 as cv
import numpy as np
from calibrate import proj
from scipy.interpolate import LinearNDInterpolator
from scipy.optimize import least_squares

# Left, bottom, right, top, reference depth. U increases towards liturgical
# south. Both images are projected onto this plane before tracing.
TABLET = (-0.873, 2.507, 0.873, 6.107, 0.548)
PAIRS = [
    # x and row in Giovanni Dall'Orto 3388, x and row in 3389.
    (65, 30, 73, 30),
    (161, 35, 170, 34),
    (111, 69, 111, 68),
    (229, 30, 225, 28),
    (269, 58, 274, 57),
    (117, 135, 124, 135),
    (155, 219, 163, 222),
    (24, 206, 32, 210),
    (111, 250, 110, 251),
    (144, 239, 145, 237),
    (183, 255, 177, 257),
    (247, 259, 245, 262),
    (258, 306, 255, 314),
    (281, 386, 282, 389),
    (36, 360, 32, 360),
    (109, 390, 110, 390),
    (268, 540, 263, 539),
    (181, 460, 188, 456),
    (146, 539, 154, 536),
    (200, 608, 209, 603),
    (218, 548, 233, 542),
    (148, 622, 172, 617),
    (107, 693, 118, 684),
    (77, 600, 95, 591),
    (324, 595, 337, 588),
    (213, 669, 223, 661),
]
# Silhouettes are traced on the second view. Each row is
# [pixel row, left, right, edge depth, crest depth]. The last two numbers describe
# the rounded hidden returns between the measured details. They are not surveys.
SHAPES = {
    "tecla": [
        (437, 184, 197, 0.532, 0.596),
        (441, 176, 202, 0.561, 0.642),
        (450, 169, 207, 0.573, 0.702),
        (460, 168, 209, 0.57, 0.71),
        (470, 171, 203, 0.568, 0.689),
        (478, 180, 201, 0.556, 0.661),
        (486, 156, 206, 0.537, 0.66),
        (500, 139, 224, 0.517, 0.681),
        (521, 127, 235, 0.534, 0.724),
        (536, 111, 242, 0.592, 0.8),
        (546, 109, 239, 0.578, 0.803),
        (555, 110, 226, 0.53, 0.743),
        (567, 114, 228, 0.505, 0.706),
        (583, 120, 234, 0.529, 0.732),
        (599, 131, 236, 0.523, 0.772),
        (612, 148, 232, 0.533, 0.935),
        (623, 141, 226, 0.55, 1.014),
        (636, 134, 217, 0.569, 0.926),
        (660, 127, 211, 0.564, 0.829),
        (678, 109, 201, 0.601, 0.787),
        (689, 108, 199, 0.633, 0.785),
        (697, 112, 202, 0.632, 0.733),
    ],
    "lionL": [
        (568, 88, 96, 0.579, 0.772),
        (571, 81, 103, 0.603, 0.837),
        (579, 76, 110, 0.62, 0.938),
        (594, 72, 114, 0.644, 0.959),
        (608, 62, 107, 0.636, 0.892),
        (620, 42, 97, 0.587, 0.831),
        (639, 3, 89, 0.578, 0.804),
        (650, 0, 87, 0.579, 0.799),
        (670, 0, 89, 0.61, 0.816),
        (691, 0, 105, 0.636, 0.859),
        (698, 0, 110, 0.627, 0.784),
        (703, 7, 99, 0.604, 0.687),
    ],
    "lionRear": [
        (560, 313, 321, 0.511, 0.635),
        (565, 314, 324, 0.52, 0.697),
        (572, 311, 348, 0.53, 0.762),
        (583, 309, 348, 0.53, 0.803),
        (599, 283, 348, 0.533, 0.804),
        (611, 260, 347, 0.534, 0.789),
        (623, 242, 332, 0.527, 0.726),
        (636, 223, 328, 0.535, 0.711),
        (644, 217, 339, 0.55, 0.748),
        (654, 219, 343, 0.569, 0.759),
        (659, 241, 337, 0.545, 0.66),
    ],
    "lionFore": [
        (630, 215, 227, 0.588, 0.68),
        (634, 206, 241, 0.605, 0.749),
        (642, 201, 296, 0.611, 0.784),
        (649, 201, 345, 0.63, 0.809),
        (663, 201, 348, 0.636, 0.829),
        (677, 205, 348, 0.631, 0.797),
        (690, 207, 348, 0.637, 0.803),
        (697, 214, 346, 0.614, 0.828),
        (704, 267, 324, 0.635, 0.711),
    ],
}


def triangulate(cams):
    def point(x, y):
        return (TABLET[0] + x / 200, TABLET[3] - y / 200, TABLET[4])

    values = []
    for a, b, x, y in PAIRS:
        targets = [proj(cams[0], *point(a, b)), proj(cams[1], *point(x, y))]

        def residual(uyd, targets=targets):
            return (np.array([proj(cam, *uyd) for cam in cams[:2]]) - targets).ravel()

        fit = least_squares(residual, point(x, y))
        values.append([x, y, *fit.x, np.linalg.norm(fit.fun)])
    return np.array(values)


def relief_field(photos, cams):
    """Estimate a depth field on the background slab, apart from the four
    figures in the foreground. Local matching is limited to the observed
    ±11 cm depth band surrounding landmark interpolation. No correspondence is
    accepted solely on the basis of a similar colour in the second view."""
    points = triangulate(cams)
    print(
        "Relief, paired points",
        len(points),
        "median ray residual",
        round(float(np.median(points[:, -1])), 2),
        "px",
    )
    # Sculpted rear wall and edge returns. Use the foreground measurements in
    # SHAPES, since they would project onto the marble seen between the figures.
    edges = np.float32(
        [
            (0, 0, 0.418),
            (349, 0, 0.407),
            (0, 222, 0.547),
            (349, 219, 0.51),
            (0, 720, 0.619),
            (349, 720, 0.623),
            (229, 668, 0.578),
            (134, 708, 0.65),
            (331, 511, 0.472),
            (70, 570, 0.494),
            (20, 303, 0.481),
            (158, 390, 0.436),
            (220, 415, 0.419),
            (184, 480, 0.414),
            (201, 118, 0.482),
            (227, 173, 0.434),
            (302, 204, 0.484),
            (181, 214, 0.462),
            (310, 340, 0.456),
            (286, 314, 0.435),
            (162, 312, 0.479),
        ]
    )
    s = np.vstack([edges, points[:17, [0, 1, 4]]])
    yy, xx = np.indices((720, 349), dtype="f")
    x = TABLET[0] + xx / 200
    y = TABLET[3] - yy / 200
    d0 = cv.GaussianBlur(np.float32(LinearNDInterpolator(s[:, :2], s[:, 2])(xx, yy)), (0, 0), 8)

    def sample(j, depth):
        h, v, D = cams[1][:3]
        z = (D - depth) / (D - TABLET[4])
        ix, iy = proj(cams[j], h + (x - h) * z, v + (y - v) * z, depth)
        return cv.remap(photos[j], np.float32(2 * ix), np.float32(2 * iy), cv.INTER_LINEAR)

    def lum(photo):
        return cv.cvtColor(photo, cv.COLOR_BGR2GRAY).astype("f")

    def detail(photo):
        g = lum(photo)
        high = g - cv.GaussianBlur(g, (0, 0), 6.0)
        return high / np.sqrt(cv.blur(high**2, (13, 13)) + 25.0)

    frontal = sample(1, d0)
    src = detail(frontal)
    scores = []
    for shift in range(-11, 12):
        test = detail(sample(0, d0 + 0.01 * shift))
        score = cv.blur(src * test, (17, 17))
        scores.append(score - 0.07 * (shift / 11) ** 2)
    quality = np.max(scores, axis=0)
    delta = 0.01 * (np.argmax(scores, axis=0).astype("f") - 11)
    weight = np.clip((quality - 0.17) * 1.9, 0, 0.78)
    d = d0 + cv.GaussianBlur(weight * delta, (0, 0), 5)
    # A small high-frequency term recovers edge detail, not physical scale.
    d += 0.011 * src
    # Project the portions hidden by the kneeling figure and the lions from
    # adjacent backing marble. The actual figures have independent shells.
    mask = np.zeros((720, 349), dtype="uint8")
    for shape in SHAPES.values():
        poly = np.int32(
            [[a, y] for y, a, b, _, _ in shape] + [[b, y] for y, a, b, _, _ in reversed(shape)]
        )
        cv.fillPoly(mask, [poly], 255)
    # Only extend the concealed border. Mask compression avoids creating
    # a false edge in the visible part of the relief at the collar.
    mask = cv.dilate(mask, np.ones((5, 5), "uint8"))
    rear = cv.inpaint(frontal, mask, 3, cv.INPAINT_TELEA)
    outer = cv.GaussianBlur(mask, (0, 0), 1).astype("f") / 255.0
    d = d * (1 - outer) + outer * d0
    # Balance local flash while preserving the observed yellow/grey veining.
    # Shadow direction and faces are still those of the original marble.
    return frontal, rear, cv.resize(d, (70, 143), interpolation=cv.INTER_AREA)
