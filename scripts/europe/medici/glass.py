"""Four lights, V10. Rectified lengths in metres. North of z=38.4 is positive depth."""

import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "southdoor"))
from survey import axes, render, rms

__all__ = ["axes", "height", "here", "levels", "render", "rms", "solve", "spots", "width"]

width = 3.93
height = 22.54
# Darafsh 70. Left and right edges of the four painted lanes. The west two
# lights have different starting mullion positions. y0 is behind the altar.
bounds = [
    [[651, 732], [785, 837], [920, 1026], [1056, 1160]],
    [[655, 760], [789, 894], [922, 1026], [1055, 1158]],
    [[662, 764], [794, 895], [924, 1026], [1054, 1155]],
    [[669, 770], [797, 898], [926, 1026], [1053, 1154]],
    [[675, 773], [802, 898], [928, 1025], [1054, 1152]],
    [[681, 778], [804, 902], [929, 1026], [1053, 1150]],
    [None, [810, 903], [931, 1026], None],
    [[695, 790], None, None, [1049, 1143]],
    [[702, 792], [817, 909], [933, 1025], [1050, 1140]],
    [[707, 797], [821, 911], [935, 1025], [1049, 1139]],
    [[713, 800], [825, 912], [936, 1024], [1048, 1136]],
    [[716, 805], [826, 914], [937, 1023], [1047, 1135]],
    [[721, 807], [829, 914], [938, 1024], [1047, 1131]],
    [[724, 811], [831, 916], [938, 1024], [1046, 1131]],
    [[730, 814], [834, 919], [940, 1025], [1045, 1130]],
    [[733, 817], [836, 919], [941, 1024], [1045, 1128]],
]
ordinate = [
    [2618, 2618, 2619, 2621],
    [2449, 2450, 2448, 2450],
    [2280, 2280, 2281, 2282],
    [2116, 2119, 2120, 2122],
    [1962, 1962, 1963, 1964],
    [1808, 1811, 1812, 1812],
    [1666, 1667, 1668, 1668],
    [1388, 1388, 1390, 1391],
    [1256, 1256, 1258, 1260],
    [1130, 1130, 1129, 1130],
    [1005, 1006, 1006, 1006],
    [886, 886, 887, 886],
    [770, 770, 770, 772],
    [658, 658, 658, 658],
    [549, 550, 549, 550],
    [476, 476, 476, 476],
]
# Portrait frame Nikon D5100 32 mm. Correct a small radial distortion.
initial = np.array(
    [
        0.959,
        0.75,
        1.221,
        9.64,
        1.216,
        0.792,
        -0.27,
        -4.19,
        26.3,
        np.pi,
        0.444,
        0.002,
        3930,
        960,
        1449,
        0.007,
    ]
)
sigma = np.array(
    [0.022, 0.021, 0.018, 0.269, 0.036, 0.149, 2.0, 0.64, 4.5, 0.12, 0.093, 0.044, 151.0, 23.0, 23.0, 0.04]
)


def levels(v):
    return np.r_[np.arange(7) * v[2], v[3] + np.arange(8) * v[4], v[3] + 7 * v[4] + v[5]]


def spots(v):
    out = []
    for i, y in enumerate(levels(v)):
        for j, (edges, h) in enumerate(zip(bounds[i], ordinate[i])):
            if edges is None:
                continue
            for t, x in enumerate(edges):
                if i == 0 and (j, t) in [(0, 1), (1, 1)]:
                    continue
                out.append([(j - 1.5) * v[0] + (t - 0.5) * v[1], y, 0.0, x, h])
    return np.array(out)


def residual(v, screen=False):
    C = v[6:]
    p = spots(v)
    dif = render(p[:, :3], C) - p[:, 3:]
    if screen:
        print("dimensions", v[:6].round(5), "view", C.round(4))
        print("n", len(dif), "rms", rms(dif), "high", np.max(np.abs(dif)))
        for f in np.unique(p[:, 1]):
            print(round(f, 2), np.round(dif[p[:, 1] == f].mean(axis=0), 2))
        print("apex", render(np.array([[0, height, 0.0]]), C))
    return np.r_[dif.ravel() / 1.61, (v - initial) / sigma, (v[1] + 3 * v[0] - 3.645) / 0.081]


def solve():
    return least_squares(residual, initial, x_scale="jac", loss="soft_l1").x
