"""Measure the seven foreground cap plates and three red dormers in Mostecká.

All camera coordinates are on the original photographs. The 2017 cylindrical
view is from Uoaei1. The 2016 and 2019 plates are by A.Savin and Jakub Hałun.
The orthographic height field is IPR Praha 2023, sampled at 34 mm. See
CREDITS.txt for links. Fit shared centres with the gallery cameras held fixed.
"""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
from angles import CENTRE19, fit19, view_rays
from projection import SIZE, SOURCE, cylindrical, solve
from registration import TIES, axes, project
from scipy.optimize import least_squares
from verify import shifted20

q = solve(TIES, axes)[0]
p = shifted20()[0]
R19 = fit19()[0]


def v29(xyz):
    return cylindrical(q, np.atleast_2d(xyz), axes) * SOURCE / SIZE


def v20(xyz):
    return project(p, np.atleast_2d(xyz), [960, 600]) * 4839 / 1920


def v19(xyz):
    return project(R19, np.atleast_2d(xyz), CENTRE19)


# Preliminary x, z and cap height read on the 2023 overhead section,
# followed by back left, back right, near right and near left in L29.

caps = {
    "rear": [
        -393.34,
        -109.52,
        27.59,
        [[3171, 2736], [3239, 2735], [3253, 2748], [3183, 2749]],
    ],
    "bay": [
        -387.08,
        -108.89,
        28.53,
        [[3275, 2726], [3392, 2725], [3419, 2738], [3297, 2741]],
    ],
    "pair": [
        -385.99,
        -107.37,
        28.1,
        [[3126, 2794], [3250, 2791], [3265, 2806], [3137, 2807]],
    ],
    "tin": [
        -383.23,
        -107.85,
        27.8,
        [[3310, 2886], [3406, 2883], [3414, 2898], [3317, 2901]],
    ],
    "white": [
        -385.57,
        -112.29,
        26.59,
        [[3727, 2953], [3818, 2950], [3844, 2968], [3757, 2972]],
    ],
    "end": [
        -379.8,
        -107.59,
        27.74,
        [[3346, 2964], [3634, 2955], [3660, 2972], [3355, 2985]],
    ],
    "flue": [
        -379.21,
        -110.12,
        26.87,
        [[3836, 3082], [3931, 3077], [3954, 3091], [3852, 3099]],
    ],
}


def local(x, z, gamma):
    u = np.array([np.sin(gamma), 0, -np.cos(gamma)])
    d = np.array([np.cos(gamma), 0, np.sin(gamma)])
    return [x, 0, z], u, d


# Use the centres of the metal rims, avoiding any raised vents.
quad16 = [
    [[1184, 1804], [1212, 1802], [1217, 1806], [1189, 1809]],
    [[1220, 1796], [1272, 1792], [1282, 1798], [1233, 1802]],
    [[1143, 1831], [1201, 1828], [1208, 1833], [1150, 1837]],
    [[1225, 1864], [1266, 1860], [1271, 1865], [1229, 1870]],
    [[1421, 1876], [1458, 1873], [1471, 1880], [1434, 1884]],
    [[1225, 1891], [1359, 1883], [1369, 1890], [1230, 1899]],
    [[1445, 1928], [1490, 1924], [1507, 1929], [1451, 1934]],
]
quad19 = [
    [[1570, 1774], [1603, 1774], [1615, 1780], [1581, 1780]],
    [[1670, 1769], [1729, 1769], [1745, 1775], [1687, 1776]],
    [[1607, 1802], [1669, 1803], [1682, 1809], [1621, 1809]],
    [[1721, 1848], [1771, 1849], [1785, 1854], [1733, 1854]],
    [],
    [[1776, 1885], [np.nan, np.nan], [np.nan, np.nan], [1792, 1892]],
    [],
]


def corners(x, z, y, w, h, t):
    o, u, d = local(x, z, t)
    return np.array(
        [
            np.array(o) + [0, y, 0] + a * w * 0.5 * u + b * h * 0.5 * d
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ]
    )


def fitcap(i, key, show=False):
    x, z, y, Q = caps[key]
    if key == "flue":
        x, z, y = -379.46, -110.54, 26.836
    if key == "end":
        x, z, y = -379.79, -107.516, 27.773
    origin = np.array(
        [
            x,
            z,
            y,
            [0.68, 1.05, 1.096, 0.782, 0.804, 2.189, 0.883][i],
            0.753,
            0.159 if i < 5 else 0.087,
        ]
    )

    def err(v, full=False):
        seq = []
        for P, ref, s in [
            (v29, Q, 6.05),
            (v20, quad16[i], 3.49),
            (v19, quad19[i], 3.7),
        ]:
            if not len(ref):
                continue
            gap = P(corners(*v)) - ref
            gap = gap[np.isfinite(gap[:, 0])]
            if full:
                seq.append(np.sqrt(np.mean((gap**2).sum(1))).round(2))
            else:
                seq.extend((gap / s).ravel())
        if full:
            return np.array(seq)
        seq.extend((v - origin) / [0.081, 0.157, 0.081, 0.104, 0.096, 0.077])
        return np.array(seq)

    V = least_squares(err, origin, loss="soft_l1").x
    if show:
        print(key, V.round(3), err(V, True))
    return V


def groupcp(verb=False):
    return {name: fitcap(i, name, verb) for i, name in enumerate(caps)}


# Dormer axes from the three separate raised parts in height.npz. The
# front is on the street side of the roof. Widths are half-widths.
hood0 = np.array(
    [
        [-383.065, -103.985, 26.512, 0.711, 0.614, 0.16],
        [-385.356, -101.26, 24.573, 0.738, 0.582, 0.168],
        [-381.611, -100.181, 24.51, 0.733, 0.618, 0.182],
    ]
)
dormMarks = [
    [[1532, 1943], [1539, 1982], [1544, 2036], [1670, 1940], [1620, 1982]],
    [[1321, 2040], [1327, 2078], None, [1463, 2037], [1412, 2081]],
    [[1334, 2101], [1342, 2141], [1346, 2196], [1493, 2099], [1433, 2141]],
]


def hood(d, i):
    x, z, h, w, r, a = d
    o, U, N = local(x, z, a)
    peak = np.array(o) + [0, h, 0]
    drip = peak + w * N - [0, r, 0]
    sill = drip - 0.081 * N + 0.112 * U - [0, [0.803, 0.751, 0.827][i], 0]
    return np.array([peak, drip, sill])


def fitDormers():
    fits = []
    for i, (start, ref) in enumerate(zip(hood0, dormMarks)):
        target = np.array([[np.nan] * 2 if row is None else row for row in ref[:3]])

        def residual(v, reference=target, begin=start, index=i):
            err = v19(hood(v, index)) - reference
            return np.r_[
                err[np.isfinite(err)] / 3.0,
                (v - begin) / [0.097, 0.098, 0.084, 0.060, 0.059, 0.026],
            ]

        v = least_squares(residual, start, loss="soft_l1").x
        print(
            "dormer",
            i,
            v.round(4),
            "V0, L29",
            [np.round(f(hood(v, i))[0], 1) for f in [v19, v29]],
        )
        fits.append(v.round(5).tolist())
    # East-facing shutter opening on a wall with a sloping top. The 2009
    # wall changes direction by under 2 degrees at the lower left corner.
    x, z = -380.0, -103.55
    o, u, d = local(x, z, np.arctan2(0.45, 2.95))
    rays = view_rays(R19, [[1586, 2094], [1656, 2094], [1656, 2204], [1586, 2204]])
    pts = R19[:3] + rays * (((o - R19[:3]) @ d) / (rays @ d))[:, None]
    W = (pts - o) @ u
    edges = [
        W[[0, 3]].mean(),
        W[[1, 2]].mean(),
        pts[[2, 3], 1].mean(),
        pts[[0, 1], 1].mean(),
    ]
    print("Window", np.round(edges, 4))
    assert 1.0 < edges[1] - edges[0] < 1.1 and 1.6 < edges[3] - edges[2] < 1.71
    return fits, np.round(edges, 5).tolist()


def measure(folder):
    with np.load(folder / "height.npz") as data:
        Y = data["y"] * 0.001
        V = data["v"]
    group = groupcp(True)
    for name, value in group.items():
        x, z, y = value[:3]
        i = int((z + 153) / 0.034)
        j = int((x + 466) / 0.034)
        site = np.s_[i - 7 : i + 8, j - 7 : j + 8]
        delta = np.median(Y[site]) - y
        assert np.all(V[site])
        print("survey minus fit", name, round(delta, 3))
        assert abs(delta) < 0.381, name
    slopes, loft = fitDormers()
    return {
        "caps": {k: v.round(5).tolist() for k, v in group.items()},
        "dormers": slopes,
        "loft": loft,
    }


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    geometry = measure(args.folder)
    (args.out / "hearth.json").write_text(json.dumps(geometry, indent=1) + "\n")
    for name, source, digest, rect in [
        (
            "hearth",
            "l29",
            "023e6a57f3cd29d014857b03ae86f7f533efc0f9a2c3c6890efefb961b730d60",
            (2288, 2384, 1776, 896),
        ),
        (
            "loft",
            "v0",
            "70c93c51834b90f7316bdbe7b3fb8034bece83c3ec4897963ec99c19d1a06894",
            (1150, 1728, 770, 688),
        ),
    ]:
        path = args.folder / "tower" / (source + ".jpg")
        assert hashlib.sha256(path.read_bytes()).hexdigest() == digest
        subprocess.run(
            [
                "cwebp",
                "-quiet",
                "-q",
                "96",
                "-crop",
                *map(str, rect),
                str(path),
                "-o",
                str(args.out / (name + ".webp")),
            ],
            check=True,
        )


if __name__ == "__main__":
    run()
