"""South transept V15 and V16. Correct five photographic registers for
San Martino. Use the wider and substantially brighter 2022 view to locate
the crown, but keep the colour measurements from the closer exposures.

Units (u,k) denote one light centre distance and one bar spacing. They are
not a claim of uniform metric sizes on the cathedral. Two independent
long views locate the apex at about 17.5 to 17.8 of those divisions.
"""

import argparse
from pathlib import Path

import cv2 as cv
import numpy as np
from common import ROOT, source
from scipy.optimize import least_squares

K = 17.58
W = 3.2
H = 21.50
# k and y coordinates of left, centre, right across the registered long
# view. The image of each side shaft is oblique to the horizontal rods.
LONG = [
    (1, 682, 686, 692),
    (2, 594, 598, 603),
    (3, 516, 520, 525),
    (4, 449, 453, 457),
    (5, None, 394, None),
    (7, 291, None, 300),
    (8, 250, None, 258),
    (9, 212, 216, 221),
    (10, 179, 183, 188),
    (11, 148, 153, 157),
    (12, 121, 125, 129),
    (13, 96, 100, 104),
    (14, 73, 76, 80),
]


def master():
    points = []
    for k, *levels in LONG:
        for i, y in enumerate(levels):
            if y is not None:
                x = (231.2 - 0.0798 * y, 273.1 + 0.009 * y, 316.06 + 0.0895 * y)[i]
                points.append((i - 1, k, x, y))
    return points


def registers():
    return {
        "sg61": master(),
        "sg21": [
            (-1, 1, 113, 668),
            (0, 1, 252, 668),
            (1, 1, 386, 671),
            (-1, 2, 121, 534),
            (0, 2, 250, 535),
            (1, 2, 378, 539),
            (-1, 3, 126, 412),
            (0, 3, 249, 415),
            (1, 3, 371, 419),
            (-1, 4, 129, 304),
            (0, 4, 248, 307),
            (1, 4, 366, 311),
            (0, 5, 246, 203),
            (-1, 4.8, 132, 217),
            (1, 4.8, 359, 226),
            (0, 5.8, 244, 125),
            (-1, 7, 137, 8),
            (1, 7, 348, 25),
            (-1.209, 4.191, 102, 279),
            (-0.791, 4.191, 155, 280),
            (0.791, 4.191, 337, 287),
            (1.209, 4.191, 388, 287),
            (-0.211, 5.185, 218, 182),
            (0.211, 5.185, 270, 182),
        ],
        "sg22": [
            (-1, 3, 196, 553),
            (0, 3, 440, 553),
            (1, 3, 679, 557),
            (-1, 4, 195, 335),
            (0, 4, 426, 336),
            (1, 4, 657, 341),
            (0, 5, 409, 138),
            (-1, 4.8, 189, 171),
            (1, 4.8, 636, 179),
            (-1.209, 4.191, 139, 295),
            (-0.791, 4.191, 242, 295),
            (0.791, 4.191, 601, 301),
            (1.209, 4.191, 707, 301),
            (-0.211, 5.185, 360, 94),
            (0.211, 5.185, 459, 95),
        ],
        "sg101": [
            (-1, 14, 116, 150),
            (0, 14, 249, 155),
            (1, 14, 380, 158),
            (-1, 13, 117, 254),
            (0, 13, 251, 257),
            (1, 13, 385, 261),
            (-1, 12, 117, 366),
            (0, 12, 253, 369),
            (1, 12, 392, 373),
            (-1, 11, 118, 480),
            (0, 11, 259, 483),
            (1, 11, 399, 486),
            (-1, 10, 118, 606),
            (0, 10, 266, 606),
            (1, 10, 407, 611),
            (-1, 9, 118, 740),
            (0, 9, 271, 740),
            (1, 9, 421, 743),
        ],
        "im155": [
            (-1, 1, 452.6, 379),
            (0, 1, 470, 379),
            (1, 1, 489, 379),
            (-1, 4, 451, 315),
            (0, 4, 470, 315),
            (1, 4, 489, 315),
            (-1, 8, 451, 234),
            (0, 8, 469, 235),
            (1, 8, 488, 235),
            (-1, 11, 451, 178),
            (0, 11, 468, 178),
            (1, 11, 486, 178),
            (-1, 14, 451, 124),
            (0, 14, 468, 124),
            (1, 14, 486, 124),
            (0, 16.24, 468, 86),
            (0, K, 468, 64),
        ],
    }


def project(points, strength=2.5):
    A = np.asarray(points, dtype=float)
    u, k, x, y = A.T
    hom, _ = cv.findHomography(A[:, :2], A[:, 2:])

    def err(coeff):
        a, b, c, d, e, f, g, h = coeff
        t = 1 + g * u + h * k
        return np.r_[(a * u + b * k + c) / t - x, (d * u + e * k + f) / t - y]

    res = least_squares(err, hom.flatten()[:8], loss="soft_l1", f_scale=strength)
    E = res.fun.reshape(2, -1)
    print("marks", len(points), "RMSpx", round(float(np.sqrt(np.mean((E * E).sum(axis=0)))), 3))
    return np.r_[res.x, 1].reshape(3, 3)


def remap(work, key, M, x, y):
    photo = source(work, key)
    z = max(photo.shape[:2]) / 832
    a, b, c = M[0] * z
    d, e, f = M[1] * z
    g, h, i = M[2]
    t = g * x + h * y + i
    u = (a * x + b * y + c) / t
    v = (d * x + e * y + f) / t
    return np.float32(cv.remap(photo, np.float32(u), np.float32(v), cv.INTER_CUBIC))


def blend(a, b, weight):
    q = np.clip(weight, 0, 1)[:, :, None]
    return a + (b - a) * q


def finish(img, black=7, gain=1.12):
    v = np.clip((img - black) / (255 - black), 0.0, 1.0)
    return np.uint8(
        np.clip(3 + 244 * v * gain / (1 + (gain - 1) * np.max(v, axis=2, keepdims=True)), 3, 251)
    )


def san_martino(work):
    # The former 326 x 2016 aisle atlas had no separate high-resolution
    # views of the prophets or of the upper three narrative lights.
    u, k = np.meshgrid(np.linspace(-1.5, 1.5, 676, dtype="f"), np.linspace(K, 0, 3952, dtype="f"))
    refs = registers()

    def read(key):
        print(key, end=" ")
        return remap(work, key, project(refs[key]), u, k)

    img = read("sg61")
    img = blend(img, read("sg101"), np.minimum((k - 8.645) * 5.3, (15.223 - k) * 14.0))
    img = blend(img, read("sg21"), np.minimum((k - 0.011) * 32.0, (6.911 - k) * 6.32))
    img = blend(img, read("sg22"), np.minimum((k - 3.024) * 9.0, (5.479 - k) * 8.21))
    head = read("im155")
    # The flash and sky clip some of the small panes. None of the blue
    # or pink petals comes from the northern window or another location.
    head = np.clip(head * 0.954 + 0.491 * (head - cv.GaussianBlur(head, (0, 0), 3.5)), 0, 255)
    img = blend(img, head, (k - 15.188) * 21.72)
    # Mask the front pediment and silhouettes already represented by
    # geometry. No fabricated figures occupy the covered fields.
    lower = np.interp(
        u,
        [-1.5, -1.21, -0.978, -0.619, -0.37, -0.062, 0.271, 0.507, 0.753, 1.23, 1.5],
        [0.527, 0.66, 1.81, 1.842, 0.572, 0.455, 0.366, 0.897, 1.224, 0.246, 0.202],
    )
    img = blend(img, np.float32([23, 21, 17]), (np.float32(lower) - k) * 12)
    return finish(img, 7, 1.18)


K16 = 9.546


def sacristy_marks():
    # Three upright leads at the centres of the lights, intersecting
    # the sill and six saddle bars. Coordinates on a 2500 px wide copy
    # cropped from x=1900,y=425, not the outer projecting stone jambs.
    rows = [
        ((263, 835), (380, 811), (498, 787)),
        ((251, 761), (366, 734), (484, 708)),
        ((240, 679), (350, 651), (468, 625)),
        ((228, 602), (337, 572), (450, 544)),
        ((218, 525), (323, 494), (438, 465)),
        ((206, 451), (312, 414), (424, 385)),
        ((195, 375), (301, 343), (409, 311)),
    ]

    return [
        (j - 1, i, (x + 1900) * 832 / 3333, (y + 425) * 832 / 3333)
        for i, row in enumerate(rows)
        for j, (x, y) in enumerate(row)
    ]


def sacristy(work):
    # Chabe01, 3 September 2022 view 14. The lower grille is modelled in
    # front of the glass. The bottom edge meets the top of its openwork.
    u, k = np.meshgrid(
        np.linspace(-1.5, 1.5, 508, dtype="f"),
        np.linspace(K16, -K16 * 0.977 / (11.234 - 0.977), 1784, dtype="f"),
    )
    pane = remap(work, "im143", project(sacristy_marks()), u, k)
    pane += 0.42 * (pane - cv.GaussianBlur(pane, (0, 0), 2.4))
    # A separate stone screen, 977 mm high, spans this base in the
    # scene. Remove the duplicate row of stone rosettes in the image.
    pane = blend(pane, np.float32([51, 45, 40]), (0.034 - k) * 28)
    return finish(pane, 24, 1.04)


def bake(work):
    for tag, img in [("martino", san_martino(work)), ("sacrestia", sacristy(work))]:
        out = ROOT / (tag + ".webp")
        cv.imwrite(str(out), img, [cv.IMWRITE_WEBP_QUALITY, 91])
        print(out.name, img.shape, out.stat().st_size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    bake(parser.parse_args().work)
