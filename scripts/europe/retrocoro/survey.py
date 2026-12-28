"""Screen behind choir, Vallardi V and three independent oblique video poses.

Recomputes the checks from the manually recorded image coordinates. No film
frames are stored. Depth here is referenced to the back face of the frieze.
"""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
from stone import HERE, OUTPUT


def values(a):
    return np.asarray(a).round(6).tolist()


def length(a):
    return np.linalg.norm(a, axis=1)


def stats(a):
    return {
        "count": len(a),
        "median": round(float(np.median(a)), 3),
        "maximum": round(float(np.max(a)), 3),
    }


def plan(root):
    # Crop 615:1497 926:1968 of image recovered with pdfimages then rotate 180°.
    pgm = root / "milan/vall58.pgm"
    if pgm.exists():
        assert (
            hashlib.sha256(pgm.read_bytes()).hexdigest()
            == "9b8bf142ed21be6080c82e703b50d083b721f050d6a7c8eb6f91ef87d3a2b465"
        )
    cols = [(107.2, 9.6), (116.8, 9.6), (126.4, 9.6), (134.4, 9.6), (140, 4.18769)]
    pts = np.array([[x, z * s] for x, z in cols for s in [-1.0, 1.0]])
    bp = np.array(
        [
            [35, 315],
            [37, 630],
            [192, 315],
            [193, 630],
            [343, 315],
            [345, 630],
            [463, 316],
            [466, 630],
            [549, 409],
            [549, 536],
        ]
    )
    outer = [
        (275, 315),
        (375, 315),
        (400, 315),
        (420, 315),
        (440, 317),
        (500, 344),
        (520, 360),
        (560, 435),
        (565, 480),
        (562, 505),
        (544, 550),
        (500, 600),
        (484, 607),
        (408, 630),
        (383, 630),
    ]
    inner = [
        (275, 337),
        (375, 337),
        (400, 337),
        (420, 337),
        (440, 341),
        (500, 373),
        (520, 396),
        (538, 435),
        (541, 450),
        (543, 480),
        (539, 505),
        (511, 560),
        (460, 599),
        (411, 608),
        (384, 608),
    ]

    def hom(p):
        return np.column_stack([p, np.ones(len(p))])

    H = np.linalg.lstsq(hom(bp), pts, rcond=None)[0]

    def fit(pix):
        x, z = (hom(pix) @ H).T

        def radius(q):
            c, r = q
            return np.hypot(np.maximum(0, x - c), z) - r

        q = least_squares(radius, [130.85, 9.65]).x
        info = {
            "originX": round(q[0], 6),
            "radius": round(q[1], 6),
            "apex": round(sum(q), 6),
            "residualMetres": stats(abs(radius(q))),
        }
        if pix is outer:
            info["modelDeltaMetres"] = stats(abs(radius([130.89, 9.51])))
        return info

    return {
        "piersMetres": stats(length(hom(bp) @ H - pts)),
        "matrix": values(H),
        "outer": fit(outer),
        "inner": fit(inner),
    }


def project(p, xyz):
    M = Rotation.from_euler("YXZ", p[3:6]).as_matrix()
    cam = (np.atleast_2d(xyz) - p[:3]) @ M
    uv = cam[:, :2] / (-cam[:, 2:])
    uv *= 1.0 + p[9] * np.sum(uv**2, axis=-1)[:, None]
    return uv * [p[6], -p[6]] + p[7:9]


views = [
    [
        [562, 215],
        [734, 154],
        [751, 305],
        [563, 347],
        [418, 233],
        [505, 202],
        [783, 101],
        [942, 58],
        [423, 382],
        [514, 364],
        [785, 308],
        [970, 265],
        [571, 505],
        [769, 488],
        [473, 539],
        [934, 513],
        [646, 429],
        [419, 447],
        [508, 430],
        [804, 388],
        [992, 350],
    ],
    [
        [184, 250],
        [306, 297],
        [290, 411],
        [168, 375],
        None,
        [158, 197],
        [348, 300],
        [399, 320],
        None,
        [126, 364],
        [328, 429],
        [390, 449],
        [139, 529],
        [271, 544],
        [34, 539],
        [345, 570],
        [236, 478],
        None,
        [124, 437],
        [332, 491],
        [395, 502],
    ],
    [
        [715, 348],
        [844, 390],
        [856, 508],
        [725, 471],
        None,
        [682, 304],
        [875, 375],
        [958, 391],
        None,
        [682, 470],
        [894, 523],
        [968, 542],
        None,
        None,
        None,
        None,
        [789, 557],
        None,
        [694, 533],
        [903, 568],
        [964, 590],
    ],
]
# [x,abs(z),tangent side,vertical sample,horizontal position].
# A clustered shaft does not project exactly as a cylinder. These positions
# have lower weight than stone details. The ends of the cabinet and narrow panel of bay 6 are held out.
legs = [
    [
        [126.4, 9.6, 1, 290, 400],
        [126.4, 9.6, 1, 524, 388],
        [134.4, 9.6, -1, 298, 993],
        [134.4, 9.6, -1, 576, 1018],
        [126.4, 9.6, -1, 317, 174],
        [126.4, 9.6, -1, 521, 152],
    ],
    [[126.4, 9.6, -1, 328, 424], [126.4, 9.6, -1, 460, 416], [134.4, 9.6, 1, 365, 48]],
    [
        [126.4, 9.6, -1, 369, 968],
        [126.4, 9.6, 1, 369, 1100],
        [126.4, 9.6, -1, 561, 1000],
        [134.4, 9.6, 1, 280, 612],
        [134.4, 9.6, -1, 280, 321],
        [134.4, 9.6, 1, 530, 630],
        [134.4, 9.6, -1, 530, 299],
    ],
]
# Northern cabinet lower beam measured separately at 39:03 and 39:09.
cabinet = np.array(
    [
        [125.7, 5.38, 11.394, 560, 350],
        [123.0, 5.38, 11.394, 607, 392],
        [120.25, 5.38, 11.394, 663, 421],
        [117.536, 5.38, 11.394, 716, 448],
    ]
)
# #6 is seen in the left of the last frame. Columns are the right-hand
# symbol, the main panel and the angel/corbel between them.
right = [
    [215, 282],
    [267, 282],
    [237, 428],
    [212, 423],
    [99, 431],
    [128, 289],
    [144, 438],
    [176, 253],
    [123, 525],
]
rough = np.r_[
    134.62,
    1.59,
    15.91,
    0.591,
    0.289,
    -0.011,
    -137.15,
    1.585,
    15.46,
    -1.072,
    0.291,
    0.013,
    -137.118,
    1.57,
    15.46,
    -0.499,
    0.324,
    0.016,
    996,
    531.4,
    326.1,
    -0.05788,
]
sigma = np.r_[
    0.68,
    0.087,
    0.48,
    0.44,
    0.155,
    0.034,
    0.68,
    0.087,
    0.48,
    0.44,
    0.155,
    0.034,
    0.68,
    0.087,
    0.48,
    0.44,
    0.155,
    0.034,
    62,
    24,
    24,
    0.063,
]


def unfold(xyd, side, n):
    # In the solver the north camera and its world are rotated 180 degrees
    # about y, preserving handedness. xyd uses local elevation coordinates.
    u, y, d = np.array(xyd).T
    R = 9.51
    k = 7.938 if n == 6 else R * np.pi / 2 + 130.89 - 130.457
    s = k - u * side
    a = np.minimum(s / R, np.pi / 2)
    x = (130.89 + np.cos(a) * (R + d) - np.maximum(0, s - R * np.pi / 2)) * side
    z = np.sin(a) * (R + d)
    return np.stack([x, y, z], axis=1)


def marks(pages, num):
    page = pages[num - 3]
    width = 5.143 if num == 6 else 5.434
    f = width / 5.426

    def rect(field):
        x0 = width * (field["x"] / page["w"] - 0.5) + field.get("fit", 0.0)
        x1 = x0 + width * field["w"] / page["w"]
        y1 = 4.948 - field["y"] / page["h"] * 1.861
        y0 = y1 - field["h"] / page["h"] * 1.861
        return x0, x1, y0, y1

    def sides(k):
        return [rect(field) for field in page["fields"] if field["kind"] == k]

    def corners(r):
        l, h, b, t = r
        return [[l, t, 0.115], [h, t, 0.115], [h, b, 0.115], [l, b, 0.115]]

    pc = corners(sides("scene")[0])
    stands = []
    for x0, x1, y0, y1 in sides("angel"):
        c = (x0 + x1) * 0.5
        stands.append([c + np.sign(c) * min(0.022, (x1 - x0) * 0.059), y0, y1])
    if num == 6:
        u, b, t = stands[2]
        return corners(sides("symbol")[-1]) + [
            pc[2],
            pc[1],
            [u, b, 0.404],
            [u, t, 0.436],
            [1.236 * f, 2.659, 0.427],
        ]
    for floor in [False, True]:
        for u, b, t in stands:
            pc.append([u, b if floor else t, 0.41])
    for y, w in [(2.104, 0.867 * f), (1.877, 1.897 * f)]:
        pc.extend([[-w, y, 0.085], [w, y, 0.085]])
    pc.append([0, 2.638, 0.284])
    pc.extend([[u * f, 2.672, 0.427] for u in [-2.492, -1.236, 1.236, 2.492]])
    return pc


def fit_cameras(pages):
    # The first four points are the corners of the narrative panel. The next
    # eight are support heads and bases, the last nine belong to the grille.
    ctrl = []
    for j, obs in enumerate(views):
        side = 1 if j == 0 else -1
        target = unfold(marks(pages, 3 if j == 0 else 7), side, 7 if j else 3)
        px = np.array([v if v else [np.nan, np.nan] for v in obs])
        ctrl.append((target, px))

    def camera(t, j):
        return np.r_[t[j * 6 : j * 6 + 6], t[18:22]]

    def err(t, j):
        target, px = ctrl[j]
        return project(camera(t, j), target) - px

    # Same eight lobes as inside/shell.js. Intersect the projected generatrices
    # with the sampled image row. At a stepped base the measured edge is weaker.
    samples = np.tile(
        [
            1,
            0.996,
            0.972,
            0.929,
            0.883,
            0.865,
            0.87,
            0.891,
            0.879,
            0.865,
            0.883,
            0.929,
            0.972,
            0.996,
        ],
        8,
    )
    theta = -2 * np.pi * np.arange(len(samples)) / len(samples)
    X = 1.275 * samples * np.cos(theta)
    Z = 1.275 * samples * np.sin(theta)

    def tangents(p, j):
        side = 1 if j == 0 else -1
        x, z, f, yy, xx = np.array(legs[j]).T[:, :, None]
        xx3 = x * side + X
        zz3 = z + Z
        y = np.full_like(xx3, 3.0)
        # Solve y from the specified pixel row including distortion.
        for _ in range(3):
            world = np.stack([xx3, y, zz3], axis=-1).reshape(-1, 3)
            screen = project(p, world).reshape(*y.shape, 2)
            d = np.hypot(xx3 - p[0], zz3 - p[2])
            y += (screen[:, :, 1] - yy) * d / p[6]
        edge = np.max(f * screen[:, :, 0], axis=-1, keepdims=True) * f
        return (edge - xx).ravel()

    def loss(t):
        rr = []
        for j in range(3):
            weights = np.array([5] * 4 + [9] * 8 + [5] * 4 + [8] * 5)
            delta = err(t, j)
            rr.extend((delta / weights[:, None])[np.isfinite(delta)])
            rr.extend(tangents(camera(t, j), j) / 15.0)
            if j == 1:
                d = project(camera(t, j), cabinet[:, :3] * [-1, 1, 1]) - cabinet[:, 3:]
                rr.extend((d[1:3] / 12.0).ravel())
            if j == 2:
                d = project(camera(t, j), unfold(marks(pages, 6), -1, 6)) - right
                rr.extend((d[4:] / 12.0).ravel())
        return np.r_[rr, (t - rough) / sigma]

    q = least_squares(loss, rough, loss="soft_l1", max_nfev=240)
    assert q.success
    t = q.x
    frames = []
    for j, timestamp in enumerate(["36:14", "39:13", "39:18"]):
        side = 1 if j == 0 else -1
        p = camera(t, j)
        delta = err(t, j)
        shift = length(delta[np.isfinite(delta[:, 0])])
        piers = np.abs(tangents(p, j))
        item = {
            "timestamp": timestamp,
            "edges": legs[j],
            "modelEye": values(p[:3] * [side, 1, side]),
            "localRotationYXZ": values(p[3:6]),
            "fitPixels": stats(shift),
            "cornersPixels": stats(length(delta[:4])),
            "tangentFitPixels": stats(piers),
        }
        if j == 1:
            diff = project(p, cabinet[:, :3] * [-1, 1, 1]) - cabinet[:, 3:]
            item["cabinetCheckPixels"] = stats(length(diff[[0, 3]]))
        if j == 2:
            diff = project(p, unfold(marks(pages, 6), -1, 6)) - right
            item["adjacentCheckPixels"] = stats(length(diff[:4]))
        frames.append(item)
    return {
        "video": "https://www.youtube.com/watch?v=cOk9BnCo3ls",
        "frame": [1113, 626],
        "sharedFocalCxCyK1": values(t[18:]),
        "frames": frames,
    }


if __name__ == "__main__":
    report = {
        "plan": plan(Path(sys.argv[1])),
        "video": fit_cameras(
            json.loads((OUTPUT / "register.json").read_text())["pages"]
        ),
    }
    (HERE / "survey.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    )
