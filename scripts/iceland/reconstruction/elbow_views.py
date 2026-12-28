"""Cross-register the east wall at the transition to the first waterfall.

A short common baseline between deSousa's pictures fixes scale. The wider,
nearly orthogonal 145 view is particularly sensitive to any residual scale
drift in the 135-84 pair. Use independent image *observations* (not the
depth interpolation prior) to refine camera 135 before surface fitting.
Results are in the game's local coordinates, not surveyed ground truth.
"""

import json
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from alcove_views import (
    OUTPUT,
    RIG,
    join,
    matrix,
    observations,
    posts135,
    sam,
    score,
    screen,
    single,
    view,
)

OUT = Path("work/elbow14")
EAST = "xc ng sa sb sc"
SOUTH = "nd sd se"
CORNER = "nf sf sg sh si"
NORTH = "ra rb rc rd sj sk"
FAR = "xd sm"
report = json.loads((OUTPUT / "calibration.json").read_text())["refit"]
poses = {
    k: RIG[k] if str(k) not in report else np.array(report[str(k)]["pose"]) for k in RIG
}
M = {k: matrix(k, poses[k]) for k in RIG}


@lru_cache(maxsize=12)
def series(keys, c=0.35, d=0.92):
    return np.vstack([observations(f, c, d) for f in keys.split()])


def flip(q):
    return q[:, [2, 3, 0, 1, 4, 5]]


def held(q):
    # Disjoint image cells in the image being resectioned. Different
    # chips on the same rock can fall in different cells.
    return (q[:, 0] // 162 + 2 * (q[:, 1] // 114)) % 5 == 1


def paired(a, b, step=6, cut=1.06):
    q = single(flip(series(a, 0.31, 0.91)), step)
    ok, r = join(
        q, series(b, 0.35, 0.93), cut, cols=slice(2, 4) if b == FAR else slice(0, 2)
    )
    # Keep the same 84 measurement for the two triangulations. Avoid an
    # incidental pixel of parallax if the matcher grids land either side.
    x = q[ok]
    if b == FAR:
        y = r[ok, :2] + (x[:, :2] - r[ok, 2:4]) * 0.69
    else:
        y = r[ok, 2:4]
    return x, y


def cross(q, a, b):
    # Midpoint of closest approach in 3D. No SVD per observation.
    ca = np.linalg.solve(a[:, :3], -a[:, 3])
    cb = np.linalg.solve(b[:, :3], -b[:, 3])
    x = np.c_[q[:, :2], np.ones(len(q))] @ np.linalg.inv(a[:, :3]).T
    y = np.c_[q[:, 2:4], np.ones(len(q))] @ np.linalg.inv(b[:, :3]).T
    u = (x * x).sum(1)
    v = (y * y).sum(1)
    t = (x * y).sum(1)
    k = x @ (cb - ca)
    l = y @ (cb - ca)
    r = 1 / np.maximum(1.0e-9, u * v - t * t)
    s = (k * v - t * l) * r
    z = (k * t - u * l) * r
    return (ca + cb + x * s[:, None] + y * z[:, None]) * 0.5


def solve(blocked):
    q = single(series(EAST, 0.29, 0.93), 24)
    r = single(series(SOUTH, 0.3, 0.97), 24)
    t = single(series(CORNER, 0.245, 1.2), 12)
    x, y = paired(EAST, NORTH, 6, 1.19)
    u, z = paired(EAST, FAR, 7, 0.95)
    # Also constrain parallax on the opposite (north) bank to preclude an
    # implausible telephoto camera explaining a narrow strip of wet rock.
    far = single(series("na nb", 0.49, 0.8), 55)
    q = np.vstack([q, far])
    near = single(series("nc ne", 0.49, 0.8), 55)
    r = np.vstack([r, near])
    post = posts135()
    p0 = poses[135]
    origin = RIG[84][:3]
    p1 = p0.copy()

    def shifted(s):
        return origin + (p0[:3] - origin) * s

    def err(p, tag=1):
        b = matrix(135, p)
        answer = {
            "epi84": (sam(q, b, M[84]), q, 0.61),
            "epi83": (sam(r, b, M[83]), r, 0.86),
            "epi145": (sam(t, b, M[145]), t, 1.73),
            "project145": (screen(M[145], cross(x, M[84], b)) - y, flip(x), 3.3),
            "project83_x": (
                (screen(M[83], cross(u, M[84], b)) - z)[:, 0],
                flip(u),
                0.75,
            ),
        }
        if tag == 0:
            return {
                key: score(
                    (np.linalg.norm(value, axis=1) if value.ndim == 2 else value)[
                        held(rows)
                    ]
                )
                for key, (value, rows, _) in answer.items()
            }
        physical = screen(b, post[:, :3]) * (1440 / 5874) - post[:, 3:5]
        priors = (p - p0) / [2.0, 2.0, 0.9, 0.038, 0.027, 0.019, 24.0]
        # Preserve the original metric datum of 84. The four well-defined
        # rail corners constrain rotation even though they are far fewer
        # than the dense (and strongly correlated) rock samples. Repeated
        # residuals scale the robust cost without moving its break point.
        values = [
            priors * 15.0,
            (physical / post[:, 5:]).ravel() * 4.0,
            np.tile(physical[:4].ravel(), 16) * 0.93,
        ]
        for value, rows, scale in answer.values():
            values.append((value[~held(rows)] if blocked else value).ravel() / scale)
        return np.concatenate(values)

    # Initialise the baseline length using only correspondences in the
    # fitting partition. The angular parameters remain fixed in this step.
    ok = ~held(flip(x)) if blocked else np.ones(len(x), bool)
    start = cross(x, M[84], M[135])

    def diff(s):
        return (screen(M[145], origin + (start[ok] - origin) * s[0]) - y[ok]).ravel()

    scale = least_squares(diff, [1.0], loss="soft_l1", f_scale=4.3).x[0]
    p1[:3] = shifted(scale)
    p = least_squares(
        err, p1, loss="soft_l1", f_scale=2.7, x_scale="jac", max_nfev=100
    ).x
    start = np.linalg.norm(
        screen(M[135], post[:4, :3]) * (1440 / 5874) - post[:4, 3:5], axis=1
    )
    rails = np.linalg.norm(
        screen(matrix(135, p), post[:4, :3]) * (1440 / 5874) - post[:4, 3:5], axis=1
    )
    return p, {
        "baseline_scale": scale,
        "before": err(p0, 0),
        "after": err(p, 0),
        "initial_rails": score(start),
        "bridge_at_1440_px": score(rails),
    }


def fit():
    OUT.mkdir(exist_ok=True, parents=True)
    _, test = solve(True)
    p, diag = solve(False)
    info = {
        "blocked": test,
        "refit": view(135, p),
        "fit_rails": diag["bridge_at_1440_px"],
    }
    (OUT / "calibration.json").write_text(json.dumps(info, indent=2) + "\n")
    print(info)


if __name__ == "__main__":
    fit()
