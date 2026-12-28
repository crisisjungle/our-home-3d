"""Vertical contact intervals of the generated drystone mesh, local ENH."""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates

A = Path(sys.argv[1])
pieces = np.fromfile(A / "pieces.bin", "<f4").reshape(-1, 10)
grid = np.fromfile(A / "hill.bin", "<f4").reshape(177, 193)
scale = 108
X0 = -100
Y0 = 572


def piece(q):
    xyz = pieces[pieces[:, 0] == q, 1:].reshape(-1, 3, 3).astype(float)
    xyz[..., :2] = (xyz[..., :2] - [X0, Y0]) * scale
    x, y = np.floor(xyz[..., :2].min((0, 1))).astype(int)
    X, Y = np.ceil(xyz[..., :2].max((0, 1))).astype(int) + 1
    up = np.full((Y - y, X - x), -np.inf, "f")
    low = np.full_like(up, np.inf)
    for A, B, C in xyz:
        left, bottom = np.floor(np.minimum(np.minimum(A, B), C)[:2]).astype(int)
        right, top = np.ceil(np.maximum(np.maximum(A, B), C)[:2]).astype(int) + 1
        a, b, c = B - A
        d, e, f = C - A
        det = a * e - d * b
        if abs(det) < 1e-9:
            continue
        u = np.arange(left, right)[None, :] - A[0]
        v = np.arange(bottom, top)[:, None] - A[1]
        s = (u * e - v * d) / det
        t = (v * a - u * b) / det
        mask = (s >= -0.00001) & (t >= -0.00001) & (s + t <= 1.00001)
        slice0 = np.s_[bottom - y : top - y, left - x : right - x]
        z = s * c + t * f + A[2]
        np.maximum(up[slice0], z, out=up[slice0], where=mask)
        np.minimum(low[slice0], z, out=low[slice0], where=mask)
    j, i = np.mgrid[y:Y, x:X]
    terrain = map_coordinates(grid, [j * (8 / scale), i * (8 / scale)], order=1)
    depth = np.maximum(0, np.minimum(up - low, terrain - low))
    return x, y, X, Y, up, low, float(depth.max()), int(np.sum(depth > 0.002))


def contact(q, r):
    x, y, X, Y = q[:4]
    a, b, c, d = r[:4]
    l = max(x, a)
    g = max(y, b)
    h = min(X, c)
    t = min(Y, d)
    if l >= h or g >= t:
        return 0.0
    i = np.s_[g - y : t - y, l - x : h - x]
    j = np.s_[g - b : t - b, l - a : h - a]
    h1 = np.minimum(q[4][i], r[4][j])
    h2 = np.maximum(q[5][i], r[5][j])
    return float((h1 - h2).max())


g = {k: piece(k) for k in range(-2, int(pieces[:, 0].max()) + 1)}
anchors = {k for k, v in g.items() if k >= 0 and v[-1] >= 4}
print("stones", len(g) - 2, "touching ground directly", len(anchors))
known = anchors.copy()
unseen = {k for k in g if k >= 0} - known
for j in range(len(g)):
    use = {i for i in unseen if any(contact(g[i], g[k]) > 0.002 for k in anchors)}
    if not use:
        break
    unseen -= use
    anchors = use
    known |= use
    print("course", j + 2, len(use))
for k in [-1, -2]:
    anchor = max((round(contact(g[k], g[i]), 4), i) for i in g if i >= 0)
    print("attachment", k, anchor)
    if k == -1:
        assert anchor[0] > 0.002
    else:
        assert g[k][-1] >= 4
print("detached", sorted(unseen)[:20])
assert not unseen


# Original pixel centres in 384x192 obliques. Two visible wall points
# (second is a direction only), then four roof corners in perimeter order.
marks = {
    "arc01": [[45, 72], [58, 88], [20, 101], [79, 91], [74, 88], [13, 97]],
    "arc07": [[160, 73], [179, 89], [153, 101], [212, 91], [210, 88], [147, 97]],
    "row13": [[146, 73], [174, 89], [159, 102], [218, 91], [212, 88], [153, 98]],
    "arc18": [[131, 73], [170, 90], [168, 102], [226, 91], [219, 87], [160, 98]],
    "row23": [[120, 73], [168, 93], [182, 102], [229, 91], [221, 88], [169, 99]],
    "row27": [[104, 73], [167, 92], [185, 102], [232, 91], [224, 88], [172, 99]],
    "farm806": [None, None, [163, 86], [220, 83], [214, 80], [158, 82]],
    "farm809": [None, None, [165, 86], [219, 83], [214, 81], [158, 83]],
}
views = json.loads(Path(__file__).with_name("entry-views.json").read_text())


def projection(k):
    e, n, h, x, y, z, fov, roll, cx, cy = views["box" + k][0]
    d = np.array([x - e, y - n, z - h])
    d /= np.linalg.norm(d)
    r = np.cross(d, [0.0, 0.0, 1.0])
    r /= np.linalg.norm(r)
    u = np.cross(r, d)
    a, b = np.cos(roll), np.sin(roll)
    f = 96 / np.tan(np.deg2rad(fov * 0.5))
    M = np.array(
        [
            (a * r + b * u) * f + (191.5 + 384 * cx) * d,
            (b * r - a * u) * f + (95.5 + 192 * cy) * d,
            d,
        ]
    )
    return np.column_stack((M, -M @ [e, n, h]))


cam = {k: projection(k) for k in marks}


def project(k, xyz):
    M = cam[k]
    p = xyz @ M[:, :3].T + M[:, 3]
    return p[:, :2] / p[:, 2:]


def angle(uv):
    x, y = uv[1] - uv[0]
    return np.rad2deg(np.arctan2(y, x))


def delta(a, b):
    return abs((angle(a) - angle(b) + 90) % 180 - 90)


def roof(p):
    e, n, h, theta, w, d = p
    x = np.array([[-w, -d], [w, -d], [w, d], [-w, d]]) * 0.5
    a, b = np.cos(theta), np.sin(theta)
    return np.c_[x @ [[a, b], [-b, a]] + [e, n], np.full(4, h)]


def line(p):
    e, n, h, s, t = p
    return np.array([[e, n, h], [e + 13 * s, n - 13, h + 13 * t]])


def solve(seq):
    from scipy.optimize import least_squares

    def shed(p):
        corners = np.vstack([project(k, roof(p)) - marks[k][2:] for k in seq])
        return np.r_[corners.ravel(), (p[4] - 6.058) / 0.23, (p[5] - 2.438) / 0.18]

    def wall(p):
        out = []
        for k in seq:
            if marks[k][0] is None:
                continue
            a, b = project(k, line(p))
            u = (b - a) / np.linalg.norm(b - a)
            r = marks[k][1] - a
            out.extend(a - marks[k][0])
            out.append(1.2 * (r[0] * u[1] - r[1] * u[0]))
        return out

    a = least_squares(shed, [-91.5, 575, 19, 0.2, 6, 2.4], loss="soft_l1")
    b = least_squares(wall, [-97, 591, 17.8, 0.38, 0.013], loss="soft_l1")
    print(
        len(seq),
        "views, roof ENH angle length depth",
        a.x.round(3),
        "wall ENH dE dH",
        b.x.round(3),
    )


def local(frame, ends):
    e, n = np.array(ends).T
    wall = np.c_[
        e, n, 0.636 + map_coordinates(grid, [(n - Y0) * 8, (e - X0) * 8], order=1)
    ]
    rows = []
    for k, data in marks.items():
        if data[0] is None:
            continue
        anchor = np.array(data[:2])
        observed = np.array(data[2:])
        u = project(k, wall)
        p = project(k, roof(frame))
        shift = (p - observed).mean(0)
        rows.append(
            [
                delta(u, anchor),
                delta(observed, p),
                np.mean(np.linalg.norm(p - observed - shift, axis=1)),
                np.linalg.norm(u[0] - anchor[0] - shift),
            ]
        )
    print(
        "median wall, shed (deg) and corners, start (px)", np.median(rows, 0).round(2)
    )


solve(list(marks)[:6])
solve(list(marks))
local([-91.52, 575.91, 19.32925, 0, 5.46, 2.39], [[-94.63, 584.62], [-78.63, 583.1]])
local(
    [-91.52, 575.91, 19.32925, 0.406, 6.04, 2.42], [[-96.05, 592.71], [-90.08, 577.79]]
)
