"""Local linear registration of steps, with fixed camera centres.

The test grids are not used for local registration. Crops of one
camera pair collapse onto the same native image grid. The image
transform is an approximation valid only in the lower rapid.
"""

import json
from collections import defaultdict

import numpy as np
from alcove_views import sam
from elbow_views import cross
from geometry34 import RIG, image, radial
from matches35 import TRAIN, VERIFY, W, pairs
from rig34 import matrices
from scipy.optimize import least_squares
from stereo35 import keep, measure, stable

PRIORS = matrices()
FREE = TRAIN[1:]


def volume(x):
    return np.all((x > [39.7, -15.6, 3.35]) & (x < [72.0, 3.4, 12.24]), axis=1)


def pixels(k, q):
    col = image(k)
    h, w = col.shape[:2]
    i, j = np.floor(radial(k, RIG[k], q)).astype(int).T
    return col[j.clip(0, h - 1), i.clip(0, w - 1), ::-1]


def land(k, C):
    r, g, b = C.astype(float).T
    v = 0.27 * r + 0.63 * g + 0.1 * b
    earth = (b < g + 7) & (b < r + 8) & (v < 152)
    return (earth | ((g > b * 1.12 + 2) & (r > b + 1) & (v < 178))) & (v > (7 if k == 114 else 11))


def cache():
    path = W / "complete.npz"
    if path.is_file():
        with np.load(path) as f:
            return {tuple(map(int, k.split("-"))): f[k].astype(float) for k in f.files}
    missing = [str(p) for p, *_ in pairs() if not p.exists()]
    if missing:
        raise ValueError(f"Missing original measurements including {missing[0]}")
    groups = defaultdict(list)
    for _, i, j, q in measure():
        q = q[(q[:, 4] > 0.225) & (q[:, 5] < 1.19)]
        if len(q) == 0:
            continue
        groups[i, j].append(q)
    out = {}
    for (i, j), rows in groups.items():
        q = np.concatenate(rows)
        a, b = PRIORS[i], PRIORS[j]
        q = q[np.abs(sam(q, a, b)) < 12.0]
        p = cross(q[:, :4], a, b)
        q = q[volume(p) & stable(a, b, p, 3.75)]
        if len(q) < 64:
            continue
        q = q[np.argsort(q[:, 5] * 0.7 - q[:, 4])]
        q = q[keep(q[:, :2], 1.75)]
        q = q[land(i, pixels(i, q[:, :2])) & land(j, pixels(j, q[:, 2:4]))]
        print(i, j, len(q), flush=True)
        out[i, j] = q.astype("f").astype("d")
    np.savez_compressed(path, **{f"{i}-{j}": q.astype("f") for (i, j), q in out.items()})
    return out


def refine(theta):
    cameras = PRIORS.copy()
    for k, (dx, dy, r, s, t, x) in zip(FREE, np.reshape(theta, (-1, 6))):
        a = cameras[k]
        anchor = np.array([56.5, -3.0, 8.0, 1.0]) @ a.T
        u, v = anchor[:2] / anchor[2]
        A = np.eye(3)
        A[:2, :2] += 0.001 * np.array([[s + t, -r + x], [r + x, s - t]])
        A[:2, 2] = np.array([dx + u, dy + v]) - A[:2, :2] @ [u, v]
        cameras[k] = A @ a
    return cameras


def hold(xyz):
    j = (
        np.floor((xyz[:, 0] + 0.3 * xyz[:, 2]) * 1.73)
        + np.floor((xyz[:, 1] - 0.58 * xyz[:, 2]) * 2.67) * 3
    )
    return j.astype(int) % 5 == 2


def fit(candidates):
    train = {}
    reserve = {}
    for (i, j), q in candidates.items():
        if j in VERIFY:
            continue
        q = q[(q[:, 4] > 0.49) & (q[:, 5] < 0.723)]
        if len(q) < 70:
            continue
        q = q[keep(q[:, :2], 14)]
        p = cross(q[:, :4], PRIORS[i], PRIORS[j])
        h = hold(p)
        train[i, j] = q[~h]
        reserve[i, j] = q[h]
    scales = np.tile([2.0, 2.0, 1.67, 1.71, 1.13, 1.13], len(FREE))
    scales[:6] = [0.24, 0.43, 0.34, 0.24, 0.16, 0.18]

    def errors(x, groups):
        c = refine(x)
        return np.concatenate([sam(q, c[i], c[j]) for (i, j), q in groups.items()])

    def f(x):
        return np.r_[errors(x, train), 3.0 * x / scales]

    null = np.zeros(6 * len(FREE))
    solution = least_squares(f, null, loss="soft_l1", f_scale=0.51, max_nfev=34).x
    result = {"theta": solution.tolist()}
    for groups, key in [(train, "fit"), (reserve, "check")]:
        r = [np.abs(errors(x, groups)) for x in (null, solution)]
        result[key] = [len(r[0]), *[np.round(np.percentile(a, [50, 90]), 4).tolist() for a in r]]
    print(result)
    (W / "registration.json").write_text(json.dumps(result, indent=1) + "\n")
    return refine(solution)


def registered():
    return refine(json.loads((W / "registration.json").read_text())["theta"])


if __name__ == "__main__":
    data = cache()
    poses = fit(data)
    for (i, j), q in data.items():
        x = cross(q[:, :4], poses[i], poses[j])
        r = sam(q, poses[i], poses[j])
        mask = volume(x) & stable(poses[i], poses[j], x, 6.0)
        if mask.any():
            print(i, j, int(mask.sum()), np.round(np.percentile(r[mask], [10, 50, 90]), 2))
