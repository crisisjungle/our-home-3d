"""Test the south glass plane against the organ and the two edge piers.

Separate the 1871 paper plan from present-day photograph constraints.
The code writes a proposal, never an opening or a camera pose file.
"""

import subprocess
from hashlib import sha256

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

from common import CHECK, WORK, camera, plate, save


def spans(im):
    # Four rulings traced at each glass throat, read between isolated
    # ticks and the ink hatch. The south bay has a broken line.
    profiles = {}
    samples = [
        ("south", 1, [246.0, 249.0], [-23, -3, 4, 25]),
        ("north", -1, [247.0, 870.0], [-26, -4, 2, 22]),
        ("east", 0, [124.0, 562.0], [-25, -3, 3, 22]),
    ]
    for name, s, mid, starts in samples:
        a, b = np.meshgrid(np.arange(-151, 152), np.arange(-81, 67))
        co = np.cos(np.deg2rad(45.3))
        sn = np.sin(np.deg2rad(45.3))
        delta = np.stack([a * co + b * sn, (-a * sn + b * co) * s], -1) if s else np.stack([b, a], -1)
        q = cv.remap(im, (delta + mid).astype("f"), None, cv.INTER_CUBIC)
        points = []
        for ref in starts:
            hits = []
            for j in [*range(53, 109), *range(194, 248)]:
                i = 81 + ref
                p = q[i - 3 : i + 4, j]
                if p.min() > 214:
                    continue
                w = np.clip(228.0 - p, 0, 230)
                hits.append([j - 151, np.average(np.arange(-3, 4), weights=w)])
            assert len(hits) >= 18
            _slope, offset = np.polyfit(*np.asarray(hits).T, 1)
            pts = mid + delta[81, 151] + (delta[82, 151] - delta[81, 151]) * (ref + offset)
            points.append(pts)
        profiles[name] = np.array(points)
    return profiles


def paper():
    document = WORK / "Vallardi.pdf"
    subprocess.run(
        [
            "pdftoppm",
            "-f",
            "58",
            "-l",
            "58",
            "-singlefile",
            "-scale-to",
            "4000",
            "-gray",
            str(document),
            str(CHECK / "vall58"),
        ],
        check=True,
    )
    # Plate V. Horizontal axis points west, south is up the page.
    path = CHECK / "vall58.pgm"
    im = cv.imread(str(path), 0)[1430:2480, 910:].copy()
    path.unlink()
    seeds = [
        [88, 1449, 358, 1449, 774],
        [78.4, 1648, 358, 1648, 774],
        [107.2, 1034, 357, 1034, 773],
        [116.8, 826, 356, 826, 772],
        [126.4, 623, 355, 625, 773],
        [134.4, 461, 355, 467, 771],
        [140, 353, 478, 351, 648],
    ]

    def centre(x, y):
        # Re-centre the dark hatch of each shaft. Keep surrounding
        # lettering outside the core at all iterations.
        u = np.array([x, y], float)
        for _ in range(9):
            x, y = np.rint(u).astype(int)
            a = im[y - 35 : y + 36, x - 35 : x + 36]
            grid = np.moveaxis(np.mgrid[-35:36, -35:36][::-1], 0, -1).reshape(-1, 2) + [x, y]
            w = (np.sum((grid - u) ** 2, axis=1) < 940) * np.clip((206.0 - a.ravel()) / 36, 0, 1)
            u = np.average(grid, 0, w)
        return u

    shaft = []
    for x, i, j, m, n in seeds:
        for s, u, v in [(1, i, j), (-1, m, n)]:
            shaft.append([x, s * (4.18769 if x == 140 else 9.6), *centre(u, v)])
            if x in (88.0, 107.2, 78.4):
                shaft.append([x, 19.2 * s, *centre(u, v - 208 * s)])
    # Centre of each little throat in the plane of its tracery. Its two
    # lines bound a profile wider than the clear opening at the glazing.
    profiles = spans(im)
    marks = {
        "south": [[169.0, 330.0], [323.0, 168.0]],
        "north": [[169.0, 792.0], [325.0, 950.0]],
        "east": [[124.0, 458.0], [124.0, 668.0]],
    }
    result = {
        "sha256": sha256(document.read_bytes()).hexdigest(),
        "crop": [910, 1430],
        "shafts": np.round(shaft, 3).tolist(),
        "ends": marks,
        "fits": {},
    }
    for lo, hi in [[78, 126.4], [88, 126.4], [107.2, 126.4], [107.2, 140], [88, 140]]:
        # Independent affine fits include or exclude the last two pairs
        # of piers. Drift between fits bounds reliance on a single print.
        q = np.asarray([r for r in shaft if lo <= r[0] <= hi])
        a = np.c_[q[:, 2:], np.ones(len(q))]
        mat = np.linalg.lstsq(a, q[:, :2], rcond=None)[0]
        d = np.linalg.norm(a @ mat - q[:, :2], axis=1)
        row = {"e50_max": np.percentile(d, [50, 100]).round(4).tolist(), "metres": mat.round(7).tolist()}
        for name, pts in marks.items():
            xz = np.c_[pts, np.ones(2)] @ mat
            dx, dz = np.abs(xz[1] - xz[0])
            lines = np.c_[profiles[name], np.ones(4)] @ mat
            mid = lines[1:3].mean(0)
            row[name] = {
                "profile": lines.round(4).tolist(),
                "glass_mid": mid.round(4).tolist(),
                "outer_to_glass": round(float(np.linalg.norm(lines[0] - mid)), 4),
                "glass_to_inner": round(float(np.linalg.norm(lines[3] - mid)), 4),
                "centre": xz.mean(0).round(4).tolist(),
                "angle": round(float(np.degrees(np.arctan2(dz, dx))), 4),
                "span": round(float(np.hypot(dx, dz)), 4),
            }
        result["fits"][f"{lo}-{hi}"] = row
    return result


def localToWorld(X, Z, t):
    a = np.deg2rad(t)
    T = np.array([[-np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, -np.cos(a)]])
    C = np.array([X, 5.699661, Z])
    return lambda u: C + u @ T.T, lambda v: (v - C) @ T


def imagePlane(q, pupil):
    # Changing a pupil with the entire glass plane kept fixed admits
    # only a third column change. No flexible distortion of the figures.
    M = Rotation.from_euler("YXZ", q[3:6]).as_matrix().T
    k = np.array([[q[6], 0, q[7]], [0, q[6], q[8]], [0.0, 0.0, 1.0]])
    A = (k * np.array([1.0, -1.0, -1.0])) @ M
    H = np.column_stack([A, -A @ q[:3]])
    H[:, 2] = -(H[:, 0] * pupil[0] + H[:, 1] * pupil[1] + H[:, 3]) / pupil[2]
    K = cv.decomposeProjectionMatrix(H)[0]
    return H, K / K[2, 2]


# Read on versions 500 pixels wide. L denotes the easternmost straight
# pier at the edge of the choir, R the engaged shaft at the sacristy.
L65 = np.float64([[117.5, 359], [114.0, 500], [108.0, 680]])
L17 = np.float64([[119.0, 405], [118.5, 500], [117.0, 685]])
R65 = np.float64([[389.0, 359], [390.0, 500], [391.5, 735]])
R17 = np.float64([[382.0, 398], [382.0, 550], [382.0, 706]])
B65 = np.float64([[209.0, 81.35], [293.0, 94.52], [376.0, 106.32]])
B17 = np.float64([[240.0, 108.5], [370.0, 132.0], [486.0, 153.0]]) * 500 / 670


def projections(i, X, Z, t, pupil=None):
    kw = localToWorld(X, Z, t)
    q = camera(i)
    w = plate(i).shape[1]
    if pupil is None:
        pupil = kw[0](q[:3])
    u = kw[1](pupil)
    H, K = imagePlane(q, u)

    def project3d(v):
        x = kw[1](v)
        ray = x @ H[:, :3].T + H[:, 3]
        px = ray[:, :2] / ray[:, 2:]
        v = px - q[7:9]
        return (px + v * (v**2).sum(1)[:, None] * (q[9] / q[6] ** 2) + 0.5) * 500 / w

    return project3d, K, pupil


def errA(i, params):
    X, Z, t, X17, Y17, Z17, x, y, z, shaft, wallZ, height = params
    pt, K, eye = projections(i, X, Z, t, None if i == 65 else [X17, Y17, Z17])

    def line(a, u=1):
        p = pt(a)
        return np.poly1d(np.polyfit(p[:, u], p[:, 1 - u], 1))

    R, L, B, C = (R65, L65, B65, np.r_[70.0, 690.0]) if i == 65 else (R17, L17, B17, np.r_[86.0, 694.0])
    l = line([[shaft, j, 10.875] for j in (6, 9, 14)])
    # The support at the outer corner has a separate maximum width.
    endX = X - (0.5656 + (19.2 - Z) * np.cos(np.deg2rad(t))) / np.sin(np.deg2rad(t))
    r = line([[endX, j, wallZ] for j in (6.0, 9.0, 14.0)])
    b = line([[shaft, height, 9.6], [endX, height, 19.2]], 0)
    c = pt(np.array([[x, y, z]]))[0] - C
    return (l(L[:, 1]) - L[:, 0], r(R[:, 1]) - R[:, 0], b(B[:, 0]) - B[:, 1], c), K, eye


def loss(params, org=1.0, wire=1.0, detail=False):
    X, Z, t, X17, Y17, Z17, x, y, z, shaft, wallZ, h = params
    err = []
    for i in 65, 17:
        (l, r, b, c), K, eye = errA(i, params)
        if detail:
            print(
                i,
                np.asarray(eye).round(2),
                l.round(2),
                r.round(2),
                b.round(2),
                c.round(2),
                "K",
                K[0].round(1),
                K[1].round(1),
            )
        if i == 17:
            err += [
                (K[0, 0] / K[1, 1] - 1) / 0.035,
                K[0, 1] / 163,
                K[0, 2] / 730,
                (K[1, 2] - 1841.0) / 320.0,
                (K[1, 1] - 6576.0) / 480.0,
            ]
        err += [*(l / 2.5), *(r / 4.5), *(wire * b / 4.5), *(org * c / 6)]
    nearby = max(0, 1.74 - np.sqrt((X17 - 78.4) ** 2 + (Z17 - 19.2) ** 2))
    for a in [
        (x - 116.2) / 0.9,
        (y - 5.6) / 1.25,
        (z - 12.35) / 0.75,
        (shaft - 134.4) / 0.29,
        (X - 144.5) / 0.32,
        (Z - 14.38) / 0.21,
        (t - 44.88) / 1.05,
        (X17 - 78) / 4.5,
        (Y17 - 1.6) / 0.14,
        (Z17 - 16.9) / 1.4,
        nearby / 0.164,
        (wallZ - 17.88) / 0.23,
        (h - 23.54) / 0.43,
    ]:
        err.append(a)
    return np.array(err)


def solve():
    # #65 uses the glass-only pupil, #17 allows skew and unequal
    # effective focal lengths, as well as an off-centre principal point.
    # Treat the lower-right case corner and bar as optional constraints.
    init = [144.41, 14.19, 44.0, 78.0, 1.63, 17.0, 116.2, 5.15, 12.35, 134.4, 17.89, 23.5]
    results = {}
    for name, organ, wire in [("all", 1.0, 1.0), ("no_stay", 1.0, 0.0), ("columns", 0.0, 0.0)]:
        r = least_squares(loss, init, args=(organ, wire))
        a = r.x
        details = {
            "xz": a[:2].round(5).tolist(),
            "degrees": round(float(a[2]), 5),
            "shaft": round(float(a[9]), 4),
            "engaged": round(float(a[10]), 4),
        }
        if organ:
            details["organ_xyz"] = a[6:9].round(4).tolist()
        if wire:
            details["stay_y"] = round(float(a[11]), 4)
        for i in 65, 17:
            errors, K, eye = errA(i, a)
            details[str(i)] = {
                "eye": np.round(eye, 4).tolist(),
                "intrinsics": K.round(4).tolist(),
                "delta_500px": dict(
                    zip(
                        ["shaft", "engaged", "tie", "organ"],
                        [e.round(4).tolist() for e in errors],
                        strict=True,
                    )
                ),
            }
        print(name, details["xz"], details["degrees"])
        results[name] = details
    return results


if __name__ == "__main__":
    save("registration", {"plan": paper(), "images": solve()})
