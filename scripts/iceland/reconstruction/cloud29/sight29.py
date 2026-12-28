"""Link ground photographs with horizon-constrained orientations."""

import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Spin

HERE = Path(__file__).resolve().parent
B = Path(os.environ.get("CLOUD_RECONSTRUCTION", HERE.parent)).resolve()
ROOT = B.parents[2]
sys.path.insert(0, str(B))
from depth import centre
from geo import Ground, axes, decompose

cv2.setNumThreads(2)
G = Ground(True)


def read(f):
    return json.loads(Path(f).read_bytes())


def write(f, x):
    Path(f).write_text(json.dumps(x, indent=1, separators=(",", ":")) + "\n")


def project(P, X):
    q = X @ P[:, :3].T + P[:, 3]
    return q[..., :2] / q[..., 2:]


def back(P, U):
    return np.column_stack([U, np.ones(len(U))]) @ np.linalg.inv(P[:, :3]).T


def file(i):
    return Path(f"{i}.jpg")


def pairs(a, b):
    f = Path(f"sift{a}-{b}.npz")
    if not f.is_file():

        def source(i):
            org = cv2.imread(str(file(i)), 0)
            sift = cv2.SIFT_create(32000, nOctaveLayers=3, contrastThreshold=0.018)
            v, d = sift.detectAndCompute(org, None)
            return np.float32([p.pt for p in v]), np.sqrt(
                d / np.maximum(1, d.sum(axis=1, keepdims=True))
            )

        u, d = source(a)
        v, e = source(b)
        fl = cv2.FlannBasedMatcher({"algorithm": 1, "trees": 5}, {"checks": 160})
        fwd = fl.knnMatch(d, e, k=2)
        rev = fl.knnMatch(e, d, k=1)
        good = [
            (m.queryIdx, m.trainIdx, m.distance / n.distance)
            for m, n in fwd
            if m.distance < 0.819 * n.distance
            and rev[m.trainIdx][0].trainIdx == m.queryIdx
        ]
        ii, jj, r = np.array(good).T
        np.savez(f, u=u[np.int32(ii)], v=v[np.int32(jj)], score=r)
    z = np.load(f)
    return z["u"].astype("d"), z["v"].astype("d"), z["score"]


seeds = read(B / "shore28/stations.json")
rho = np.array(seeds["radial"])
center = np.array([1632, 1224])


def corr(uv):
    v = (uv - center) / 2810
    r = (v * v).sum(axis=-1, keepdims=True)
    return uv + v * r * (rho[0] + r * (rho[1] + r * rho[2]))


def raw(uv):
    a = uv.copy()
    for i in range(3):
        a += uv - corr(a)
    return a


def inputs():
    return {
        int(i): np.array(v)
        for i, v in read(HERE / "native29.json").items()
        if int(i) not in (171, 174)
    }


def solve(P, b, initial):
    a = {174: 173, 171: 170}[b]
    base = P[a]
    c = centre(base)
    u, v, s = pairs(a, b)
    valid = (s < 0.81) & (u[:, 1] > 600) & (u[:, 1] < 1970)
    if b == 174:
        valid &= (u[:, 0] < 1620) & (v[:, 0] > 1500)
    p, q = corr(u[valid]), corr(v[valid])
    dirs = back(base, p)
    dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
    dist = np.r_[np.arange(10, 350, 5), np.arange(350, 3900, 12)]
    depths = []
    for group in np.array_split(dirs, max(1, len(dirs) // 290)):
        X = c + group[:, None, :] * dist[None, :, None]
        ok = G.height(X[..., 0], X[..., 1]) >= X[..., 2]
        depths.extend(np.where(ok.any(1), dist[ok.argmax(1)], 9000.0))
    depths = np.array(depths)
    near = (depths > 620) & (depths < 3899)
    X = c + depths[:, None] * dirs
    X = X[near]
    q = q[near]
    print(b, "raw", len(v), "valid", len(p), "on terrain", len(X))
    if len(X) < 4:
        raise ValueError
    U = axes(*np.radians(initial))
    A = np.array([[2802, 0, 1632], [0, 2802, 1224], [0, 0, 1.0]])
    back(np.column_stack([A, np.zeros(3)]), q)
    fit = np.random.default_rng(b).random(len(X)) > 0.2

    def params(v):
        V = Spin.from_rotvec(v[:3] / 2800).as_matrix() @ U
        A1 = A.copy()
        A1[0, 0] += v[3]
        A1[1, 1] += v[3]
        return A1 @ V @ np.column_stack([np.eye(3), -c])

    def cost(v):
        delta = project(params(v), X) - q
        return np.r_[delta[fit].ravel(), np.tile([v[3] / 3.2], 6)]

    v0 = np.zeros(4)
    for scale in [150, 15.0, 5.0, 1.7, 0.83]:
        res = least_squares(cost, v0, max_nfev=80, loss="cauchy", f_scale=scale)
        v0 = res.x
    C = params(v0)
    err = np.linalg.norm(project(C, X) - q, axis=1)
    print(
        "sol",
        np.degrees(decompose(cv2.decomposeProjectionMatrix(C)[1])).round(3),
        "df",
        v0[-1],
        "resid",
        np.percentile(err, [15, 50, 80]).round(2),
        "held",
        np.percentile(err[~fit], [15, 50, 80]).round(2),
    )
    print("count", np.sum(err < 4), "of", len(err), "hold", np.sum((err < 4) & ~fit))
    return C


def prepare():
    P = inputs()
    P[171] = solve(P, 171, [-34.0, 16.0, 0.4])
    P[174] = solve(P, 174, [-127.0, 12.0, 0.4])
    saved = read(HERE / "native29.json")
    for i in [171, 174]:
        q = back(
            np.array(saved[str(i)]), np.array([[400, 400], [1600, 1200], [2800, 1950]])
        )
        ref = centre(P[i]) + q * 2300.0
        error = np.linalg.norm(
            project(P[i], ref) - project(np.array(saved[str(i)]), ref), axis=1
        )
        print(i, "camera reprojection delta px", error.round(3))
        if error.max() > 6:
            raise ValueError("Pose drift at " + str(i))


if __name__ == "__main__":
    prepare()
