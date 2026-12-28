"""Measurements of Cristo alla colonna.
Left to right, Provence de Sienne 405 x 1024 and the two full figures in
the Veneranda Fabbrica restoration triptych at 2343 x 1159, left and right,
cut at x=0..775,1566..2342. Base and column coordinates at half-scale,
body landmarks and halo at native scale. Width and depth constrained by
the catalogue. The epipolar term ties the two frontal views together.
"""

import numpy as np
from pairs import project
from scipy.optimize import least_squares


def cam(i, v):
    a, D, h, u, y, roll, F = v
    x, z = np.sin(a) * D, np.cos(a) * D
    return np.r_[
        x,
        h,
        z,
        a + np.pi + u,
        np.arctan2(y - h, D),
        roll,
        F,
        101.5 if i == 0 else 194.5,
        256 if i == 0 else 290,
    ]


A = (-0.375, 0.305)
B = (0.375, 0.305)
C = (0.375, -0.305)
D = (-0.375, -0.305)
bases = [
    {A: [0, 509, 1, 489], B: [199, 510, 201, 490], C: [0, 0, 181, 466], D: [0, 0, 24, 462]},
    {A: [84, 530, 82, 511], B: [249, 549, 248, 530], C: [324, 523, 322, 508]},
    {C: [66, 534, 68, 518], D: [180, 563, 180, 542], A: [295, 541, 295, 525]},
]
columns = [
    [[99.3, 0], [99.3, 55], [98, 451]],
    [[218.8, 40], [219, 221], [220, 339], [219, 362]],
    [[141.2, 42], [141, 161], [140.8, 338], [141, 364]],
]
features = {
    "nose": [(135, 151), (249, 233)],
    "eyea": [(117, 129), (226, 212)],
    "eyeb": [(157, 134), (272, 213)],
    "mouth": [(134, 171), (245, 249)],
    "skull": [(127, 57), (253, 139)],
    "beard": [(126, 214), (236, 295)],
    "ear": [(77, 140), (211, 225)],
    "curl": [(216, 267), (336, 341)],
    "navel": [(180, 439), (319, 509)],
    "knot": [(237, 474), (376, 544)],
    "knotEnd": [(257, 574), (382, 641)],
    "sashEnd": [(219, 689), (362, 758)],
    "heela": [(149, 958), (324, 1018), (438, 1041)],
    "toea": [(16, 972), (181, 1014), (567, 1047)],
    "toeb": [(364, 950), (539, 1031)],
    "elbow": [(352, 348), (529, 421)],
    "bend": [(199, 579), (319, 646)],
    "footing": [(125, 894), (345, 957)],
    "leaf": [(78, 548), (254, 597)],
}
centres = {
    "halo": [(106, 64), (278, 144), (483, 186)],
    "knee1": [(62, 721), (216, 780), (547, 819)],
    "ankle1": [(112, 906), (285, 959), (471, 998)],
    "knee2": [(278, 740), (431, 807)],
    "ankle2": [(315, 857), (516, 921)],
    "haloTop": [(93, 10), (256, 101), (498, 145)],
    "beard": [(146, 211), (269, 286), (553, 340)],
    "hairTop": [(129, 56), (255, 139), (533, 195)],
    "shoulderLeft": [(253, 222), (407, 312)],
    "shoulderRight": [(54, 279), (228, 354), (493, 399)],
    "clavicle": [(139, 251), (264, 344)],
    "nippleA": [(110, 342), (266, 413)],
    "nippleB": [(228, 313), (351, 395)],
    "chest": [(161, 347), (304, 415)],
    "hip": [(192, 492), (335, 552)],
    "hand": [(299, 402), (486, 478), (367, 522)],
    "heelB": [(316, 882), (525, 941)],
    "hipR": [(72, 611), (243, 657), (525, 730)],
    "hipL": [(261, 589), (412, 646)],
}


def state(v):
    return v[:10], [cam(i, q) for i, q in enumerate(v[10:].reshape(-1, 7))]


def cost(v, show=False):
    (h, x, z, base, lo, r, dx, dz, width, depth), cameras = state(v)
    residual = []
    for i, c in enumerate(cameras):
        pts = []
        xy = []
        for (X, Z), (a, b, u, j) in bases[i].items():
            if a != 0 or b != 0:
                pts.append([X, 0, Z])
                xy.append([a, b])
            pts.append([X, h, Z])
            xy.append([u, j])
        pp = project(np.array(pts), c)
        residual.extend(((pp - xy) * 0.69).ravel())
        marks = columns[i]
        p = np.array(
            [
                [x, 1.95, z],
                [x, 1.737 if i == 0 else (1.209 if i == 1 else 1.469), z],
                [x, base, z],
                [x, base - 0.075, z],
            ]
        )
        xy = project(p, c)
        residual.extend(((xy[:2] - marks[:2]) * [2, 0.4]).ravel())
        if i:
            residual.extend(((xy[2:] - marks[2:]) * [1.6, 0.6]).ravel())
        R = c[6] * r / np.linalg.norm(p[0] - c[:3])
        residual.append((R - [20, 19.3, 20.5][i]) * 1.7)
        turn = v[10 + 7 * i]
        residual.extend(
            [
                22 * v[13 + 7 * i],
                35 * v[15 + 7 * i],
                (v[12 + 7 * i] - 1.14) * 1.2,
                (v[11 + 7 * i] - 6) * 0.27,
            ]
        )
        corners = np.array(
            [
                [x + dx + u * width, lo, z + dz + d * depth]
                for u, d in [(-1, 1), (1, 1), (1, -1), (-1, -1)]
            ]
        )
        cornersTop = corners + np.array([0, base - 0.19 - lo, 0])
        bot = (
            [[62, 449], [131, 449], None, None]
            if i == 0
            else [[172, 479], [232, 484], None, None]
            if i == 1
            else [None, None, [114, 508], [155, 514]]
        )
        cp = project(corners, c)
        top = project(cornersTop, c)
        for q, o in zip(cp, bot):
            if o is not None:
                residual.extend(q - o)
        if show:
            print(
                i,
                "cam",
                c,
                "\nbase",
                pp,
                "\ncolumn",
                xy,
                "r",
                R,
                "rot",
                np.rad2deg(turn),
                "\nfoot",
                cp,
                "\ntop",
                top,
            )
    residual.extend(
        [
            (h - 0.07) * 110,
            x * 44,
            (z + 0.16) * 25,
            (base - 0.747) * 39,
            (lo - 0.139) * 21,
            (dx * 27),
            (dz * 43),
            (width - 0.135) * 65,
            (depth - 0.127) * 45,
        ]
    )
    residual.extend((v[25:31] - v[18:24]) * [1.4, 8, 0.5, 1, 0.5, 0.006])
    residual.extend([(v[26] - 1.12) * 11, (v[15]) * 0.5, (depth - 0.116) * 79])

    # Collinearity and vertical offsets from the two frontal photographs
    xyzs = list(features.values())
    q0 = np.array([q[0] for q in xyzs]) * 0.5
    q1 = np.array([q[1] for q in xyzs]) * 0.5
    from pairs import axes

    def rays(c, q):
        f, r, u = axes(c[3:6])
        return f + (q[:, 0:1] - c[7]) / c[6] * r - (q[:, 1:2] - c[8]) / c[6] * u

    n = np.cross(rays(cameras[0], q0), rays(cameras[1], q1))
    epip = (n @ (cameras[1][:3] - cameras[0][:3])) / np.linalg.norm(n, axis=1)
    residual.extend(epip * 148)
    if show:
        print("epip", epip)
    return residual


def start():
    v = np.r_[
        0.068,
        0,
        -0.16,
        0.747,
        0.149,
        0.081,
        0.004,
        0.008,
        0.136,
        0.127,
        0.04,
        6,
        1.28,
        0,
        0.96,
        0,
        1500,
        0.53,
        6,
        1.18,
        0,
        0.96,
        0,
        1470,
        -2.35,
        6,
        1.18,
        0,
        0.96,
        0,
        1470,
    ]
    sol = least_squares(cost, v, x_scale="jac", loss="soft_l1", f_scale=2, max_nfev=2400)
    return sol.x


V = start()
S, T = state(V)


def tri(a, b, c=None):
    def error(p):
        return np.concatenate(
            [
                project(np.array([p]), cam)[0] - np.array(q) * 0.5
                for q, cam in zip([a, b, c], T)
                if q is not None
            ]
        )

    sol = least_squares(error, np.array([0, 1, 0.1]), loss="soft_l1", f_scale=3.0)
    return sol.x, sol.fun


if __name__ == "__main__":
    print("params", V)
    cost(V, True)
    for tag, pts in list(features.items()) + list(centres.items()):
        p, e = tri(*pts)
        print(tag, p, "err", np.round(e, 1))

pts = [
    [[39, 71], [53, 36], [84, 15], [115, 10], [150, 23], [174, 51], [172, 79], [44, 103]],
    [[210, 132], [245, 102], [291, 101], [320, 116], [343, 152], [339, 178], [324, 198], [211, 151]],
    [
        [419, 215],
        [431, 183],
        [475, 152],
        [512, 140],
        [542, 146],
        [548, 169],
        [528, 203],
        [490, 228],
        [450, 236],
    ],
]


def error(p):
    x, y, z, r, ang, e = p
    right = np.array([np.cos(ang), 0, -np.sin(ang)])
    up = np.array([-np.sin(ang) * np.sin(e), np.cos(e), -np.cos(ang) * np.sin(e)])
    a = np.arange(800) * np.pi / 400
    peri = np.array([x, y, z]) + r * (np.cos(a[:, None]) * right + np.sin(a[:, None]) * up)
    out = []
    for c, q in zip(T, pts):
        px = project(peri, c) * 2
        out.extend(np.sqrt(np.sum((np.asarray(q)[:, None] - px[None]) ** 2, axis=2)).min(1))
    return out


if __name__ == "__main__":
    for s in [-0.6, 0.6]:
        sol = least_squares(
            error,
            [-0.176, 1.787, 0.183, 0.137, 0.27, s],
            x_scale="jac",
            loss="soft_l1",
            f_scale=3,
            max_nfev=200,
        )
        print(sol.x, np.mean(abs(sol.fun)), sol.fun.round(1))
