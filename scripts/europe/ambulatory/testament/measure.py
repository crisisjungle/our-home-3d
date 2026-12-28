"""Measure Milan V21, using its own transoms and mullions.

Coordinates in metres at the glass. +u is right in an interior elevation,
+y is up from the sill, +d is towards the nave. Real camera files can be
cropped. An inferred principal point is not an EXIF camera measurement.
"""

import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[3] / "web/europe/inside/ambulatory/testament"
WORK = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path.cwd().parent
QA = WORK / "testament"
QA.mkdir(exist_ok=True)
ROOM = json.loads((OUT.parent / "opening.json").read_text())
WIDTH = ROOM["width"]
PITCH = WIDTH / 12.0
STEP = 1.168
SILL = ROOM["sill"]
Z = ROOM["z"]
cv.setNumThreads(3)


def image(code, limit=0):
    file = WORK / f"choir{code}-full.jpg" if isinstance(code, int) else WORK / code
    a = cv.imread(str(file), cv.IMREAD_COLOR)
    if a is None:
        raise FileNotFoundError(file)
    if limit and max(a.shape[:2]) > limit:
        f = limit / max(a.shape[:2])
        return cv.resize(a, None, fx=f, fy=f, interpolation=cv.INTER_AREA)
    return a


def flat(q):
    xy = np.asanyarray(q)
    return (xy - [6, 0]) * [PITCH, STEP]


def homogeneous(H, q):
    points = np.asarray(q)
    v = points @ H[:, :2].T + H[:, 2]
    return v[..., :2] / v[..., 2, None]


def seed():
    # Interior plate 4 by Zairon, measured at width 738.
    xy = np.array([[177, 934], [525, 877], [493, 313], [225, 454]], float) * 3228.0 / 738.0
    q = [[0, 0], [12, 0], [12, 1 / 0.0912], [0, 1 / 0.0912]]
    # The left and right ends are skewed by a few pixels and tapered
    # at the taller ribs. Snap to the actual dark intervals below.
    H = cv.getPerspectiveTransform(np.float32(q), np.float32(xy))
    H = H @ np.array([[1.031, 0.011, -0.127], [0, 0.993, -0.034], [0, 0, 1.0]])
    return H / H[2, 2]


def strips(H, src):
    data = []
    for axis, probes in enumerate(
        (
            [
                (x, y + 0.5)
                for y in range(11)
                for x in range(1, 12)
                if y < 4 or 7 < y < 10 or 4 <= x <= 8 and y < 10 or y == 10 and (x < 4 or x > 8)
            ],
            [
                (x + 0.5, y)
                for y in range(1, 12)
                for x in range(12)
                if y < 5 or 8 <= y <= 10 or 4 <= x < 8 and y < 11 or y == 11 and (x < 4 or x >= 8)
            ],
        )
    ):
        q = np.array(probes)
        # Measure profiles perpendicular to the projected post. Use the
        # middle of the clear light on the orthogonal axis to avoid bosses.
        t = np.linspace(-0.36, 0.36, 241)
        along = np.linspace(-0.262, 0.262, 64)
        uv = np.stack(np.meshgrid(t, along, indexing="ij"), -1)
        loc = q[:, None, None, :] + uv[None, :, :, :: 1 - 2 * axis]
        ij = homogeneous(H, loc)
        mapx = np.float32(ij.reshape(-1, len(along), 2))
        b = cv.remap(src, mapx, None, cv.INTER_LINEAR).max(2).reshape(*ij.shape[:3])
        field = gaussian_filter1d(np.clip((b.astype("f") - 15) / 84.0, 0, 1.0).mean(2), 1.98, axis=1)
        for i, line in enumerate(field):
            # The dark valley may be asymmetrical. Bound both edges
            # independently instead of following its darkest point.
            m = np.argmin(line + 0.17 * (t / 0.185) ** 2)
            threshold = 0.5 * (line[m] + min(0.92, np.mean(np.partition(line, -36)[-36:])))
            if threshold - line[m] < 0.13:
                continue
            l = r = m
            while l > 0 and line[l] < threshold:
                l -= 1
            while r < len(line) - 1 and line[r] < threshold:
                r += 1
            w = t[r] - t[l]
            center = 0.5 * (t[l] + t[r])
            if (
                l <= 2
                or r >= len(t) - 3
                or not (0.018 < w < (0.195 if axis else 0.595))
                or abs(center) > 0.204
            ):
                continue
            axis_step = np.eye(2)[axis]
            sample = q[i] + axis_step * center
            base, _tip, a, b = homogeneous(
                H, [sample, sample + axis_step, sample + axis_step[::-1], sample + axis_step * 0.1]
            )
            path = a - base
            n = np.array([-path[1], path[0]]) / np.linalg.norm(path)
            if n @ (b - base) < 0:
                n *= -1
            data.append([axis, *q[i], center, w, *base, *n])
    return np.array(data)


def observed():
    src = image(64)
    H = seed()
    for _ in range(5):
        obs = strips(H, src)

        def cost(x, obs=obs):
            pred = homogeneous(np.r_[x, 1].reshape(3, 3), obs[:, 1:3])
            return np.sum((pred - obs[:, 5:7]) * obs[:, 7:9], 1)

        fit = least_squares(cost, H.flatten()[:8], loss="soft_l1", f_scale=2.4)
        H = np.r_[fit.x, 1.0].reshape(3, 3)
    return H, strips(H, src)


def project(p, plane, z=0):
    xy = np.asarray(plane)
    ray = np.concatenate([xy - p[:2], np.broadcast_to(z, xy.shape[:-1])[..., None] - p[2]], -1)
    local = ray @ Rotation.from_euler("YXZ", p[3:6]).as_matrix()
    uv = local[..., :2] / (-local[..., 2, None])
    r2 = np.sum(uv * uv, -1, keepdims=True)
    return p[7:9] + uv * (1 + p[9] * r2) * [p[6], -p[6]]


def unproject(p, pixel, z=0):
    q = (np.asarray(pixel) - p[7:9]) / [p[6], -p[6]]
    uv = q.copy()
    for _ in range(7):
        uv = q / (1 + p[9] * np.sum(uv * uv, -1, keepdims=True))
    v = (
        np.concatenate([uv, -np.ones(uv.shape[:-1] + (1,))], -1)
        @ Rotation.from_euler("YXZ", p[3:6]).as_matrix().T
    )
    return p[:2] + v[..., :2] * (z - p[2]) / v[..., 2, None]


def parameters(H):
    # Derive a starting camera from the planar map. Factorisation uses
    # +Z out of the glass (toward the camera) and a Three.js -Z view.
    A = np.array([[1 / PITCH, 0, 6], [0, 1 / STEP, 0], [0, 0, 1.0]])
    f = 4625.0
    K = np.array([[f, 0, -1614], [0, -f, -2218], [0, 0, -1]])
    R = np.linalg.inv(K) @ H @ A
    R *= 2 / (np.linalg.norm(R[:, 0]) + np.linalg.norm(R[:, 1]))
    t = R[:, 2].copy()
    R[:, 2] = np.cross(R[:, 0], R[:, 1])
    U, _S, V = np.linalg.svd(R)
    Q = U @ V
    return np.r_[-Q.T @ t, Rotation.from_matrix(Q.T).as_euler("YXZ"), f, 1614, 2218, 0]


def stats(errors):
    return np.round(
        [len(errors), np.median(abs(errors)), np.percentile(abs(errors), 90), np.sqrt(np.mean(errors**2))],
        3,
    )


def source(code):
    if code == 40 or code == 39:
        return f"art{code}-full.jpg"
    if code == 153:
        return "choirWalls/da153.jpg"
    if code == 7:
        return "east7.jpg"
    if code == 54 or code == 55:
        return "choir54-1920.jpg" if code == 54 else "choir55-1280.jpg"
    return f"choir{code}-full.jpg"


def write(filename, data):
    (HERE / (filename + ".json")).write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def read(filename):
    return json.loads((HERE / (filename + ".json")).read_text())


def camera(i):
    return np.array(read("survey")["cameras"][str(i)])
