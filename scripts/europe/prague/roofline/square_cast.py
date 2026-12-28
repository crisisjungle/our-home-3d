"""Fit shoe positions to the IPR pedestrian surfaces. Readings are original
image pixels. The stature, heading, clothes and gait are stand-ins. Some
ankles are cropped or hidden. In the arcades the measured column and door
clearances take precedence over a single ray near the ground horizon.
"""

import json
import sys

import numpy as np
from crossing import P, Pose, floor


def plan(u, d):
    return np.array([-487.83, -118.96]) + np.array([u, d]) @ np.array(
        [[-0.988179, -0.1533], [-0.1533, 0.988179]]
    )


s0 = np.array([-494.5, -134.68])
l = np.array([-0.482, 0.876])
l /= np.linalg.norm(l)
r = l[::-1] * [1, -1]


def loc(d, v):
    return s0 + l * d + r * v


abbr = {
    "e2": [
        # Column, foot line and crown of each person. Some feet are occluded.
        ("W1", 507, 2282, 1947),
        ("W2", 650, 2295, 1988),
        ("W3", 790, 2311, 1956),
        ("Umbrella", 891, 2292, 1944),
        ("Pair1", 1203, 2337, 1965),
        ("Pair2", 1255, 2342, 1935),
        ("Near", 971, 2219, 1948),
        ("Photo", 1099, 2215, 1934),
        ("Girl", 1054, 2170, 1957),
        ("Next", 1009, 2168, 1960),
        ("White", 866, 2156, 1950),
        ("hood", 1282, 2108, 1950),
        ("bag", 1515, 2075, 1947),
        ("tan", 1682, 2148, 1974),
        ("pole", 1784, 2157, 1968),
        ("far1", 1979, 2100, 1934),
        ("far2", 2016, 2112, 1933),
        ("far3", 2109, 2116, 1946),
        ("far4", 2160, 2096, 1935),
        ("cap", 2649, 2163, 1929),
        ("Grey", 2739, 2192, 1934),
        ("Under", 2807, 2161, 1930),
        ("Orange", 3354, 2202, 1906),
        ("Black", 3514, 2208, 1925),
    ],
    "u0": [
        ("Cafe", 119, 1457, 1273),
        ("Pack", 232, 1447, 1248),
        ("Dark", 327, 1419, 1271),
        ("White", 383, 1458, 1285),
        ("Tan", 435, 1456, 1284),
        ("Flyer", 490, 1449, 1271),
        ("Pal", 519, 1399, 1301),
        ("Under1", 963, 1376, 1296),
        ("Under2", 1044, 1374, 1247),
        ("Under3", 1080, 1382, 1252),
        ("Far", 1794, 1381, 1269),
        ("Far2", 1836, 1387, 1277),
    ],
}


def seedData(day):
    if day == "e2":
        return [
            loc(-0.542, 0.786),
            loc(0.189, 0.786),
            loc(0.843, -1.424),
            loc(1.374, -0.217),
            loc(2.815, -1.57),
            loc(2.968, -2.313),
            [-491.48, -130.52],
            [-491.53, -129.65],
            [-486.47, -126.37],
            [-485.25, -125.92],
            [-481.43, -124.81],
            [-474.155, -114.26],
            [-480.45, -116.06],
            [-484.31, -117.225],
            [-488.46, -119.904],
            plan(0.864, 1.468),
            plan(1.627, 1.262),
            plan(2.231, 1.907),
            plan(2.13, 2.677),
            plan(9.322, 1.245),
            plan(10.76, 0.273),
            plan(10.16, 2.06),
            plan(15.473, 0.59),
            plan(16.433, 0.572),
        ]
    return [
        loc(-1.094, -1.602),
        loc(0.642, -0.277),
        [-492.06, -128.273],
        loc(1.729, -1.101),
        loc(1.782, -1.88),
        loc(2.627, -1.614),
        [-494.54, -128.27],
        plan(8.0, 3.6),
        plan(9.417, 3.903),
        plan(10.36, 3.91),
        plan(21.328, 2.48),
        plan(21.963, 1.993),
    ]


# Scan, yaw, jacket, target stature. Day-specific people are stand-ins.
# Their identities are not recovered from the photographs.
clothes = {
    "e2": [
        (61, -1, "111318", 1.775),
        (23, -1, "502e28", 1.629),
        (11, 0, "89694e", 1.654),
        (55, -24, "152038", 1.761),
        (85, -35, "432623", 1.595),
        (0, -9, "676877", 1.801),
        (51, 45, "183562", 1.839),
        (41, -134, "384043", 1.845),
        (15, -131, "604d42", 1.766),
        (127, -133, "141a1c", 1.654),
        (95, 33, "151917", 1.758),
        (21, 152, "15151c", 1.749),
        (31, -146, "361d22", 1.809),
        (30, -147, "bda67d", 1.685),
        (188, 128, "22272b", 1.701),
        (199, -128, "13171e", 1.796),
        (11, -102, "443e47", 1.745),
        (136, 41, "8d1732", 1.69),
        (174, -131, "333a36", 1.722),
        (118, -152, "465060", 1.766),
        (55, 195, "404855", 1.791),
        (21, -61, "797376", 1.749),
        (41, -111, "ff460b", 1.865),
        (65, 85, "25272b", 1.812),
    ],
    "u0": [
        (123, -71, "783449", 1.638),
        (148, 141, "639beb", 1.87),
        (85, 107, "14181c", 1.771),
        (102, 146, "faf9ed", 1.592),
        (95, -63, "dac2af", 1.556),
        (137, 145, "983e26", 1.623),
        (168, 173, "796c57", 1.621),
        (175, 89, "bc2625", 1.349),
        (0, 55, "2f2d2c", 1.861),
        (51, -176, "242221", 1.852),
        (15, 86, "c7322b", 1.737),
        (21, -105, "201e1f", 1.66),
    ],
}
stature = {
    0: 1.87,
    11: 1.65,
    23: 1.67,
    30: 1.67,
    41: 1.69,
    51: 1.85,
    61: 1.79,
    75: 1.71,
    85: 1.74,
    95: 1.65,
    31: 1.65,
    83: 1.75,
    65: 1.74,
    15: 1.65,
    55: 1.81,
    21: 1.69,
    102: 1.71,
    112: 1.67,
    115: 1.67,
    118: 1.67,
    123: 1.64,
    127: 1.62,
    136: 1.63,
    137: 1.65,
    148: 1.87,
    167: 1.74,
    168: 1.79,
    174: 1.69,
    175: 1.72,
    178: 1.69,
    188: 1.69,
    199: 1.79,
}


def anchor(day, show=False):
    from scipy.optimize import least_squares
    from scipy.spatial.distance import pdist

    q = Pose(day)
    pts = np.array(seedData(day))
    obs = np.array([t[1:3] for t in abbr[day]])

    def score(a):
        y = floor().sample(a)
        return q.front(np.c_[a[:, 0], y, a[:, 1]]) - obs

    def cost(a):
        p = a.reshape((-1, 2))
        gain = np.ones((len(p), 2)) * [2.0, 9.0]
        if day == "e2":
            gain[4:6, 1] = 25
        return np.r_[
            ((p - pts) / 0.084).ravel(),
            (score(p) / gain).ravel(),
            np.minimum(0, pdist(p) - 0.67) / 0.008,
        ]

    r = least_squares(cost, pts.ravel(), max_nfev=26, ftol=1e-7)
    out = r.x.reshape((-1, 2))
    # Walking trajectories use their own arc length. Preserve the two
    # measured directions and leave the umbrella's pole inside the turn.
    if day == "e2":
        for i, s in enumerate([-0.493, 0.225, 0.873]):
            out[i] = loc(s, 0.786 if i < 2 else -1.424)
        out[3] = loc(1.408, -0.228)
    else:
        out[7] = plan(8.318, 3.166)
    res = score(out) * q.scale
    if show:
        for i, (row, p, error) in enumerate(zip(abbr[day], out, res)):
            print(row[0], p.round(2), error.round(2))
    print(
        day,
        "n",
        len(pts),
        "spacing",
        round(min(pdist(out)), 3),
        "rms",
        np.mean(np.sum(res**2, 1)) ** 0.5,
        "max",
        np.max(np.linalg.norm(res, axis=1)),
    )
    sheet = []
    for row, pos, dress in zip(abbr[day], out, clothes[day], strict=True):
        k, yaw, dye, h = dress
        sheet.append(
            [*row[1:], *np.round(pos, 5), k, yaw, dye, round(h / stature[k], 5)]
        )
    return sheet


if __name__ == "__main__":
    out = P.parents[2] / "web/europe/prague/roofline/square_cast.json"
    data = (
        json.dumps({key: anchor(key, "--show" in sys.argv) for key in abbr}, indent=1)
        + "\n"
    )
    if "--write" in sys.argv:
        out.write_text(data)
    else:
        assert data == out.read_text()
