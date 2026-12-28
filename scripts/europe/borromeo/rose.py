"""V26 upper light. Measured centres in the restored VFD object view.

Only unresolved heraldic reserves use an average swatch. The two banners
have different hats and tassels. The lamps extend the two inner cartoons,
plate 77, over the straight top edge of the funeral procession.
"""

import sys
from pathlib import Path

import cv2 as cv
import numpy as np

from pattern import CENTER, SCALE, STEP, TOP
from sources import FRONT, load, project
from study import illuminate

S = 3
SIZE = (523 * S, round((454 - TOP) * S))
DARK = (24, 15, 31)
CLEAR = (218, 246, 244)
JADE = (12, 137, 180)
WATER = (96, 207, 226)
GOLD = (242, 178, 87)
CLARET = (138, 17, 51)
PINK = (220, 120, 158)
RED = (213, 14, 46)
BLUE = (31, 52, 127)
VIOLET = (83, 45, 84)
PINE = (39, 95, 62)


def xy(x, y):
    return round((x - 40.5) * S), round((y - TOP) * S)


class Brush:
    def __init__(self, image, x, y, phi=0):
        self.canvas = image
        self.x, self.y = x, y
        self.c, self.s = np.cos(phi), np.sin(phi)

    def point(self, u, v):
        return xy(self.x + self.c * u - self.s * v, self.y + self.c * v + self.s * u)

    def ellipse(self, x, y, a, b, c=DARK, edge=0, phi=0):
        cv.ellipse(
            self.canvas,
            self.point(x, y),
            (round(a * S), round(b * S)),
            np.rad2deg(phi + np.arctan2(self.s, self.c)),
            0,
            360,
            c,
            -1 if edge == 0 else max(1, round(S * edge)),
            cv.LINE_AA,
        )

    def disc(self, x, y, r, c=DARK, edge=0):
        self.ellipse(x, y, r, r, c, edge)

    def curve(self, pts, width=1, c=DARK):
        cv.polylines(
            self.canvas,
            [np.int32([self.point(*p) for p in pts])],
            False,
            c,
            max(1, round(S * width)),
            cv.LINE_AA,
        )

    def fill(self, pts, c):
        cv.fillPoly(self.canvas, [np.int32([self.point(*p) for p in pts])], c, cv.LINE_AA)


def ring(a, x, y, phase):
    # Seven pearl rosettes per cusp, with a red centre and a green rim.
    for r, c in [(13.08, DARK), (12.13, JADE), (10.89, (44, 133, 136)), (9.8, VIOLET)]:
        a.disc(x, y, r, c)
    for i in range(8):
        t = i * np.pi * 0.25 + phase
        u, v = x + 7.15 * np.sin(t), y - 7.15 * np.cos(t)
        a.ellipse(u, v, 2.8, 3.36, DARK, 0, t)
        a.ellipse(u, v, 2.22, 2.94, CLEAR if i % 3 else (247, 222, 203), 0, t)
    for r, c in [(4.85, DARK), (4.04, CLARET), (2.21, PINK), (1.24, (249, 206, 191))]:
        a.disc(x, y, r, c)


def radial(out):
    b = Brush(out, *CENTER)
    b.disc(0, 0, 178, DARK)
    for i in range(5):
        a = Brush(out, *CENTER, 2 * np.pi * i / 5)
        a.ellipse(0, -86, 43, 62, CLARET)
        a.ellipse(0, -84, 38, 58, VIOLET)
        a.ellipse(0, -85, 36, 49, (102, 49, 41))
        for d in [-1, 1]:

            def trace(points, width=1, c=DARK, a=a, d=d):
                a.curve([(x * d, y) for x, y in points], width, c)

            trace([(5, -123), (16, -103), (19, -79), (13, -62)], 1.8, GOLD)
            trace([(9, -121), (12, -99), (8, -81), (4, -72)], 1.6, RED)
            trace([(16, -135), (33, -124), (46, -95), (38, -78), (35, -65)], 3, (154, 105, 65))
            trace([(17, -157), (44, -141), (51, -118), (53, -106), (51, -82)], 12, (36, 105, 55))
            trace([(17, -157), (44, -141), (51, -118), (53, -106), (51, -82)], 3, CLARET)
            for j, (x, y) in enumerate(
                [(25, -150), (36, -143), (44, -134), (48, -125), (50, -116), (51, -106)]
            ):
                a.ellipse(x * d, y, 3.92, 6.36, DARK, 0, -d * 0.51)
                a.ellipse(x * d, y, 2.91, 5.73, PINK if j % 2 else CLEAR, 0, -d * 0.51)
                a.ellipse(x * d, y, 1.45, 2.75, PINE if j % 2 else JADE, 0, -d * 0.51)
        for u, v in [(0, 29), (-19, 47), (21, 47), (-28, 71), (30, 71), (-13, 98), (15, 98)]:
            ring(a, u, v - 155, i * 0.171)
        # A narrow central stone tongue, with a dark channel.
        a.fill([(0, -103), (-4, -83), (-4, -65), (0, -34), (4, -65), (3, -82)], (64, 43, 33))
        a.curve([(0, -98), (0, -45)], 1.3, DARK)
        a = Brush(out, *CENTER, (2 * i + 1) * np.pi / 5)
        a.fill([(0, -94), (38, -142), (22, -168), (-22, -168), (-38, -142)], (84, 44, 66))
        a.fill([(0, -95), (11, -127), (0, -144), (-11, -127)], WATER)
        for r, c in [(7, DARK), (5.6, CLARET), (3.6, RED), (1.5, CLEAR)]:
            a.disc(0, -124, r, c)
        for d in [-1, 1]:
            curve = [
                (25 * d, -156),
                (16 * d, -155),
                (7 * d, -151),
                (7 * d, -142),
                (11 * d, -136),
                (19 * d, -136),
                (23 * d, -141),
                (20 * d, -147),
                (16 * d, -144),
            ]
            a.curve(curve, 7.1, DARK)
            a.curve(curve, 5.9, (203, 174, 199))
            a.curve(curve, 2.18, CLEAR)
            a.disc(d * 16, -144, 2.5, RED)
            a.curve([(22 * d, -161), (14 * d, -156), (0, -153)], 1.36, JADE)
    # Five red lobes and ivory wedges around the centre.
    b.disc(0, 0, 37, DARK)
    for i in range(5):
        a = Brush(out, *CENTER, (2 * i + 1) * np.pi / 5)
        a.ellipse(0, -23, 9.1, 12.3, RED)
        a.ellipse(0, -24, 6.6, 9.4, CLARET)
        a.ellipse(0, -24, 5.5, 8.6, PINK, 0.9)
        a.fill([(-5, -22), (5, -22), (0, -32)], CLEAR)
        a.fill([(-4, -13), (4, -13), (0, -7)], GOLD)
        a.disc(0, -17, 1.8, RED)
    b.disc(0, 0, 5.3, CLARET)
    b.disc(0, 0, 2.45, CLEAR)


def trefoil(src, out, side):
    x = 302 + side * 1.5 * STEP / SCALE
    a = Brush(out, x, 0)
    green = side < 0
    # Plate 73 supplies the shape of the arresting shield, crest and
    # foliage. Preserve its actual low resolution behind the hat cords.
    L = 456 if green else 677
    width, height = 111 * S, 220 * S
    plate = project(src[73], [L, 313, L + 58, 313, L + 58, 431, L, 431], width, height)
    reference = cv.resize(src["current"][:, :, ::-1], (192, 1024), interpolation=cv.INTER_LINEAR)
    col = 32 if green else 160
    base = cv.resize(reference[93:160, col - 16 : col + 16], (11, 25), interpolation=cv.INTER_AREA)
    pixels = illuminate(base, None, plate)
    X, Y = xy(x - 55, 234)
    start = max(X, 0)
    end = min(X + width, out.shape[1])
    out[Y : Y + height, start:end] = pixels[:, start - X : end - X]
    cord = PINE if green else RED
    a.ellipse(0, 316, 29, 12, DARK)
    a.ellipse(0, 315, 27, 10, cord)
    a.ellipse(0, 323, 46, 5, DARK)
    a.ellipse(0, 322, 44, 4, cord)
    a.ellipse(0, 321, 36, 1.2, (78, 144, 107) if green else (242, 80, 69))
    for sign in [1, -1]:
        a.curve([(sign * 20, 326), (sign * 37, 331), (sign * 42, 339), (sign * 39, 355)], 3.1, DARK)
        a.curve([(sign * 20, 326), (sign * 37, 331), (sign * 42, 339), (sign * 39, 355)], 1.5, cord)
        for i in range(3):
            for n in range(i + 1):
                u = sign * (39 + 7 * (n - i / 2))
                v = 359 + 15 * i
                if i:
                    w = sign * (39 + 7 * (min(n, i - 1) - (i - 1) / 2))
                    a.curve([(w, v - 11), (u, v - 5)], 1.69, cord)
                a.fill([(u, v - 8), (u - 4.8, v + 5), (u + 4.8, v + 5)], DARK)
                a.fill([(u, v - 7), (u - 3.2, v + 4), (u + 3.2, v + 4)], cord)
                a.disc(u, v - 6.3, 1.9, GOLD if green else PINK)
    # No invented device. Leave the tiny figurative reserve derived from
    # the measured 1911 coat inside the oval surround.
    shield = [
        (-25, 351),
        (-23, 388),
        (-17, 397),
        (0, 408),
        (17, 397),
        (24, 388),
        (25, 351),
        (0, 348),
        (-25, 351),
    ]
    a.curve(shield, 6.4, DARK)
    a.curve(shield, 2.9, CLEAR)
    if green:
        a.curve([(-20, 354), (-18, 380), (0, 402), (18, 384), (19, 354)], 3.9, BLUE)
        a.curve(
            [(-15, 343), (-19, 333), (-8, 338), (0, 331), (8, 338), (18, 332), (15, 343), (-15, 343)],
            2.51,
            GOLD,
        )
    else:
        a.curve([(-21, 383), (0, 385), (21, 383)], 5.6, GOLD)
        a.curve([(-21, 354), (0, 352), (21, 354)], 2, WATER)


def lamps(src, out, side):
    X = 302 + side * 0.5 * STEP / SCALE
    left = side < 0
    x0 = 449 if left else 670
    w = 109 * S
    h = 105 * S
    drawing = project(src[77], [x0, 64, x0 + 151, 64, x0 + 151, 209, x0, 209], w, h)
    L = 530 if left else 603
    old = project(src[73], [L, 373, L + 57, 373, L + 57, 433, L, 433], w, h)
    current = cv.resize(src["current"][:, :, ::-1], (192, 1024), interpolation=cv.INTER_LINEAR)
    col = 75 if left else 117
    cells = cv.resize(current[131:161, col - 16 : col + 16], (10, 9), interpolation=cv.INTER_AREA)
    cells[:5] = np.clip(0.375 * cells[:5] + 0.71 * np.array(WATER), 0, 255).astype(np.uint8)
    field = illuminate(cells, drawing, old)
    x, y = xy(X - 54.5, 349)
    out[y : y + h, x : x + w] = field
    a = Brush(out, X, 0)
    c = 4.81 if left else 14.97
    a.curve([(c, 362), (c, 454)], 3.02, DARK)
    a.curve([(c, 369), (c, 454)], 1.52, GOLD if not left else CLARET)
    a.ellipse(c, 389, 21.61, 8.42, (117, 56, 32))
    a.ellipse(c, 390, 20.33, 7.31, GOLD, 1.73)
    a.curve([(c - 19, 389), (c, 403), (c + 20, 389)], 2.5, GOLD)
    for i in range(5):
        a.disc(c + (i - 2) * 6.56, 390 + 1.67 * abs(2 - i), 1.3, (244, 220, 161))


def generate(src):
    out = np.full((SIZE[1], SIZE[0], 3), DARK, np.uint8)
    radial(out)
    b = Brush(out, *CENTER)
    b.fill([(-28, TOP - 155), (28, TOP - 155), (30, TOP - 134), (-30, TOP - 134)], (194, 172, 103))
    for i in [-1, 0, 1]:
        b.disc(i * 12, TOP - 150 + 6 * abs(i), 5.32, DARK)
        b.disc(i * 12, TOP - 150 + 6 * abs(i), 4.47, (241, 232, 168))
    b.fill([(-15, 203), (14, 203), (0, 226)], (184, 197, 102))
    for s in [-1, 1]:
        b.fill([(s * 107, 174), (s * 143, 120), (s * 154, 170), (s * 120, 197)], PINE)
        b.fill([(s * 191, -47), (s * 244, 22), (s * 244, 52), (s * 205, 32)], (186, 190, 127))
        b.curve([(s * 198, -24), (s * 211, 19), (s * 228, 36)], 1.47, DARK)
        b.curve([(s * 165, 107), (s * 188, 58), (s * 201, 5)], 8.14, PINE)
        for i in range(5):
            b.disc(s * (165 + i * 7), 107 - i * 20, 4.36, CLARET)
            b.disc(s * (165 + i * 7), 107 - i * 20, 2.85, CLEAR)
        trefoil(src, out, s)
        lamps(src, out, s)
    return cv.resize(out, (880, round(SIZE[1] * 880 / SIZE[0])), interpolation=cv.INTER_AREA)


if __name__ == "__main__":
    src = load(Path(sys.argv[1]))
    rgb = generate(src)
    assert cv.imwrite(str(FRONT / "carloRose.webp"), rgb[:, :, ::-1], [cv.IMWRITE_WEBP_QUALITY, 90])
