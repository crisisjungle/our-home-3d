"""Estimate six supplementary cameras on dry, registered rock.

Each Pexels sensor is solved independently using the isolated rock and
the north cliff, with no southern-shelf pixels as targets. Equal group
weights keep the larger face from dominating. Report separate residuals
on 47 by 36 cm stripes in projected north / up, then refit all inliers.
Never bake colours from these cameras or use them for splat training.
"""

import json
import sys
from functools import lru_cache

import cv2
import numpy as np
from chute_reference import CROPS, DIR, PHOTOS, pairs
from depth import triangle_depth
from geo import decompose
from nose import DRY, inside
from nose_check import crop_camera
from nose_color import geometry as island
from nose_views import screen, single
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
from throat_color import CENTER, HEIGHT, POLYGONS, calibrated_wall
from throat_color import geometry as outer
from tie import camera
from tooth_registration import calibrated
from tooth_views import lens


@lru_cache(24)
def point_cloud(b, group, crop):
    if group == "island":
        m = calibrated()[b].copy()
        tri = island()[1]
    else:
        m = calibrated_wall()[b].copy()
        tri = outer()[1]
    a, c, d, e = crop
    lt = np.array([a - 84, c - 84])
    rb = np.array([d + 84, e + 84])
    P = m.copy()
    P[:2] = 2 * (m[:2] - lt[:, None] * m[2])
    z = triangle_depth(tri, P, *np.ceil((rb - lt) * 2).astype(int))
    return m, P, z, lt


def targets(nm):
    data = []
    for s, b, u, v, group, f in pairs():
        if nm != s or group == "ledge" or not f.exists():
            continue
        if group == "wall" and b not in POLYGONS:
            continue
        with np.load(f) as d:
            assert np.array_equal([u, v], [d["a"], d["b"]])
            use = (d["certainty"] > 0.38) & (d["fb"] < 1.1)
            if use.sum() < 19:
                continue
            q = single(
                np.c_[d["xy"][use], d["certainty"][use], d["fb"][use]].astype("d"), 7.0
            )
        m, P, z, lt = point_cloud(b, group, tuple(v))
        raw = lens(b, q[:, 2:4], True)
        xy = 2 * (raw - lt)
        depth = map_coordinates(z, (xy - 0.5).T[::-1], order=0, cval=1e6)
        xyz = (np.c_[xy, np.ones(len(xy))] * depth[:, None] - P[:, 3]) @ np.linalg.inv(
            P[:, :3]
        ).T
        _e, n, h = xyz.T
        use = (depth > 1) & (depth < 156) & (h > 13.74)
        if group == "wall":
            _, o, t = crop_camera(m, CENTER, HEIGHT)
            poly = np.asarray(POLYGONS[b], "f")
            mask = (raw - o) / t * (650 / 1440)
            use &= np.array(
                [cv2.pointPolygonTest(poly, tuple(x), True) > 2.47 for x in mask]
            )
        else:
            if b in DRY:
                use &= inside(b, raw, -3)
            use &= (n > -2.89) & (n < 4.86)
        code = np.full(len(q), b)
        data.append(
            np.c_[xyz, q[:, :2], q[:, 4:], code, np.full(len(q), group == "wall")][use]
        )
    return np.vstack(data)


def pnp(lab, d):
    w, h = wh = PHOTOS[lab]["size"]

    def prior(f):
        obj = d[:, :3].copy()
        xy = d[:, 3:5].copy()
        K = np.array([[f, 0.0, w * 0.5], [0.0, f, h * 0.5], [0.0, 0.0, 1.0]])
        cv2.setRNGSeed(1226)
        good, R, t, ii = cv2.solvePnPRansac(
            obj,
            xy,
            K,
            None,
            iterationsCount=120,
            reprojectionError=23.0,
            flags=cv2.SOLVEPNP_EPNP,
        )
        if not good:
            return -1, None
        R = cv2.Rodrigues(R)[0]
        x = (-R.T @ t).ravel()
        return len(ii), np.r_[x, decompose(R), f, 0.0]

    options = [
        prior(t * max(wh)) for t in (0.4, 0.54, 0.67, 0.79, 0.94, 1.06, 1.24, 1.41)
    ]
    return max(options, key=lambda x: x[0])[1]


def distort(uv, p, wh):
    ctr = 0.5 * np.array(wh)
    d = (uv - ctr) / max(wh)
    return uv + (uv - ctr) * np.sum(d * d, axis=-1, keepdims=True) * p[7]


def solve(lab, d):
    wh = PHOTOS[lab]["size"]
    p0 = pnp(lab, d[::3])

    def err(p, d):
        return distort(screen(camera(p, wh), d[:, :3]), p, wh) - d[:, 3:5]

    def vals(p, d):
        return np.linalg.norm(err(p, d), axis=1)

    keep = vals(p0, d) < 62
    t = d[keep]
    held = (np.floor(t[:, 1] / 0.47) + 3 * np.floor(t[:, 2] / 0.36)) % 7 == 0

    def fit(q):
        p = p0.copy()
        # Equal aggregate influence for the two rocks.
        w = np.sqrt(
            len(q)
            / np.bincount(q[:, 8].astype(int))[q[:, 8].astype(int)]
            * (q[:, 5] + 0.21)
        )

        def resid(x):
            return np.r_[(w[:, None] * err(x, q)).ravel(), x[7] * 40 * np.sqrt(len(q))]

        for s in [19, 6, 2.9, 1.64]:
            p = least_squares(
                resid, p, loss="soft_l1", f_scale=s, x_scale="jac", max_nfev=55
            ).x
        return p

    p = fit(t[~held])

    def stats(t):
        return (
            [len(t), *np.percentile(vals(p, t), [50, 90]).round(3).tolist()]
            if len(t)
            else [0]
        )

    q = fit(t)
    M = camera(q, wh)
    print(
        lab,
        len(d),
        p0.round(3),
        q.round(4),
        stats(t[held]),
        stats(t[t[:, 8] > 0]),
        stats(t[t[:, 8] == 0]),
        flush=True,
    )
    return {
        "pose": q.tolist(),
        "M": M.tolist(),
        "hold": stats(t[held]),
        "by_view": {str(k): stats(t[t[:, 7] == k]) for k in np.unique(t[:, 7])},
    }


@lru_cache(None)
def pose(n):
    d = json.loads((DIR / (n + ".json")).read_text())
    return np.asarray(d["pose"]), np.asarray(d["M"])


def undistort(q, n, p):
    p0 = 0.5 * np.array(PHOTOS[n]["size"])
    z = q.copy()
    for _ in range(6):
        z = p0 + (q - p0) / (
            1 + p[7] * np.sum(((z - p0) / max(PHOTOS[n]["size"])) ** 2, 1)[:, None]
        )
    return z


if __name__ == "__main__":
    for lab in sys.argv[1:] or CROPS:
        f = DIR / f"{lab}-ties.npy"
        if not f.exists():
            np.save(f, targets(lab))
        d = np.load(f)
        info = solve(lab, d)
        (DIR / f"{lab}.json").write_text(json.dumps(info, indent=2))
