"""Locally register the dry spur between the two upper falls.

Keep downstream stations 83 and 84 fixed. Use native correspondences from
the two low side views and one frontal view. Their local poses are nuisance
parameters at this one crop. Never write these adjustments to the wider
basin model, the replay cameras or the previous elbow reconstruction.

Eliminate each static 3D tie from the normal equations by projection.
Depth normalization is local to the spur. The last residuals keep both
camera centre and orientation close to the wide shot. Repeated 39 x 45 cm
blocks are reserved before solving. Results measure agreement of these
registered observations, not centimetre accuracy of a geographic survey.
"""

import json
from functools import lru_cache
from itertools import combinations
from pathlib import Path

import numpy as np
from alcove_views import sam, screen, single
from basin_samples import cameras
from basin_views import P as basin
from basin_views import radial
from elbow_views import cross
from nose_match import CAMERAS, DIR, pairs
from pool_views import recovered, rect, warp
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

LAYOUT = json.loads(Path(__file__).with_name("brink-profile.json").read_text())
W = np.array(LAYOUT["walls"][2])
P, SIDE = recovered()
B = cameras()
P.update({k: basin(k, p) for k, p in B.items() if k not in (83, 84)})
TARGET = np.array([2.88, 1.31, 17.0, 1.0])
LOCAL = [24, 76, 106]
ACTIVE = [24, 76, 83, 84, 106]


def correct(k, q, back=False):
    if k in SIDE:
        return (rect if back else warp)(k, SIDE[k], q)
    if k in B and k not in (83, 84):
        return radial(k, B[k], q, back)
    return q


@lru_cache(16)
def sel(a, b, conf=0.24, thresh=1.17, step=1.6):
    vals = []
    for name, i, j, ca, cb in pairs():
        if (a, b) != (i, j):
            continue
        with np.load(DIR / f"{name}-{i}-{j}.npz") as f:
            if not np.array_equal([f["a"], f["b"]], [ca, cb]):
                raise ValueError("Crop mismatch")
            v = np.c_[f["xy"], f["certainty"], f["fb"]]
            vals.append(v[(v[:, 4] > conf) & (v[:, 5] < thresh)])
    if not vals:
        return np.zeros((0, 6))
    u = single(np.vstack(vals).astype("d"), step)
    return np.c_[correct(a, u[:, :2], True), correct(b, u[:, 2:4], True), u[:, 4:]]


def prior(n):
    return np.interp(n, *W.T[:2])


def cap(n):
    return np.interp(n, W[:, 0], W[:, 2])


def crop(n, h):
    return (n > -3.41) & (n < 5.47) & (h > 11.46) & (h < cap(n) + 0.24)


def select(a, b):
    q = sel(a, b)
    y = cross(q, P[a], P[b])
    e, n, h = y.T
    return q[crop(n, h) & (abs(e - prior(n)) < 1.31) & (abs(sam(q, P[a], P[b])) < 4.9)]


def obs():
    data = {}
    for a, b in combinations(CAMERAS, 2):
        q = select(a, b)
        if len(q) < 15:
            continue
        data[a, b] = q
        data[b, a] = q[:, [2, 3, 0, 1, 4, 5]]
    return data


def tracks(data, step=14, stations=ACTIVE):
    out = []
    for a, b in combinations(stations, 2):
        if (a, b) not in data:
            continue
        q = single(data[a, b], step)
        if len(q) > 40:
            out.append(((a, b), q[:, :4].reshape(-1, 2, 2)))
    for a, b, c in combinations(stations, 3):
        if not all(x in data for x in [(a, b), (a, c), (b, c)]):
            continue
        q = data[a, b]
        da, ia = cKDTree(data[a, c][:, :2]).query(q[:, :2])
        db, ib = cKDTree(data[b, c][:, :2]).query(q[:, 2:4])
        ca = data[a, c][ia]
        cb = data[b, c][ib]
        mask = (
            (da < 1.93)
            & (db < 1.93)
            & (np.linalg.norm(ca[:, 2:4] - cb[:, 2:4], axis=1) < 2.5)
        )
        if mask.sum() < 8:
            continue
        w = single(np.c_[q[mask], 0.5 * (ca[mask, 2:4] + cb[mask, 2:4])], step)
        out.append(((a, b, c), np.c_[w[:, :4], w[:, 6:]].reshape(-1, 3, 2)))
    return out


def align(v):
    cam = P.copy()
    for k, w in zip(LOCAL, v.reshape(len(LOCAL), 6)):
        a = P[k].copy()
        o = np.linalg.solve(a[:, :3], -a[:, 3])
        a[:, :3] = a[:, :3] @ Rotation.from_rotvec(w[3:] * 0.002).as_matrix()
        a[:, 3] = -a[:, :3] @ (o + 0.17 * w[:3])
        cam[k] = a
    return cam


def space(c, imgs):
    scale = (c @ TARGET)[:, 2]
    a = (c[None, :, :2, :] - c[None, :, 2:3, :] * imgs[:, :, :, None]) / scale[
        None, :, None, None
    ]
    a = a.reshape(len(a), -1, 4)
    at = a[:, :, :3].transpose(0, 2, 1)
    y = np.linalg.solve(at @ a[:, :, :3], -(at @ a[:, :, 3:]))[:, :, 0]
    return y


def split(t):
    entries = []
    for ks, u in t:
        y = space(np.stack([P[k] for k in ks]), u)
        mask = (np.floor(y[:, 1] / 0.39) + 3 * np.floor(y[:, 2] / 0.45)) % 5 == 2
        if mask.sum() > 2 and (~mask).sum() > 3:
            entries.append((ks, u, mask))
    return entries


def fit(t):
    def errors(v, test=False, absolute=False):
        cam = align(v)
        rows = [] if absolute else [v * 1.44]
        for ks, uv, mask in t:
            c = np.stack([cam[k] for k in ks])
            xy = uv[mask if test else ~mask]
            y = space(c, xy)
            r = np.stack([screen(camera, y) for camera in c], axis=1) - xy
            if absolute:
                rows.append(np.linalg.norm(r, axis=2).ravel())
            else:
                rows.append(r.ravel() * min(1.0, (330.0 / len(y)) ** 0.5))
        return np.hstack(rows)

    initial = np.zeros(len(LOCAL) * 6)
    x = least_squares(errors, initial, loss="soft_l1", f_scale=0.204, ftol=1e-5)
    report = {}
    for label, v in [("before", initial), ("aligned", x.x)]:
        a = errors(v, True, True)
        report[label] = {
            "n": len(a),
            "transfer_q50_q90_px": np.percentile(a, [50, 90]).round(5).tolist(),
        }
    report["held_out_tracks"] = {
        "-".join(map(str, ks)): int(mask.sum()) for ks, _, mask in t
    }
    report["correction"] = x.x.reshape(-1, 6).tolist()
    return report


def matrices():
    values = json.loads((DIR / "poses.json").read_text())["correction"]
    return align(np.array(values))


if __name__ == "__main__":
    trace = fit(split(tracks(obs())))
    (DIR / "poses.json").write_text(json.dumps(trace, indent=2) + "\n")
    print(trace["before"], trace["aligned"])
