"""Lettering and coats in the installed window.

Band placement and light abbreviations follow Emporium p. 73, not the
ordering of the cartoons on pp. 63, 71 or 75. Positions of four bottom
shields and the workshop plaque follow the VFD object view. The tiny
heraldic details that cannot be resolved are deliberately left open.
"""

import os
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TEXT = [
    ["EGENIS", "PVER·CVM", "PATRE", "SVBVENIT"],
    ["VATICANÆ·IN·AR", "TIBVS·NOCTES", "CARDINALIS·SANC", "RO·ECCL·CREATVR"],
    ["MEDIOLM", "ARCHI", "EPISCOPVS", "INGREDITVR"],
    [None] * 4,
    ["CONVOCAT", None, None, "EPISCOPOS"],
    ["·NOVOS·CON", "DIT·ORDINES", "CVM·M·A·PEREGRINO", "DISPVTAT·DE·FABRICA"],
    ["LVE", "CRASSANTE", "SVIS", "ASSIDET"],
    ["PIA·IVSTA", "FVNEBRIA", "PER·VRBEM", "DVCVNTVR"],
]
FONT = Path(os.environ.get("V26_SERIF", "/System/Library/Fonts/Supplemental/Times New Roman.ttf"))
DARK = (29, 23, 27)
LEAD = (24, 20, 24)
# Hues in RGB are local readings, not a generic liturgical palette.
TONE = [
    [(225, 217, 214), (237, 225, 220), (203, 154, 132), (193, 148, 122)],
    [(227, 203, 176), (213, 207, 209), (178, 112, 92), (167, 108, 80)],
    [(232, 217, 191), (225, 202, 176), (242, 220, 195), (208, 180, 152)],
    [],
    [(221, 201, 186), None, None, (206, 174, 150)],
    [(195, 213, 206), (220, 215, 199), (168, 119, 106), (196, 158, 132)],
    [(218, 225, 229), (240, 221, 201), (223, 178, 151), (230, 218, 200)],
    [(234, 222, 209), (212, 199, 207), (244, 215, 215), (231, 221, 211)],
]


def letters(canvas, s, box, color=DARK):
    x, y, X, Y = map(round, box)
    if X <= x or Y <= y:
        return
    font = ImageFont.truetype(str(FONT), 49)
    left, top, right, bottom = font.getbbox(s)
    alpha = Image.new("L", (right - left + 2, bottom - top + 2))
    ImageDraw.Draw(alpha).text((1 - left, 1 - top), s, fill=255, font=font, stroke_width=1)
    mask = cv.resize(np.array(alpha), (X - x, Y - y), interpolation=cv.INTER_AREA).astype(np.float32) / 255
    mask = mask[:, :, None]
    canvas[y:Y, x:X] = canvas[y:Y, x:X] * (1 - mask) + mask * color


def lowerBand(im, row, col):
    h, w = im.shape[:2]
    s = TEXT[row][col]
    if s is None:
        return
    band = round(h * (0.052 if row in [0, 2, 4, 6] else 0.06))
    yy = h - band
    base = np.asarray(TONE[row][col], float)
    u, v = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, band))
    im[yy:h] = (
        (base * (1 - 0.036 * u[:, :, None] ** 2 - 0.068 * v[:, :, None] ** 4)).clip(0, 255).astype(np.uint8)
    )
    cv.line(im, (0, yy), (w - 1, yy), LEAD, 2, cv.LINE_AA)
    l, r = (0.02, 0.98)
    if row == 0:
        l, r = (0.018, 0.663) if col % 2 else (0.339, 0.978)
    if row == 6 and col == 0:
        l, r = 0.24, 0.76
    if row == 6 and col == 2:
        l, r = 0.23, 0.77
    if row == 2 and col == 1:
        l, r = 0.42, 0.97
    letters(im, s, (l * w, yy + 0.16 * band, r * w, h - 0.16 * band))
    if row == 0:
        shields(im, col)


def shields(im, col):
    # Axis scale taken from the signed lowest row at 60% in the catalogue.
    # Coordinates correspond to one 210 px wide light. Coat 1 is oval, coat
    # 2 a white cross, coat 3 on white and coat 4 has a diagonal division.
    W = im.shape[1]
    h = round(W * 0.49)
    tmp = np.ascontiguousarray(cv.resize(im[-h:], (210, 103)))
    pos = (34, 169, 39, 168)[col]
    outer = np.int32([[pos - 32, 8], [pos + 32, 8], [pos + 31, 80], [pos, 98], [pos - 31, 81]])
    fill = [(225, 222, 225), (211, 157, 122), (230, 216, 213), (205, 148, 116)][col]
    cv.fillPoly(tmp, [outer], fill, cv.LINE_AA)
    cv.polylines(tmp, [outer], True, LEAD, 2, cv.LINE_AA)
    light = (243, 239, 236)
    rust = (141, 87, 60)

    def stroke(pts, t=rust, n=1):
        cv.polylines(tmp, [np.int32(pts)], False, t, n, cv.LINE_AA)

    def ellipse(dx, v, a, b, c, k=1):
        cv.ellipse(tmp, (pos + dx, v), (a, b), 0, 0, 360, c, k, cv.LINE_AA)

    if col == 0:
        ellipse(0, 56, 21, 25, (119, 88, 72), 2)
        ellipse(0, 56, 13, 17, light, -1)
        ellipse(0, 65, 3, 3, rust, -1)
        for n in range(11):
            a = 2 * np.pi * n / 11.0
            ellipse(round(22 * np.sin(a)), round(55 + 26 * np.cos(a)), 2, 1, DARK, -1)
        cv.rectangle(tmp, (125, 15), (200, 49), (197, 179, 168), -1)
        cv.rectangle(tmp, (125, 15), (200, 49), LEAD, 2)
        letters(tmp, "G. BELTRAMI & C.", (129, 19, 196, 29))
        # Smaller writing on the surviving glass is not fully readable.
    else:
        side = [
            (-21, 39),
            (-13, 36),
            (-11, 29),
            (9, 29),
            (13, 36),
            (22, 39),
            (21, 59),
            (15, 74),
            (0, 86),
            (-17, 73),
            (-21, 56),
        ]
        line = np.int32([[pos + x, y] for x, y in side])
        ct = light if col == 2 else [(116, 81, 74), (220, 176, 140), None, (213, 182, 159)][col]
        cv.fillPoly(tmp, [line], ct, cv.LINE_AA)
        if col == 1:
            cv.rectangle(tmp, (pos - 5, 31), (pos + 5, 80), light, -1)
            cv.rectangle(tmp, (pos - 20, 44), (pos + 20, 53), light, -1)
        if col == 2:
            stroke(
                [
                    (pos - 12, 62),
                    (pos - 7, 65),
                    (pos - 4, 59),
                    (pos + 1, 71),
                    (pos + 4, 58),
                    (pos + 8, 64),
                    (pos + 15, 59),
                ],
                (80, 76, 105),
                1,
            )
        if col == 3:
            cv.fillPoly(
                tmp,
                [np.int32([[pos - 21, 39], [pos - 17, 71], [pos + 18, 39]])],
                (226, 217, 213),
                cv.LINE_AA,
            )
            stroke([(pos - 20, 62), (pos + 18, 31)], (78, 64, 65), 2)
            stroke([(pos - 17, 74), (pos + 12, 67), (pos - 14, 36)], DARK)
            ellipse(0, 62, 7, 7, light, 2)
        cv.polylines(tmp, [line], True, (111, 84, 89), 1, cv.LINE_AA)
    if col != 1:
        stroke(
            [
                (pos - 17, 23),
                (pos - 11, 18),
                (pos - 8, 22),
                (pos, 16),
                (pos + 8, 22),
                (pos + 12, 18),
                (pos + 17, 24),
                (pos - 17, 25),
            ],
            rust,
            2,
        )
    im[-h:] = cv.resize(tmp, (W, h), interpolation=cv.INTER_AREA)
