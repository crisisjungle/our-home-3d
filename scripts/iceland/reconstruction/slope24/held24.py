"""Additional summer stations. Reference derivatives stay in the local evidence folder."""

import hashlib
import os
from pathlib import Path

import cv2
import numpy as np
from depth import centre, depth
from geo import Ground, axes
from log22.pasture import fit as hillside
from scipy.optimize import least_squares
from views24 import H, K, W, fixed, game, read, remap, save

G = Ground(True)
cv2.setNumThreads(2)
cv2.setRNGSeed(214)
width = 1920


def describe(path):
    bgr = cv2.imread(str(path))
    height = round(bgr.shape[0] * width / bgr.shape[1])
    im = cv2.resize(
        cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY),
        (width, height),
        interpolation=cv2.INTER_AREA,
    )
    im = cv2.createCLAHE(2.5, (18, 14)).apply(im)
    keys, desc = cv2.SIFT_create(
        nfeatures=16400, contrastThreshold=0.016
    ).detectAndCompute(im, None)
    xy = np.array([p.pt for p in keys]) + 0.5
    return (
        xy,
        np.sqrt(desc / desc.sum(axis=1, keepdims=True)),
        im.shape,
        np.diag([width / bgr.shape[1], height / bgr.shape[0], 1.0]),
    )


def project(par, p):
    _u, _v, _z, a, b, r, f, k, dx, dy = par
    q = (p - par[:3]) @ axes(a, b, r).T
    x = q[:, :2] / q[:, 2:]
    return f * x * (1.0 + k * np.sum(x * x, axis=1, keepdims=True)) + np.array(
        [960.0 + dx, 640.0 + dy]
    )


def observe():
    init = np.array([14.0, -24.0, 21.45, -0.011, -0.083, -0.003, 1552.0, 0.0, 0.0, 0.0])
    image = K / "refs/field13/preview/g108.jpg"
    assert (
        hashlib.sha256(image.read_bytes()).hexdigest()
        == "b25b2bc1516771e9463d56d9c9a18a9e2c397c655af6f0af71a0cab66e41b500"
    )
    xy, desc, _, _ = describe(image)
    surf = G.points(-160, 622, 528, 2145, 1.1)[::-1].astype("f")
    matcher = cv2.BFMatcher(cv2.NORM_L2)

    def compare(key):
        q = fixed[key]
        other, od, shape, L = describe(K / q["source"])
        x, y, w, h = q["crop"]
        P = (
            L
            @ np.array([[w / 1600.0, 0, x], [0, h / 900.0, y], [0, 0, 1.0]])
            @ np.array(q["P"])
        )
        z = depth(surf, P, *shape[::-1])
        idx = matcher.match(od, desc)
        a = [
            p
            for p, r in matcher.knnMatch(desc, od, k=2)
            if p.distance < 0.861 * r.distance
            and idx[p.trainIdx].trainIdx == p.queryIdx
        ]
        src = other[[p.trainIdx for p in a]]
        dst = xy[[p.queryIdx for p in a]]
        j, i = np.int32(src[:, ::-1]).T
        r = z[j, i]
        pts = (np.c_[src * r[:, None], r] - P[:, 3]) @ np.linalg.inv(P[:, :3]).T
        residual = np.linalg.norm(project(init, pts) - dst, axis=1)
        kernel = np.ones((7, 7), "u1")
        jump = (cv2.dilate(z, kernel) - cv2.erode(z, kernel))[j, i]
        pick = (
            (pts[:, 2] > 35)
            & (pts[:, 2] < 462)
            & (r > 125)
            & (r < 4100)
            & (residual < 131)
            & (jump < 54.0)
        )
        print(
            key,
            len(a),
            np.count_nonzero(pick),
            np.median(project(init, pts[pick]) - dst[pick], 0),
        )
        return np.c_[pts[pick], dst[pick]]

    matches = {k: compare(k) for k in ["south98", "south99", "south82", "south100"]}
    save("far108.json", {k: q.tolist() for k, q in matches.items()})
    data = np.vstack([matches[k] for k in ["south98", "south99"]])

    def fun(par):
        residual = (project(par, data[:, :3]) - data[:, 3:]).ravel()
        regular = (par - init) / [
            4,
            4,
            1.4,
            0.137,
            0.098,
            0.031,
            178.0,
            0.082,
            12.0,
            12.0,
        ]
        return np.r_[residual, regular]

    best = init.copy()
    for step in (9.0, 2.0, 1.0):
        best = least_squares(fun, best, loss="soft_l1", f_scale=step, x_scale="jac").x
    print("estimate", best)
    checks = {}
    for k, data in matches.items():
        if len(data) < 3:
            continue
        err = np.linalg.norm(project(best, data[:, :3]) - data[:, 3:], axis=1)
        checks[k] = [len(data), *np.round(np.percentile(err, [25, 50, 80, 95]), 3)]
    print(checks)
    return {"pose": best.tolist(), "check": checks}


def saveheld():
    wd = Path.cwd()
    os.chdir(K)
    try:
        P = hillside()
    finally:
        os.chdir(wd)
    prior = observe()
    save("held.json", {"close141": P.tolist(), "summer108": prior})


def views():
    dest = Path("reference")
    dest.mkdir(exist_ok=True)
    extra = read("held.json")
    extra["summer108"] = read("joint108.json")
    img = cv2.imread(str(K / "refs/field13/originals/g141.jpg"))
    assert (
        hashlib.sha256((K / "refs/field13/originals/g141.jpg").read_bytes()).hexdigest()
        == "ff5e910087a4188e257220efddc79c03db7350ae89df32a0608ceb5299b2fe6e"
    )
    P = (
        np.diag([W / 4032.0, H / 2268.0, 1.0])
        @ np.array([[1.0, 0.0, 0.0], [0.0, 1.0, -648.0], [0.0, 0.0, 1.0]])
        @ np.array(extra["close141"])
    )
    im = cv2.resize(img[648:2916], (W, H), interpolation=cv2.INTER_AREA)
    answers = {"close141": (P, im)}
    e, n, z, yaw, pitch, roll, f, k, dx, dy = extra["summer108"]["pose"]
    crop = 1.026
    N = np.array(
        [
            [f * W / 1920.0 * crop, 0, W * 0.5 + dx * W / 1920.0 * crop],
            [0, f * W / 1920.0 * crop, (640.0 + dy - 24.0) * W / 1920.0 * crop],
            [0, 0, 1.0],
        ]
    )
    P = N @ axes(yaw, pitch, roll) @ np.column_stack([np.eye(3), -np.array([e, n, z])])
    im = remap(
        cv2.imread(str(K / "refs/field13/preview/g108.jpg")),
        [f, 960.0 + dx, 640.0 + dy],
        N,
        [k],
    )
    answers["summer108"] = (P, im)
    poses = read("views.json")
    control = read("controls.json")
    for key, (P, im) in answers.items():
        cv2.imwrite(str(dest / (key + ".jpg")), im, [cv2.IMWRITE_JPEG_QUALITY, 97])
        v = game(P)
        poses[key] = [v, v, 2]
        control[key] = {"P": P.tolist(), "eye": centre(P).tolist(), "group": "extra"}
    save("fieldviews.json", poses)
    save("fieldposes.json", control)
    save("camera108.json", {"summer108": poses["summer108"]})


if __name__ == "__main__":
    saveheld()
