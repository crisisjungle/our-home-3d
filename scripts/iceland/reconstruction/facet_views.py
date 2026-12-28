"""Join seven sensors at the overhanging flake south of Kirkjufellsfoss.

Anchor to the east, north and older southern surveys. Solve local poses
for the remaining three views using dry rock only. Hold back a set of
36 to 49 cm blocks before adjustment. All errors are image coordinates.
#24 is completely outside this fit. #36 is used for range, not colour.
"""

import json
from collections import defaultdict
from functools import lru_cache

import cv2
import numpy as np
from chute_adjust import adjusted
from depth import centre
from elbow import MODELS, P
from elbow_color import BORDERS
from facet_match import CLOSE, DIR, FIXED, ORIGINS, pairs
from nose_views import screen, single, space, tracks
from pool_views import rect, warp
from scipy.optimize import least_squares
from tooth_registration import adjust
from tooth_views import lens

STATIONS = CLOSE + FIXED
FREE = CLOSE[:3]
SOUTH = {
    32: [
        [19, 230],
        [113, 211],
        [185, 227],
        [201, 242],
        [192, 190],
        [152, 158],
        [165, 92],
        [249, 111],
        [335, 141],
        [418, 177],
        [502, 174],
        [585, 193],
        [627, 222],
        [654, 279],
        [652, 358],
        [670, 465],
        [691, 504],
        [685, 570],
        [685, 646],
        [674, 729],
        [676, 815],
        [718, 874],
        [710, 951],
        [553, 951],
        [456, 902],
        [244, 926],
        [182, 952],
        [10, 955],
    ],
    36: [
        [3, 193],
        [66, 181],
        [151, 167],
        [259, 167],
        [320, 216],
        [384, 216],
        [449, 232],
        [504, 247],
        [541, 291],
        [545, 352],
        [522, 463],
        [529, 545],
        [575, 582],
        [586, 636],
        [562, 720],
        [551, 769],
        [519, 806],
        [498, 935],
        [466, 1056],
        [340, 1061],
        [7, 1110],
    ],
    99: [
        [4, 347],
        [87, 300],
        [163, 292],
        [301, 309],
        [367, 354],
        [393, 425],
        [388, 539],
        [379, 607],
        [402, 741],
        [416, 840],
        [483, 930],
        [460, 1003],
        [470, 1055],
        [446, 1102],
        [445, 1178],
        [420, 1232],
        [421, 1325],
        [391, 1438],
        [330, 1502],
        [249, 1520],
        [3, 1528],
    ],
}


def boundary(k):
    if k in SOUTH:
        return np.asarray(SOUTH[k]) + ORIGINS[k]
    return BORDERS[k]


@lru_cache
def mask(k):
    pts = boundary(k).astype("i4")
    base = pts.min(axis=0) - 8
    size = pts.max(axis=0) + 8 - base
    out = np.zeros(tuple(size[::-1]), np.uint8)
    cv2.fillPoly(out, [pts - base], 1)
    return base, cv2.distanceTransform(out, cv2.DIST_L2, 5)


def margin(k, xy):
    origin, m = mask(k)
    q = np.rint(xy - origin - 0.5).astype(int)
    return m[q[..., 1].clip(0, len(m) - 1), q[..., 0].clip(0, m.shape[1] - 1)]


def undistort(k, xy):
    if k in FREE:
        return lens(k, xy, True)
    return rect(k, MODELS.get(k), xy)


def distort(k, xy):
    if k in FREE:
        return lens(k, xy)
    return warp(k, MODELS.get(k), xy)


def initial():
    return {**adjusted(), **P}


def links(pitch=4.2, minimum=0.34, reverse=1.19, retain=3.1):
    # Keep only the strongest reciprocal match per source cell. This
    # is also applied when the two measurement windows overlap.
    raw = defaultdict(list)
    for a, b, u, v, f in pairs():
        if not f.exists():
            continue
        with np.load(f) as z:
            assert np.array_equal(z["a"], u) and np.array_equal(z["b"], v)
            x, c, r = z["xy"], z["certainty"], z["fb"]
        ok = (c > minimum) & (r < reverse)
        ok &= (margin(a, x[:, :2]) > retain) & (margin(b, x[:, 2:]) > retain)
        if ok.sum() < 8:
            continue
        raw[a, b].append(single(np.c_[x[ok], c[ok], r[ok]], pitch))
    for (a, b), arr in raw.items():
        q = single(np.vstack(arr).astype(float), pitch)
        q[:, :2] = undistort(a, q[:, :2])
        q[:, 2:4] = undistort(b, q[:, 2:4])
        yield (a, b), q


def collect(base):
    grouped = {2: [], 3: []}
    counts = {}
    for ids, xy in tracks(dict(links()), 18.0, stations=STATIONS):
        if not any(k in FREE for k in ids):
            continue
        c = np.stack([base[k] for k in ids])
        xyz = space(c, xy)
        residual = np.stack([screen(M, xyz) for M in c], 1) - xy
        e, n, h = xyz.T
        good = (
            (e > 1.21)
            & (e < 4.89)
            & (n > -18.44)
            & (n < -11.21)
            & (h > 13.17)
            & (h < 20.88)
        )
        good &= np.max(np.linalg.norm(residual, axis=-1), axis=1) < 13.6
        amount = good.sum()
        if amount < 8:
            continue
        block = (
            np.floor(e[good] / 0.36)
            + np.floor(n[good] / 0.43)
            + 3 * np.floor(h[good] / 0.49)
        ) % 6 == 3
        gain = min(1.0, np.sqrt(208.0 / amount))
        grouped[len(ids)].append(
            (
                np.tile([STATIONS.index(k) for k in ids], (amount, 1)),
                xy[good],
                np.full(amount, gain),
                block,
            )
        )
        counts[str(ids)] = int(amount)

    def subset(hold):
        data = []
        for grp in grouped.values():
            if not grp:
                continue
            i, q, w, m = [np.concatenate(x) for x in zip(*grp, strict=True)]
            ok = m == hold
            data.append((i[ok], q[ok], w[ok]))
        return data

    return subset(False), subset(True), counts


def solve(base, p):
    views = base.copy()
    for k, u in zip(FREE, p.reshape(-1, 7), strict=True):
        views[k] = adjust(
            base[k], u * np.array([0.73, 0.73, 0.48, 0.47, 0.47, 0.47, 0.46])
        )
    return views


def cost(p, base, data, report=False):
    view = solve(base, p)
    proj = np.stack([view[k] for k in STATIONS])
    out = [] if report else [0.74 * p]
    if not report:
        hold = np.array(
            [
                [1.84, -10.47, 18.94],
                [2.42, -9.2, 19.46],
                [2.23, -11.8, 17.4],
                [1.8, -1.42, 16.93],
            ]
        )
        for k in FREE:
            dz = screen(view[k], hold) - screen(base[k], hold)
            out.append(np.tile(dz, (12, 1)).ravel() * 0.38)
    for i, u, w in data:
        d = proj[i]
        scale = (d @ np.array([3.0, -14.0, 18.0, 1.0]))[:, :, 2, None, None]
        a = (d[:, :, :2] - d[:, :, 2:] * u[:, :, :, None]) / scale
        a = a.reshape(len(d), -1, 4)
        at = a[:, :, :3].transpose(0, 2, 1)
        y = np.linalg.solve(at @ a[:, :, :3], -(at @ a[:, :, 3:]))
        reproj = d[:, :, :, :3] @ y[:, None, :, :] + d[:, :, :, 3:]
        delta = reproj[:, :, :2, 0] / reproj[:, :, 2:, 0] - u
        out.append(
            np.linalg.norm(delta, axis=2).ravel()
            if report
            else (delta * w[:, None, None]).ravel()
        )
    return np.concatenate(out)


def fit():
    base = initial()
    train, check, groups = collect(base)
    x = np.zeros(7 * len(FREE))
    settings = {"max_nfev": 57, "loss": "soft_l1", "f_scale": 0.64, "xtol": 1.0e-6}
    result = least_squares(cost, x, args=(base, train), **settings)
    v = solve(base, result.x)
    report = {
        "groups": groups,
        "cost": float(result.cost),
        "poses": {str(k): v[k].tolist() for k in FREE},
    }
    for name, data in [("train", train), ("check", check)]:

        def stat(z, data=data):
            return np.quantile(cost(z, base, data, True), [0.5, 0.9]).round(4).tolist()

        report[name] = {
            "counts": [len(a[0]) for a in data],
            "initial": stat(x),
            "fitted": stat(result.x),
        }
        print(name, report[name])
    report["shift"] = {
        str(k): (centre(v[k]) - centre(base[k])).round(4).tolist() for k in FREE
    }
    print("station shift", report["shift"])
    (DIR / "cameras.json").write_text(json.dumps(report, indent=1) + "\n")


@lru_cache
def cameras():
    poses = json.loads((DIR / "cameras.json").read_text())["poses"]
    return {**P, **{int(k): np.array(p) for k, p in poses.items()}}


if __name__ == "__main__":
    fit()
