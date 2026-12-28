"""A surface from static shoulder matches and the rims of the wet moss.

The vertical sections may overhang. Interior control is limited to
overlapping dry patches, largely stations 32 and 106. The rest is an
approximation from the silhouettes. Do not assign a 3D position to a
streak of falling water or extrapolate one flat photograph through it.
"""

import json
from pathlib import Path

import numpy as np
from nose_views import cross, sam, screen
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
from scipy.special import logsumexp
from tooth import BAND, lens, local, records
from tooth_registration import calibrated
from tooth_views import DIR

CREDIT = (
    "Approximate shoulder of the upper falls, CC BY-SA 4.0. Moss and rock measured from "
    "Lee Vilenski (CC BY-SA 4.0), Eric Kilby (CC BY-SA 2.0), Thomas Heins (CC BY 4.0), "
    "Jeremy Bishop (CC0), Manuelarosi (CC BY-SA 4.0); local control in THIRD-PARTY.txt."
)
DEST = Path(__file__).with_name("tooth-profile.json")
# All in metres. Lower than 14.7 the section disappears in spray.
Z = np.arange(14.70, 19.23, 0.375)
N = 11
U = np.linspace(0.0, 1.0, N)
SIDE = [(32, 2), (36, 2), (24, 2), (145, 1), (106, 1), (106, 2)]
CHECK = [(99, 2), (76, 2), (68, 1), (68, 2)]


def measure():
    m = calibrated()
    groups = []
    hits = {}
    for a, b, minimum in [(32, 106, 0.225), (32, 36, 0.189)]:
        q = records(3, 0.174)[a, b]
        z = cross(q, m[a], m[b])
        e, n, h = z.T
        error = abs(sam(q, m[a], m[b]))
        use = (
            (error < 1.42)
            & (q[:, 4] > minimum)
            & (q[:, 5] < 0.99)
            & (e > 1.5)
            & (e < 3.53)
            & (h > 14.56)
            & (h < 19.24)
            & (n > -9.55)
            & (n < -7.33)
        )
        hits[f"{a}-{b}"] = int(use.sum())
        groups.append(np.c_[z[use], q[use, 4], error[use]])
    return np.vstack(groups), hits


def prior():
    # Initial section for weakly observed cells. The visible faces
    # taper back on both sides, the central block leans into the basin.
    emax = np.interp(
        Z,
        [14.7, 15.37, 16.16, 16.84, 17.24, 18.22, 19.2],
        [2.77, 2.97, 2.96, 3.14, 3.02, 2.78, 2.46],
    )
    radius = np.sqrt(np.maximum(0.0, 1.0 - (2.0 * U - 1.0) ** 2))
    surface = emax[:, None] + 0.79 * (radius - 1.0) - 0.37 * (U - 0.5)
    return np.c_[np.full(len(Z), -9.38), np.full(len(Z), -7.51), surface]


def model(x):
    n = x[:, 0:1] + U * (x[:, 1:2] - x[:, 0:1])
    h = np.broadcast_to(Z[:, None], n.shape)
    return np.stack((x[:, 2:], n, h), -1)


def margin(k, edge, xyz, m):
    uv = local(k, lens(k, screen(m[k], xyz.reshape(-1, 3))))
    x, y = uv.T
    b = np.array(BAND[k])
    d = np.interp(y, b[:, 0], b[:, edge])
    w = np.minimum(y - b[0, 0], b[-1, 0] - y)
    return np.stack([(x - d) * (1 if edge == 2 else -1), w], -1).reshape(
        *xyz.shape[:-1], 2
    )


def shape_errors(x, cam, observed):
    data = {}
    for k, j in observed:
        d = margin(k, j, model(x), cam)
        a = d[:, :, 0].argmax(1)
        v = d[np.arange(len(a)), a]
        keep = v[:, 1] > 3
        if not keep.any():
            continue
        data[f"{k}-{'right' if j == 2 else 'left'}"] = np.round(v[keep, 0], 2).tolist()
    return data


def fit(pts):
    m = calibrated()
    start = prior()
    # Linearise the image boundary normal, then refine. Each margin
    # is a support function over the cross-section at that height.
    e, n, h, c, r = pts.T
    v = (h - Z[0]) / 0.375

    def residuals(x):
        near = map_coordinates(x[:, 0], [v], order=1, mode="nearest")
        far = map_coordinates(x[:, 1], [v], order=1, mode="nearest")
        t = (n - near) / (far - near) * (N - 1)
        return map_coordinates(x[:, 2:], [v, t], order=1, mode="nearest") - e

    def approx(x):
        xyz = model(x)
        d = np.stack([margin(i, j, xyz, m) for i, j in SIDE])
        gradients = np.stack(
            [
                (np.stack([margin(i, j, xyz + axis, m) for i, j in SIDE]) - d) / 0.02
                for axis in ([0.02, 0.0, 0.0], [0.0, 0.02, 0.0])
            ]
        )
        var = np.array([4.9, 4.6, 3.6, 4.5, 3.5, 3.4])[:, None]
        valid = np.clip((d[:, :, :, 1].max(2) - 1.0) / 9.0, 0.0, 1.0)

        def score(y):
            x = y.reshape(start.shape)
            p = model(x)
            diff = p - xyz
            offsets = (
                d[..., 0]
                + gradients[0, ..., 0] * diff[None, :, :, 0]
                + gradients[1, ..., 0] * diff[None, :, :, 1]
            )
            # Soft maximum with sub-centimetre smoothing in the
            # expanded 462 unit crop. Re-evaluate under each viewpoint.
            edge = logsumexp(offsets / 0.53, axis=2) * 0.53
            hull = (valid * edge / var).ravel()
            tolerance = np.r_[0.179, 0.19, np.full(N, 0.285)]
            smooth = np.diff(x, n=2, axis=0) / 0.079
            around = np.diff(x[:, 2:], n=2, axis=1)
            delta = np.diff(x - start, n=1, axis=1)[:, 2:]
            lateral = np.diff(x[:, 2:], n=1, axis=1)
            # A few narrow strips supply many near-duplicate matches.
            # Limit their influence so one wet streak cannot roll an edge.
            tie = residuals(x) * np.sqrt(c / (1 + r * r)) / 0.075
            return np.r_[
                hull,
                tie,
                ((x - start) / tolerance).ravel(),
                smooth.ravel(),
                (delta / 0.146).ravel(),
                (around / 0.18).ravel(),
                (np.maximum(0.0, abs(lateral) - 0.48) / 0.061).ravel(),
            ]

        return least_squares(
            score, x.ravel(), loss="soft_l1", f_scale=0.87, ftol=0.00007, max_nfev=34
        ).x.reshape(start.shape)

    x = start.copy()
    for _ in range(3):
        x = approx(x)

    def summary(q):
        return np.percentile(abs(q), [50, 90]).round(4).tolist()

    trace = {
        "depth_m_before": summary(residuals(start)),
        "depth_m_after": summary(residuals(x)),
        "fit_edges_px": shape_errors(x, m, SIDE),
        "check_edges_px": shape_errors(x, m, CHECK),
    }
    return x, trace


def generate():
    xyz, hits = measure()
    x, trace = fit(xyz)
    trace["stereo"] = hits
    print(hits, trace["depth_m_before"], trace["depth_m_after"])
    print(np.c_[Z, x[:, :2], x[:, 2:].max(1)].round(3))
    for k, a in {**trace["fit_edges_px"], **trace["check_edges_px"]}.items():
        print(k, round(float(np.median(abs(np.asarray(a)))), 2), a)
    (DIR / "fit.json").write_text(json.dumps(trace, indent=2) + "\n")
    desc = {
        "credit": CREDIT,
        "columns": ["height", "south", "north", "east across 11 evenly spaced samples"],
        "stations": np.c_[Z, x].round(4).tolist(),
    }
    DEST.write_text(json.dumps(desc, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    generate()
