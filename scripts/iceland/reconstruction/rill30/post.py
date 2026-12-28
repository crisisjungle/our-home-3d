"""Estimate roadside panel from the nine oblique ascent frames.

Do not use the shape of the former white safety board to constrain colour.
The relative width and the three printed bands are observed in ca_Tafel.
We leave two full views out and compare the model on those after solving.
"""

import numpy as np
from rays import G, camera, image, project
from scipy.optimize import least_squares
from surface import ground
from volume import BOUNDS, STEP

SHOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
HOLD = [2, 7]
# Bright supports picked on the 4K frames. Left/right post centres at
# the ground and outermost corners of the printed face.
MARKS = {
    1: [
        [1209, 1378],
        [1225, 1376],
        [1208.5, 1354],
        [1226.5, 1352],
        [1209, 1367.5],
        [1226, 1366],
    ],
    5: [
        [1214.5, 1524],
        [1230.5, 1522],
        [1214, 1499],
        [1231.5, 1498],
        [1215, 1513],
        [1231, 1512],
    ],
    9: [
        [1206, 1680],
        [1221.5, 1677],
        [1205.5, 1654],
        [1223, 1652.5],
        [1206, 1668],
        [1222.5, 1667],
    ],
}


def label(k):
    m, im = image("C" + str(k))
    xyz = [-17.0, 420.0, float(G.height(-17, 420)) + 1.0]
    x, y = np.int32(project(m, np.array(xyz)) - [54, 34])
    b, g, r = im[y : y + 92, x : x + 92].astype("f").transpose(2, 0, 1)
    j, i = np.where((r - b > 52) & (g - b > 30))
    assert len(i) > 24
    return np.array([x + i.mean() + 0.5, y + j.mean() + 0.5])


def anchor(p, dz):
    samples = {k: label(k) for k in SHOTS}
    cams = {k: camera("C" + str(k))[0] for k in SHOTS}

    def level(e, n):
        x, y = (e - BOUNDS[0]) / STEP, (BOUNDS[1] - n) / STEP
        i, j = int(x), int(y)

        def line(j):
            return (1.0 - x + i) * dz[j, i] + (x - i) * dz[j, i + 1]

        return float(G.height(e, n)) + (1.0 - y + j) * line(j) + (y - j) * line(j + 1)

    def coords(v):
        e, n, z, w, h, r, a = v
        face = np.array([e, n, z + h])
        axis = np.array([np.cos(a), np.sin(a), 0])
        down = np.array([0.0, 0.0, 1.0])
        corners = np.array(
            [[e, n, z] + u * 0.44 * w * axis for u in (-1, 1)]
            + [face - 0.21 * r * down]
            + [
                face + u * 0.5 * w * axis - d * r * down
                for d in (0, 1)
                for u in (-1, 1)
            ]
        )
        return corners

    def cost(v):
        e, n, z, w, h, r, a = v
        q = coords(v)
        a1 = [(project(cams[k], q[2]) - samples[k]) for k in SHOTS if k not in HOLD]
        a2 = [
            (np.delete(project(cams[k], q), 2, axis=0) - m).ravel() * 0.6
            for k, m in MARKS.items()
        ]
        return np.hstack(
            a1
            + a2
            + [
                [
                    ((z - level(e, n)) - 0.075) / 0.14,
                    (w - 1.22) / 0.18,
                    (h - 1.64) / 0.21,
                    (w * 0.811 - r) / 0.04,
                    (a - 0.13) / 0.48,
                ]
            ]
        )

    res = least_squares(
        cost,
        [-17.73, 421.0, 19.0, 1.21, 1.58, 1.0, 0.23],
        loss="soft_l1",
        diff_step=0.000001,
    )
    values = res.x
    foot = level(*values[:2])
    q = coords(values)
    print("board", np.round(values, 4), "terrain", round(foot, 3))
    print(
        "header error (4K px)",
        [
            (k, round(float(np.linalg.norm(project(cams[k], q[2]) - samples[k])), 2))
            for k in SHOTS
        ],
    )
    print(
        "feet",
        np.round([project(cams[k], q[:2]) - np.array(MARKS[k][:2]) for k in MARKS], 1),
    )
    return values


if __name__ == "__main__":
    p, t, dz, _, _ = ground()
    anchor(p, dz)
