"""V31, the west wall of the Archinto chapel. Rectified geometry
in metres. X points north in the local (front-on) frame, D east.
The top of the Vallardi plate points SOUTH. Its bottom is north.
"""

from types import SimpleNamespace
import numpy as np
from scipy.optimize import least_squares
from archinto import render

# Vallardi, p.58 at 2017 x 3000. About 155.5 px for 9.60 m between
# adjacent pier axes. The local lower crop starts at (1180,1930).
# Along the west wall: column centres 100,131; outer bounds 88,142.
# In depth the wall is at 740.5 and the front edge at about 731.
scale = 9.6 / 155.5
center = -28.8 - (115.5 - 40.3) * scale
measures = {
    "pitch": (15.5 * scale, 0.067),
    "d": (5.35 * scale, 0.058),
    "radius": (0.149, 0.021),
    "r": (0.125, 0.021),
    "foot": (1.541, 0.173),
    "neck": (3.702, 0.21),
    "cap": (4.045, 0.223),
    "head": (4.325, 0.239),
    "width": (1.122, 0.087),
    "bank": (1.271, 0.137),
    "projection": (0.464, 0.069),
    "frieze": (1.318, 0.17),
    "height": (4.418, 0.261),
    "plaque": (0.321, 0.051),
    "plaqueH": (2.557, 0.195),
    "plaqueB": (1.39, 0.168),
    "plaqueD": (0.139, 0.054),
    "over": (0.411, 0.044),
    "overT": (2.746, 0.201),
    "overD": (0.24, 0.071),
    "pf": (0.745, 0.045),
    "arc": (3.046, 0.219),
    "apex": (3.774, 0.246),
    "arcD": (0.223, 0.076),
    "top": (3.718, 0.2),
    "faceD": (0.357, 0.092),
    "chin": (3.292, 0.219),
    "eye": (3.546, 0.211),
    "bust": (2.956, 0.199),
    "bustR": (0.428, 0.042),
    "bustD": (0.319, 0.094),
    "bustX": (-0.024, 0.057),
    "angel": (0.529, 0.044),
    "angelH": (2.388, 0.181),
    "angelD": (0.332, 0.087),
    "clamp": (0.372, 0.065),
    "wing": (2.868, 0.253),
}
prior = np.array(list(measures.values()))
start = np.array([[-0.11, 1.616, 4.13, -0.01, 0.265, -0.025, 1115, 384, 512, -0.026]])
pairs = []


def two(key, p, a, b=None, err=2.8):
    for i, s in enumerate([-1, 1]):
        pairs.append(
            [
                key + str(i),
                lambda v, s=s: p(v, s),
                a[2 * i : 2 * i + 2],
                b[2 * i : 2 * i + 2] if b else None,
                err,
            ]
        )


def one(key, p, a, b=None, err=3.12):
    pairs.append([key, p, a, b, err])


two("foot", lambda p, s: [s * p.pitch, p.foot, p.d], [73, 827, 677, 805])
two("neck", lambda p, s: [s * p.pitch, p.neck, p.d], [113, 202, 635, 230])
two("cap", lambda p, s: [s * p.pitch, p.cap, p.d], [124, 102, 626, 136], err=4.6)
two("left", lambda p, s: [-p.pitch + s * p.radius, p.foot + 0.146, p.d], [31, 784, 121, 783])
two("right", lambda p, s: [p.pitch + s * p.radius, p.foot + 0.146, p.d], [629, 765, 720, 765])
two("left1", lambda p, s: [-p.pitch + s * p.r, p.neck - 0.082, p.d], [76, 227, 154, 228])
two("right1", lambda p, s: [p.pitch + s * p.r, p.neck - 0.087, p.d], [599, 254, 671, 255])
two("over", lambda p, s: [s * p.over, p.overT, p.overD], [266, 473, 500, 479])
two("plaqueU", lambda p, s: [s * p.plaque, p.plaqueH, p.plaqueD], [299, 528, 476, 531])
two("plaqueL", lambda p, s: [s * p.plaque, p.plaqueB, p.plaqueD], [300, 848, 481, 851], err=5.0)
two("frieze", lambda p, s: [s * p.frieze, p.bank, p.projection], [0, 906, 763, 883], err=14.0)
two("arch", lambda p, s: [s * p.pf, p.arc, p.arcD], [175, 384, 588, 403])
one("zenith", lambda p: [0, p.apex, p.arcD], [372, 201], err=4.5)
two("crown", lambda p, s: [s * p.width, p.head, p.projection], [81, 51, 658, 92], err=5.0)
one("crownTop", lambda p: [0, p.height, p.projection], [368, 28], err=5.0)
one("bustTop", lambda p: [p.bustX, p.top, p.faceD], [370, 209])
one("bustEye", lambda p: [p.bustX, p.eye, p.faceD + 0.041], [373, 242])
one("bustBeard", lambda p: [p.bustX, p.chin, p.faceD + 0.067], [379, 331])
two("bustEdges", lambda p, s: [p.bustX + s * p.bustR, p.bust, p.bustD], [251, 399, 501, 411])
two("angel", lambda p, s: [s * p.angel, p.angelH, p.angelD], [229, 559, 543, 567], err=5.1)
two("wrist", lambda p, s: [s * p.clamp, p.angelH - 0.194, p.angelD + 0.034], [260, 622, 514, 630], err=5.3)
two("wings", lambda p, s: [s * (p.angel + 0.107), p.wing, p.plaqueD], [203, 449, 565, 466], err=4.8)


def unpack(v):
    return SimpleNamespace(**dict(zip(measures, v[: len(measures)]))), v[len(measures) :].reshape(-1, 10)


def errors(p, c, i):
    q = c.copy()
    q[3] += np.pi
    names, world, photo, s = zip(*[(key, F(p), [a, b][i], err) for key, F, a, b, err in pairs if [a, b][i]])
    diff = render(np.array(world), q) - photo
    return names, diff, np.array(s)


def residual(v):
    p, views = unpack(v)
    output = list((v[: len(measures)] - prior[:, 0]) / prior[:, 1])
    output.extend(
        [
            (p.neck + 0.311 - p.cap) / 0.039,
            (p.foot - 0.209 - p.bank) / 0.055,
            (p.apex - p.arc - p.pf) / 0.12,
            (p.faceD - p.bustD - 0.057) / 0.062,
            (p.r - p.radius + 0.021) / 0.011,
        ]
    )
    for i, c in enumerate(views):
        output.extend((c - start[i]) / [1.41, 0.108, 1.3, 0.277, 0.149, 0.056, 79.0, 8, 8, 0.052])
        _, diff, s = errors(p, c, i)
        output.extend((diff / s[:, None]).ravel())
    return np.array(output)


def fit():
    return least_squares(
        residual, np.r_[prior[:, 0], start.ravel()], x_scale="jac", loss="soft_l1", f_scale=1.66
    ).x
