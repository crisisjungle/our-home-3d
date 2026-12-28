"""Pose recovery of the Pio IV altar and the case below San Giacomo.
Local U positive west, D positive north measured from the foot of
the south wall, Y from the floor. Window aperture independently
constrained by the Cor. Vitrearum dimensions and the surveyed leads.
"""

from types import SimpleNamespace

import numpy as np
from scipy.optimize import least_squares

from glass import levels, render, solve

a, b, c, d, e, f, g = range(7)
names = ["tr22", "tr24", "tr33", "sg24", "facade", "tr36", "tr37"]
size = [(500, 805), (500, 750), (500, 755), (500, 667), (694, 962), (500, 674), (500, 750)]
init = np.array(
    [
        [-0.18, 1.61, 6.436, 0.013, 0.219, 0.004, 670, 250, 402, -0.045],
        [2.64, 1.61, 9.634, 0.289, 0.145, 0.012, 955, 250, 375, -0.021],
        [-0.65, 1.62, 10.811, -0.038, 0.151, 0.017, 578, 250, 378, -0.046],
        [1.25, 1.58, 10.197, 0.065, 0.586, 0.0, 477, 250, 333, -0.051],
        [-0.08, 1.62, 8.252, -0.007, 0.134, 0.0, 910, 347, 481, -0.039],
        [-2.17, 1.66, 8.828, -0.027, 0.156, -0.014, 950, 250, 337, -0.02],
        [0.457, 1.61, 7.94, 0.318, 0.179, 0.019, 807, 250, 375, -0.026],
    ]
)
unc = [71, 55, 32, 52, 220, 102, 61]
# Vallardi south-west bay, 9.60 m for 155.5 px, 1170,690 crop.
# altar column axes at 661,668,683,690; wall 188 and column line 193.5
u = 9.6 / 155.5
prior = {
    "light": (0.59, 0.143),
    "sill": (5.89, 0.221),
    "recess": (0.724, 0.156),
    "edge": (4.525, 0.197),
    "big": (14.4 * u, 0.093),
    "small": (6.46 * u, 0.052),
    "front": (6.3 * u, 0.114),
    "start": (2.429, 0.18),
    "neck": (3.524, 0.225),
    "cap": (3.881, 0.219),
    "spur": (0.833, 0.071),
    "spurY": (3.323, 0.24),
    "niche": (3.50, 0.21),
    "back": (0.097, 0.079),
    "support": (21.7 * u, 0.127),
    "floor": (0.452, 0.052),
    "frame": (0.389, 0.089),
    "face": (1.098, 0.135),
    "trim": (1.284, 0.123),
    "table": (1.35, 0.088),
    "tableW": (1.179, 0.103),
    "tableD": (1.433, 0.158),
    "frieze": (1.872, 0.146),
    "step": (1.754, 0.13),
    "stepD": (2.557, 0.131),
    "stepN": (1.125, 0.128),
    "top": (4.337, 0.281),
    "topY": (4.482, 0.286),
    "roof": (5.692, 0.314),
    "pin": (0.342, 0.063),
    "pedestal": (5.31, 0.289),
    "pediment": (0.535, 0.048),
    "slab": (2.081, 0.218),
    "border": (0.675, 0.14),
    "slabH": (2.11, 0.166),
    "slabL": (1.39, 0.158),
    "gateX": (-0.145, 0.084),
    "grille": (3.35, 0.267),
    "lip": (1.064, 0.088),
    "hinge": (0.638, 0.067),
    "centre": (-2.686, 0.374),
    "stem": (3.26, 0.411),
    "apex": (4.884, 0.281),
    "radius": (1.028, 0.136),
    "axis": (3.793, 0.247),
    "foot": (1.817, 0.233),
    "cross": (0.681, 0.124),
    "plinth": (2.548, 0.248),
    "christ": (3.529, 0.269),
    "reliefD": (0.036, 0.08),
    "statue": (2.356, 0.189),
    "mark": (5.449, 0.598),
    "tile": (1.778, 0.229),
    "tileD": (1.791, 0.241),
    "tx": (-0.088, 0.241),
}
cal = solve()
high = levels(cal)
params = np.array(list(prior.values()))
obs = [[] for _ in init]


def one(label, F, q, tol=1.64):
    for i, pt in q.items():
        if pt:
            obs[i].append((label, F, pt, tol))


def add(label, F, q, tol=1.69, order=(-1, 1)):
    for j, sign in enumerate(order):
        one(
            label + str(j),
            lambda p, s=sign: F(p, s),
            {k: v[2 * j : 2 * j + 2] for k, v in q.items() if v},
            tol,
        )


def axis(p, i):
    return [-p.big, -p.small, p.small, p.big][i]


def four(label, y, z, Q, tol=1.3):
    add(label, lambda p, i: [axis(p, i), y(p), z(p)], Q, tol, range(4))


# Shaft axis tangencies at the four bronze rings.
four(
    "feet",
    lambda p: p.start,
    lambda p: p.front,
    {
        a: [147, 400, 207, 400, 290, 398, 352, 397],
        b: [155, 421, 213, 421, 292, 420, 357, 419],
        c: [190, 396, 227, 395, 274, 394, 309, 394],
        d: [158, 640, 198, 640, 249, 640, 282, 640],
        e: [232, 444, 306, 444, 404, 444, 477, 445],
        f: [359, 493, 438, 491],
        g: [488, 532],
    },
    1.48,
)
four(
    "neck",
    lambda p: p.neck,
    lambda p: p.front,
    {
        a: [148, 296, 209, 294, 289, 294, 349, 294],
        b: [162, 317, 220, 316, 297, 313, 360, 310],
        c: [191, 333, 226, 331, 274, 330, 307, 329],
        d: [164, 573, 199, 573, 248, 573, 281, 573],
        e: [232, 315, 306, 315, 404, 315, 477, 315],
        f: [359, 362, 432, 361],
        g: [484, 393],
    },
)
four(
    "base",
    lambda p: p.frieze + 0.123,
    lambda p: p.frame,
    {
        a: [146, 442, 207, 442, 290, 440, 355, 439],
        b: [153, 458, 211, 459, 290, 460, 357, 460],
        c: [189, 419, 226, 418, 275, 416, 309, 416],
        d: [],
        e: [230, 491, 306, 491, 404, 491, 480, 491],
        f: [360, 540, 444, 540],
        g: [496, 583],
    },
    2.1,
)
four(
    "cap",
    lambda p: p.cap,
    lambda p: p.frame,
    {
        a: [149, 244, 209, 244, 289, 243, 349, 243],
        b: [165, 264, 222, 261, 298, 257, 360, 251],
        c: [190, 306, 225, 304, 273, 303, 306, 301],
        d: [170, 544, 205, 544, 245, 544, 277, 544],
        e: [231, 247, 307, 248, 404, 248, 479, 248],
        f: [359, 295, 432, 296],
        g: [480, 329],
    },
    1.72,
)
four(
    "upper",
    lambda p: p.top,
    lambda p: p.front,
    {
        a: [150, 212, 210, 211, 288, 210, 348, 210],
        b: [166, 229, 222, 225, 297, 220, 359, 215],
        c: [190, 284, 225, 282, 272, 281, 306, 278],
        d: [174, 531, 205, 529, 242, 529, 277, 528],
        e: [231, 202, 308, 202, 405, 202, 480, 202],
        f: [353, 258, 428, 249],
        g: [475, 293],
    },
    1.93,
)
add(
    "side arch",
    lambda p, s: [p.spur * s, p.spurY, p.back + 0.017],
    {
        a: [182, 351, 318, 350],
        b: [199, 367, 337, 364],
        c: [207, 363, 291, 361],
        e: [271, 382, 438, 382],
        f: [],
        g: [],
    },
)
one(
    "arch",
    lambda p: [0, p.niche, p.back + 0.028],
    {a: [249, 319], b: [268, 334], c: [250, 343], e: [354, 341], f: [467, 378]},
)
add(
    "edge",
    lambda p, s: [s * p.trim, p.neck + 0.092, p.back + 0.014],
    {
        a: [117, 299, 382, 295],
        b: [140, 312, 405, 299],
        c: [171, 330, 326, 328],
        e: [193, 306, 515, 306],
        f: [303, 355],
    },
)
add(
    "edgeL",
    lambda p, s: [s * p.trim, p.start - 0.062, p.back + 0.018],
    {
        a: [113, 409, 384, 407],
        b: [137, 427, 406, 427],
        c: [171, 400, 327, 398],
        e: [193, 457, 516, 457],
        f: [302, 499],
    },
)
add(
    "frieze",
    lambda p, s: [s * p.trim, p.frieze, p.frame - 0.214],
    {
        a: [110, 451, 391, 452],
        b: [128, 470, 402, 475],
        c: [166, 423, 334, 420],
        e: [187, 502, 525, 502],
        f: [302, 552],
    },
    2.76,
)
add(
    "top of table",
    lambda p, s: [s * p.tableW, p.table, p.tableD],
    {
        a: [95, 516, 405, 514],
        b: [93, 531, 359, 543],
        c: [167, 462, 334, 460],
        e: [177, 579, 529, 579],
        f: [],
    },
    2.11,
)
add(
    "front table",
    lambda p, s: [s * p.face, p.table - 0.096, p.support],
    {a: [113, 527, 389, 526], b: [102, 542, 353, 553], c: [179, 467, 324, 465], e: [198, 592, 516, 592]},
)
add(
    "panel low",
    lambda p, s: [s * p.face, p.floor + 0.289, p.support],
    {a: [110, 604, 389, 603], b: [100, 612, 350, 626], c: [179, 507, 324, 505], e: [198, 676, 516, 676]},
)
add(
    "floor",
    lambda p, s: [s * (p.face + 0.134), p.floor, p.support + 0.064],
    {a: [89, 641, 414, 641], b: [87, 650, 363, 669], c: [167, 531, 336, 527], e: [185, 720, 528, 720]},
    4.32,
)
add(
    "bezel",
    lambda p, s: [s * p.pin, p.topY, p.front - 0.059],
    {
        a: [210, 205, 287, 204],
        b: [226, 225, 298, 221],
        c: [226, 279, 273, 278],
        d: [201, 525, 242, 525],
        e: [308, 195, 404, 195],
        f: [428, 249],
        g: [],
    },
    2.34,
)
add(
    "badge",
    lambda p, s: [s * p.pin, p.pedestal, p.front - 0.047],
    {
        a: [209, 129, 284, 129],
        b: [229, 128, 298, 122],
        c: [224, 226, 272, 224],
        d: [205, 469, 237, 469],
        e: [307, 88, 404, 88],
        f: [414, 139],
    },
    2.5,
)
one(
    "motto",
    lambda p: [0, 0.51 * p.pedestal + 0.49 * p.topY, p.back + 0.043],
    {a: [248, 178], b: [264, 180], c: [249, 254], d: [214, 497], e: [354, 159], f: [450, 212]},
    4.91,
)
add(
    "pediment",
    lambda p, s: [s * p.pediment, p.roof - 0.162, p.front + 0.018],
    {
        a: [196, 66, 300, 66],
        b: [211, 61, 311, 47],
        c: [212, 190, 277, 188],
        d: [198, 447, 239, 448],
        f: [394, 74],
    },
    2.63,
)
one(
    "summit",
    lambda p: [0, p.roof, p.front + 0.027],
    {a: [247, 49], b: [261, 38], c: [246, 180], d: [216, 440], f: [454, 57]},
)
add(
    "wall plaque",
    lambda p, s: [-p.slab + s * p.border, p.slabH, 0.042],
    {
        a: [],
        b: [],
        c: [79, 399, 142, 399],
        e: [3, 451, 129, 451],
        f: [106, 503, 242, 504],
        g: [224, 558, 374, 549],
    },
    2.37,
)
add(
    "wall plaque lower",
    lambda p, s: [-p.slab + s * p.border, p.slabL, 0.042],
    {
        a: [],
        b: [],
        c: [79, 447, 142, 447],
        e: [3, 547, 129, 547],
        f: [103, 601, 242, 601],
        g: [227, 651, 374, 650],
    },
    2.32,
)
one(
    "wall upper",
    lambda p: [-p.slab + p.border, p.slabH, 0.042],
    {a: [62, 410], d: [108, 644], b: [92, 426]},
)
one("wall lower", lambda p: [-p.slab + p.border, p.slabL, 0.042], {a: [59, 489], b: [87, 505]})


def lights(image, rows):
    for j, points in enumerate(rows):
        if not points:
            continue
        for i, pt in enumerate(points):
            if pt:
                one(
                    "pane" + str(j) + "_" + str(i),
                    lambda p, i=i, j=j: [p.light + (i - 1.5) * cal[0], p.sill + high[j], -p.recess],
                    {image: pt},
                    1.25,
                )


lights(a, [[(183, 148), None, (340, 145), (414, 143)], [(193, 65), (267, 63), (336, 62), (408, 61)]])
lights(b, [[None, None, (410, 122), (497, 116)], [(248, 43), (328, 34), (407, 24), (496, 15)]])
lights(
    c,
    [
        [(211, 229), None, (302, 225), (351, 223)],
        [(211, 174), (257, 172), (301, 171), (348, 169)],
        [(209, 121), (253, 120), (300, 118), (344, 116)],
        [(210, 69), (251, 67), (297, 65), (341, 64)],
        [(209, 21), (249, 19), (295, 18), (337, 15)],
    ],
)
lights(
    d,
    [
        [(201, 480), None, (273, 480), (309, 480)],
        [(201, 434), (237, 434), (272, 434), (307, 434)],
        [(203, 393), (237, 393), (272, 393), (305, 393)],
        [(204, 355), (238, 355), (271, 355), (303, 355)],
        [(206, 321), (239, 321), (269, 321), (301, 321)],
        [(210, 293), (239, 293), (269, 293), (295, 293)],
        None,
        [(215, 220), None, None, (292, 220)],
        [(217, 200), (241, 199), (266, 199), (292, 198)],
        [(218, 180), (241, 179), (266, 179), (290, 178)],
        [(219, 160), (243, 160), (266, 160), (289, 160)],
        [(221, 141), (243, 141), (265, 141), (287, 141)],
        [(222, 122), (243, 122), (265, 122), (285, 122)],
        [(223, 103), (243, 103), (265, 103), (285, 103)],
        [(226, 90), (245, 90), (265, 90), (284, 90)],
    ],
)
one("tip of glass", lambda p: [p.light, p.sill + 22.54, -p.recess], {d: [255, 44]}, 1.76)
lights(e, [[(277, 111), None, (471, 110), (566, 110)], [(278, 7), None, (470, 7), (565, 7)]])
lights(f, [[(348, 167), None], [(344, 65), (431, 62)]])
lights(g, [None, [(473, 115)]])
for s in [-1, 1]:
    one(
        "edge" + str(s),
        lambda p, s=s: [p.light + s * 2.536, p.edge, 0.16],
        {c: [135, 293] if s < 0 else [428, 282], d: [126, 532] if s < 0 else [374, 531], e: None},
        5.43,
    )
one(
    "ledge",
    lambda p: [0, p.edge, 0.218],
    {a: [248, 232], b: [260, 238], c: [248, 287], d: [217, 532], e: [354, 224], f: [456, 279]},
    4.26,
)
one("handrail", lambda p: [p.gateX, p.lip, p.grille], {a: [229, 643], b: [74, 622], c: [240, 510]}, 3.77)
add(
    "handrail ends",
    lambda p, s: [s * p.hinge + p.gateX, p.lip, p.grille],
    {a: [74, 644, 385, 642], b: [], c: [164, 511, 314, 509]},
    4.13,
)
one("right rosette", lambda p: [p.gateX + p.hinge, p.lip, p.grille], {b: [182, 627]}, 2.4)
one("right post", lambda p: [p.gateX + 2 * p.hinge, p.lip, p.grille], {b: [294, 635]}, 2.7)
one("2nd rosette", lambda p: [p.gateX + 3 * p.hinge, p.lip, p.grille], {b: [414, 645]}, 3.5)
one("foot centre", lambda p: [p.gateX, 0.021, p.grille], {c: [240, 598]}, 1.15)
add(
    "step corner",
    lambda p, s: [s * p.step, p.floor, p.stepD - 0.389],
    {e: [127, 740, 586, 740], c: []},
    3.6,
)
add(
    "step front",
    lambda p, s: [s * p.stepN, p.floor, p.stepD],
    {e: [191, 752, 521, 752], c: [177, 545, 324, 543]},
    3.2,
)
add(
    "low step",
    lambda p, s: [s * (p.stepN + 0.241), p.floor * 0.347, p.stepD + 0.738],
    {e: [125, 857, 586, 857], c: [145, 584, 352, 581]},
    3.9,
)
one("tiles", lambda p: [p.tx, 0, p.mark], {c: [235, 642]}, 1.88)
for j, (l, h) in enumerate([[154, 612], [107, 679]]):
    for i, X in enumerate([l, [331, 355][j]]):
        one(
            "cornerTile",
            lambda p, j=j, i=i: [p.tx + (i - 0.5) * p.tile, 0, p.mark + p.tileD * (j - 0.5)],
            {c: [X, h - 3 * i]},
            2.48,
        )
for j, (x, z, pt) in enumerate([(0, 1, [219, 735]), (1, 0, [443, 635]), (-1, 0, [36, 639])]):
    one("rosette" + str(j), lambda p, x=x, z=z: [p.tx + x * p.tile, 0, p.mark + p.tileD * z], {c: pt}, 3.41)
one("cross", lambda p: [p.centre, p.axis, p.stem], {c: [81, 302], f: [221, 248], g: [269, 260]}, 2.43)
add(
    "arms",
    lambda p, s: [p.centre + s * p.radius, p.axis, p.stem],
    {c: [5, 305, 159, 302], f: [34, 243, 408, 251], g: [84, 278, 478, 233]},
    2.76,
)
one("cross upper", lambda p: [p.centre, p.apex, p.stem], {c: [82, 232], f: [225, 91], g: [275, 104]}, 2.67)
one("cross lower", lambda p: [p.centre, p.foot, p.stem], {c: [80, 438], f: [207, 578], g: [245, 637]}, 3.16)
one(
    "cross relief",
    lambda p: [p.centre, p.statue, p.stem + p.reliefD],
    {c: [80, 389], f: [209, 447], g: [245, 483]},
    3.0,
)
add(
    "brackets",
    lambda p, s: [p.centre + s * p.cross, p.plinth, p.stem + p.reliefD],
    {c: [28, 374, 127, 375], f: [90, 410, 339, 417], g: [131, 448, 391, 427]},
    2.7,
)
one(
    "crucifix",
    lambda p: [p.centre, p.christ, p.stem + 0.067],
    {c: [79, 321], f: [216, 290], g: [259, 307]},
    4.2,
)


def unpack(v):
    return SimpleNamespace(**dict(zip(prior, v[: len(prior)]))), v[len(prior) :].reshape(-1, 10)


def look(i, p, c):
    q = c.copy()
    q[3] += np.pi
    ids, xyz, src, w = zip(*[(label, F(p), t, k) for label, F, t, k in obs[i]])
    return ids, render(np.array(xyz), q) - src, np.array(w)


def error(v):
    p, C = unpack(v)
    out = list((v[: len(prior)] - params[:, 0]) / params[:, 1])
    out.extend(
        [
            (p.centre + 2.215) / 0.33,
            (p.stem - p.grille - 0.028) / 0.267,
            (p.tile - p.tileD) / 0.051,
            (p.support - p.tableD + 0.094) / 0.052,
            (p.front - p.back - 0.295) / 0.067,
            (p.frame - p.front - 0.061) / 0.047,
            (p.topY - p.top - 0.058) / 0.064,
            (p.trim - p.face - 0.074) / 0.096,
            (p.grille - p.stepD - 0.884) / 0.086,
            (p.tile - 1.807) / 0.091,
            (p.hinge - 0.879) / 0.111,
            (p.lip - 1.052) / 0.099,
            (p.recess - 0.824) / 0.044,
            (p.sill - 5.93) / 0.155,
            (p.light - 0.611) / 0.084,
            (p.mark - p.grille - 1.367) / 0.27,
            (p.step - p.stepN - 0.45) / 0.082,
            (p.frame - p.back - 0.305) / 0.067,
            (p.back - 0.16) / 0.092,
            (p.table - p.floor - 0.983) / 0.066,
        ]
    )
    for i, c in enumerate(C):
        q = init[i]
        out.extend(
            (c - q)
            / [
                2.2,
                0.077,
                2.741,
                0.41,
                0.164,
                0.074,
                unc[i],
                0.021 * size[i][0],
                (0.027 if i == 4 else 0.012) * size[i][1],
                0.045,
            ]
        )
        _, diff, w = look(i, p, c)
        out.extend((diff / w[:, None]).ravel())
    return np.array(out)


def solve_altar(start=None):
    if start is None:
        start = np.r_[params[:, 0], init.ravel()]
    return least_squares(
        error, start, x_scale="jac", loss="soft_l1", f_scale=1.64, max_nfev=140, verbose=1
    ).x
