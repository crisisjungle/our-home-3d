"""Sparse diagnostics for the inclined slab under the south chute.

Run from the same cache as upper_clast.py, with calibrated tooth poses.
Coordinates are ENU metres. Five photographs contribute geometric
measurements. The source framing remains in native distorted pixels
before cropping. Some endpoints are obscured by water or by the slab
itself. Use the broad ranges as a check on the manually placed surface.
Do not treat these silhouettes as survey accuracy or as a held-out test.
"""

import json

import numpy as np
from scipy.optimize import least_squares
from upper_clast import VIEWS, cameras, fit, framing, project

SENSORS = (32, 76, 99, 135, 145)
CENTER = np.array([5.31, -1.84, 11.47])
# Clockwise corners and the dry shoulder, picked from 814 by 542 chips.
# The eastern toe in Hałun's view is hidden by the crest and spray.
PICKS = {
    "west": [(189, 167), (119, 223), (110, 209), (201, 183), (634, 150)],
    "crest": [(226, 174), (186, 219), (190, 211), (257, 194), (578, 156)],
    "shoulder": [(296, 203), (295, 253), (300, 245), (357, 246), (492, 247)],
    "north": [(378, 237), (338, 258), (343, 253), (423, 270), (447, 260)],
    "toe": [(373, 348), (399, 354), (388, 340), None, (302, 273)],
}


def trace():
    m = cameras()
    _, d, _ = fit(m)
    offset = {k: v * framing(m, k)[1] for k, v in zip(VIEWS, d, strict=True)}
    frame = {}
    for k in SENSORS:
        p, q = project(m, k, [CENTER, CENTER - [0, 0, 1]])
        pitch = np.linalg.norm(p - q) * 4.48 / 814
        frame[k] = p - np.array([407, 271]) * pitch, pitch

    def one(k, pt, mark, fix):
        start, unit = frame[k]
        shift = offset.get(k, 0) if fix else 0
        return (project(m, k, pt)[0] - start - shift) / unit - mark

    def solve(picks, fix=True, skip=None):
        def residual(pt):
            return np.concatenate(
                [one(k, pt, v, fix) for k, v in picks.items() if k != skip]
            )

        sol = least_squares(residual, CENTER, loss="soft_l1", f_scale=7.0)
        if not sol.success:
            raise RuntimeError(sol.message)
        return sol.x, sol.fun.reshape(-1, 2)

    pts = {}
    errors = []
    for label, marks in PICKS.items():
        obs = {k: v for k, v in zip(SENSORS, marks, strict=True) if v is not None}
        xyz, err = solve(obs)
        fixed = solve(obs, False)[0]
        omitted = np.array([solve(obs, skip=k)[0] for k in obs])
        errors.extend(np.linalg.norm(err, axis=-1))
        pts[label] = {
            "n": len(obs),
            "local_enu": xyz.round(4).tolist(),
            "raw_pose_enu": fixed.round(4).tolist(),
            "range_drop_one": np.ptp(omitted, axis=0).round(4).tolist(),
        }
    return {
        "frame": [814, 542],
        "observations": len(errors),
        "residual_px_q50_q90": np.percentile(errors, [50, 90]).round(3).tolist(),
        "marks": pts,
    }


if __name__ == "__main__":
    print(json.dumps(trace(), indent=2, allow_nan=False))
