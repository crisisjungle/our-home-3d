"""Reconstruct the visible light, not a facsimile of either source.

The historic models preserve some facial and drapery linework that has
lost contrast on the glass. Their *values* differ considerably from the
1910 installation, so use them as contours only. Match those contours
locally to the measured chromatic and light fields in the VFD catalogue.
"""

import sys
from pathlib import Path

import cv2 as cv
import numpy as np

from bands import lowerBand
from sources import FRONT, cartoon, glass, load

# Two horizontal lights, including one iron saddle bar, per cell. The
# maximum atlas dimension is kept under 4096 to work on smaller displays.
W = 164
H = 512
Y = [1009, 957, 905, 852, 797, 745, 691, 641, 585, 530, 478, 424, 370, 316, 263, 210, 162]
X = [32.5, 75.13, 117.1, 159.5]
# Registration in the 40% VFD image centred on the double aedicule.
COUNCIL = 418
LOW = 773
END = 1126
DARK = (22, 19, 27)


def smooth(g, sigma):
    return cv.GaussianBlur(g, (0, 0), sigma)


def luminance(a):
    return 0.247 * a[..., 0] + 0.617 * a[..., 1] + 0.136 * a[..., 2]


def value(a):
    a = a.astype(np.float32)
    lo, hi = np.percentile(a, [4, 96])
    return np.clip((a - lo) / (hi - lo + 0.001), 0, 1).astype(np.float32)


def swatches(src, k, j):
    shot = src["current"][:, :, ::-1].astype(np.float32)
    left, right = X[j] - 15.5, X[j] + 15.5
    low, high = Y[2 * k], Y[2 * k + 2]
    # Calibrated regions sample ~7.5 cm x 7.8 cm each. Do not stretch a
    # photograph across a lancet: discard the stone and average colours.
    sm = cv.resize(shot, (192, 1024), interpolation=cv.INTER_LINEAR)
    cells = []
    for t, b in [(high, Y[2 * k + 1]), (Y[2 * k + 1], low)]:
        raster = sm[round(t + 2) : round(b - 2), round(left + 1) : round(right - 1)]
        cells.append(cv.resize(raster, (10, 15), interpolation=cv.INTER_AREA))
    return np.vstack(cells)


def contour(old, w, h):
    # Produce a sparse drawing. Robust clipping reduces halftone dots
    # and keeps the historic printing screen away from the coloured panes.
    ink = cv.resize(value(old), (w, h), interpolation=cv.INTER_CUBIC)
    ink = smooth(ink, 0.62)
    edge = cv.Canny(np.uint8(np.clip(ink * 255, 0, 255)), 52, 110, L2gradient=True).astype(np.float32) / 255
    line = cv.dilate(ink, cv.getStructuringElement(cv.MORPH_ELLIPSE, (3, 3))) - ink
    path = smooth(edge, 0.46) * np.minimum(0.84, 0.13 + line * 3.7)
    lead = 0.5 * path + 0.59 * np.minimum(1, line * 2.9)
    highlight = np.clip(ink - smooth(ink, 4), -0.14, 0.18)
    mass = np.round(7 * cv.resize(smooth(ink, 2.31), (w, h))) / 7
    return lead, highlight, mass


def illuminate(rows, old, actual):
    h, w = actual.shape
    # The 1910 photograph fixes the broad light/dark distribution only;
    # printing a greyscale picture a second time as a glass map would add
    # extra horizontal bars, caption ghosts and the printing screen.
    lum = np.round(value(smooth(actual.astype(np.float32), w / 31)) * 6) / 6
    ink, shine, detail = contour(old if old is not None else actual, w, h)
    basis = (0.53 * detail + 0.47 * lum).astype(np.float32)
    # Guide the measured light field by the cartoon edges. The 1911
    # projects never substitute their own colour for the restored glass.
    Y0, X0 = rows.shape[:2]
    down = cv.resize(basis, (X0, Y0), interpolation=cv.INTER_AREA)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = (x + 0.5) * X0 / w - 0.5, (y + 0.5) * Y0 / h - 0.5
    total = np.zeros_like(x)
    field = np.zeros((h, w, 3), np.float32)
    for dy in [-1, 0, 1]:
        for dx in [-1, 0, 1]:
            ix = np.clip(np.int32(np.round(x)) + dx, 0, X0 - 1)
            iy = np.clip(np.int32(np.round(y)) + dy, 0, Y0 - 1)
            diff = down[iy, ix] - basis
            weight = np.exp(-1.92 * ((x - ix) ** 2 + (y - iy) ** 2) - 7 * diff**2)
            total += weight
            field += rows[iy, ix] * weight[..., None]
    field /= np.maximum(total, 0.0001)[..., None]
    L = luminance(field)
    chroma = field - L[..., None]
    # Shift very large pale areas to a small range, as seen in transmitted
    # light rather than the artificially even lighting of printed pages.
    detail = detail - 0.55 * smooth(detail, 6) - 0.45 * smooth(detail, 16)
    diff = lum - smooth(lum, 11)
    field = L[..., None] + chroma * 1.47
    field = field * (1 + 0.769 * detail + 0.579 * diff + shine * 0.88)[..., None]
    field += (detail * 36 + shine * 54)[..., None]
    field = field * (1 - np.minimum(0.82, 1.073 * ink)[..., None])
    return np.uint8(np.clip(field * 1.15, 6, 252))


def scene(src, k, j):
    strokes = cartoon(src, k, j, W, H)
    shot = glass(src, k, j, W, H)
    if k in [0, 1, 4, 5, 6, 7] and strokes is not None:
        # A separate pale scroll runs below each narrative. The designs
        # have no scrolls. Photographed figures finish just above them.
        margin = 0 if k == 4 and j in [1, 2] else round(H * (0.052 if k in [0, 4, 6] else 0.06))
        if margin:
            strokes = cv.copyMakeBorder(
                cv.resize(strokes, (W, H - margin)), 0, margin, 0, 0, cv.BORDER_REPLICATE
            )
    rgb = illuminate(swatches(src, k, j), strokes, shot)
    lowerBand(rgb, k, j)
    return rgb


def entry(src, j, s3, s2):
    # The white openings in the middle of the 1911 design have stone
    # inserts in the installed window. Two taller designs end in drapery
    # a complete panel above the two side groups.
    opening = 674 if j in [1, 2] else 822
    fraction = (opening - COUNCIL) / (END - COUNCIL)
    y0 = round(fraction * 2 * H)
    y1 = 2 * H - round(0.052 * H)
    stencil = cartoon(src, 2, j, W, y1 - y0)
    actual = np.vstack([glass(src, k, j, W, H) for k in (3, 2)])
    washes = np.vstack([swatches(src, k, j) for k in (3, 2)])
    # Retain a sample per measured swatch after the height adjustment.
    bulk = cv.resize(washes, (10, H * 2), interpolation=cv.INTER_LINEAR)[y0:y1]
    part = illuminate(
        cv.resize(bulk, (10, round((y1 - y0) * 30 / H)), interpolation=cv.INTER_AREA),
        stencil,
        actual[y0:y1],
    )
    mix = np.vstack([s3, s2])
    mix[y0:y1] = part
    lowerBand(mix[H:], 2, j)
    if j in [1, 2]:
        # Two horizontal bands across the ceremonial baldachin. The
        # lateral curtains extend out of the centre of the pair.
        for y, hue in [(713, (26, 183, 220)), (746, (108, 168, 205))]:
            h = round((y - COUNCIL) * H / (LOW - COUNCIL))
            sl = mix[h - 6 : h + 6]
            sl[:] = np.uint8(np.clip(0.33 * sl + 0.73 * np.asarray(hue), 0, 255))
            cv.line(mix, (0, h - 7), (W - 1, h - 7), DARK, 2)
            cv.line(mix, (0, h + 6), (W - 1, h + 6), DARK, 2)
    else:
        # Outer lights show one golden and one ivory cross in a blue
        # field. The small painted devices no longer resolve in the plate.
        cx, cy = W // 2, round((619 + 176.9 - COUNCIL) * H / (LOW - COUNCIL))
        q = mix[cy - 55 : cy + 55, cx - 50 : cx + 50]
        q[:] = np.uint8(0.20 * q + [12, 62, 113])
        cross = (233, 183, 72) if j == 0 else (228, 226, 209)
        shape = np.int32(
            [
                (cx + x, cy + y)
                for x, y in [
                    (-9, -28),
                    (9, -28),
                    (7, -11),
                    (11, -7),
                    (27, -9),
                    (27, 9),
                    (10, 8),
                    (6, 11),
                    (9, 29),
                    (-9, 29),
                    (-6, 10),
                    (-10, 7),
                    (-28, 9),
                    (-28, -9),
                    (-10, -7),
                    (-7, -11),
                ]
            ]
        )
        cv.fillPoly(mix, [shape], cross, cv.LINE_AA)
        cv.polylines(mix, [shape], True, DARK, 2, cv.LINE_AA)
        cv.circle(mix, (cx, cy), 6, DARK, 1, cv.LINE_AA)
    return mix[:H], mix[H:]


def main(cache):
    src = load(cache)
    result = np.zeros((8 * H, 4 * W, 3), np.uint8)
    for j in range(4):
        col = [scene(src, k, j) for k in range(8)]
        col[3], col[2] = entry(src, j, col[3], col[2])
        # Inner lights stay slightly brighter on the screen side of the
        # rebate. Leave a lead hairline at both edges to prevent mip bleed.
        panel = np.vstack(col[::-1])
        panel[:, [0, 1, -2, -1]] = np.asarray(DARK)
        panel[[0, -1]] = np.asarray(DARK)
        result[:, j * W : (j + 1) * W] = panel
    assert cv.imwrite(str(FRONT / "carloPanels.webp"), result[:, :, ::-1], [cv.IMWRITE_WEBP_QUALITY, 86])
    assert cv.imwrite(str(cache / "surveyLights" / "review.jpg"), result[:, :, ::-1], [1, 97])


if __name__ == "__main__":
    main(Path(sys.argv[1]))
