"""Fit the V38 paired slabs in four real images.

Axes are right/up/toward the observer in metres. The plane z=0 is the
inscription, y=0 its underside. The frame of the main model supplies the scale.
The early plates show a fifth (white) slab between the red pairs. Neither
modern crop confirms its continued presence or removal.
"""

import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parents[2] / "web/europe/inside/fonte"
sys.path.insert(0, str(HERE.parent / "southdoor"))
from survey import axes, render

# Working sizes, clockwise from the top left with a point on the full-height
# joint between each pair. Last image covers both historic sides and the gap.
FRAME = [[1560, 1040], [1560, 1040], [3641, 2728], [1943, 3000]]
CORNERS = [
    [(106, 100), (761, 86), (1441, 73), (17, 946), (757, 950), (1522, 943)],
    [(115, 98), (735, 95), (1416, 91), (43, 909), (735, 909), (1496, 899)],
    [(1437, 714), (2245, 685), (3178, 649), (1422, 1761), (2254, 1760), (3233, 1755)],
    # Elementi di architettura lombarda XVI, upper photograph. The left margin
    # cuts through the outside shaft. Only the two visible joints constrain X.
    np.array(
        [
            (25, 202),
            (259, 218),
            (480, 226),
            (25, 509),
            (258, 511),
            (479, 510),
            (664, 234),
            (849, 240),
            (1062, 248),
            (665, 508),
            (851, 509),
            (1069, 507),
        ]
    )
    + [285, 630],
]
WALL = -28.8
HALF = 2.805  # Retain the existing 5.61 m red-stone span in the 9.6 m bay.
SILL = 4.505
LIP = 0.1305
# A reference depth, not a measurement of the concealed rear face. Small
# changes in the lip setback change absolute elevation but not the image fit.
FRONT = 0.349
NAMES = ["ln33", "ln34", "basso", "archi"]
PRI = np.array(
    [
        [0.232, -0.512, 4.2, 3.18, 0.312, 0, 2260, 780, 520, -0.02],
        [0.01, -0.512, 4.2, 3.14, 0.312, 0, 2260, 780, 520, -0.02],
        [1.55, 0, 6, 3.34, 0.11, 0, 3800, 1820, 1364, 0],
        [-4.1, -0.22, 12, 2.82, 0.1, -0.012, 1780, 842, 1054, 0],
    ]
)
UNC = np.array(
    [
        [0.39, 0.4, 1.02, 0.25, 0.2, 0.04, 28, 6, 6, 0.05],
        [0.39, 0.4, 1.02, 0.25, 0.2, 0.04, 28, 6, 6, 0.05],
        [1.65, 0.48, 2, 0.3, 0.2, 0.018, 1800, 180, 250, 0.035],
        [1.87, 0.62, 4, 0.38, 0.22, 0.028, 350, 140, 160, 0.004],
    ]
)
START = np.r_[PRI.ravel(), 1.77, 0.002, -0.068, 0, 0, 0, 1.134]
SD = np.r_[UNC.ravel(), 0.089, 0.035, 0.036, 0.008, 0.01, 0.068, 0.13]


def slab(c, i):
    h = c[40]
    x = c[41 + i]
    w = HALF * 0.5 + (i - 0.5) * c[45]
    return np.array([[-w, h, 0], [x, h, 0], [w, h, 0], [-w, 0, 0], [x, 0, 0], [w, 0, 0]])


def exposure(c, i, side, points):
    pts = np.asarray(points)
    if i == 3:
        w = HALF * 0.5 + (side - 0.5) * c[45]
        pts = pts + [(2 * side - 1) * (w + 0.5 * c[-1]), 0, 0]
    return render(pts, c[i * 10 : i * 10 + 10])


def photo(c, i, side, points):
    d = exposure(c, i, side, points)
    if i >= 2:
        d[:, 1] += (d[:, 1] - 1300) * c[43 + i - 2]
    return d


def residual(c, i):
    if i == 3:
        a = np.vstack([photo(c, i, side, slab(c, side)) for side in [0, 1]])
    else:
        side = min(i, 1)
        a = photo(c, i, side, slab(c, side))
    return a - np.array(CORNERS[i])


def cost(c):
    r = np.r_[(c - START) / SD, (c[1] - c[11]) / 0.056, (c[6] - c[16]) / 6, (c[9] - c[19]) / 0.008]
    h = residual(c, 3)
    h[[0, 3], 0] = 0
    return np.r_[
        r,
        residual(c, 0).ravel() / 3.2,
        residual(c, 1).ravel() / 3.2,
        residual(c, 2).ravel() / 6,
        h.ravel() / 2.5,
    ]


def solve():
    fit = least_squares(cost, START, loss="soft_l1", f_scale=1.25)
    assert fit.success
    return fit.x


def camera(c, i):
    return c[i * 10 : i * 10 + 10]


def lip_point(c, i, x, y):
    cam = camera(c, i)
    if i == 3:
        y = 1300 + (y - 1300) / (1 + c[44])
    v = (np.array([x, y]) - cam[7:9]) / cam[6]
    for _ in range(6):
        v = (np.array([x, y]) - cam[7:9]) / cam[6] / (1 + np.sum(v * v) * cam[9])
    fwd, right, up = axes(cam[3:6])
    ray = fwd + v[0] * right - v[1] * up
    return cam[:3] + ray * ((LIP - FRONT - cam[2]) / ray[2])


def mounting(c):
    # The lower moulding is visible just above each 2015 photograph.
    samples = []
    for i, edges in enumerate([[(382, 58), (883, 51), (1398, 43)], [(122, 54), (722, 56), (1128, 54)]]):
        for x, y in edges:
            samples.append(SILL - lip_point(c, i, x, y)[1])
    return np.array(samples)


def spacing(c):
    # Old upper photograph: the lip appears above the white stone, and each
    # return can be read separately. The 2015 photographs cut through bare
    # wall at the inner margins. Compare the returns to the combined span.
    west = lip_point(c, 3, 96 + 285, 184 + 630)
    east = lip_point(c, 3, 978 + 285, 219 + 630)
    edges = []
    for i, (x, y) in enumerate([(382, 58), (1184, 54)]):
        dx = (2 * i - 1) * (HALF - slab(c, i)[2, 0])
        edges.append(lip_point(c, i, x, y)[0] + dx)
    inferred = east[0] - west[0] - (edges[1] - edges[0])
    fitted = c[-1]
    # A rounded estimate reflecting the uncertainty of the scanned plate.
    assert abs(inferred - fitted) < 0.10
    return {
        "old": round(float(fitted), 4),
        "sill": round(float(inferred), 4),
        "gap": round(float(fitted), 1),
        "edge": [round(float(q), 4) for q in edges],
    }


if __name__ == "__main__":
    c = solve()
    print(c[:40].reshape(4, 10))
    print(c[40:], mounting(c), spacing(c))
    for i in range(4):
        print(i, residual(c, i).round(2))
