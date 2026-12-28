"""Cana. Supplement the public-domain plate with observed carving profiles.

No pixels from the current photograph enter the map. Measured landmarks on
the engraving use the unscaled 448 by 334 panel. The corresponding position
on the documentary image is a visual cross-check, in its 1200 by 817 frame.
"""

import cv2 as cv
import numpy as np

# Plates only show outlines. Use the observed occlusion order to differentiate
# table, vessels, hands, drapery and heads, including the offset of the basin.
landmarks = [
    # x, y, ellipse radii, orientation in degrees, relative rise in mm, photo x,y
    (79, 84, 13, 16, -16, 26, 222, 258),
    (155, 112, 11, 15, 12, 22, 426, 320),
    (182, 111, 12, 16, -21, 19, 478, 299),
    (216, 110, 12, 16, 9, 20, 571, 299),
    (240, 111, 11, 16, 1, 21, 640, 301),
    (263, 116, 10, 15, 10, 25, 696, 316),
    (285, 114, 10, 14, 5, 26, 731, 321),
    (304, 111, 11, 15, 15, 32, 764, 301),
    (195, 130, 16, 20, 17, 41, 484, 373),
    (239, 133, 15, 16, 12, 38, 620, 365),
    (272, 134, 14, 17, -11, 39, 692, 380),
    (303, 139, 13, 15, -18, 38, 749, 393),
    (206, 180, 12, 26, 24, 30, 520, 450),
    (260, 196, 22, 8, -3, 35, 678, 506),
    (192, 191, 20, 9, 14, 37, 496, 503),
    (132, 130, 22, 25, -24, 54, 359, 377),
    (118, 158, 7, 14, 28, 52, 323, 441),
    (157, 169, 18, 25, -26, 36, 414, 438),
    (176, 237, 39, 13, 21, 37, 448, 598),
    (179, 259, 25, 13, 13, 34, 455, 661),
    (214, 253, 10, 23, 12, 31, 538, 656),
    (181, 286, 20, 12, 5, 33, 475, 723),
    (91, 147, 17, 16, -6, 63, 217, 406),
    (91, 215, 29, 22, 28, 31, 268, 542),
    (90, 215, 15, 21, 30, 14, 240, 531),
    (93, 257, 18, 27, 16, 41, 205, 646),
    (63, 185, 17, 26, 49, 51, 173, 465),
    (100, 200, 32, 10, 39, 43, 254, 491),
    (128, 228, 7, 13, 11, 46, 301, 554),
    (145, 295, 37, 9, 0, 32, 341, 706),
    (144, 313, 35, 9, 0, 28, 353, 750),
    (329, 131, 18, 22, -13, 61, 836, 349),
    (346, 177, 13, 21, 19, 45, 859, 449),
    (334, 235, 28, 14, -34, 50, 855, 593),
    (337, 255, 30, 11, -26, 32, 837, 627),
    (318, 190, 12, 20, -14, 43, 805, 489),
    (329, 184, 27, 9, -39, 42, 871, 464),
    (352, 170, 11, 10, 0, 36, 925, 433),
    (364, 139, 10, 14, -26, 63, 913, 327),
    (410, 98, 16, 19, 14, 50, 1027, 198),
    (420, 139, 17, 19, 46, 36, 1074, 290),
    (421, 163, 23, 10, -39, 45, 1058, 401),
    (393, 183, 24, 7, -5, 45, 989, 441),
    (419, 224, 13, 39, -18, 33, 1080, 524),
    (384, 257, 12, 27, 13, 29, 1018, 666),
]


def high_relief(depth):
    out = depth.astype("f") * 0.852
    y, x = np.indices(out.shape, dtype="f")
    # The top recedes more quickly than the outline in the print implies.
    # The top cornice and corner returns project in front of the arcade.
    dist = np.minimum(x, 447 - x)
    out += np.maximum(0, 1 - y / 114.0) * (
        4.0 + np.clip((38.0 - dist) * 0.038, 0.0, 1.0) * 33.0
    )
    out += 17.0 * np.exp(-(((y - 28 + np.maximum(0, 73.0 - dist) * 0.313) / 7.8) ** 2))

    # Table front, low pedestal and inward return beneath the projecting rim.
    def field(coords):
        ink = np.zeros(out.shape, np.uint8)
        cv.fillPoly(ink, [np.int32(coords)], 1)
        return cv.distanceTransform(ink, cv.DIST_L2, 5)

    d = field([(152, 213), (329, 213), (301, 256), (292, 275), (214, 275), (197, 249)])
    apron = (d > 0) * (106.0 - (y - 218.0) * 0.446 + np.minimum(d, 9.0) * 2.27)
    out = np.maximum(out, apron)
    d = field([(177, 202), (326, 202), (323, 214), (184, 214)])
    out = np.maximum(out, (d > 0) * (82.0 + np.minimum(d, 10.0) * 6.71))
    d = field(
        [
            (213, 309),
            (217, 287),
            (244, 278),
            (252, 275),
            (277, 283),
            (298, 300),
            (295, 321),
            (211, 319),
        ]
    )
    out = np.maximum(out, (d > 0) * (67.0 + np.minimum(d, 18.0) * 2.61))
    for u, v, w, h, s, d, px, py in landmarks:
        # Upper limit catches a mistaken field origin or flipped plate.
        assert np.hypot(u - (px - 54) * 447 / 1098.0, v - (py - 7) * 326 / 778.0) < 45.0
        a = np.deg2rad(s)
        dx, dy = x - u, y - v
        e = ((dx * np.cos(a) + dy * np.sin(a)) / w) ** 2 + (
            (dy * np.cos(a) - dx * np.sin(a)) / h
        ) ** 2
        out += np.clip(1 - e, 0.0, 1.0) ** 0.683 * (d * 0.824)
    return np.minimum(237.0, out)


# Visible inscription cut into the small stone return. Outlines below are
# redrawn, measured by the midpoint of each letter in the published photo.
glyphs = {
    "N": ["0,24 0,0 14,24 14,0"],
    "O": ["7,0 11,1 14,5 15,12 14,19 11,23 7,24 3,23 0,19 -1,12 0,5 3,1 7,0"],
    "Z": ["0,0 14,0 0,24 14,24"],
    "E": ["13,0 0,0 0,24 13,24", "0,11 10,11"],
    "I": ["7,0 7,24", "4,0 10,0", "4,24 10,24"],
    "C": ["14,5 11,1 7,0 3,1 0,6 0,18 3,23 7,24 11,23 14,19"],
    "A": ["-1,24 7,0 15,24", "2,16 12,16"],
    "D": ["0,0 0,24 6,24 11,22 14,17 14,7 11,2 6,0 0,0"],
    "G": ["14,5 11,1 7,0 3,1 0,6 0,18 3,23 7,24 14,22 14,13 9,13"],
    "L": ["0,0 0,24 14,24"],
}


def title():
    text = "NOZZEINCANADIGALILEA"
    centres = [
        266,
        299,
        331,
        357,
        379,
        443,
        464,
        523,
        553,
        587,
        623,
        680,
        708,
        771,
        797,
        821,
        839,
        859,
        889,
        932,
    ]
    q = np.zeros((64, 1300), np.uint8)
    ends = {
        "A": ["-3,24 2,24", "12,24 17,24"],
        "E": ["13,0 13,4", "13,20 13,24", "10,9 10,13"],
        "G": ["14,2 14,6"],
        "L": ["-2,0 2,0", "14,20 14,24"],
        "N": ["-2,24 2,24", "12,0 16,0"],
        "Z": ["0,0 0,4", "14,20 14,24"],
    }
    for c, at in zip(text, centres, strict=True):
        # Nominal scale. Preserve the intervals between the five words.
        for path in glyphs[c] + ends.get(c, []):
            points = np.fromstring(path.replace(",", " "), sep=" ").reshape(-1, 2)
            points = points * [1.39, 1.74] + [(at - 245) * 1.855 - 10.0, 10.0]
            cv.polylines(
                q, [np.rint(points).astype("i")], False, 245, 2, lineType=cv.LINE_AA
            )
    m = cv.resize(q.astype("f") / 255.0, (650, 32), interpolation=cv.INTER_AREA)
    g = 1.0 - 0.644 * m + 0.139 * np.gradient(m)[0]
    return np.uint8(np.clip(g[..., None] * np.array([185.0, 210.0, 221.0]), 0, 251))
