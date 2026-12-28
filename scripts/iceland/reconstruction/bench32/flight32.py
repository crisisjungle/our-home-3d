"""Resect the two comparison flights in the calibrated 45-frame block.
No poses, landmarks, or exposures of the block are updated in this step.
"""

import json
import sys
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from bundle32 import W
from check31 import filename
from depth import centre
from rays31 import camera, source, views
from ridge import sensor, uv
from scipy.spatial import cKDTree

cv2.setNumThreads(3)
cv2.setRNGSeed(231441)
T = Path("refs/air14/data")


def short(name):
    v = Path(name).stem
    return ("B" if v.startswith("caio2") else "A") + v[-3:]


def raw(name):
    return "caio" + {"C": "20", "D": "24"}[name[0]] + "_" + name[-3:]


@lru_cache(None)
def target(key):
    M, c = camera(key, 2400)
    f = np.linalg.norm(M[0, :3] - 1200 * M[2, :3])
    K = np.array([[f, 0.0, 1200.0], [0.0, f, 675.0], [0.0, 0.0, 1.0]])
    return M, c, K, np.zeros(4)


@lru_cache(3)
def grey(key):
    a = source(key, 2400)
    return cv2.createCLAHE(3, (19, 12)).apply(cv2.cvtColor(a, cv2.COLOR_RGB2GRAY))


def correspondences():
    cache = W / "comparisons.npz"
    if cache.exists():
        with np.load(cache) as f:
            return {k: f[k] for k in f.files}
    data = np.load("work/sfm/world.npz")
    x = data["xyz"]
    dist, lookup = cKDTree(np.load(W / "matches.npz")["x"]).query(x)
    assert np.max(dist) < 1e-5
    out = {}
    # Keep the original independent SIFT test cells out of this LK pass.
    mask = (
        np.floor(x[:, 0] / 48).astype("i") * 733
        + np.floor(x[:, 1] / 67).astype("i") * 137
    ) % 8 != 0
    opts = {
        "winSize": (17, 17),
        "maxLevel": 1,
        "flags": cv2.OPTFLOW_USE_INITIAL_FLOW,
        "criteria": (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 18, 0.025),
    }
    for clip, letter in [(20, "C"), (24, "D")]:
        for row in json.loads((T / f"c{clip}.json").read_bytes()):
            key = letter + Path(row["name"]).stem[-3:]
            parent = short(row["reference"])
            a = grey(parent)
            b = grey(key)
            p, q = [uv(target(tag), x).astype("f") - 0.5 for tag in (parent, key)]
            i = np.flatnonzero(
                mask
                & np.all(
                    (p > 29) & (q > 29) & (p < [2370, 1320]) & (q < [2370, 1320]),
                    axis=1,
                )
            )
            end, s1, e1 = cv2.calcOpticalFlowPyrLK(a, b, p[i], q[i], **opts)
            back, s2, _ = cv2.calcOpticalFlowPyrLK(b, a, end, p[i], **opts)
            good = (
                (s1[:, 0] == 1)
                & (s2[:, 0] == 1)
                & (e1[:, 0] < 16)
                & (np.linalg.norm(back - p[i], axis=1) < 0.67)
                & (np.linalg.norm(end - q[i], axis=1) < 6.0)
            )
            out[key] = np.c_[lookup[i[good]], end[good] + 0.5]
    np.savez(cache, **out)
    return out


def extract(tag="p2"):
    m = np.load(W / (tag + ".npz"))
    _dist, lookup = cKDTree(np.load(W / "matches.npz")["x"]).query(
        np.load("work/sfm/world.npz")["xyz"]
    )
    _M, _c, K, D = sensor(tag, "A013")
    result = {}
    for key, pair in correspondences().items():
        X = m["x"][pair[:, 0].astype("i")]
        im = pair[:, 1:].copy()
        ok, rv, tv, idx = cv2.solvePnPRansac(
            X,
            im,
            K,
            D,
            iterationsCount=2200,
            reprojectionError=2.0,
            confidence=0.999,
            flags=cv2.SOLVEPNP_EPNP,
        )
        assert ok and len(idx) > 200, (key, len(idx))
        idx = idx.ravel()
        for _ in range(3):
            rv, tv = cv2.solvePnPRefineLM(X[idx], im[idx], K, D, rv, tv)
            fit = cv2.projectPoints(X, rv, tv, K, D)[0].reshape(-1, 2)
            idx = np.flatnonzero(np.linalg.norm(fit - im, axis=1) < 1.63)
        R = cv2.Rodrigues(rv)[0]
        P = K @ np.column_stack([R, tv])
        with np.load(T / "check" / (raw(key) + ".npz")) as q:
            z = uv((P, centre(P), K, D), m["x"][lookup[q["pointIndex"]]])
            v = np.linalg.norm(z - q["uv"], axis=1)
            a = np.percentile(q["err"], [50, 90]).round(3)
            b = np.percentile(v, [50, 90]).round(3)
        result[key] = {
            "M": P.tolist(),
            "eye": centre(P).tolist(),
            "pairs": len(idx),
            "old": a.tolist(),
            "new": b.tolist(),
        }
        print(tag, key, len(idx), a, b, flush=True)
    (W / (tag + "-flights.json")).write_text(json.dumps(result, indent=1) + "\n")


@lru_cache(None)
def extended(tag):
    return json.loads((W / (tag + "-flights.json")).read_bytes())


def optics(key, tag="p2"):
    if key[0] in "AB":
        return sensor(tag, key)
    _M, _c, K, D = sensor(tag, "A013")
    z = extended(tag)[key]
    return np.array(z["M"]), np.array(z["eye"]), K, D


def camera_pose(key, tag):
    M, c, K, _D = optics(key, tag)
    forward = M[2, :3]
    right = (M[0, :3] - K[0, 2] * forward) / K[0, 0]
    side = np.cross(forward, [0.0, 0.0, 1.0])
    side /= np.linalg.norm(side)
    roll = np.arctan2(right @ np.cross(side, forward), right @ side)
    return (
        np.r_[
            c,
            c + 650.0 * forward,
            np.degrees(2.0 * np.arctan(675.0 / K[0, 0])),
            roll,
            K[0, 2] / 2400.0 - 0.5,
            K[1, 2] / 1350.0 - 0.5,
        ]
        .round(10)
        .tolist()
    )


def cameras(tag):
    out = {}
    for k in views():
        pose = camera_pose(k, tag)
        out[filename(k)[:-4]] = [pose, pose, 3]
    (W / (tag + "-cameras.json")).write_text(json.dumps(out, indent=1) + "\n")


if __name__ == "__main__":
    for code in sys.argv[1:]:
        extract(code)
        cameras(code)
