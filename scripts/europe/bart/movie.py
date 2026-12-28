"""Reproject two views from Virtual Tours TV, cOk9BnCo3ls, 33:18 and 33:38.
Capture size 1106 x 622. No video content or stills are embedded.
Frame anchors use local coordinates in the adjacent altar elevations.
The weights account for identification uncertainty and the effects of oblique views.
The final lens sweep is a sensitivity check, not an independent test.
"""

import numpy as np
from pairs import axes, project
from scipy.optimize import least_squares

np.set_printoptions(precision=4, suppress=True)
# 33:18 first settled fractional second, 1106 x 622
# 33:38 0.6 second, 1106 x 622 pixels. Position relative to the video.
frame1 = [
    (-2.6968, 0.871, 2.731, 279, 448),
    (-1.6794, 0.871, 2.731, 369, 445),
    (1.6794, 0.871, 2.731, 664, 444),
    (2.6968, 0.871, 2.731, 774, 442),
    (-2.6968, 0.871, 5.571, 300, 194),
    (-1.6794, 0.871, 5.571, 377, 193),
    (1.6794, 0.871, 5.571, 655, 186),
    (2.6968, 0.871, 5.571, 747, 183),
    (-3.11, 1.04, 2.54, 244, 466),
    (3.11, 1.04, 2.54, 799, 461),
    (-3.11, 1.04, 1.566, 240, 548),
    (3.11, 1.04, 1.566, 807, 543),
    (-1.577, 3.5, 1.977, 279, 497),
    (1.577, 3.5, 1.977, 649, 495),
]
frame2 = [
    (2.6968, 0.871, 2.731, 114, 337),
    (3.11, 1.04, 2.54, 179, 384),
    (3.11, 1.04, 1.566, 171, 555),
    (1.577, 3.507, 1.977, 249, 410),
    (9.6 - 2.055, 1.1, 3.2, 601, 414),
    (9.6 + 1.135, 1.10, 3.2, 701, 461),
    (9.6 + 2.055, 1.1, 3.2, 727, 461),
]
L = 1.95


# Points of the halo, the foot and the dark divides.
def works(x, z, h, theta, width, depth, head, gap):
    r = np.array([[np.cos(theta), 0, np.sin(theta)], [0, 1, 0], [-np.sin(theta), 0, np.cos(theta)]])

    def p(x0, y, z0):
        return np.r_[x, h, z] + r @ np.r_[x0, y, z0]

    return {
        "post": p(-0.041, L, -0.218),
        "column": p(-0.041, 0.685, -0.218),
        "halo": p(-0.18, 1.773, 0.183),
        "nose": p(-0.098, 1.61, 0.436),
        "rightArm": p(-0.255, 1.084, -0.02),
        "knee": p(-0.266, 0.545, 0.268),
        "elbow": p(0.268, 1.251, -0.016),
        "knot": p(0.067, 0.97, 0.228),
        "a": p(-0.375, 0.0, 0.305),
        "b": p(0.375, 0.0, 0.305),
        "c": p(0.375, 0, -0.305),
        "d": p(-0.375, 0, -0.305),
        "l": p(-width * 0.5, 0, -depth * 0.5),
        "m": p(-width * 0.5, 0, depth * 0.5),
        "r": p(width * 0.5, 0, depth * 0.5),
        "h1": p(-width * 0.5, -head, depth * 0.5),
        "h2": p(-width * 0.5, -head - gap, depth * 0.5),
    }


p1 = {
    "halo": [1019, 290],
    "nose": [1034, 313],
    "rightArm": [1010, 379],
    "knee": [1030, 442],
    "knot": [1070, 399],
    "d": [999, 509],
    "l": [988, 512],
    "m": [1014, 512],
    "h1": [1014, 528],
    "h2": [1019, 595],
}
p2 = {
    "halo": [647, 235],
    "post": [604, 225],
    "nose": [681, 264],
    "rightArm": [610, 350],
    "knee": [650, 438],
    "d": [569, 526],
    "a": [656, 526],
    "b": [701, 533],
    "l": [534, 528],
    "m": [661, 528],
    "r": [733, 536],
    "h1": [662, 550],
}


def cam(p):
    a, b, c, d, e, f, F = p
    return np.array([a, b, c, d, e, f, F, 553, 311])


def cost(q, show=False):
    f1, f2 = map(cam, [q[:7], q[7:14]])
    agg = []
    for k, (image, frame) in enumerate(zip([f1, f2], [frame1, frame2])):
        x, y, z, a, b, r, f = image[:7]
        world = np.array([[116.8 - d, h, 24 + u] for u, d, h, _, _ in frame])
        seen = np.array([[i, j] for *_, i, j in frame])
        out = project(world, image)
        agg.extend(((out - seen) / (8 if k == 0 else 17)).ravel())
        agg.extend([(y - 1.581) / 0.18, r / 0.035, (f - 852) / 122])
        if show:
            print(
                "view",
                k,
                "landmarks RMS",
                np.mean(np.sum((out - seen) ** 2, axis=1)) ** 0.5,
                "pose",
                image[:7],
                "\ncontrols",
                np.c_[seen, out.round(1)],
            )
    agg.extend([(f1[1] - f2[1]) / 0.15, (f1[6] - f2[6]) / 33])
    status = q[14:]
    if show:
        print("state", status, np.rad2deg(status[3]))
    expected = np.r_[114.28, 28.8, 1.68, -np.pi / 2, 0.96, 0.86, 0.155, 0.531]
    unc = np.r_[0.46, 0.17, 0.25, 0.19, 0.17, 0.14, 0.052, 0.121]
    agg.extend((status - expected) / unc)
    pts = works(*status)
    for image, observed in zip([f1, f2], [p1, p2]):
        xy = project(np.array([pts[k] for k in observed]), image)
        if show:
            print(
                "statue RMS",
                np.mean(np.sum((xy - np.array(list(observed.values()))) ** 2, axis=1)) ** 0.5,
                "keys",
                list(observed),
                "\n",
                np.c_[list(observed.values()), xy.round(1)],
            )
        agg.extend(((xy - np.array(list(observed.values()))) / 6).ravel())
    return agg


start = np.r_[
    108.4,
    1.631,
    24,
    1.55,
    0.32,
    0,
    684,
    111.85,
    1.631,
    25.1,
    0.733,
    0.319,
    0,
    684,
    114.28,
    28.8,
    1.634,
    -np.pi / 2,
    0.97,
    0.8,
    0.14,
    0.55,
]

if __name__ == "__main__":
    sol = least_squares(cost, start, x_scale="jac", loss="soft_l1", f_scale=1, max_nfev=800)
    cost(sol.x, True)
    f1, f2 = map(cam, [sol.x[:7], sol.x[7:14]])
    pairs = [[[920, 499], [985, 499]], [[592, 501], [640, 506]]]

    def test(q, show=False):
        x, z, h, a, w = q
        n = np.array([np.cos(a), 0, -np.sin(a)]) * 0.5 * w
        pair = np.array([x, h, z])[None, :] + np.array([-n, n])
        res = []
        for frame, image in zip(pairs, [f1, f2]):
            p = project(pair, image)
            res.extend(((p - frame) / 4).ravel())
            if show:
                print("target", frame, "got", p)
        res.extend(((q - [113.5, 27.99, 1.84, -1.57, 0.48]) / [0.51, 0.33, 0.12, 0.22, 0.09]))
        return res

    ans = least_squares(test, [113.5, 27.99, 1.84, -1.57, 0.49], x_scale="jac")
    print("sign", ans.x)
    test(ans.x, True)
    print("f1", f1[:7], "f2", f2[:7])

    for c in [f1, f2]:
        print("target", c[:3] + axes(c[3:6])[0] * 6, "fov", np.rad2deg(2 * np.arctan(311 / c[6])))
    print("varying lenses")
    for a in [720, 780, 847, 921, 970, 1024]:
        q = least_squares(
            lambda q: np.r_[cost(q), ((q[[6, 13]] - a) / 7.0)],
            start,
            x_scale="jac",
            loss="soft_l1",
            f_scale=1,
            max_nfev=820,
        )
        print(a, "cost", round(q.cost, 2), q.x[14:])
