"""Darafsh 211. Measured intrados of the perspective chapel on Busti's altar.

Two arcs are traced in the detail (150,0)–(1589,1220), displayed as
531 x 450 px. Several coffers disappear into the outer and inner arches.
The second channel records the lips of the five continuous central
recesses and the heads between them. Widths and positions are directly
visible. Carving depths are approximate.
"""

import cv2 as cv
import numpy as np
from panel import depth, white_balance
from scipy.interpolate import PchipInterpolator

OUTER = [
    (65, 218),
    (86, 178),
    (117, 141),
    (157, 115),
    (196, 93),
    (238, 81),
    (282, 74),
    (334, 76),
    (386, 87),
    (428, 112),
    (461, 142),
    (482, 174),
    (500, 215),
]
INNER = [
    (138, 378),
    (154, 340),
    (173, 311),
    (196, 288),
    (221, 270),
    (252, 260),
    (284, 253),
    (318, 256),
    (348, 268),
    (376, 289),
    (396, 313),
    (410, 343),
    (420, 378),
]
# Octagonal cut line, just inside each frame.
CUT = [
    [(127, 199), (139, 192), (149, 199), (155, 225), (151, 250), (141, 269), (130, 265), (120, 229)],
    [(193, 169), (212, 158), (227, 166), (230, 189), (220, 211), (201, 224), (184, 218), (179, 192)],
    [(264, 149), (279, 144), (298, 144), (315, 156), (317, 178), (307, 188), (274, 190), (260, 177)],
    [(355, 154), (375, 155), (395, 171), (405, 194), (399, 214), (380, 215), (361, 203), (351, 179)],
    [(423, 205), (438, 202), (451, 213), (456, 239), (452, 260), (443, 262), (427, 256), (420, 225)],
]
HEADS = [
    (151, 174, 11, 14),
    (232, 135, 10, 13),
    (345, 135, 10, 13),
    (423, 174, 11, 14),
    (167, 246, 9, 12),
    (243, 215, 10, 13),
    (333, 215, 10, 13),
    (397, 241, 10, 13),
]


def intrados(book):
    photo = book.photos["pr9"]
    width, height = 956, 391
    u, v = np.meshgrid(np.linspace(0, 1, width), np.linspace(0, 1, height))
    s = np.linspace(0, 1, len(OUTER))
    near = PchipInterpolator(s, OUTER)(u[0])
    far = PchipInterpolator(s, INNER)(u[0])
    x, y = np.moveaxis(near + (far - near) * v[:, :, None], 2, 0)
    frame = cv.remap(photo, np.float32(150 + x * 1439 / 531), np.float32(y * 1220 / 450), cv.INTER_CUBIC)
    stone = white_balance(frame, 1.079, 0.712, 0.352)
    book.plate("coffers", stone)
    profile = np.zeros((450, 531), dtype=np.float32)
    for ring in CUT:
        mask = np.zeros(profile.shape, np.uint8)
        cv.fillPoly(mask, [np.int32(ring)], 1)
        sd = cv.distanceTransform(mask, cv.DIST_L2, 5) - cv.distanceTransform(1 - mask, cv.DIST_L2, 5)
        lip = np.interp(
            sd,
            [-14, -10, -8, -5, -2, 1, 4, 7, 10],
            [0, 0.002, 0.009, 0.004, 0.008, 0.005, -0.006, -0.009, -0.003],
        )
        profile += np.float32(lip)
    for xx, yy, r, h in HEADS:
        a, b = np.indices(profile.shape)
        profile += 0.018 * np.exp(-1.3 * (((b - xx) / r) ** 2 + ((a - yy) / h) ** 2))
    embossed = cv.remap(profile, np.float32(x), np.float32(y), cv.INTER_LINEAR)
    count = (127, 49)
    z = cv.resize(embossed, count, interpolation=cv.INTER_AREA) + depth(stone, count, 0.0081)
    book.field("coffers", z)
