"""TaK Architects, Park Cihelná 12, 14 and 23.

Camera fit for the cycle path, benches and evening meadow. The first
two seating positions are independently constrained by DSC 5754. Root
positions and visible lamp heads are much less certain than the ends
of the nearer timber slats. Keep the residuals, including outliers.
"""

from registration import project
from scipy.optimize import least_squares
from scipy.ndimage import map_coordinates
from pathlib import Path
import numpy as np, json
import sys

path = Path(sys.argv[1])
field = json.loads((path / "parkField.json").read_text())
grid = np.cumsum(field["change"]).reshape(-1, field["cols"]) * 0.001


def base(x, z):
    return float(map_coordinates(grid, [[(z - field["z"]) * 2], [(x - field["x"]) * 2]], order=1)[0])


seats = np.array(
    [
        [-23.2507, -277.7504, 0.1071],
        [-22.8305, -280.723, 0.1024],
        [-22.569, -283.448, 0.112],
        [-20.847, -299.496, 0.117],
        [-20.489, -302.649, 0.145],
    ]
)


def bench(v, s=-0.85525, d=-0.218, h=0.5059):
    x, z, a = v
    return np.r_[x + np.sin(a) * s + np.cos(a) * d, base(x, z) + h, z - np.cos(a) * s + np.sin(a) * d]


def frame(row):
    return np.stack([bench(row, s, d) for s in [-0.85525, 0.85525] for d in [-0.2175, 0.2175]])


def feet(row):
    return np.stack([bench(row, s, d, 0.0) for s in [-0.85525, 0.85525] for d in [-0.2175, 0.2175]])


def lamp(k, h=0):
    x, z = L[k]
    return [x, base(x, z) + h, z]


L = {
    243: [-34.71, -263.95],
    244: [-28.31, -280.82],
    245: [-42.46, -289.18],
    246: [-26.24, -299.21],
    247: [-23.11, -316.42],
}
sizes = [[2400, 1649], [2400, 1686], [2400, 1591]]
# Center bottom and head of the MHMP lanterns and lower bole.
p12 = np.array([lamp(244), lamp(246), lamp(246, 3.99), [-45.8, 3.934, -322.0], [-45.8, 9.94, -322.0]])
x12 = np.array([[140, 257], [514, 213], [515, 142], [372, 201], [372, 146]]) * 2400 / 720
x14 = np.array([[223, 179], [223, 92], [245, 208], [522, 197], [523, 112]]) * 2400 / 720
p14 = np.array(
    [[-45.9, 3.914, -322.0], [-45.9, 9.97, -322.0], [-31.455, 3.69, -306.18], lamp(247), lamp(247, 3.991)]
)
p23 = np.array(
    [
        lamp(245),
        lamp(245, 4.032),
        lamp(244),
        lamp(244, 4.03),
        lamp(243),
        lamp(243, 4.03),
        [-44.586, 3.63, -279.88],
    ]
)
x23 = (
    np.array([[423, 404], [418, 80], [240, 295], [240, 211], [517, 281], [517, 226], [728, 321]])
    * 2400
    / 802
)
seats12 = np.array(
    [
        [216, 275],
        [305, 315],
        [575, 163],
        [657, 178],
        [729, 122],
        [786, 132],
        [836, 94],
        [871, 97],
        [882, 76],
        [919, 80],
        [934, 61],
        [960, 66],
    ]
) * 2 + [0, 660]
seats14 = np.array(
    [[388, 351], [501, 403], [607, 194], [676, 210], [710, 118], [762, 126], [753, 87], [795, 96]]
) * 2.5 + [0, 592]
initial = np.array(
    [
        [-22.0, 4.91, -274.8, -22, -1, 0, 1866.0],
        [-20.0, 4.99, -296.3, -28, -1, 0, 1866.0],
        [-44.94, 5.26, -296.4, 149, 0, 0, 1840.0],
    ]
)
sigma = np.array([1.9, 0.355, 2.4, 31, 7, 2, 427.0])


def see(i, q, p):
    return project(q, p)[0] + np.array(sizes[i]) * 0.5 - [512, 288]


def residual(i, q, V):
    D = [p12, p14, p23][i]
    Y = [x12, x14, x23][i]
    diff = see(i, q, D) - Y
    if i == 2:
        return diff, None
    M = np.vstack([frame(s) for s in (V[:3] if i == 0 else V[3:])])
    return diff, see(i, q, M) - [seats12, seats14][i]


def fun(i, q, V):
    d, a = residual(i, q, V)
    return np.r_[d.ravel() / [22, 23, 10][i], a.ravel() / 11 if i < 2 else [], (q - initial[i]) / sigma]


def fit(i):
    return least_squares(lambda p: fun(i, p, seats), initial[i], loss="soft_l1", max_nfev=2000).x


def joint():
    def error(p):
        c = p[:14].reshape(2, -1)
        v = p[14:].reshape(-1, 3)
        V = np.vstack([seats[:2], v])
        a = fun(0, c[0], V)
        d = fun(1, c[1], V)
        d[4:6] *= 0.087
        return np.r_[a, d, ((v - seats[2:]) / [0.071, 0.069, 0.017]).ravel()]

    a = np.r_[fit(0), fit(1), seats[2:].ravel()]
    result = least_squares(error, a, loss="soft_l1", x_scale="jac")
    q = result.x
    return q[:14].reshape(2, -1), np.vstack([seats[:2], q[14:].reshape(-1, 3)])


def scene():
    c, v = joint()
    views = {}
    for i, q in enumerate([*c, fit(2)]):
        label = ["12", "14", "23"][i]
        w, h = sizes[i]
        d, u = residual(i, q, v)
        print(label, "trees and lights", np.round(np.linalg.norm(d, axis=1), 1))
        if i < 2:
            print("bench residuals px", np.percentile(np.linalg.norm(u, axis=1), [50, 90, 100]).round(2))
        else:
            print(
                "IPR 82458 top, 802 px image", see(i, q, np.array([144.05, 38.43, 120.65])) * 802 / 2400
            )
        _, f, up = project(q, [0.0, 0.0, 0.0])
        views[label] = dict(
            eye=q[:3].round(6).tolist(),
            target=(q[:3] + 20 * f).round(6).tolist(),
            up=up.round(7).tolist(),
            fov=round(float(np.degrees(2 * np.arctan(h * 0.5 / q[-1]))), 6),
            w=w,
            h=h,
        )
    return dict(views=views, centres=v.round(5).tolist())


if __name__ == "__main__":
    (path / "gardenSurvey.json").write_text(json.dumps(scene(), separators=(",", ":")) + "\n")
