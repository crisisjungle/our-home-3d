"""Register the low-flow movie to the new upper island in local ENU.

Only a translation is fitted. Preserve the skyline, field of view, roll
and crop from jets_camera. The side checks are withheld from this fit,
not from the reconstruction of the static rock or the original calibration.
No partition uses the appearance or trajectory of water as a control.
"""

import json

import numpy as np
from alcove_views import single
from depth import triangle_depth
from filippo_match import DIR, pairs
from jets_camera import WORK, screen
from nose import inside
from nose_color import geometry
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
from tooth_registration import calibrated
from tooth_views import lens

FIT = [24, 76, 83, 84]
CHECK = [32, 36, 99, 106]


def measurements(m):
    views = calibrated()
    rock = geometry()[1]
    data = {}
    for k, _, u, v, f in pairs():
        with np.load(f) as d:
            if not np.array_equal([d["a"], d["b"]], [u, v]):
                raise ValueError(f"Stale window in {f}")
            p = np.c_[d["xy"], d["certainty"], d["fb"]].astype("d")
        fit = p[(p[:, 4] > 0.219) & (p[:, 5] < 1.24)]
        if len(fit):
            data.setdefault(k, []).append(fit)
    rows = []
    for k, vals in data.items():
        # At most one two-way measurement per 4x4 source cell per still.
        q = single(np.vstack(vals), 4.0)
        raw = lens(k, q[:, 2:4], True)
        if k in [*FIT, 106]:
            mask = inside(k, raw, -3)
            q, raw = q[mask], raw[mask]
        if len(q) < 8:
            continue
        proj = views[k].copy()
        lt, rb = raw.min(0) - 2, raw.max(0) + 2
        proj[:2] = 2 * (proj[:2] - lt[:, None] * proj[2])
        z = triangle_depth(rock, proj, *np.ceil((rb - lt) * 2).astype(int))
        p = 2 * (raw - lt)
        depth = map_coordinates(z, (p - 0.5).T[::-1], order=0)
        xyz = (np.c_[p, np.ones(len(p))] * depth[:, None] - proj[:, 3]) @ np.linalg.inv(
            proj[:, :3]
        ).T
        image = q[:, :2] / 2.4
        good = (depth < 121) & (depth > 1) & (np.linalg.norm(screen(m, xyz) - image, axis=1) < 84)
        _, n, h = xyz.T
        good &= (h > 14.82) & (n > -2.67) & (n < 4.85)
        if good.sum() > 7:
            rows.append(np.c_[xyz, image, np.full(len(q), k)][good])
    return np.vstack(rows)


def register():
    base = json.loads((WORK / "poses.json").read_text())["Filippo"]
    m = np.array(base["projection"])
    q = measurements(m)
    train = q[np.isin(q[:, 5], FIT)]
    check = q[np.isin(q[:, 5], CHECK)]

    def residual(d, t):
        return screen(m, d[:, :3] - t) - d[:, 3:5]

    def model(d):
        out = least_squares(
            lambda t: np.r_[residual(d, t).ravel(), t / [1, 0.36, 0.24]],
            np.zeros(3),
            loss="cauchy",
            f_scale=1.7,
        )
        return out.x

    delta = model(train)

    def report(d):
        def err(t):
            return np.percentile(np.linalg.norm(residual(d, t), axis=1), [50, 90]).tolist()

        return dict(count=len(d), prior_q50_q90=err(0.0), local_q50_q90=err(delta))

    camera = np.array(base["eye_target_vfov_roll_offset"])
    camera[:6] += np.tile(delta, 2)
    out = m.copy()
    out[:, 3] -= out[:, :3] @ delta
    return dict(
        delta=delta.tolist(),
        view=camera.tolist(),
        projection=out.tolist(),
        fitted=report(train),
        check=report(check),
        resolution=[600, 800],
        by_camera={k: report(q[q[:, 5] == k]) for k in [*FIT, *CHECK]},
        omissions={k: model(train[train[:, 5] != k]).tolist() for k in FIT},
    )


if __name__ == "__main__":
    result = register()
    print(result["fitted"], result["check"], result["delta"])
    (DIR / "local.json").write_text(json.dumps(result, indent=2) + "\n")
