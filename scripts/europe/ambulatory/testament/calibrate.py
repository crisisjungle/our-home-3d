"""V21 survey. Troughs in 2016 and 2018 are measured independently.
A quarter of the point correspondences and a fifth of transom profiles
are reserved for re-projection. The window itself supplies the scale.
"""

from functools import lru_cache

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from measure import (
    PITCH,
    SILL,
    STEP,
    flat,
    homogeneous,
    image,
    observed,
    parameters,
    project,
    source,
    stats,
    strips,
    unproject,
    write,
)


@lru_cache(maxsize=4)
def feature(code, w=2500):
    a = image(code, w)
    f = a.shape[1]
    a = cv.cvtColor(a, cv.COLOR_BGR2GRAY)
    a = cv.createCLAHE(clipLimit=1.84, tileGridSize=(10, 13)).apply(a)
    kp, desc = cv.SIFT_create(nfeatures=14500, contrastThreshold=0.014, edgeThreshold=13).detectAndCompute(
        a, None
    )
    return (np.float32([k.pt for k in kp]) + 0.5) / f, desc


def pairs(a, b, wa=2600, wb=2600, limit=0.77, err=6.0):
    cv.setRNGSeed(27)
    x, d = feature(a, wa)
    y, e = feature(b, wb)
    knn = cv.FlannBasedMatcher({"algorithm": 1, "trees": 6}, {"checks": 100}).knnMatch(d, e, k=2)
    m = [i for i, j in knn if i.distance < limit * j.distance]
    if len(m) < 10:
        raise ValueError("Too few SIFT correspondences")
    u = x[[i.queryIdx for i in m]]
    v = y[[i.trainIdx for i in m]]
    S = min(wa, wb)
    H, inliers = cv.findHomography(u * S, v * S, cv.USAC_MAGSAC, err)
    if H is None or inliers.sum() < 10:
        raise ValueError("No stable projective map")
    k = inliers[:, 0] == 1
    H = np.diag([1 / S, 1 / S, 1]) @ H @ np.diag([S, S, 1])
    print(
        str(a),
        str(b),
        len(m),
        "->",
        int(k.sum()),
        "median 1k",
        np.median(np.linalg.norm(homogeneous(H, u[k]) - v[k], axis=1)) * 1000,
    )
    return H, u[k], v[k]


def hom(c, d=0.06):
    q = np.float32([[0, 0], [12, 0], [12, 10], [0, 10]])
    px = project(c, flat(q), d)
    return cv.getPerspectiveTransform(q, np.float32(px))


def obsFor(p, im):
    h = hom(p)
    obs = strips(h, im)
    for i in range(4):

        def cost(x, obs=obs):
            return np.sum(
                (homogeneous(np.r_[x, 1].reshape(3, 3), obs[:, 1:3]) - obs[:, 5:7]) * obs[:, 7:9], axis=1
            )

        t = least_squares(cost, h.flatten()[:-1], loss="soft_l1", f_scale=5.0)
        h = np.r_[t.x, 1.0].reshape(3, 3)
        obs = strips(h, im)
    return h, obs


def reports(result, train):
    return {
        key: stats(result[m].ravel()).tolist() for key, m in [("training", train), ("reserved", ~train)]
    }


def window(code, obs, initial, free=False):
    # Parameters 10–13: row step, bottom shift, and the optical centre of
    # thin and thick uprights. A thin iron saddle has a separate offset.
    h, w = image(source(code)).shape[:2]
    start = np.r_[initial[:10], STEP, 0, 0.035, 0.042]
    start[1] = 1.56 - SILL
    start[6:10] = [
        4692 if code == 64 else 3759 if code == 39 else 5034,
        w / 2,
        h / 2,
        -0.012 if code == 64 else -0.022,
    ]
    sd = np.r_[1.65, 0.204, 1.16, 0.103, 0.17, 0.061, 137.0, 72.0, 91.0, 0.033, 0.028, 0.037, 0.039, 0.039]
    if code != 64:
        sd[7:9] = [39.0, 46.0]
        sd[1] = 0.295
    if not free:
        sd[10:] = 0.00001
    train = np.arange(len(obs)) % 5 != 2

    def errors(x):
        xy = flat(obs[:, 1:3])
        xy[:, 1] = obs[:, 2] * x[10] + x[11]
        d = np.where(obs[:, 0] == 1, 0.032, np.where(obs[:, 1] % 2 == 1, x[12], x[13]))
        return np.sum((project(x[:10], xy, d) - obs[:, 5:7]) * obs[:, 7:9], 1)

    def cost(x):
        return np.r_[errors(x)[train] / (2.2 if code == 64 else 3.2), (x - start) / sd]

    result = least_squares(cost, start, loss="soft_l1", f_scale=1.2).x
    print("source", code, "step", round(result[10], 6), reports(errors(result), train))
    return result, reports(errors(result), train)


def linked(code, p, u, v):
    other = image(source(code))
    h, w = other.shape[:2]
    world = unproject(p, u)
    good = (np.abs(world[:, 0]) < 4.75) & (world[:, 1] > 0) & (world[:, 1] < 22.8)
    world = world[good]
    uv = v[good] * w - 0.5
    if code == 66:
        initial = np.r_[p[:3], p[3], 0.77, p[5], 9622, w / 2, h / 2, 0]
        spread = np.r_[0.103, 0.113, 0.131, 0.046, 0.09, 0.041, 228.0, 74, 93, 0.014]
    elif code == 153:
        initial = np.r_[3, -4, 8, 0.1, 0.61, 0, 1970.0, 768.0, 1024.0, -0.018]
        spread = np.r_[4.0, 0.45, 2.0, 0.25, 0.15, 0.08, 190.0, 97.0, 109.0, 0.038]
    elif code in (39, 40):
        initial = np.r_[
            5.5,
            -4.14,
            10,
            0.381 if code == 39 else 0.485,
            0.55 if code == 39 else 0.707,
            0,
            3760 if code == 39 else 5034,
            w / 2,
            h / 2,
            -0.019,
        ]
        spread = np.r_[3.0, 0.46, 2.25, 0.274, 0.19, 0.08, 310.0, 74, 107, 0.042]
    else:
        raise ValueError(code)
    train = np.arange(len(world)) % 4 != 0

    def err(x):
        return project(x, world) - uv

    def cost(x):
        return np.r_[(err(x)[train] / (w * 0.0013)).ravel(), (x - initial) / spread]

    result = least_squares(cost, initial, loss="soft_l1", f_scale=1.5).x
    distances = np.linalg.norm(err(result), axis=1)
    print("linked", code, reports(distances, train))
    return result, reports(distances, train)


def sections(cameras, obs):
    fits = {}
    for dim, mod, key in [(0, 0, "major"), (0, 1, "minor"), (1, 0, "iron")]:
        angles = []
        for code in [64, 40]:
            p = cameras[code]
            for row in obs[code]:
                axis, x, y, _center, w = row[:5]
                if axis != dim or not dim and x % 2 != mod:
                    continue
                slope = abs((flat([x, y])[dim] - p[dim]) / p[2])
                angles.append([slope, w * [PITCH, STEP][dim]])
        angles = np.array(angles)

        def loss(x, angles=angles):
            return angles[:, 0] * x[0] + x[1] - angles[:, 1]

        fit = least_squares(loss, [0.08, 0.15], loss="soft_l1", f_scale=0.011)
        fits[key] = {
            "depth": float(fit.x[0]),
            "face": float(fit.x[1]),
            "width_error_mm": stats(fit.fun * 1000).tolist(),
        }
        print(key, fits[key])
    return fits


def calibrate():
    cv.setNumThreads(3)
    H, obs64 = observed()
    free64, _ = window(64, obs64, parameters(H), True)
    x64, err64 = window(64, obs64, parameters(H))
    p64 = x64[:10]
    _, u, v = pairs(64, source(40), 3400, 3000, 0.82, 9.0)
    pseed, _ = linked(40, p64, u * 3228 - 0.5, v)
    _, obs40 = obsFor(pseed, image(source(40)))
    free40, _ = window(40, obs40, pseed, True)
    x40, err40 = window(40, obs40, pseed)
    p40 = x40[:10]
    common = unproject(p64, u * 3228 - 0.5) - unproject(p40, v * 3264 - 0.5)
    delta = np.median(common, axis=0) * 1000
    print("median lateral/vertical difference (mm)", delta.round(3))
    _, u, v = pairs(64, 66)
    p66, err66 = linked(66, p64, u * 3228 - 0.5, v)
    _, u, v = pairs(source(40), source(153), 3400, 3000, 0.82, 9.0)
    p153, err153 = linked(153, p40, u * 3264 - 0.5, v)
    cameras = {64: p64, 40: p40, 66: p66, 153: p153}
    data = {
        "cameras": {i: p.round(10).tolist() for i, p in cameras.items()},
        "step": STEP,
        "independent_step": [float(free64[10]), float(free40[10])],
        "errors_px": {64: err64, 40: err40, 66: err66, 153: err153},
        "sift40_64": {"matches": len(common), "median_xy_mm": delta.round(4).tolist()},
        "sections": sections(cameras, {40: obs40, 64: obs64}),
    }
    assert abs(free64[10] - STEP) < 0.015 and abs(free40[10] - STEP) < 0.02
    assert np.linalg.norm(delta) < 7
    assert err64["reserved"][1] < 3 and err40["reserved"][1] < 4
    write("survey", data)


if __name__ == "__main__":
    calibrate()
