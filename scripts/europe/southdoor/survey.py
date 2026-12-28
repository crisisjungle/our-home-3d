"""Register the V14 sill, exit and the Presentation altar on three stills
and a separate film view at 33:42. The videos are not distributed.
Local x points to the viewer’s right (west), y up, z in from the glass.
All image coordinates are measured from the top left of each upright image.
The fitted focal lengths use the EXIF-equivalent focal lengths as soft priors.
"""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "bart"))
from movie import works
from pairs import axes as axes
from pairs import project

front = [
    [(175, 819), (293, 824), (411, 830), (530, 835)],
    [(192, 704), (296, 707), (402, 711), (504, 715)],
    [(207, 610), (305, 614), (394, 617), (487, 621)],
    [(223, 536), (304, 539), (390, 542), (474, 546)],
    [(233, 473), (309, 476), (388, 479), (464, 482)],
    [(241, 423), (310, 425), (384, 428), (456, 431)],
    [None, (315, 378), (381, 381), None],
]
tele = [
    [(147.5, 602), (201.5, 603), (255, 603.5), (309, 604)],
    [(150, 534), (203, 534), (255, 535), (308, 535)],
    [(152.5, 468), (204.5, 469), (256, 469), (308, 470)],
    [(155, 405), (205, 405), (256, 406), (308, 407)],
    [(156, 344), (207, 344), (256, 344), (307, 344)],
    [(158.4, 284), (207, 284), (257, 284), (307, 284)],
    [None, (208, 226), (257, 226), None],
]
angle = [
    [(476.15, 901), (492.6, 897), (510.4, 893.3)],
    [(476.23, 862), (492.8, 856), (510.4, 851)],
    [(476.4, 821), (492.8, 815), (510.4, 809)],
    [(476.5, 782), (492.8, 776), (510.25, 769)],
    [(476.7, 746), (492.8, 737), (510.4, 730)],
    [(477.1, 711), (492.8, 701.4), (510.1, 693)],
    [None, (492.8, 666), (510.1, 656)],
]
sources = ["ca3.jpg", "ca5.jpg", "ch15.jpg"]
sizes = [[640, 966.333], [500, 667], [1008, 1344]]
data = [front, tele, angle]
init = [
    [0, 1.635, 6.39, 0, 0.909, 0, 888, 320, 483, -0.021],
    [2, 1.676, 28, 0.05, 0.314, 0, 1483, 250, 333, 0],
    [25, 1.659, 18, 0.92, 0.36, 0, 1008, 504, 672, 0],
]


def render(points, c):
    px = project(points, c[:9])
    v = px - c[7:9]
    return px + v * (c[9] * np.sum(v * v, axis=1) / c[6] ** 2)[:, None]


def points(view, base, step, span, clear=0.744):
    sites = []
    xy = []
    for y, row in enumerate(data[view]):
        for x, aim in enumerate(row):
            if not aim:
                continue
            sites.append([(x - 1.5) * span, base + step * y, 0])
            xy.append(aim)
    # measured bottom row clearance including the thin opaque lead
    for i, edges in enumerate(
        [
            [128, 220, 247, 338, 365, 455, 484, 577],
            [126, 169, 180, 223, 233, 276, 287, 330],
            [472, 481, 488, 497, 505, 516],
        ][view]
    ):
        k = i // 2
        sites.append([(k - 1.5) * span + (i % 2 - 0.5) * clear, base, 0])
        xy.append([edges, data[view][0][k][1]])
    return np.array(sites), np.array(xy)


def cams(u):
    return [np.r_[c[:3], np.pi + c[3], c[4:]] for c in u[4:].reshape(-1, 10)]


def rms(e):
    return float(np.mean(np.sum(e**2, axis=1)) ** 0.5)


def winfit(u, show=False):
    base, step, span, clear = u[:4]
    err = list((u[:4] - [5.56, 1.204, 0.9825, 0.74]) / [0.27, 0.034, 0.042, 0.024])
    err.append((4 * span - 3.93) / 0.032)
    if show:
        print("dimensions", u[:4], "width", 3 * span + clear)
    for i, c in enumerate(cams(u)):
        p, xy = points(i, base, step, span, clear)
        out = render(p, c)
        err.extend(((out - xy) / [2.1, 1.3, 1][i]).ravel())
        err.extend((c[6:] - init[i][6:]) / [35 if i != 1 else 47, 10, 10, 0.041])
        err.extend([(c[1] - init[i][1]) / 0.188, c[5] / 0.057])
        if show:
            print(i, c, "rms", rms(out - xy), "resid", (out - xy)[::4].round(2))
            print(
                "upper",
                render(
                    np.array([(a * span, base + step * j, 0) for j in range(8, 16) for a in [-1.5, 1.5]]),
                    c,
                ).reshape(-1, 4),
            )
            print("crest", render(np.array([[0, base + 22.54, 0], [0, base + 20.45, 0]]), c))
    return err


start = np.r_[5.265, 1.208, 1.045, 0.752, np.array(init).ravel()]


def solve():
    return least_squares(winfit, start, x_scale="jac", loss="soft_l1", max_nfev=650, f_scale=1.85)


# St Martin and the Presentation altar. Image in upright orientation.
anchors = [
    # offset left/right on altarpiece, depth toward watcher, height, x,y (/3)
    [0, 1.24, 7.167, 264, 853],
    [0.051, 1.05, 8.427, 263, 811],
    [1.14, 1.05, 7.922, 300, 831],
    [1.97, 1.03, 7.942, 334, 831],
    [1.135, 1.1, 5.607, 298, 909],
    [1.135, 1.1, 3.2, 291, 1004],
    [2.055, 1.1, 5.607, 330, 912],
    [2.055, 1.1, 3.2, 322, 1005],
    [2.525, 1.295, 6.5, 345, 879],
    [2.398, 1.244, 3.039, 333, 1009],
    [1.53, 1.041, 4.645, 305, 949],
    [1.595, 1.08, 3.047, 304, 1007],
]


def altar(depth):
    return np.array([[d - 4.8, y, depth + 4.8 - u] for u, d, y, *_ in anchors]), np.array(
        [k[-2:] for k in anchors]
    )


# door cornice and exits
def controls(q):
    rise, w, h, depth, b, k, m, h2, dx = q
    # front edge depth, top width, height, glass offset, oak lintel and top, sign depth and height
    pv = [
        [-w * 0.5, h, rise],
        [w * 0.5, h, rise],
        [0, h, rise],
        [-b * 0.5, k, m],
        [b * 0.5, k, m],
        [-dx, h2, m + 0.16],
        [dx, h2, m + 0.16],
    ]
    return np.array(pv)


door1 = np.array(
    [[432, 955], [529, 936], [475, 946], [427, 993], [526, 978], [440, 997.3], [497.5, 990.5]]
)


# x right, positive north: 5 courses to projecting edge, view under sill
def comfit(q, show=False):
    m = q[:34]
    D = q[34:]
    rise, w, h, depth, b, k, d, h2, dx = D
    err = winfit(m)
    c = cams(m)
    p, xy = altar(depth)
    e = render(p, c[2]) - xy
    err.extend((e / 5).ravel())
    u = np.array([rise, w, h, depth, b, k, d, h2, dx])
    err.extend(
        (u - [1.36, 5.38, 4.563, 1.02, 4.819, 3.513, 1.259, 3.257, 1.587])
        / [0.32, 0.33, 0.37, 0.26, 0.39, 0.39, 0.31, 0.36, 0.183]
    )
    err.extend(
        [(d - rise) / 0.166, (k - h + 1.02) / 0.22, (h2 - k + 0.219) / 0.038, (b * 0.333 - dx) / 0.04]
    )
    v = controls(D)
    e1 = render(v, c[2]) - door1
    err.extend((e1 / [3.6, 2.1]).ravel())
    low = render(v[:2], c[0])

    def evalAt(p, x):
        a, b = p
        return a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1])

    ys = [evalAt(low, 24), evalAt(low, 594)]
    err.extend((np.asarray(ys) - [934, 958]) / 3.4)
    if show:
        print(
            "RMS of altar, oblique door and front lip", rms(e), rms(e1), rms(np.array([ys]) - [934, 958])
        )
        print("win", m[:4], m[:4][2] * 3 + m[3], "altar", depth, "door", u)
        print("cams", np.round(c, 4))
        for i, view in enumerate(c):
            w = render(v, view)
            print("door", i, np.round(w, 1))
    return err


def both():
    sol = solve()
    close = np.r_[sol.x, 1.36, 5.38, 4.563, 1.02, 4.819, 3.513, 1.259, 3.257, 1.587]
    return least_squares(comfit, close, x_scale="jac", loss="soft_l1", f_scale=1.5, max_nfev=300)


# 33:42 paused, on-page coordinates. Camera moved since t = 2018s.
centres = [
    [(622.5, 343), (673.5, 342), (725, 340), (781.5, 338)],
    [(623, 279), (672, 277), (724, 275), (780, 271)],
    [(623, 219), (671, 217), (721, 214), (776, 211)],
    [(622, 162), (669, 160), (719, 157), (773, 154)],
    [(622, 108), (669, 105), (717, 100), (769, 97)],
    [(621, 54), (668, 47), (717, 43), (767, 39)],
]
signs = [[548, 413], [858, 409], [704, 411], [541, 471], [885, 472], [599, 482], [811, 483]]
figure = works(113.7463, 28.8706, 1.8247, -1.5959, 0.9528, 0.835, 0.1308, 0.4942)
statue = {
    "halo": [325, 238],
    "nose": [358, 278],
    "rightArm": [290, 349],
    "knee": [327, 440],
    "r": [387, 552],
}
eye = [111.1, 1.54, 23.6, 0.22, 0.369, 0.013, 930, 553, 311, -0.01]


def world(p, depth):
    x, y, z = p.T
    return np.column_stack([112 - x, y, 38.4 + depth - z])


def movie_error(q, show=False):
    m = q[:34]
    D = q[34:43]
    c = q[43:53]
    base, step, span, clear = m[:4]
    depth = D[3]
    err = list((c - eye) / [0.71, 0.09, 1.085, 0.129, 0.15, 0.021, 41, 7, 7, 0.044])

    def test(pts, targets, scale, tag):
        out = render(pts, c)
        diff = out - targets
        err.extend((diff / scale).ravel())
        if show:
            print(tag, "rms", rms(diff), "observed vs projected", np.c_[targets, out].round(1))

    test(np.array([figure[k] for k in statue]), np.array([v for v in statue.values()]), 9, "statue")
    marks = world(
        np.array([[(i - 1.5) * span, base + j * step, 0] for j in range(6) for i in range(4)]), depth
    )
    test(marks, np.array(centres).reshape(-1, 2), 2.1, "panels")
    test(world(controls(D), depth), np.array(signs), 4.5, "door")
    if show:
        print("cam movie", c)
    return err


def fit3(u):
    return np.r_[comfit(u[:43]), movie_error(u)]


def evaluate():
    pre = both()
    start = np.r_[pre.x, eye]
    return least_squares(fit3, start, x_scale="jac", loss="soft_l1", f_scale=1.5, max_nfev=400).x


def worldcam(c, deep):
    u, y, d, a, b, r, f, x, z, k = c
    # Rotate the local frame half a turn in the plan.
    return np.array([112 - u, y, 38.4 + deep - d, a - np.pi, b, r, f, x, z, k])


def write(q):
    m = q[:34]
    D = q[34:43]
    video = q[43:]
    rise, w, h, depth, b, k, d, h2, dx = D
    O = cams(m)
    rows = {}
    for i, cam in enumerate(O):
        p, xy = points(i, *m[:4])
        rows[sources[i]] = {
            "count": len(xy),
            "rms": round(rms(render(p, cam) - xy), 3),
            "camera": worldcam(cam, depth).round(8).tolist(),
            "frame": sizes[i],
        }
    A, C = altar(depth)
    pVideo = world(
        np.array([[(i - 1.5) * m[2], m[0] + j * m[1], 0] for j in range(6) for i in range(4)]), depth
    )
    qVideo = np.array(centres).reshape(-1, 2)
    movie = {
        "count": len(qVideo),
        "rms": round(rms(render(pVideo, video) - qVideo), 3),
        "camera": video.round(8).tolist(),
        "frame": [1107, 623],
    }
    movie["doorRMS"] = round(rms(render(world(controls(D), depth), video) - signs), 3)
    rows["33:42"] = movie
    rows["ch15.jpg"]["altarRMS"] = round(rms(render(A, O[2]) - C), 3)
    rows["ch15.jpg"]["doorRMS"] = round(rms(render(controls(D), O[2]) - door1), 3)
    return {
        "sill": m[0],
        "pitch": m[1],
        "span": m[2],
        "clear": m[3],
        "glassDepth": depth,
        "door": dict(
            zip(
                [
                    "sillDepth",
                    "sillWidth",
                    "sillEdge",
                    "glassDepth",
                    "railLength",
                    "railHeight",
                    "railDepth",
                    "exitHeight",
                    "exitX",
                ],
                D.round(7),
            )
        ),
        "views": rows,
    }


rows = [
    [(43, 348, 157, 351), (192, 350, 297, 351), (337, 352, 445, 352), (477, 353, 582, 355)],
    [(67, 216, 168, 216), (199, 216, 299, 218), (326, 219, 424, 219), (453, 221, 552, 221)],
    [(84, 100, 178, 102), (204, 103, 296, 104), (322, 106, 415, 107), (440, 108, 532, 110)],
    [(98, 15, 184, 16), (208, 16, 294, 16), (318, 16, 404, 18), (427, 18, 510, 19)],
]


# top border of row 3 partly cropped in this exposure
def extra(q, show=False):
    world = []
    xy = []
    for j, strip in enumerate(rows):
        for i, pair in enumerate(strip):
            for k in range(2):
                x = (i - 1.5) * q["span"] + (k - 0.5) * q["clear"]
                world.append([112 - x, q["sill"] + q["pitch"] * j, 38.4 + q["glassDepth"]])
                xy.append(pair[2 * k : 2 * k + 2])
    start = np.r_[112.3, 1.62, 32.7, 0.0, 0.69, 0.026, 1170, 320, 212, -0.018]

    def fun(s):
        return np.r_[
            (render(np.array(world), s) - xy).ravel(),
            (s - start) / [3.1, 0.18, 2.2, 0.28, 0.24, 0.17, 55, 11, 11, 0.068] * 1.97,
        ]

    sol = least_squares(fun, start, x_scale="jac", loss="soft_l1", f_scale=2.51)
    e = render(np.array(world), sol.x) - xy
    if show:
        print(sol.x, np.c_[xy, e].round(2))
    return {
        "count": len(xy),
        "rms": round(rms(e), 3),
        "camera": sol.x.round(8).tolist(),
        "frame": [640, 424],
    }


if __name__ == "__main__":
    q = evaluate()
    report = write(q)
    report["views"]["ca4.jpg"] = extra(report)
    print(json.dumps(report, indent=2))
    (here / "survey.json").write_text(json.dumps(report, indent=2) + "\n")
