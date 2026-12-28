"""Cross-check the 1871 elevation against Nuovi Annali (2010), p. 199.

Position y and half width x are taken in scan pixels on plate XXX.
Coordinates x0, x1, y0, y1 are image pixels in figure 5, 1042 x 1458.
The grille only appears in the later photograph. Its starting values
come from the ground plan and the exposed height on the photograph.
The view is nearly rectified but retains perspective in depth, with a
small term for vertical skew. All reported errors are in-sample.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

rows = []


def append(tag, y, x, x0, x1, y0, y1, unit=True):
    if unit:
        x = x / 253.5
    if unit:
        y = (2611 - y) / 253.5
    for side in (1,) if x == 0 else (-1, 1):
        rows.append((tag, x * side, y, x0 if side < 0 else x1, y0 if side < 0 else y1))


append("shaft", 1817, 521, 240, 793, 924, 924)
append("shaft", 1817, 287, 361, 679, 924, 924)
append("shaft", 1778, 521, 240, 793, 906, 906)
append("shaft", 1778, 287, 361, 679, 906, 906)
append("shaft", 1178, 521, 240, 793, 594, 594)
append("shaft", 1178, 287, 361, 679, 594, 594)
append("altar", 1127, 215, 409, 630, 604, 604)
append("low", 2046, 215, 402, 635, 1067, 1067)
append("outer", 2053, 605, 202, 843, 1069, 1069)
append("trim", 1077, 595, 203, 831, 537, 537)
append("trim", 904, 390, 315, 724, 439, 439)
append("trim", 892, 642, 175, 857, 421, 421)
append("statues", 836, 523, 242, 788, 404, 404)
append("statues", 820, 285, 356, 680, 386, 386)
append("statues", 499, 523, 242, 788, 230, 229)
append("statues", 451, 285, 357, 678, 218, 223)
append("statues", 232, 0, 516, 516, 121, 121)
append("statues", 630, 0, 516, 516, 316, 316)
append("foot", 2445, 233, 381, 658, 1297, 1297)
append("sill", 2217, 228, 379, 659, 1169, 1169)
append("gate", 0.128, 2.638, 105, 945, 1407, 1407, False)
append("gate", 1.41, 2.638, 105, 945, 1175, 1175, False)
append("gate", 1.565, 2.638, 105, 945, 1139, 1139, False)
keys, positions, ys, obsX, obsY = zip(*rows)
depths = {
    "shaft": (0.777, 0.042),
    "altar": (0.401, 0.042),
    "low": (0.92, 0.163),
    "outer": (0.876, 0.06),
    "trim": (1.127, 0.138),
    "statues": (0.754, 0.11),
    "foot": (1.86, 0.099),
    "sill": (1.907, 0.062),
    "gate": (3.785, 0.083),
}
p0 = [519, 1342, 130, 1.58, 17.2, 0.0, 0.0, 1, 1, 2.69, 1.623] + [q[0] for q in depths.values()]
err = [4, 43, 12, 0.3, 7, 0.32, 0.003, 0.011, 0.011, 0.055, 0.05] + [q[1] for q in depths.values()]


def measure(p, summary=False):
    cx, cy, ppm, h, D, U, sk, sx, sy, w, g, *dd = p
    depth = dict(zip(depths, dd))
    x = np.array(positions) * sx
    y = np.array(ys) * sy
    d = np.array([depth[k] for k in keys])
    x[-6:] = np.sign(x[-6:]) * w
    y[-6:] /= sy
    y[-4:] *= g / 1.565
    t = ppm * D / (D - d + sk * (y - h))
    X = cx + (x - U * d / D) * t
    Y = cy - ppm * h - (y - h) * t

    if summary:
        names = [
            "cx",
            "cy",
            "ppm",
            "eye",
            "range",
            "offset",
            "shear",
            "scaleX",
            "scaleY",
            "railHalf",
            "railTop",
        ]
        return {
            "frame": [1042, 1458],
            "marks": len(rows),
            "parameters": {k: float(np.round(v, 7)) for k, v in zip(names, p[:11])},
            "depth": {k: float(np.round(v, 6)) for k, v in depth.items()},
            "rmsXY": [
                float(np.round(np.sqrt(np.mean((q - s) ** 2)), 4)) for q, s in ((X, obsX), (Y, obsY))
            ],
        }
    return np.r_[(X - obsX) / 3, (Y - obsY) / 6, (np.array(p) - np.array(p0)) / err]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "output", type=Path, nargs="?", default=Path(__file__).with_name("crosscheck.json")
    )
    args = parser.parse_args()
    p = least_squares(measure, p0, loss="soft_l1").x
    data = measure(p, True)
    print(data)
    args.output.write_text(json.dumps(data, indent=2) + "\n")
