"""Sparse control points for the wash and the bend at Kirkjufellsfoss.

Run from the reconstruction cache after tooth_registration.py. The marks use
1440 by 810 rectified detail crops from nose_check.crop_camera. Some marks
touch foam, so their location can change with the discharge. Offset priors
reflect visual picks of approximate features and local registration drift.
The ENU coordinates guide the hand-shaped exposed rock faces. Submerged
rock skirts and the loose gravel between the controls are interpolations.

Dropping cameras probes sensitivity within this shared alignment. Its spread
does not include all errors in pose, georeferencing or feature labelling.
The eastern wash has only two usable views. Keep its uncertainty explicit.

For sources see THIRD-PARTY.txt. The masked 45 by 30 luminance sample
comes from Lee Vilenski's Grundarfjörður waterfall, Iceland.jpg on
Wikimedia Commons, CC BY-SA 4.0. All other views supply geometry only.
"""

import argparse
import base64
import json
from pathlib import Path

import cv2
import numpy as np
from alcove_match import check
from geo import ROOT
from nose_check import crop_camera
from scipy.optimize import least_squares
from tooth_registration import calibrated
from tooth_views import IMAGES, lens

CROPS = {
    "wash": ([8.47, 4.91, 10.99], 2.61),
    "bend": ([14.1, 6.12, 11.0], 3.22),
}
PRIORS = {
    "wash": {32: [24, 12], 24: [13, 26], 76: [17, 23], 99: [39, 34], 145: [16, 18]},
    "bend": {
        32: [75, 48],
        24: [25, 24],
        76: [35, 30],
        99: [42, 36],
        145: [24, 20],
        135: [33, 35],
    },
}

MARKS = {
    "wash": {
        "westTip": {32: [632, 372], 24: [645, 330], 76: [604, 387], 99: [564, 340]},
        "westHeel": {32: [558, 394], 24: [586, 408], 76: [579, 423]},
        "eastRise": {32: [1005, 319], 145: [548, 458]},
        "eastEdge": {32: [1054, 325], 145: [486, 496]},
        "eastCrack": {32: [925, 333], 145: [653, 527]},
        "eastFork": {32: [1019, 319], 145: [604, 515]},
    },
    "bend": {
        "tall": {
            32: [845, 205],
            24: [938, 216],
            76: [944, 231],
            99: [888, 242],
            145: [502, 219],
            135: [826, 268],
        },
        "tallWest": {
            32: [770, 291],
            24: [834, 273],
            76: [859, 279],
            145: [647, 318],
            99: [822, 292],
        },
        "foot": {
            32: [756, 403],
            24: [860, 373],
            76: [842, 378],
            145: [658, 432],
            99: [807, 356],
        },
        "lower": {32: [687, 219], 24: [591, 284], 145: [800, 390]},
        "lowerWest": {32: [631, 284], 24: [517, 327], 145: [868, 445]},
        "southLip": {
            32: [936, 367],
            24: [981, 371],
            76: [1003, 362],
            99: [913, 357],
            145: [485, 377],
        },
    },
}


def matrix(m, section):
    _, origin, pitch = crop_camera(m, *CROPS[section])
    return np.vstack(((m[:2] - origin[:, None] * m[2]) / pitch, m[2]))


def solve(section, cameras, omitted=None):
    observations = MARKS[section]
    views = sorted(k for k in PRIORS[section] if k != omitted)
    names = [
        name for name, picks in observations.items() if len(set(picks) - {omitted}) >= 2
    ]
    obs = [
        (i, views.index(k), value)
        for i, name in enumerate(names)
        for k, value in observations[name].items()
        if k != omitted
    ]
    features, slots, xy = (np.array(part) for part in zip(*obs))
    matrices = np.stack([matrix(cameras[k], section) for k in views])[slots]
    sigmas = np.array([PRIORS[section][k] for k in views])
    weight = 15 if section == "bend" else 10

    def residuals(points, m):
        p = np.einsum("ijk,ik->ij", m[:, :, :3], points) + m[:, :, 3]
        return p[:, :2] / p[:, 2, None]

    def independent(i):
        sel = features == i

        def error(point):
            return (residuals(point[None, :], matrices[sel]) - xy[sel]).ravel()

        return least_squares(error, CROPS[section][0], loss="soft_l1", f_scale=25).x

    def unpack(x):
        n = 3 * len(names)
        return x[:n].reshape(-1, 3), x[n:].reshape(-1, 2)

    def objective(x):
        points, shift = unpack(x)
        delta = residuals(points[features], matrices) + shift[slots] - xy
        return np.r_[delta.ravel(), (weight * shift / sigmas).ravel()]

    raw = np.vstack([independent(i) for i in range(len(names))])
    x0 = np.r_[raw.ravel(), np.zeros(len(views) * 2)]
    result = least_squares(objective, x0, loss="soft_l1", f_scale=14)
    if not result.success:
        raise RuntimeError(result.message)
    points, shifts = unpack(result.x)
    errors = np.linalg.norm(result.fun[: 2 * len(xy)].reshape(-1, 2), axis=1)
    return (
        dict(zip(names, points)),
        dict(zip(names, raw)),
        dict(zip(views, shifts)),
        errors,
    )


def report(section, cameras):
    points, raw, shifts, errors = solve(section, cameras)
    drops = {k: solve(section, cameras, omitted=k)[0] for k in shifts}
    controls = {}
    for name, picks in MARKS[section].items():
        variants = [drops[k][name] for k in picks if name in drops[k]]
        span = np.ptp(variants, axis=0).round(3).tolist() if variants else None
        controls[name] = {
            "views": list(picks),
            "fit_enu_m": points[name].round(3).tolist(),
            "raw_enu_m": raw[name].round(3).tolist(),
            "range_drop_one_m": span,
        }
    return {
        "count": len(errors),
        "corrected_residual_p50_p90_px": np.percentile(errors, [50, 90])
        .round(3)
        .tolist(),
        "offset_px": {k: q.round(3).tolist() for k, q in shifts.items()},
        "points": controls,
    }


def samples(cameras):
    _, origin, pitch = crop_camera(cameras[32], *CROPS["bend"])
    y, x = np.mgrid[200:433:8, 620:973:8]
    points = np.stack([x, y], axis=-1)
    img = cv2.imread(str(check(*IMAGES[32])))
    uv = lens(32, origin + pitch * points)
    tile = cv2.remap(img, (uv - 0.5).astype("f"), None, cv2.INTER_CUBIC)
    grey = cv2.cvtColor(tile, cv2.COLOR_BGR2GRAY)
    mask = np.array(
        [
            [630, 286],
            [643, 254],
            [672, 218],
            [722, 213],
            [769, 217],
            [833, 204],
            [868, 218],
            [897, 247],
            [935, 290],
            [941, 316],
            [908, 335],
            [913, 365],
            [856, 397],
            [770, 411],
            [766, 375],
            [780, 333],
            [755, 328],
            [721, 333],
            [663, 326],
            [626, 314],
        ],
        "f",
    )
    sel = np.array(
        [
            cv2.pointPolygonTest(mask, (float(i), float(j)), True) > 2.5
            for i, j in points.reshape(-1, 2)
        ]
    ).reshape(x.shape)
    return base64.b64encode(np.where(sel, grey, 99).tobytes()).decode(), int(sel.sum())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mesh", type=Path, default=ROOT / "web/iceland/foreground.js")
    parser.add_argument("--print-tones", action="store_true")
    args = parser.parse_args()
    cameras = calibrated()
    tones, count = samples(cameras)
    if args.print_tones:
        print(tones)
        return
    if tones not in args.mesh.read_text():
        raise ValueError(f"Masked luminance mismatch in {args.mesh}")
    data = {section: report(section, cameras) for section in CROPS}
    data["masked_samples"] = count
    print(json.dumps(data, indent=2))


if __name__ == "__main__":
    main()
