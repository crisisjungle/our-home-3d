"""Fit each camera to its own sight lines. A pixel in a post is a
constraint normal to that post, not a point measured in both axes.
"""

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares

from baseline import (
    PITCH,
    QA,
    SILL,
    STEP,
    flat,
    homogeneous,
    image,
    project,
    reports,
    room,
    source,
    stats,
    write,
)

# Hand-read intersections at 500 px. They initialise the fit only.
marks = {
    5: (
        np.array(
            [
                [0, 0, 14, 594],
                [2, 0, 173, 595],
                [4, 0, 331, 595],
                [6, 0, 477, 596],
                [8, 0, 630, 599],
                [10, 0, 785, 600],
                [12, 0, 946, 603],
                [0, 4, 121, 257],
                [6, 4, 478, 257],
                [12, 4, 838, 257],
                [0, 8, 184, 40],
                [6, 8, 477, 40],
                [12, 8, 783, 40],
            ]
        )
        * [1, 1, 500 / 960, 500 / 960]
    ).tolist(),
    19: (
        np.array(
            [
                [0, 0, 77, 889],
                [4, 0, 187, 873],
                [6, 0, 252, 863],
                [8, 0, 320, 857],
                [12, 0, 469, 839],
                [0, 4, 99, 671],
                [6, 4, 261, 633],
                [12, 4, 454, 578],
                [0, 10, 127, 402],
                [6, 10, 268, 356],
                [12, 10, 440, 274],
            ]
        )
        * [1, 1, 5 / 6, 5 / 6]
    ).tolist(),
    65: [
        [0, 0, 159, 767],
        [12, 0, 368, 749],
        [12, 11, 363, 329],
        [0, 11, 168, 389],
        [6, 0, 247, 758],
        [6, 10, 251, 400],
    ],
    29: [
        [0, 0, 36, 645],
        [2, 0, 87, 637],
        [4, 0, 146, 624],
        [6, 0, 220, 608],
        [8, 0, 297, 594],
        [10, 0, 393, 571],
        [12, 0, 489, 550],
        [0, 4, 88, 467],
        [4, 4, 177, 434],
        [6, 4, 231, 406],
        [8, 4, 294, 389],
        [12, 4, 440, 330],
        [0, 10, 131, 307],
        [12, 10, 386, 167],
    ],
    32: [
        [2, 0, 59, 589],
        [4, 0, 155, 593],
        [6, 0, 257, 596],
        [8, 0, 359, 598],
        [10, 0, 458, 599],
        [0, 4, 34, 382],
        [4, 4, 181, 382],
        [6, 4, 258, 384],
        [8, 4, 333, 384],
        [12, 4, 484, 385],
        [0, 10, 99, 215],
        [6, 10, 257, 215],
        [12, 10, 420, 216],
    ],
    33: [
        [2, 0, 57, 620],
        [4, 0, 154, 624],
        [6, 0, 256, 629],
        [8, 0, 356, 633],
        [10, 0, 451, 636],
        [0, 4, 36, 410],
        [4, 4, 181, 414],
        [6, 4, 257, 417],
        [8, 4, 332, 420],
        [12, 4, 478, 422],
        [0, 10, 102, 239],
        [6, 10, 259, 246],
        [12, 10, 413, 251],
    ],
}


def starting(code, w, h):
    if code == 65:
        init = np.r_[40.5, 1.6 - SILL, 36.0, 0.84, 0.302, 0.0, w * 3.65, w * 0.5, h * 0.5, 0.001]
        sd = np.r_[3.0, 0.18, 3.0, 0.09, 0.097, 0.04, w * 0.18, w * 0.071, h * 0.067, 0.015]
    elif code == 5:
        init = np.r_[0.02, 1.58 - SILL, 8.9, 0.0, 0.649, 0.009, w * 1.077, w * 0.5, h * 0.5, -0.017]
        sd = np.r_[1.18, 0.228, 1.44, 0.084, 0.135, 0.054, w * 0.052, w * 0.023, h * 0.04, 0.037]
    elif code == 19:
        init = np.r_[12.0, 1.6 - SILL, 11.0, 0.71, 0.612, 0.045, w * 1.78, w * 0.5, h * 0.5, -0.015]
        sd = np.r_[4.0, 0.25, 3.0, 0.11, 0.17, 0.08, w * 0.12, w * 0.043, h * 0.073, 0.031]
    else:
        init = np.r_[
            3.41 if code == 29 else -0.2,
            1.54 - SILL,
            9.55,
            0.349 if code == 29 else 0.0,
            0.772,
            0.0,
            w * 1.152,
            w * 0.5,
            h * 0.5,
            -0.047,
        ]
        sd = np.r_[2.5, 0.255, 2.2, 0.33, 0.17, 0.064, w * 0.05, w * 0.016, h * 0.013, 0.039]
    pts = np.asarray(marks[code])
    uv = pts[:, 2:] * w / 500.0

    def loss(x):
        return np.r_[
            ((project(x, flat(pts[:, :2]), 0.038) - uv) * 500 / (w * 3.6)).ravel(), (x - init) / sd
        ]

    q = least_squares(loss, init, x_scale="jac", loss="soft_l1", f_scale=1.4).x
    return q, sd


def scan(p, im):
    # Sample in the corrected local frame. In particular, mark the entire
    # width by the lower panes rather than using the full-frame diagonal.
    data = []
    for axis in [0, 1]:
        sites = [
            (x, y + 0.5)
            for y in range(11)
            for x in range(1, 12)
            if y < 4 or 4 <= x <= 8 and y < 10 or y in (8, 9) or y == 10 and (x < 4 or x > 8)
        ]
        if axis:
            sites = [
                (x + 0.5, y)
                for y in range(1, 12)
                for x in range(12)
                if y < 5 or y >= 8 and (y < 11 or not 4 <= x <= 7) or 4 <= x <= 7 and y < 11
            ]
        q = np.asarray(sites)
        t = np.linspace(-0.391, 0.391, 239)
        a = np.linspace(-0.246, 0.246, 50)
        uv = (
            q[:, None, None, :]
            + np.stack(np.meshgrid(t, a, indexing="ij"), -1)[None, :, :, :: 1 - 2 * axis]
        )
        ij = project(p, flat(uv), 0.037)
        G = cv.remap(im, np.float32(ij.reshape(-1, len(a), 2)), None, cv.INTER_LINEAR)
        b = np.mean(np.clip((G.reshape(*ij.shape[:3]).astype("f") - 9) / 83.0, 0, 1), axis=2)
        field = gaussian_filter1d(b, 1.8, axis=1)
        for cell, line, ip in zip(q, field, ij):
            m = np.argmin(line + 0.19 * (t / 0.17) ** 2)
            thresh = (line[m] + min(0.93, np.mean(np.partition(line, -36)[-36:]))) * 0.5
            if thresh - line[m] < 0.137:
                continue
            l = r = m
            while l > 0 and line[l] < thresh:
                l -= 1
            while r < len(t) - 1 and line[r] < thresh:
                r += 1
            if l <= 3 or r >= len(t) - 4:
                continue
            width = t[r] - t[l]
            if not (0.018 < width < (0.216 if axis else 0.606)):
                continue
            if np.any(ip[l : r + 1] < -0.5) or np.any(ip[l : r + 1] > (np.array(im.shape[::-1]) - 0.5)):
                continue
            center = 0.5 * (t[l] + t[r])
            if abs(center) > 0.216:
                continue
            xy = flat(cell + np.eye(2)[axis] * center)
            first, end = project(p, np.array([xy, xy + np.eye(2)[1 - axis] * 0.01]), 0.037)
            d = end - first
            data.append([axis, *cell, center, width, *first, *([1, -1] * d[::-1] / np.linalg.norm(d))])
    return np.asarray(data)


def fit(code, im, log=False):
    h, w = im.shape[:2]
    p, sd = starting(code, w, h)
    x0 = p.copy()
    x0[1] = 1.57 - SILL
    if code == 5:
        x0[6:10] = [w * 1.077, w * 0.5, h * 0.5, -0.017]
    elif code == 19:
        x0[6:10] = [w * 1.78, w * 0.5, h * 0.5, -0.015]
    else:
        x0[6:10] = [w * (3.65 if code == 65 else 1.152), w / 2, h / 2, 0.001 if code == 65 else -0.047]
    G = im.max(2)
    if code == 19:
        G = np.clip(G.astype(float) - 69.0, 0, 255).astype(np.uint8)
    if log:
        print("seed", p.round(4))

    def solve(obs, p, free=False):
        train = np.arange(len(obs)) % 5 != 3

        def err(q):
            xy = flat(obs[:, 1:3])
            xy[:, 1] = obs[:, 2] * q[10]
            d = np.where(obs[:, 0] == 1, 0.032, np.where(obs[:, 1] % 2 == 1, 0.035, 0.042))
            return np.sum((project(q[:10], xy, d) - obs[:, 5:7]) * obs[:, 7:9], axis=1)

        def loss(q):
            return np.r_[
                err(q)[train] / (2.34 * w / 2800),
                (q[:10] - x0) / sd,
                (q[10] - STEP) / (0.023 if free else 1e-6),
            ]

        point = least_squares(loss, np.r_[p[:10], STEP], loss="soft_l1", f_scale=1.54, x_scale="jac").x
        return point, reports(err(point), train)

    for i in range(5):
        obs = scan(p, G)
        q, outcome = solve(obs, p)
        p = q[:10]
        if log:
            print("axis", i, p.round(4), outcome)
    estimate, free = solve(obs, p, True)
    print("est", code, round(float(estimate[10]), 6), np.round(room(p[:3]), 4), outcome)
    return p, dict(**outcome, testStep_m=float(estimate[10]), testStepFit=free), obs


def sample(im, p, name, zoom=92):
    x, y = np.meshgrid(
        (np.arange(10 * zoom) + 0.5) / zoom - 5.0, 23.0 - (np.arange(23 * zoom) + 0.5) / zoom
    )
    uv = project(p, np.stack([x, y], -1))
    frame = cv.remap(im, np.float32(uv), None, cv.INTER_LINEAR)
    cv.imwrite(str(QA / (name + ".jpg")), frame, [1, 96])


def sections(poses, observations):
    # Low-angle and oblique indoor observations are complementary.
    # Avoid treating a post's full silhouette as the width of its face.
    results = {}
    for axis, mod, name in [(0, 0, "major"), (0, 1, "minor"), (1, 0, "iron")]:
        angles = []
        for code, obs in observations.items():
            p = poses[code]
            for dim, x, y, _, width, *_rest in obs:
                if axis != dim or not axis and x % 2 != mod:
                    continue
                slope = abs((flat([x, y])[axis] - p[axis]) / p[2])
                angles.append([slope, width * [PITCH, STEP][axis]])
        sample = np.asarray(angles)

        def loss(x, sample=sample):
            return sample[:, 0] * x[0] + x[1] - sample[:, 1]

        fit = least_squares(loss, [0.07, 0.18], loss="soft_l1", f_scale=0.011)
        results[name] = {
            "depth": round(fit.x[0], 6),
            "face": round(fit.x[1], 6),
            "scatter_mm": stats(fit.fun * 1000).tolist(),
        }
    return results


def features(im):
    g = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    g = cv.createCLAHE(1.59, (11, 12)).apply(g)
    k, d = cv.SIFT_create(nfeatures=6400, contrastThreshold=0.012).detectAndCompute(g, None)
    return np.float32([x.pt for x in k]), d


def detail(code, p):
    # Carlo Dell'Orto's 105 mm photograph. Locate its leftmost three
    # columns against a wider exposure, excluding the adjacent register.
    from baseline import grid

    r = image(source(3))
    h, w = r.shape[:2]
    base = image(source(code))
    W, H = 1264, 1012
    xy = grid(-6 * PITCH, -2.35 * PITCH, 2 * STEP, 4 * STEP, W, H)
    px = project(p, xy)
    frame = cv.remap(base, np.float32(px), None, cv.INTER_CUBIC)
    points, desc = features(frame)
    reduced = image(source(3), 1700)
    target, features3 = features(reduced)
    scale = w / reduced.shape[1]
    m = cv.BFMatcher().knnMatch(desc, features3, k=2)
    good = [i for i, j in m if i.distance < 0.76 * j.distance]
    u = points[[i.queryIdx for i in good]]
    v = (target[[i.trainIdx for i in good]] + 0.5) * scale - 0.5
    real = (u + 0.5) * [PITCH * 3.65 / W, -2 * STEP / H] + [-6 * PITCH, 4 * STEP]
    mask = np.arange(len(u)) % 5 != 1
    matrix, coarse = cv.findHomography(u[mask], v[mask], cv.USAC_MAGSAC, w * 0.009)
    assert coarse.sum() > 88
    check = np.linalg.norm(homogeneous(matrix, u) - v, axis=1) < w * 0.009
    train = mask & check
    x0 = np.r_[-2.79, 1.59 - SILL, 9.21, 0.082, 0.698, 0.026, w * 4.46, w * 0.5, h * 0.5, 0.0]
    sd = np.r_[1.0, 0.173, 1.3, 0.18, 0.12, 0.045, w * 0.31, w * 0.035, h * 0.042, 0.023]

    def err(x):
        return project(x, real) - v

    def loss(x):
        return np.r_[err(x)[train].ravel() / (w * 0.00265), (x - x0) / sd]

    q = least_squares(loss, x0, loss="soft_l1", x_scale="jac").x
    errors = np.linalg.norm(err(q), axis=1)
    print("105 mm detail", code, q.round(4), room(q[:3]), stats(errors[~mask]))
    assert np.median(errors[~mask]) < w * 0.005
    return q, {
        "training": stats(errors[train]).tolist(),
        "reserved": stats(errors[~mask]).tolist(),
        "matchedTo": code,
    }


def calibrate():
    cameras = {}
    residuals = {}
    observed = {}
    for code in (19, 65, 29, 32, 5):
        im = image(source(code))
        p, residuals[code], obs = fit(code, im)
        cameras[code] = p
        if code in (65, 29, 32, 5):
            observed[code] = obs
        sample(im, p, "camera" + str(code), 80)
        assert residuals[code]["reserved"][1] < 4.0
    cameras[3], residuals[3] = detail(5, cameras[5])
    cuts = sections(cameras, observed)
    print("mouldings", cuts)
    write(
        "survey",
        {
            "cameras": {c: q.round(10).tolist() for c, q in cameras.items()},
            "walls": {c: room(q[:3]).round(6).tolist() for c, q in cameras.items()},
            "errors_px": residuals,
            "sections": cuts,
        },
    )


if __name__ == "__main__":
    calibrate()
