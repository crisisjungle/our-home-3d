"""Fit the 2013 and 2014 jamb photographs on their own glazing controls."""

from hashlib import sha256

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from common import (
    CHECK,
    SILL,
    SOURCE,
    WORK,
    absolute,
    flat,
    load,
    loc,
    local,
    plate,
    project,
    reports,
    save,
)

# Picks on 670-pixel proofs. Only the initial pose uses them.
marks = {
    17: [
        (0, 0, 220, 1018),
        (4, 0, 298, 1013),
        (6, 0, 341, 1011),
        (8, 0, 386, 1009),
        (12, 0, 476, 1006),
        (0, 4, 222, 830),
        (4, 4, 301, 818),
        (6, 4, 344, 812),
        (8, 4, 388, 803),
        (12, 4, 476, 793),
        (0, 10, 223, 553),
        (8, 10, 388, 501),
        (12, 10, 471, 478),
    ],
    18: [
        (0, 0, 131, 961),
        (4, 0, 233, 945),
        (6, 0, 296, 931),
        (8, 0, 359, 922),
        (12, 0, 506, 895),
        (0, 4, 142, 751),
        (4, 4, 247, 730),
        (6, 4, 301, 710),
        (8, 4, 360, 687),
        (12, 4, 489, 644),
        (0, 10, 160, 535),
        (4, 10, 247, 495),
        (8, 10, 350, 442),
        (12, 10, 457, 388),
    ],
}
extra = {
    17: ("© José Luiz Bernardes Ribeiro · 2014", "c/c9/Stained_glass_window_-_Duomo_-_Milan_2014.jpg"),
    18: ("Max_Ryazanov · 2013", "4/48/Milan_Cathedral_2013-09-18_(06).jpg"),
}


def calibrate(j):
    from survey import scan

    im = plate(j)
    h, w = im.shape[:2]
    if j == 17:
        x0 = np.r_[40.5, 1.6 - SILL, 36.0, 0.84, 0.302, 0.0, w * 3.65, w * 0.5, h * 0.5, 0.001]
        sd = np.r_[4.0, 0.18, 4.0, 0.09, 0.104, 0.04, w * 0.24, w * 0.095, h * 0.097, 0.015]
    else:
        x0 = np.r_[13.0, 1.6 - SILL, 14.0, 0.71, 0.586, 0.045, w * 1.43, w * 0.5, h * 0.5, -0.015]
        sd = np.r_[4.0, 0.25, 3.0, 0.11, 0.17, 0.08, w * 0.12, w * 0.044, h * 0.046, 0.031]
    pts = np.asarray(marks[j])
    uv = pts[:, 2:] * w / 670

    def seed(x):
        return np.r_[((project(x, flat(pts[:, :2]), 0.038) - uv) * 670 / (w * 3.6)).ravel(), (x - x0) / sd]

    p = least_squares(seed, x0, x_scale="jac", loss="soft_l1", f_scale=1.4).x
    G = im.max(2)
    if j == 17:
        G = np.uint8(np.maximum(G.astype(float) - 26, 0))

    def refine(p):
        obs = scan(p, G)
        assert len(obs) > 100
        train = np.arange(len(obs)) % 5 != 3
        xyz = flat(obs[:, 1:3])
        d = np.where(obs[:, 0] == 1, 0.032, np.where(obs[:, 1] % 2 == 1, 0.035, 0.042))

        def err(x):
            return ((project(x, xyz, d) - obs[:, 5:7]) * obs[:, 7:9]).sum(1)

        def cost(x):
            q = absolute(x[:3])
            diff = 1.93 - np.hypot(q[0] - 126.4, q[2] - 9.6)
            f = 0 if j == 17 else np.maximum(0, diff) / 0.004
            prior = (x - x0) / sd
            prior[1] *= 7.5
            if j == 17:
                prior[9] *= 3
            return np.r_[err(x)[train] / (3.2 * w / 2800), prior * 1.64, f]

        b = least_squares(cost, p, x_scale="jac", loss="soft_l1", f_scale=1.5).x
        return b, reports(err(b), train)

    for _ in range(10):
        p, bounds = refine(p)
    assert bounds["reserved"][1] < 2.0
    print("camera", j, absolute(p[:3]), bounds)
    return {
        "camera": p.round(10).tolist(),
        "location": absolute(p[:3]).round(5).tolist(),
        "errors_px": bounds,
    }


def verify():
    catalog = {}
    for j, (author, path) in extra.items():
        name = loc(j)
        a = plate(j)
        data = (WORK / name).read_bytes()
        assert data[:2] == b"\xff\xd8" and data[-2:] == b"\xff\xd9"
        digest = sha256(data).hexdigest()
        if (SOURCE / "photographs.json").exists():
            assert load("photographs")[str(j)]["sha256"] == digest
        catalog[j] = {
            "author": author,
            "file": "milan/" + name,
            "license": "CC BY-SA 3.0",
            "page": "https://commons.wikimedia.org/wiki/File:" + path.split("/")[-1],
            "url": "https://upload.wikimedia.org/wikipedia/commons/" + path,
            "size": list(a.shape[:2][::-1]),
            "sha256": digest,
        }
        cv.imwrite(
            str(CHECK / f"camera{j}.jpg"),
            cv.resize(a, (670, round(670 * a.shape[0] / a.shape[1])), interpolation=cv.INTER_AREA),
        )
    save("photographs", catalog)


def stay(p):
    marks = np.array([[240, 108.5], [370, 132.0], [486, 153.0]])

    def error(a, h):
        v = np.array([a, [136.781565, 19.2]])
        q = local(np.c_[v[:, 0], np.full(2, h[0]), v[:, 1]])
        xy = project(p, q[:, :2], q[:, 2]) * 670 / 1564.0
        return np.polyval(np.polyfit(xy[:, 0], xy[:, 1], 1), marks[:, 0]) - marks[:, 1]

    result = {"width": 670, "marks": marks.tolist()}
    for a, k in [([134.4, 9.6], "adjacent"), ([149.684, 7.421359], "across")]:
        res = least_squares(lambda h, a=a: error(a, h), [23.74])
        result[k] = {"height": round(float(res.x[0]), 4), "error": res.fun.round(4).tolist()}
    print(result)
    return result


if __name__ == "__main__":
    verify()
    p = {j: calibrate(j) for j in [17, 18]}
    p[17]["stay"] = stay(np.asarray(p[17]["camera"]))
    save("cameras", p)
