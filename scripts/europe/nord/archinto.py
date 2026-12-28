"""Bundle adjustment of the Archinto altar and the four lancets of window 30.
Units are metres. X increases to the east (right), Y up, D is measured
inwards from the north wall. Local X=0 is the centre of the glazing.
See README.md for the independent anchors and the residuals.
"""

import sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "southdoor"))
from survey import axes as axes, render, rms

# from EXIF: f = long dimension * focal length / sensor width
names = ["da261-960", "da259-1280", "da260-1280", "arc6-1280", "da262-1280", "da263-960", "arc5-1280"]
frames = [[960, 1446], [1280, 850], [1280, 850], [1280, 960], [1280, 850], [960, 1446], [1280, 960]]
initial = np.array(
    [
        [-3.1, 1.635, 9.63, -0.306, 0.154, 0.002, 1149, 480, 723, -0.039],
        [-2.8, 1.62, 20.72, -0.134, 0.07, -0.002, 2260, 640, 425, 0.003],
        [-2.8, 1.62, 20.72, -0.087, 0.165, -0.002, 2260, 640, 425, 0.003],
        [-2.9, 1.515, 10.02, -0.31, 0.202, 0, 1380, 640, 480, -0.037],
        [-3.1, 1.635, 10.97, -0.348, 0.198, 0.008, 3107, 640, 425, 0.015],
        [-3.1, 1.635, 11.1, -0.353, 0.208, 0.008, 3510, 480, 723, 0.017],
        [-1.3, 1.46, 6.43, -0.305, 0.35, -0.01, 1380, 640, 480, -0.037],
    ]
)

# lower glass corners, 18 mm (A), 40 mm (B/C) and Sony 6.3 mm (D)
strips = [
    [
        [(265, 390, 343, 394), (366, 395, 441, 398), (463, 400, 535, 404), (555, 405, 626, 408)],
        [(267, 274, 343, 279), (365, 280, 439, 287), (460, 290, 532, 295), (553, 298, 620, 304)],
        [(267, 158, 342, 167), (363, 169, 435, 177), (456, 181, 527, 189), (547, 191, 613, 200)],
        [(268, 49, 341, 58), (362, 60, 431, 70), (453, 74, 520, 83), (540, 86, 604, 95)],
    ],
    [[(445, 89, 525, 90), (546, 90, 626, 91), (647, 90, 725, 91), (746, 91, 825, 91)]],
    [
        [(557, 301, 634, 301), (655, 301, 735, 300), (756, 300, 834, 300), (854, 300, 933, 299)],
        [(557, 181, 634, 181), (655, 180, 733, 180), (754, 180, 832, 180), (852, 179, 931, 178)],
        [(557, 60, 634, 60), (655, 60, 731, 59), (752, 59, 829, 58), (850, 58, 928, 57)],
    ],
    [
        [(300, 130, 391, 134), (417, 134, 508, 137), (533, 138, 620, 142), (644, 142, 730, 145)],
        [(304, -3, 393, 0), (419, 1, 508, 4), (533, 6, 619, 11), (644, 12, 729, 17)],
    ],
]
# Shared architectural constraints, note that a Gothic finial can stand
# forward of the jamb below it. Differentiate the two projection planes.
params = {
    # unit, starting point and 1 sigma of prior
    "pitch": (1.177, 0.00002),
    "span": (0.9227, 0.00002),
    "clear": (0.724, 0.00002),
    "sill": (5.68, 0.42),
    "back": (1.075, 0.3),
    "axis": (0.567, 0.17),
    "tileX": (1.806, 0.069),
    "tileZ": (1.806, 0.08),
    "tileRow": (4.91, 0.277),
    "tileMid": (0, 0.099),
    "slope": (0, 0.016),
    "ledge": (0.497, 0.165),
    "ledgeY": (4.67, 0.31),
    "ledgeR": (3.14, 0.187),
    "ledgeD": (0.193, 0.167),
    "cab": (-1.98, 0.24),
    "cabR": (0.535, 0.128),
    "cabTop": (2.56, 0.18),
    "cabD": (0.36, 0.17),
    "tab": (2.873, 0.24),
    "tabR": (0.353, 0.067),
    "tabY": (3.721, 0.294),
    "tabBase": (2.008, 0.225),
    "tabSep": (2.756, 0.23),
    "tabD": (0.265, 0.11),
    "r": (1.088, 0.126),
    "width": (1.553, 0.112),
    "inner": (0.638, 0.085),
    "d": (0.674, 0.257),
    "inset": (0.044, 0.110),
    "post": (0.088, 0.075),
    "summit": (5.713, 0.33),
    "small": (5.044, 0.26),
    "clover": (4.294, 0.29),
    "cross": (4.751, 0.29),
    "crossR": (0.293, 0.047),
    "frame": (4.456, 0.239),
    "frameBase": (2.322, 0.27),
    "head": (3.858, 0.268),
    "niches": (2.271, 0.22),
    "face": (4.019, 0.279),
    "heart": (3.765, 0.271),
    "plinth": (2.93, 0.25),
    "foot": (2.393, 0.214),
    "offsetH": (-0.085, 0.072),
    "jeromeX": (0.081, 0.042),
    "augX": (0.023, 0.036),
    "jeromeY": (-0.03, 0.041),
    "footY": (0, 0.044),
    "stepMid": (0, 0.046),
    "frieze": (1.891, 0.19),
    "frBase": (1.67, 0.122),
    "frD": (1.002, 0.225),
    "frR": (1.83, 0.175),
    "table": (1.457, 0.124),
    "edge": (1.271, 0.091),
    "front": (1.693, 0.289),
    "pavement": (0.32, 0.06),
    "stepD": (2.342, 0.33),
    "stepR": (1.788, 0.224),
}
reference = np.array(list(params.values()))
A, B, C, D, E, F, G = range(7)
sites = []


def point(key, func, xy, sigma):
    sites.append([key, func, xy, sigma])


def two(key, func, pairs, sigma=2.23):
    for k, sign in enumerate([-1, 1]):
        point(
            key + str(k),
            lambda p, sign=sign: func(p, sign),
            [t[k * 2 : k * 2 + 2] if t and t[k * 2] is not None else None for t in pairs],
            sigma,
        )


def one(key, func, data, sigma=2.3):
    point(key, func, data, sigma)


two(
    "sill",
    lambda p, s: [p.ledge + s * p.ledgeR, p.ledgeY, p.ledgeD],
    [(157, 504, 863, 538), (338, 228, 1043, 228), (451, 435, 1156, 435), (154, 265, 1001, 287)],
    4.1,
)
two(
    "cab",
    lambda p, s: [p.cab + s * p.cabR, p.cabTop, p.cabD],
    [(189, 783, 313, 782), (365, 483, 478, 483), (475, 693, 589, 692), (180, 587, 327, 583)],
)
two(
    "cab0",
    lambda p, s: [p.cab + s * p.cabR, 0, p.cabD],
    [(191, 1087, 319, 1074), (362, 754, None, None), None, (178, 932, 334, 930)],
    3.7,
)
two(
    "tab",
    lambda p, s: [p.tab + s * p.tabR, p.tabY, p.tabD],
    [(740, 660, 795, 662), (898, 365, 965, 364), (1013, 573, 1080, 571), (840, 441, 915, 444)],
    3.6,
)
two(
    "tab1",
    lambda p, s: [p.tab + s * p.tabR * 1.155, p.tabSep, p.tabD + 0.055],
    [
        (None, None, 810, 755),
        (894, 461, 975, 461),
        (1009, 670, 1089, 670),
        (843, 553, 932, 554),
        None,
        None,
        (None, None, 1174, 672),
    ],
    2.9,
)
two(
    "tab2",
    lambda p, s: [p.tab + s * p.tabR * 1.155, p.tabBase, p.tabD + 0.055],
    [
        (None, None, 810, 833),
        (894, 538, 975, 538),
        (1010, 750, 1094, 750),
        (844, 651, 932, 650),
        None,
        None,
        (None, None, 1186, 833),
    ],
    2.8,
)


def arch(x, y, off=0.0):
    return lambda p, s: [
        p.axis + s * getattr(p, x),
        getattr(p, y),
        p.d + (getattr(p, off) if isinstance(off, str) else off),
    ]


two(
    "clover",
    arch("r", "clover"),
    [
        (435, 558, 672, 569),
        (591, 276, 829, 276),
        (702, 483, 939, 483),
        (472, 324, 758, 329),
        (354, 113, 964, 151),
        (123, 421, 803, 449),
        (390, 226, 883, 277),
    ],
)
two(
    "tiny",
    arch("r", "small"),
    [
        (434, 485, 669, 495),
        (591, 203, 829, 204),
        (702, 413, 939, 413),
        (472, 236, 754, 244),
        None,
        (120, 205, 802, 243),
        (398, 90, 878, 144),
    ],
)
two(
    "cross",
    arch("crossR", "cross", "inset"),
    [
        (525, 505, 585, 509),
        (678, 219, 742, 219),
        (788, 426, 851, 426),
        (580, 258, 656, 258),
        None,
        (375, 273, 555, 285),
        (582, 142, 706, 160),
    ],
)
two(
    "posts",
    arch("width", "niches", "post"),
    [
        (395, 801, 744, 792),
        (539, 500, 884, 500),
        (654, 710, 998, 710),
        (414, 604, 836, 600),
        (230, 731, 1139, 729),
        None,
        (241, 730, 1045, 740),
    ],
    3.1,
)
two(
    "posts2",
    arch("inner", "niches", "post"),
    [
        (501, 800, 649, 796),
        (641, 500, 781, 500),
        (751, 709, 892, 710),
        (537, 602, 713, 601),
        (511, 731, 883, 733),
        (296, 1110, 730, 1110),
        (496, 731, 830, 734),
    ],
    2.8,
)
two(
    "heads",
    lambda p, s: [
        p.axis + s * p.r + (p.jeromeX if s < 0 else p.augX),
        p.head + (p.jeromeY if s < 0 else 0),
        p.d + p.offsetH,
    ],
    [
        (447, 644, 680, 646),
        (598, 356, 830, 352),
        (708, 562, 941, 562),
        (483, 423, 761, 423),
        (383, 316, 980, 340),
        (156, 645, 829, 672),
        (404, 379, 902, 415),
    ],
    5.4,
)
two(
    "foot",
    lambda p, s: [p.axis + s * (p.r + 0.018), p.foot + p.footY, p.d + 0.035],
    [
        (444, 781, 681, 778),
        (592, 483, 830, 483),
        (701, 693, 939, 692),
        (474, 583, 759, 584),
        (353, 681, 976, 684),
        (127, 1060, 836, 1056),
        (368, 691, 901, 701),
    ],
    4.4,
)


def mid(y, off="inset", x=0.0):
    return lambda p: [p.axis + x, getattr(p, y), p.d + (getattr(p, off) if isinstance(off, str) else off)]


one("summit", mid("summit"), [(552, 409), (711, 120), (820, 330), (616, 145), None, (470, -13)], 3.5)
one(
    "frame",
    mid("frame"),
    [(557, 559), (712, 274), (822, 480), (618, 325), (673, 120), (480, 418), (648, 243)],
    2.9,
)
one(
    "frameBase",
    mid("frameBase"),
    [(565, 780), (712, 483), (824, 695), (627, 582), (676, 683), (496, 1060), (655, 700)],
    3.1,
)
one(
    "face",
    mid("face", "offsetH", -0.04),
    [(553, 602), (713, 314), (823, 522), (616, 376), (660, 229), (467, 545), (641, 335)],
    3.5,
)
one(
    "heart",
    mid("heart", "offsetH", -0.214),
    [(534, 609), (691, 322), (799, 528), (594, 381), (610, 249), (410, 569), (600, 348)],
    3.6,
)
one(
    "plinth",
    mid("plinth", "offsetH", -0.041),
    [(561, 716), (713, 422), (825, 630), (623, 502), (657, 523), (467, 878), (642, 556)],
    4.1,
)
two(
    "frieze",
    lambda p, s: [p.axis + s * p.frR, p.frieze, p.frD],
    [
        (367, 865, 783, 852),
        (515, 561, 916, 558),
        (626, 770, 1036, 770),
        (373, 679, 879, 671),
        None,
        None,
        (153, 877, 1135, 873),
    ],
    2.8,
)
two(
    "frBase",
    lambda p, s: [p.axis + s * (p.frR + 0.061), p.frBase, p.frD + 0.055],
    [
        (359, 888, 793, 875),
        (508, 584, 920, 582),
        (618, 796, 1046, 795),
        (367, 711, 885, 702),
        None,
        None,
        (139, 942, 1173, 927),
    ],
    3.2,
)
two(
    "table",
    lambda p, s: [p.axis + s * p.edge, p.table, p.front],
    [(474, 919, 780, 906), (584, 606, 866, 604), (700, 815, 986, 815), (472, 742, 844, 730)],
    3.1,
)
two(
    "floor",
    lambda p, s: [p.axis + s * p.edge, p.pavement, p.front],
    [(480, 1060, 780, 1031), None, None, (475, 912, 845, 896)],
    3.7,
)
two(
    "step",
    lambda p, s: [p.axis + p.stepMid + s * p.stepR, p.pavement, p.stepD],
    [(459, 1087, 878, 1054), None, None, (424, 941, 943, 923)],
    3.6,
)

floor = [
    (-1.5, -0.5, 235, 1231),
    (-1.5, 0.5, 257, 1408),
    (-0.5, -0.5, 625, 1196),
    (-0.5, 0.5, 812, 1335),
    (-1, -1, 404, 1171),
    (0, -1, 716, 1139),
    (-1, 0, 480, 1276),
]


def tile(p, x, z):
    return [
        p.axis + p.tileMid + x * p.tileX - z * p.tileZ * p.slope,
        0,
        p.tileRow + x * p.tileX * p.slope + z * p.tileZ,
    ]


for j, (u, d, x, y) in enumerate(floor):
    one("tile" + str(j), lambda p, u=u, d=d: tile(p, u, d), [(x, y)], 2.86)
from types import SimpleNamespace


def unpack(v):
    return SimpleNamespace(**dict(zip(params, v))), v[len(params) :].reshape(-1, 10)


def evalarch(v, show=False):
    p, c = unpack(v)
    out = list((v[: len(params)] - reference[:, 0]) / reference[:, 1])
    out.extend(
        [
            (p.frD - p.d - 0.22) / 0.125,
            (p.inset - 0.04) / 0.065,
            (p.niches - p.frieze - 0.512) / 0.089,
            (p.table - p.frBase + 0.155) / 0.076,
        ]
    )
    out.extend([(p.tileX - p.tileZ) / 0.034])
    out.extend(
        [
            (p.sill - p.ledgeY - 1.19) / 0.27,
            (p.summit - p.small - 0.78) / 0.147,
            (p.frame - p.clover - 0.02) / 0.128,
        ]
    )
    XYZ = np.array([f(p) for n, f, d, s in sites])
    for i in range(len(c)):
        eye = c[i].copy()
        err = (eye - initial[i]) / np.array(
            [
                2.2,
                0.168,
                1.76,
                0.231,
                0.134,
                0.048,
                initial[i][6] * (0.055 if i not in [D, G] else 0.104),
                9,
                9,
                0.048,
            ]
        )
        out.extend(err)
        eye[3] += np.pi
        if i in [C, F]:
            out.extend((c[i, :3] - c[i - 1, :3]) / [0.138, 0.041, 0.131])
        if i == E:
            out.extend((c[i, :3] - c[A, :3]) / [0.932, 0.125, 1.295])
        if i < len(strips):
            W = []
            T = []
            for j, row in enumerate(strips[i]):
                for a, t in enumerate(row):
                    for k in range(2):
                        W.append([(a - 1.5) * p.span + (k - 0.5) * p.clear, p.sill + j * p.pitch, -p.back])
                        T.append(t[2 * k : 2 * k + 2])
            g = render(np.array(W), eye) - T
            out.extend((g / [1.72, 1.76, 1.82, 2.33][i]).ravel())
        xy = render(XYZ, eye)
        rows = []
        for j, (n, f, d, s) in enumerate(sites):
            if i >= len(d) or not d[i]:
                continue
            e = xy[j] - d[i]
            out.extend(e / s)
            rows.append([n, *e])
        if show:
            print(
                i,
                np.round(eye, 4),
                "rms",
                round(rms(np.array([x[1:] for x in rows])), 2),
                "glass",
                round(rms(g), 3) if i < len(strips) else None,
            )
            print("  ".join("%s %.1f,%.1f" % tuple(k) for k in rows if max(abs(k[1]), abs(k[2])) > 4.1))
    return np.array(out)


def step(n=7):
    x = np.r_[reference[:, 0], initial[:4].ravel()]
    w = least_squares(evalarch, x, x_scale="jac", loss="soft_l1", f_scale=2.5, max_nfev=260)
    if n == 4:
        return w.x
    return least_squares(
        evalarch,
        np.r_[w.x, initial[4:n].ravel()],
        x_scale="jac",
        loss="soft_l1",
        f_scale=1.63,
        max_nfev=220,
    ).x


if __name__ == "__main__":
    v = step(7)
    evalarch(v, True)
    u, c = unpack(v)
    for k, val in vars(u).items():
        print(k, round(val, 4))
    np.save("arch.npy", v)
