"""Lower river steps at Park Cihelná, Praha 1. Local metres.

Prague 1 DSC_1976-scaled, 2560 x 1779 and TaK cihelna-07, 2400 x 1628.
Fit 16 nosings, common rise, two angular seat alignments, three widths.
The regular 350 mm going is inferred from the 1.751 m row spacing and
the five steps between rows. This is not an as-built survey.
"""

from registration import project
from scipy.optimize import least_squares
import numpy as np, json
from pathlib import Path


def seats():
    # IPR summer mesh: centroids of the six brown panels among grey stone.
    pairs = np.array(
        [
            [[-22.163, -268.385], [-20.513, -267.811], [-18.857, -267.234]],
            [[-23.674, -264.924], [-22.15, -264.074], [-20.589, -263.265]],
        ]
    )

    def loss(v):
        x, z, r, dr, a, b = v
        q = np.stack([np.cos([a, b]), np.sin([a, b])], -1)
        d = pairs - [x, z] - q[:, None] * (r + np.arange(3) * dr)[:, None]
        return np.r_[d.ravel(), (dr - 1.75) * 0.7, (a - 0.302) * 0.22, (b - 0.495) * 0.22]

    return least_squares(loss, [-39, -273.6, 17.0, 1.75, 0.306, 0.496]).x


datum = seats()
center = datum[:2].round(6)
outer = round(datum[2] + 2.5 * datum[3], 3)
c1976 = np.array([1280, 889.5])
c7 = np.array([1200, 814])
# Observed tops of visible nosings on the upstream cheek, from bottom
stem = np.array(
    [
        [87, 683],
        [143, 615],
        [196, 547],
        [242, 491],
        [285, 435],
        [323, 381],
        [360, 333],
        [394, 290],
        [425, 248],
        [455, 211],
        [482, 175],
        [509, 143],
        [534, 112],
        [556, 83],
        [580, 54],
        [601, 27],
    ]
) + [1748, 575]
# Downstream edge then upstream edge of each board face
# Pairs start at the downstream end of the front fascia. The lowest
# downstream corner in the January photo meets the gravel; no pixel edits.
side = np.array(
    [
        [1076.6, 1084.8],
        [1505.7, 1146.7],
        [1365.4, 903.3],
        [1756.1, 908.7],
        [1603.4, 761.3],
        [1937.3, 738.3],
        [826.1, 1020.3],
        [950.4, 1057.3],
        [1063.3, 898.8],
        [1214.1, 903.6],
        [1284.4, 786.9],
        [1440.9, 773.6],
    ]
)
shore = np.array(
    [
        [1591.8, 1005.5],
        [2045.8, 1060.9],
        [1719.5, 897.1],
        [2089.7, 908.7],
        [1825.3, 810.7],
        [2120.6, 803.0],
        [1270.8, 959.0],
        [1443.5, 987.4],
        [1404.6, 885.4],
        [1570.7, 892.5],
        [1525.5, 819.4],
        [1677.3, 814.3],
    ]
)
b2 = np.array(
    [
        [63, 360],
        [104, 339],
        [144, 319],
        [184, 297],
        [221, 277],
        [258, 258],
        [295, 240],
        [331, 220],
        [366, 201],
        [401, 183],
        [436, 164],
        [470, 146],
        [502, 129],
        [534, 112],
        [567, 95],
        [600, 79],
    ]
) * 572 / 885 + [1148, 727]


# Opposite cheek: leave twelve edges out of the fit.
def profile(dim):
    sy, h, t, u, a, b, w, v, j = dim

    def xyz(i, o):
        r = outer - i * 0.35
        return np.stack([center[0] + r * np.cos(o), sy + h * i, center[1] + r * np.sin(o)], -1)

    r = np.arange(16)
    o = np.tile([w, v, j], 2) * 0.5 / np.array([27.909, 26.159, 24.409] * 2)
    angles = np.repeat([a, b], 3)
    wood = xyz(np.tile(np.repeat([1, 6, 11], 2), 2), np.stack([angles + o, angles - o], -1).ravel())
    return xyz(r, t), wood, xyz(r, u)


def solve(verbose=False):
    initial = np.array([0.924, 0.159, 0.222, 0.606, 0.33337, 0.49201, 2.798, 2.53, 2.17])
    p = np.array(
        [
            -12.0,
            2.1,
            -271.0,
            -122.0,
            -0.8,
            -1,
            1780.0,
            -11.0,
            1.91,
            -273.8,
            -131.0,
            4,
            0.2,
            1630.0,
            *initial,
        ]
    )
    dev = np.array(
        [
            7,
            1,
            9,
            46,
            12,
            5,
            910,
            8,
            1,
            8,
            37,
            15,
            6,
            855,
            0.055,
            0.006,
            0.0062,
            0.0062,
            0.002,
            0.002,
            0.098,
            0.096,
            0.087,
        ]
    )

    def check(q):
        A, W, B = profile(q[14:])

        def first(pt):
            return project(q[:7], pt)[0] + c1976 - [512, 288]

        def second(pt):
            return project(q[7:14], pt)[0] + c7 - [512, 288]

        return [first(A) - stem, first(W) - side, second(W) - shore, second(B) - b2]

    def fun(q):
        d, c, b, e = check(q)
        return np.r_[
            d.ravel() / 1.9,
            c.ravel() / 3.1,
            b.ravel() / 2.64,
            e[[0, 5, 10, 15]].ravel() / 3.08,
            (q - p) / dev,
        ]

    z = least_squares(fun, p, loss="soft_l1", x_scale="jac", max_nfev=4000)
    if verbose:
        print("initial concentric fit", datum.round(6))
        for label, y in zip(
            ("DSC_1976, stair", "DSC_1976, wood", "TaK 07, wood", "TaK 07, held stair"), check(z.x)
        ):
            if label.endswith("held stair"):
                y = y[np.arange(len(y)) % 5 != 0]
            delta = np.linalg.norm(y, axis=1)
            print(label, len(delta), np.percentile(delta, [50, 90, 100]).round(3))
    return z.x


if __name__ == "__main__":
    import sys

    q = solve(True)
    angles = q[14:].round(7)
    views = {}
    for k, u, w, h in [("1976", q[:7], 2560, 1779), ("07", q[7:14], 2400, 1628)]:
        _, f, v = project(u, [0.0, 0.0, 0.0])
        views[k] = dict(
            eye=u[:3].round(6).tolist(),
            target=(u[:3] + 20 * f).round(6).tolist(),
            up=v.round(7).tolist(),
            fov=round(float(np.degrees(2 * np.arctan(0.5 * h / u[-1]))), 6),
            w=w,
            h=h,
        )
    result = dict(origin=center.tolist(), front=float(outer), profile=angles.tolist(), views=views)
    (Path(sys.argv[1]) / "riverSteps.json").write_text(json.dumps(result, separators=(",", ":")) + "\n")
