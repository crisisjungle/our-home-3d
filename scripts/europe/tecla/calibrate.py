"""Register the Santa Tecla reredos to two December 2007 views and the
Veneranda Fabbrica catalogue photograph.

The ground plan is Vallardi, plate on PDF page 58, rendered at 300 dpi.
Column spacing, aperture and pedestal depths are constraints with uncertainty.
Coordinates in the first two images are at half resolution, the third at
341 x 512. The 2048 x 1360 EXIF fields of the two Canon EOS Digital Rebel
photos precede cropping. Use focal lengths as weak priors only.

The sensor aspect, skew, first-order distortion and projective offsets are
effective terms for deskew and publication cropping. They are not a camera
calibration for new images. The three residuals are in-sample reprojection.
"""

import argparse
import json
from math import cos, sin
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

# u (+ south / right of nave observer), y (+ upwards), depth d (+ west)
# photo coordinates are half resolution except the official low-resolution reference
# 3388 2048 uncropped x 1360 → 1926 x1360 24mm ISO Digital Rebel
# 3389 2048 uncropped x 1360 → 1650 x1293 18mm ISO Digital Rebel
# GAC 341x512 may have rectification

# Poses horizontal-right, height, stand-off, yaw, pitch, sensor roll, focal, cx, cy, k1
cams0 = [
    [-0.78, 1.60, 10.4, 0.014, 0.269, -0.013, 1083, 488, 340, -0.07],
    [-0.38, 1.60, 8.2, 0.025, 0.336, -0.023, 812, 421, 330, -0.078],
    [0.15, 1.6, 13.0, -0.01, 0.257, 0.0, 650, 170, 256, -0.009],
]
params = {
    # 1305 wall, 1319 column centroid, near y=1843,1859,1916,1931; 155.5 px/bay
    # ground plan measurement tolerances ~2 px
    "outside": (2.7, 0.086),
    "inside": (1.735, 0.077),
    "dc": (0.854, 0.111),
    "sill": (2.9, 0.61),
    "foot": (0.185, 0.13),
    "ss": (3.2, 0.4),
    "cap": (0.458, 0.11),
    "cx": (1.12, 0.1),
    "da": (1.057, 0.137),
    "dy": (2.25, 0.22),
    "dt": (4.152, 0.26),
    "ax": (2.167, 0.12),
    "ad": (0.578, 0.156),
    "ah": (1.94, 0.167),
    "dot": (2.13, 0.16),
    "oy": (2.65, 0.224),
    "od": (0.268, 0.18),
    "outer": (3.109, 0.136),
    "trim": (1.135, 0.166),
    "ped": (4.79, 0.35),
    "rise": (5.134, 0.35),
    "pedSide": (2.698, 0.15),
    "edge": (0.575, 0.14),
    "gate": (3.327, 0.24),
    "pitch": (1.21, 0.12),
    "rail": (2.03, 0.206),
    "corbel": (1.198, 0.19),
    "slab": (2.065, 0.21),
    "lt": (1.195, 0.157),
    "mark": (1.73, 0.18),
    "mt": (1.102, 0.097),
}
keys = list(params)


def proj(c, u, y, d):
    x, h, D, j, a, r, f, X, Y, k, aspect, skew, g, w = c
    dx, dy, dz = u - x, y - h, D - d
    right = cos(j) * dx - sin(j) * dz
    fore = sin(j) * dx + cos(j) * dz
    up = dy * cos(a) - fore * sin(a)
    dep = fore * cos(a) + dy * sin(a)
    W = (right * cos(r) + up * sin(r)) / dep
    H = (right * sin(r) - up * cos(r)) / dep
    l = f * (1.0 + k * (W * W + H * H)) / (1 + g * W + w * H)
    return X + W * l, Y + (H * aspect + skew * W) * l


def obs(p):
    q = []
    # record triples of equal features on two photographs and official comparison
    h = p["sill"]
    co = h + p["foot"]
    st = co + p["ss"]
    top = st + p["cap"]
    for m, t, bot, head, leaf in [
        (
            "outside",
            -1,
            [(262, 502), (142, 505), (17, 244)],
            [(292, 183), (167, 213), (25, 88)],
            [(296, 137), (171, 173), (24, 65)],
        ),
        (
            "inside",
            -1,
            [(372, 503), (257, 504), (74, 244)],
            [(389, 181), (270, 212), (76, 88)],
            [(391, 136), (271, 173), (76, 65)],
        ),
        (
            "inside",
            1,
            [(735, 503), (625, 497), (250, 244)],
            [(730, 180), (604, 215), (244, 88)],
            [(729, 131), (602, 176), (244, 65)],
        ),
        (
            "outside",
            1,
            [(848, 504), (733, 492), (310, 244)],
            [(835, 179), (696, 217), (302, 88)],
            [(834, 131), (693, 178), (302, 65)],
        ),
    ]:
        for y, z, s in [(co, bot, 1.9), (st, head, 2.4), (top, leaf, 2.9)]:
            q.append([m, (p[m] * t, y, p["dc"]), s, z])
    for i, t in enumerate([-1, 1]):

        def pair(name, x, y, d, s, *pairs, sign=t, idx=i):
            q.append([name, (x * sign, y, d), s, [z[idx] if z is not None else None for z in pairs]])

        pair(
            "sill",
            p["outer"],
            h,
            p["trim"],
            2.6,
            [(213, 518), (890, 524)],
            [(93, 523), (779, 506)],
            None,
        )
        pair(
            "dot",
            p["dot"],
            p["oy"] + h,
            p["od"],
            2.3,
            [(355, 241), (781, 242)],
            [(227, 269), (640, 272)],
            [(55, 124), (278, 124)],
        )
        pair(
            "saint feet",
            p["ax"],
            h + 0.26,
            p["ad"],
            3.4,
            [(311, 492), (792, 494)],
            [(195, 495), (682, 486)],
            [(46, 241), (281, 241)],
        )
        pair(
            "saint head",
            p["ax"],
            h + 0.26 + p["ah"],
            p["ad"],
            4.0,
            [(327, 292), (788, 289)],
            [(209, 308), (662, 309)],
            [(49, 143), (275, 143)],
        )
        pair(
            "bracket",
            p["cx"],
            h,
            p["da"],
            2.25,
            [(425, 518), (667, 521)],
            [(321, 517), (573, 511)],
            [(102, 252), (224, 252)],
        )
        pair(
            "bracket neck",
            p["cx"],
            h + p["dy"],
            p["da"],
            2.65,
            [(431, 278), (667, 279)],
            [(322, 294), (556, 292)],
            [(104, 133), (223, 133)],
        )
        pair(
            "bracket abacus",
            p["cx"],
            h + p["dt"],
            p["corbel"],
            3.7,
            [(433, 104), (664, 102)],
            [(321, 143), (556, 145)],
            [(102, 38), (226, 38)],
        )
        pair(
            "coping outer",
            p["outer"],
            h + p["ped"],
            p["trim"],
            3.3,
            [(239, 40), (881, 34)],
            [(121, 85), (735, 99)],
            None,
        )
        pair(
            "side pedestal",
            p["pedSide"],
            h + p["rise"],
            p["edge"],
            3.2,
            None,
            [(183, 39), (670, 51)],
            None,
        )
        pair(
            "gate cap",
            p["pitch"] * 0.5,
            p["rail"],
            p["gate"],
            3.2,
            [(369, 611), (554, 619)],
            [(363, 608), (585, 606)],
            [(97, 301), (211, 301)],
        )
    q.extend(
        [
            ["marble plaque", (0, p["mark"], p["mt"]), 4, [(543, 616), (448, 605), None]],
            [
                "gate outer",
                (p["pitch"] * 1.5, p["rail"], p["gate"]),
                4,
                [(733, 620), (781, 595), (323, 301)],
            ],
            [
                "gate outer",
                (-p["pitch"] * 1.5, p["rail"], p["gate"]),
                4,
                [(199, 609), (145, 627), None],
            ],
            ["lion base", (0, h + 0.104, p["lt"]), 3.4, [(551, 511), (448, 510), (165, 247)]],
            ["gate foot", (0, 0.151, p["gate"]), 3.1, [None, None, (166, 454)]],
            ["inner tread", (0, 0.426, p["slab"]), 3.4, [None, None, (167, 382)]],
            ["lower table", (0, 0.53, p["slab"]), 4.2, [None, None, (166, 374)]],
        ]
    )
    return q


def unpack(x):
    return x[:42].reshape(3, 14), dict(zip(keys, x[42:]))


def errors(v, printout=False):
    cams, p = unpack(v)
    r = []
    for j, c in enumerate(cams):
        x, h, D, a, t, b, f, cx, cy, k, aspect, skew, g, w = c
        r.extend(
            [
                x / 1.77,
                (h - 1.60) / 0.158,
                (D - cams0[j][2]) / 5,
                a / 0.236,
                t / 0.707,
                b / 0.089,
                (f - cams0[j][6]) / [39, 41, 380][j],
                (cx - cams0[j][7]) / [21, 69, 11][j],
                (cy - cams0[j][8]) / [4, 16, 24][j],
                (k - cams0[j][9]) / [0.09, 0.13, 0.166][j],
            ]
        )
        r.extend([(aspect - 1) / 0.065, skew / 0.019, g / 0.078, w / 0.056])
    for (val, s), key in zip(params.values(), params):
        r.append((p[key] - val) / s)
    r = [v * 1.2 for v in r]
    E = [[], [], []]
    for key, obj, sd, points in obs(p):
        if printout:
            print(f"{key:15}", end="")
        for j, xy in enumerate(points):
            if xy is None:
                if printout:
                    print(" " * 20, end="")
                continue
            err = np.array(proj(cams[j], *obj)) - xy
            E[j].append(err)
            r.extend(err / sd * (1 if j < 2 else 1.62))
            if printout:
                print(f" {err[0]:5.1f} {err[1]:5.1f}        ", end="")
        if printout:
            print()
    if printout:
        print(
            "rms",
            [(len(e), round(float(np.mean(np.sum(np.array(e) ** 2, axis=1)) ** 0.5), 3)) for e in E],
        )
    return r


def run():
    ini = np.r_[np.array([l + [1, 0, 0, 0] for l in cams0]).ravel(), [a for a, b in params.values()]]
    fit = least_squares(errors, ini, x_scale="jac", loss="soft_l1", f_scale=2.5, ftol=1e-9)
    C, p = unpack(fit.x)
    print(np.round(C, 4))
    print({k: round(float(v), 4) for k, v in p.items()})
    errors(fit.x, True)
    return C, p


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "output", type=Path, nargs="?", default=Path(__file__).with_name("alignment.json")
    )
    args = parser.parse_args()
    C, p = run()
    data = {"cams": np.round(C, 8).tolist(), "measures": {k: round(float(v), 6) for k, v in p.items()}}
    args.output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
