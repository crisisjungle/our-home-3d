"""Camera and depth estimates for the rock return south of the upper pool.

All measurements in undownsampled image coordinates. Orient the reverse
phone image to the main east-facing photograph. The two calibrated
eastern cameras then set a metric scale. The near view in May has much
more discharge and is solved separately. It is never fused into the
static surface. A held-out block check and a cross-date check are
reported separately from the full-data fit.
"""

import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

from alcove_match import PAIRS, WORK
from geo import axes
from tie import camera

OUTPUT = Path("work/ledge13")
SIZE = {
    84: (5975, 3989),
    83: (6016, 4016),
    68: (4608, 3456),
    145: (5712, 4284),
    137: (5352, 3573),
    135: (5874, 3922),
}
RIG = {
    k: r
    for k, r in zip(
        [83, 84, 68], np.load("work/cataract/metric.npz")["pose"], strict=True
    )
}
RIG[137] = np.array(
    [
        95.00382731561643,
        8.101455177126674,
        5.868301027945362,
        -1.6303846265437445,
        0.03541822646285987,
        0.018027116498255488,
        1007.2674616082654,
    ]
)
RIG[145] = np.array(
    [
        14.109160829767427,
        26.139097838705435,
        22.345917374923378,
        3.1862872252134706,
        -0.3114385073143008,
        0.03390662938079233,
        1421.3571210347375 / 2,
    ]
)
RIG[135] = np.array([30.0, -17.0, 15.0, -1.13, 0.04, 0.012, 1020.0])
# Approximate ENU landmarks, observed pixel in the 1920-wide phone image,
# horizontal and vertical uncertainty. Steps had yet to be installed.
NORTH = np.array(
    [
        [10.039, -26.611, 21.86, 1001.0, 247.0, 10, 24],
        [17.24, -29.721, 19.82, 796.0, 314.0, 12, 23],
        [13.052, -29.15, 19.82, 923.0, 310.0, 10, 23],
        [5.0, -26.0, 21.86, 1133.0, 238.0, 36, 30],
        [1.62, -10.16, 19.0, 1374.0, 384.0, 34, 23],
        [4.91, 6.4, 19.02, 1563.0, 506.0, 39, 65],
        [3.61, -10.46, 10.86, 1264.0, 704.0, 34, 18],
        [8.65, 5.99, 10.86, 1264.0, 1034.0, 65, 38],
        [6.58, 3.74, 11.50, 1295.0, 798.0, 39, 34],
        [8.2, -0.13, 11.15, 1230.0, 849.0, 42, 32],
        [18.81, -4.4, 11.96, 675.0, 746.0, 21, 24],
        [16.74, -5.15, 11.52, 831.0, 755.0, 34, 37],
        [23.16, -6.05, 11.95, 515.0, 724.0, 33, 24],
        [16.82, -12.34, 11.40, 798.0, 693.0, 15, 21],
        [18.65, -16.4, 12.08, 725.0, 609.0, 22, 25],
        [10.72, -8.64, 10.88, 1020.0, 752.0, 44, 26],
    ]
)


def matrix(k, p=None):
    if p is None:
        p = RIG[k]
    ref = np.array([960, 720 if k in (68, 145) else 641])
    return camera(p, ref) * np.r_[np.array(SIZE[k]) / ref, 1][:, None]


def screen(P, q):
    a = q @ P[:, :3].T + P[:, 3]
    return a[:, :2] / a[:, 2:]


def rays(q, a, b):
    x = cv2.triangulatePoints(a, b, q[:, :2].T.copy(), q[:, 2:4].T.copy()).T
    return x[:, :3] / x[:, 3:]


def observations(f, minc=0.25, cycle=0.87):
    q = np.load(WORK / (f + ".npz"))
    good = (q["certainty"] > minc) & (q["fb"] < cycle)
    if not np.array_equal([q["a"], q["b"]], PAIRS[f][2:]):
        raise ValueError(f"Wrong crop {f}")
    return np.c_[q["xy"][good], q["certainty"][good], q["fb"][good]].astype("d")


def sam(q, a, b):
    """Signed point-to-line error, in native pixels of image B."""
    centre = np.r_[np.linalg.solve(a[:, :3], -a[:, 3]), 1]
    x, y, z = b @ centre
    F = (
        np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
        @ b[:, :3]
        @ np.linalg.inv(a[:, :3])
    )
    line = q[:, :2] @ F[:, :2].T + F[:, 2]
    return (np.sum(line[:, :2] * q[:, 2:4], axis=1) + line[:, 2]) / np.linalg.norm(
        line[:, :2], axis=1
    )


def single(q, step=10):
    # Retain a single pair per source sensor cell, including between crops.
    s = q[:, 4] - 0.14 * q[:, 5]
    order = np.argsort(-s)
    _, ids = np.unique(
        np.floor(q[order, :2] / step).astype(int), axis=0, return_index=True
    )
    return q[order[ids]]


def join(q, r, cut=1.6, cols=slice(2, 4)):
    d, i = cKDTree(r[:, cols]).query(q[:, :2])
    return (d < cut), r[i, :]


def score(values):
    return {
        "n": len(values),
        "absolute_q50_q90": np.round(np.percentile(abs(values), [50, 90]), 5).tolist(),
    }


def trial(q):
    return (q[:, 0] // 103 + 2 * (q[:, 1] // 73)) % 6 == 3


def pose145(hold):
    q = single(np.vstack([observations("r" + k, 0.25, 1.15) for k in "abcd"]), 14)
    q = q[(q[:, 0] > 600) & (q[:, 0] < 1940) & (q[:, 1] > 1582) & (q[:, 1] < 2140)]
    test = trial(q)
    use = ~test if hold else np.ones(len(q), bool)
    P = matrix(84)
    prior = RIG[145].copy()
    prior[-1] = 720.0
    std = np.array([2.65, 2.9, 1.26, 0.078, 0.048, 0.033, 19])

    def err(p):
        Q = matrix(145, p)
        cost = sam(q, P, Q) / 4 * np.minimum(1, q[:, 4] / 0.48)
        physical = screen(Q, NORTH[:, :3]) / 2.975 - NORTH[:, 3:5]
        return np.r_[
            cost[use], 4 * ((p - prior) / std), 3 * (physical / NORTH[:, 5:]).ravel()
        ]

    p = least_squares(err, prior, loss="cauchy", f_scale=2.0, x_scale="jac").x
    return p, {
        "fit_cells": int(use.sum()),
        "before": score(sam(q[test], P, matrix(145))),
        "after": score(sam(q[test], P, matrix(145, p))),
    }


def scale145(hold=False):
    p, diagnostic = pose145(hold)
    q = single(np.vstack([observations("r" + k, 0.17, 1.27) for k in "abcd"]), 2)
    m84 = matrix(84)
    m83 = matrix(83)
    m145 = matrix(145, p)
    q = q[abs(sam(q, m84, m145)) < 1.72]
    xyz = rays(q, m84, m145)
    good, r = join(q, observations("xd", 0.48, 0.77), 1.22)
    use = good & (q[:, 4] > 0.33)
    val = trial(q) & use
    if hold:
        use &= ~val
    # A change of baseline length about camera 84 keeps both image
    # observations fixed. Fit that one scalar to photo 83's horizontal
    # parallax. Report both directions on untouched neighbourhoods.
    centre = RIG[84][:3]

    def delta(t, mask):
        return screen(m83, centre + (xyz[mask] - centre) * t[0]) - r[mask, :2]

    scale = least_squares(
        lambda t: delta(t, use)[:, 0], [1.0], loss="cauchy", f_scale=2.0
    ).x
    p[:3] = centre + scale * (p[:3] - centre)
    check = delta(scale, val)
    diagnostic.update(
        wide_candidates=len(q),
        scale=float(scale[0]),
        fit_83_x=score(delta(scale, use)[:, 0]),
        test_83_x=score(check[:, 0]),
        test_83_xy=score(np.linalg.norm(check, axis=1)),
    )
    return p, centre + (xyz - centre) * scale, q, diagnostic


def triplet_check(xyz, q, aux, k, keys):
    # Link via 84 or reobserve via the north camera. Small independent
    # pose biases are retained in the raw residual. Do not tune to them.
    good, r = join(q, observations(aux, 0.37, 0.89), 1.46, cols=slice(0, 2))
    cross = np.vstack([observations(name, 0.24, 1.2) for name in keys])
    ok, t = join(q[:, [2, 3, 0, 1, 4, 5]], cross, 2.25)
    both = good & ok
    obs = r[both, 2:4]
    d = np.linalg.norm(obs - t[both, :2], axis=1)
    return {
        "common": int(both.sum()),
        "cycle_px": score(d),
        "reprojection_px": score(
            np.linalg.norm(screen(matrix(k), xyz[both]) - obs, axis=1)
        ),
    }


def posts135():
    rail = [
        [
            -10.38 + 1.73 * a * 0.959 - 4.08 * b * 0.281,
            -1.935 + 1.73 * a * 0.281 + 4.08 * b * 0.959,
            24.075,
            x,
            y,
            e,
        ]
        for a, b, x, y, e in [
            (1, 1, 581, 261, 12),
            (1, -1, 400, 251, 12),
            (-1, -1, 338, 265, 17),
            (-1, 1, 517, 273, 17),
        ]
    ]
    return np.array(
        rail
        + [
            [18.9, -4.4, 11.92, 917, 649, 39],
            [16.8, -5.2, 11.58, 791, 687, 38],
            [18.63, -16.19, 12.38, 317, 736, 57],
            [4.05, 6.17, 19.36, 960, 371, 78],
            [1.61, -9.88, 19.0, 347, 420, 54],
            [1.2, -6.3, 19.44, 494, 369, 55],
            [6.58, 3.76, 11.7, 683, 625, 101],
            [16.86, -12.36, 11.31, 435, 781, 125],
        ]
    )


def pose135(hold=True):
    points = posts135()
    prior = RIG[135]

    def repro(p):
        return screen(matrix(135, p), points[:, :3]) * 1440 / 5874 - points[:, 3:5]

    def initial(p):
        return np.r_[
            ((p - prior) / [7.0, 7.0, 3.0, 0.3, 0.22, 0.05, 48.0]),
            (repro(p) / points[:, 5:]).ravel(),
        ]

    p0 = least_squares(initial, prior, loss="soft_l1").x
    pairs = []
    for k, keys in [(84, ("xc", "na", "nb", "ng")), (83, ("nc", "nd", "ne"))]:
        q = np.vstack([observations(key, 0.40, 0.76) for key in keys])
        q = single(q[:, [2, 3, 0, 1, 4, 5]], 19)[:, [2, 3, 0, 1, 4, 5]]
        pairs.append((k, q))

    def epi(p, test=False):
        P = matrix(135, p)
        return np.concatenate(
            [sam(q[trial(q) == test] if hold else q, P, matrix(k)) for k, q in pairs]
        )

    def err(p):
        return np.r_[
            epi(p) / 1.23,
            4 * (repro(p) / points[:, 5:]).ravel(),
            2 * (p - p0) / [2.5, 2.5, 1.0, 0.12, 0.086, 0.054, 34.0],
        ]

    a = least_squares(err, p0, x_scale="jac", loss="soft_l1", f_scale=4.0).x
    a = least_squares(err, a, x_scale="jac", loss="cauchy", f_scale=1.8).x
    return a, {
        "fit": score(epi(a)),
        "test": score(epi(a, True)),
        "rail_at_1440_px": score(np.linalg.norm(repro(a)[:4], axis=1)),
    }


def view(k, p):
    at = [
        *p[:3],
        *(p[:3] + 65 * axes(*p[3:6])[2]),
        np.rad2deg(2 * np.arctan((360 if k == 145 else 320.5) / p[6])),
        -p[5],
    ]
    return {
        "pose": p.tolist(),
        "image": SIZE[k],
        "eye_target_vfov_roll": np.round(at, 7).tolist(),
    }


def run():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    report = {
        "description": "Relative calibration of partial, multi-date views. Position priors include approximate heights. Crops overlap. Pixel errors are not survey accuracy."
    }
    for hold in (True, False):
        key = "blocked" if hold else "refit"
        p, x, q, info = scale145(hold)
        u, note = pose135(hold)
        if hold:
            report[key] = {"145": info, "135": note}
            continue
        report[key] = {
            "145": dict(
                **view(145, p),
                candidates=info["wide_candidates"],
                scale=info["scale"],
                scale_fit=info["fit_83_x"],
            ),
            "135": dict(
                **view(135, u), fit=note["fit"], rail_at_1440_px=note["rail_at_1440_px"]
            ),
        }
        report["cycle68"] = triplet_check(x, q, "xf", 68, ["xg", "xh"])
        report["cycle137"] = triplet_check(x, q, "xe", 137, ["ka", "kb", "kc", "kd"])
        np.savez(OUTPUT / "south.npz", xyz=x, measure=q, north=p, east=RIG[84])
    (OUTPUT / "calibration.json").write_text(json.dumps(report, indent=2) + "\n")
    print(report)


if __name__ == "__main__":
    run()
