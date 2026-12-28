"""Recover common centres on the south side of Kirkjufellsfoss.
Refine only local image-space offsets, rotation and scale. Positions are
fixed, the first camera is the reference and only four images are fitted.
Interleaved 0.38 x 0.32 m blocks withhold image measurements. Scores on
these blocks are checks on registration, not independent field accuracy.
"""

import json

import numpy as np
from alcove_views import sam
from geometry34 import CAM, available, triangulate
from scipy.optimize import least_squares
from ties import CHECK, FIT, W

# Native centres in the central part of the crest, only origins for
# linearization. The coefficients affect the entire camera consistently.
ANCHOR = {83: (964, 2360), 84: (1234, 2365), 35: (979, 2341), 68: (1354, 1439)}
FREE = FIT[1:]


def hold(z):
    x, y, h = z.T
    return (np.floor((y - 0.625 * x) * 2.62) + 3 * np.floor(h * 3.13)) % 5 == 2


def refine(x):
    result = CAM.copy()
    for j, k in enumerate(FREE):
        dx, dy, r, s = x[4 * j : 4 * j + 4]
        u, v = ANCHOR[k]
        scale = 1 + 0.001 * s
        c = np.cos(0.001 * r) * scale
        b = np.sin(0.001 * r) * scale
        a = np.array(
            [
                [c, -b, u - c * u + b * v + dx],
                [b, c, v - b * u - c * v + dy],
                [0, 0, 1.0],
            ]
        )
        result[k] = a @ CAM[k]
    return result


def coverage(q, z):
    return (
        (q[:, 4] > 0.21)
        & (q[:, 5] < 1.11)
        & np.all((z > [58.0, -10.0, 2.04]) & (z < [78.0, -0.76, 11.3]), axis=1)
    )


def sample():
    group = {}
    for _, i, j, q in available():
        if i in CHECK or j in CHECK:
            continue
        z, r = triangulate(i, j, q)
        use = coverage(q, z) & (abs(r) < 9.0) & (q[:, 4] > 0.47) & (q[:, 5] < 0.73)
        group.setdefault((i, j), []).append(q[use])
    for key, rows in group.items():
        q = np.vstack(rows)
        ix = np.unique(np.floor(q[:, :2] / 11).astype(int), axis=0, return_index=True)[1]
        q = q[ix]
        z, _ = triangulate(*key, q)
        group[key] = q, hold(z)
    return group


def main():
    data = sample()

    def errors(x):
        m = refine(x)
        res = []
        for (i, j), (q, mask) in data.items():
            v = q[~mask]
            scale = np.sqrt(970 / max(760, len(v)))
            res.append(scale * sam(v, m[i], m[j]))
        # Short baselines leave a partially unconstrained direction.
        # The coordinate and angular priors preserve the wide pose.
        return np.r_[
            np.concatenate(res),
            np.tile(x.reshape(-1, 4) / [1.74, 1.74, 0.82, 0.82], (32, 1)).flatten(),
        ]

    x = np.zeros(4 * len(FREE))
    for sc in [1.47, 0.48]:
        sol = least_squares(errors, x, loss="cauchy", f_scale=sc, max_nfev=56, xtol=2.0e-7)
        x = sol.x
    m = refine(x)
    print(x.reshape(-1, 4).round(5))
    stats = {}
    allerr = []
    for (i, j), (q, mask) in data.items():
        r = np.array([sam(q[mask], c[i], c[j]) for c in [CAM, m]]).T
        print(
            i,
            j,
            len(q),
            mask.sum(),
            np.median(abs(r), axis=0).round(3),
            np.percentile(abs(r), 90, axis=0).round(3),
        )
        allerr.append(r)
        stats[f"{i}-{j}"] = {
            "anchor": int((~mask).sum()),
            "reserved": int(mask.sum()),
            "median_abs_px": np.median(abs(r), axis=0).tolist(),
        }
    print("reserved", len(np.vstack(allerr)), np.median(abs(np.vstack(allerr)), axis=0))
    (W / "rig.json").write_text(json.dumps({"x": x.tolist(), "errors": stats}, indent=2) + "\n")


def matrices():
    x = json.loads((W / "rig.json").read_text())["x"]
    return refine(np.array(x))


if __name__ == "__main__":
    main()
