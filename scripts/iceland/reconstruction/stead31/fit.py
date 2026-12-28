"""Measure dual pitches from hand-observed gables. Allow per-camera local translations."""

import json
from pathlib import Path

import numpy as np
from camera import corners, data, local, xy
from scipy.optimize import least_squares

landmarks = data["observations"]


# The municipal view constrains the long wall. Ground views constrain the
# low wing beside the taller gable. Reserve p97 for checking their profile.
def knots(v):
    e, r, b, s, lip = v
    return {
        "leftEave": [-5.72 - lip, 5.11 + lip, e],
        "joint": [-0.47 + lip, 5.11 + lip, e],
        "frontRidge": [-3.095, 5.11 + lip, r],
        "backRidge": [-3.095, -5.32 - lip, r],
        "westEave": [-5.72 - lip, -5.32 - lip, e],
        "outerRidge": [6.165 + lip, 2.65, s],
        "outerEave": [6.165 + lip, 5.11 + lip, b],
        "outerBase": [6.165, 5.11, 6.98],
        "leftBase": [-5.72, 5.11, 6.70],
        "westBase": [-5.72, -5.32, 7.64],
    }


def residual(v, mode="fit", skip=None):
    table = knots(v)
    loss = []
    report = {}
    for cam, marks in landmarks.items():
        pts = [table[i] for i in marks]
        x, z, y = np.array(pts).T
        ordinates = local(cam, x, z, y)
        diff = np.array(list(marks.values())) - ordinates
        shift = np.mean(diff, 0)
        err = diff - shift
        report[cam] = {
            "translation_px": shift.round(2).tolist(),
            "rms_px": round(float(np.sqrt((err**2).sum(1).mean())), 3),
            "residual_px": err.round(2).tolist(),
            "shape_px": np.ptp(np.array(list(marks.values())), 0).round(2).tolist(),
        }
        if cam != "p97" and cam != skip:
            loss.extend((err / (2.32 if cam == "d806" else 1.06)).ravel())
    # Longitudinal roof strip is measured to either eave end. Keep an ordinary
    # corrugated edge as a weak prior in under-resolved silhouette pixels.
    loss.append((v[4] - 0.18) / 0.13)
    return np.array(loss) if mode == "fit" else report


def solve(skip=None):
    return least_squares(
        lambda v: residual(v, skip=skip),
        [9.87, 11.35, 9.1, 10.25, 0.17],
        bounds=([8.85, 10.6, 8.1, 9.55, 0.05], [10.8, 12.45, 9.9, 11.32, 0.31]),
        loss="soft_l1",
        f_scale=1.2,
    ).x


if __name__ == "__main__":
    v = solve()
    stats = residual(v, "report")
    cross = {k: solve(k).round(4).tolist() for k in landmarks if k != "p97"}
    print(v)
    for k, a in stats.items():
        print(k, a["translation_px"], a["rms_px"], a["shape_px"])
    print(cross)
    Path("fit.json").write_text(
        json.dumps(
            {
                "plan": xy.round(4).tolist(),
                "local": corners.round(4).tolist(),
                "observations": landmarks,
                "solution": v.round(5).tolist(),
                "stats": stats,
                "omitOneFit": cross,
            },
            indent=1,
        )
        + "\n"
    )
