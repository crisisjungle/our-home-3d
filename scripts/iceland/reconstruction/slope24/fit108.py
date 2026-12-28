"""Jointly register the far skyline and the dry pool banks without using moving water."""

import itertools
import os
from pathlib import Path

import cv2
import numpy as np

from held24 import K, centre, least_squares, project, read, save

local = Path.cwd()


def setup():
    global lens, IMAGES, cameras
    os.environ.setdefault("PEAT_WORK", str(K / "terrace17/data"))
    os.chdir(K)
    from peat_registration import calibrated
    from tooth_views import IMAGES as frames
    from tooth_views import lens as warp

    cameras = calibrated()
    lens, IMAGES = warp, frames


def features(path, w):
    y = cv2.imread(str(path), 0)
    h = round(y.shape[0] * w / y.shape[1])
    scale = np.array(y.shape[::-1]) / [w, h]
    y = cv2.resize(y, (w, h), interpolation=cv2.INTER_AREA)
    y = cv2.createCLAHE(2.5, (22, 16)).apply(y)
    points, d = cv2.SIFT_create(
        nfeatures=28600, contrastThreshold=0.013
    ).detectAndCompute(y, None)
    uv = (np.array([p.pt for p in points]) + 0.5) * scale
    return uv, np.sqrt(d / d.sum(1, keepdims=True))


def pairs():
    u, d = features(K / "refs/field13/preview/g108.jpg", 1920)
    use = (u[:, 1] > 423) & (u[:, 1] < 1237) & (u[:, 0] > 14) & (u[:, 0] < 1905)
    u = u[use]
    d = d[use]
    bypt = {}
    bf = cv2.BFMatcher(cv2.NORM_L2)
    for k in [76, 99, 32, 36, 24]:
        v, b = features(IMAGES[k][0], 2472)
        ratio = 0.885
        r = bf.match(b, d)
        matches = [
            p
            for p, s in bf.knnMatch(d, b, k=2)
            if p.distance < ratio * s.distance and r[p.trainIdx].trainIdx == p.queryIdx
        ]
        obs = lens(k, v[[m.trainIdx for m in matches]], True)
        for pt, q in zip(matches, obs):
            bypt.setdefault(pt.queryIdx, {})[k] = q
        print("obs", k, len(matches))
    return u, bypt


def rays(k, uv):
    M = cameras[k]
    return centre(M), np.linalg.inv(M[:, :3]) @ np.r_[uv, 1.0]


def stereo(uv, bypt, prior):
    out = []
    for m, pairs in bypt.items():
        if len(pairs) < 2:
            continue
        best = None
        for a, b in itertools.combinations(pairs, 2):
            ca, ra = rays(a, pairs[a])
            cb, rb = rays(b, pairs[b])
            z = np.linalg.lstsq(np.c_[ra, -rb], cb - ca, rcond=None)[0]
            if z.min() < 4 or z.max() > 115:
                continue
            pt = 0.5 * (ca + ra * z[0] + cb + rb * z[1])
            x, y, h = pt
            if x < -19 or x > 85 or y < -23 or y > 69 or h < 7.0 or h > 38.0:
                continue
            err = {}
            for k, u in pairs.items():
                q = cameras[k][:, :3] @ pt + cameras[k][:, 3]
                err[k] = np.linalg.norm(q[:2] / q[2] - u)
            if max(err[a], err[b]) > 4.25:
                continue
            delta = np.linalg.norm(project(prior, pt[None])[0] - uv[m])
            if delta > 370:
                continue
            cost = (
                max(err[a], err[b])
                + delta * 0.006
                - 1.4 * sum(e < 4.4 for e in err.values())
            )
            if best is None or cost < best[0]:
                best = (
                    cost,
                    [
                        *pt,
                        *uv[m],
                        a,
                        b,
                        delta,
                        max(err[a], err[b]),
                        sum(e < 4.4 for e in err.values()),
                    ],
                )
        if best is not None:
            out.append(best[1])
    return np.array(out)


def refine(rows, prior):
    far = read("far108.json")
    train = np.vstack([far[k] for k in ("south98", "south99")])
    test = np.vstack([far[k] for k in ("south100", "south82")])
    near = rows[:, :5]
    # One observation per keypoint centre. Reject duplicate SIFT orientations.
    idx = []
    for i in np.argsort(rows[:, 8], kind="stable"):
        if all(np.linalg.norm(near[i, 3:] - near[j, 3:]) > 3.0 for j in idx):
            idx.append(int(i))
    near = near[sorted(idx)]
    # Leave out one 72-pixel tile at a time. Every group is tested once.
    blocks = np.floor(near[:, 3:] / 72.0).astype("i")
    unique, index = np.unique(blocks, axis=0, return_inverse=True)

    def fit(x, good):
        def fun(z):
            r1 = (project(z, train[:, :3]) - train[:, 3:]).ravel()
            r2 = (project(z, near[good, :3]) - near[good, 3:]).ravel()
            regular = (z - prior) / [
                7,
                7,
                3,
                0.048,
                0.048,
                0.029,
                80,
                0.068,
                42.0,
                42.0,
            ]
            return np.r_[r1, 0.89 * r2, regular]

        for s in (22, 8, 2.7, 1.3):
            x = least_squares(fun, x, loss="soft_l1", f_scale=s, x_scale="jac").x
        return x

    def err(z, data):
        return np.linalg.norm(project(z, data[:, :3]) - data[:, 3:5], axis=1)

    def pct(z, data):
        return [
            len(data),
            *np.round(np.percentile(err(z, data), [25, 50, 80, 95]), 3).tolist(),
        ]

    def solve(use):
        trial = fit(prior, use)
        valid = err(trial, near) < 8.5
        return fit(trial, valid & use)

    allpts = np.ones(len(near), dtype=bool)
    z = solve(allpts)
    held = np.zeros(len(near))
    grouped = []
    for j, block in enumerate(unique):
        testmask = index == j
        estimate = solve(~testmask)
        held[testmask] = err(estimate, near[testmask])
        grouped.append(
            {
                "block": block.tolist(),
                "n": int(testmask.sum()),
                "error": np.round(held[testmask], 3).tolist(),
            }
        )
    res = {}
    for k, t in [("prior", prior), ("joint", z)]:
        res[k] = {
            label: pct(t, data)
            for label, data in [
                ("fitFar", train),
                ("testFar", test),
                ("test82", np.array(far["south82"])),
                ("test100", np.array(far["south100"])),
                ("fitNear", near),
            ]
        }
    print("solution", z)
    print("measure", res)
    res["leaveTileOut"] = [
        len(near),
        *np.round(np.percentile(held, [25, 50, 80, 95]), 3).tolist(),
    ]
    print("held", res["leaveTileOut"])
    return {"pose": z.tolist(), "check": res, "groups": grouped}


if __name__ == "__main__":
    prior = np.array(read(local / "held.json")["summer108"]["pose"])
    if (local / "near108.json").exists():
        r = np.asarray(read(local / "near108.json"))
    else:
        setup()
        obs = pairs()
        r = stereo(*obs, prior)
        save(local / "near108.json", r.tolist())
    print("stereo", len(r), np.round(np.percentile(r[:, 7], [25, 50, 75, 90]), 1))
    os.chdir(local)
    out = refine(r, prior)
    save("joint108.json", out)
