"""Align a local group of cameras at the upper left of the falls.

Eliminate the position of each two- or three-view track by linear
triangulation. A bearing prior at seven surveyed locations, strongest
at the existing #32 and #76 controls, fixes the local coordinate frame.
Only correct poses within this reconstruction. Four stations are fixed.
Keep K and #145 outside the bundle and reserve alternating spatial blocks
for checking the change in cross-view alignment, in native sensor pixels.
"""

import json
from collections import defaultdict

import numpy as np
from chute_cameras import pose, undistort
from chute_match import pairs as ridge
from chute_reference import DIR, detail_pairs, pairs
from nose_views import screen, single, space, tracks
from scipy.optimize import least_squares
from tooth_registration import adjust, calibrated
from tooth_views import lens

ACTIVE = [32, 36, 99, 76, 106, 83, 84, 135, "A", "M", "Z", "G", "D"]
FREE = [32, 36, 99, 76, "A", "M", "Z", "G", "D"]


def cameras():
    c = calibrated()
    c.update({s: pose(s)[1] for s in FREE if type(s) == str})
    return c


def clean(n, x):
    if type(n) == str:
        return undistort(x, n, pose(n)[0])
    return lens(n, x, True)


def groups():
    for a, b, u, v, g, f in pairs():
        if g == "ledge":
            yield a, b, u, v, f
    yield from detail_pairs()
    yield from ridge()


def matches(step=3.0, threshold=0.44):
    data = defaultdict(list)
    for a, b, u, v, f in groups():
        if not f.exists() or a not in ACTIVE or b not in ACTIVE:
            continue
        with np.load(f) as d:
            assert np.array_equal([u, v], [d["a"], d["b"]])
            use = (d["certainty"] > threshold) & (d["fb"] < 1.1)
            if use.sum() < 21:
                continue
            q = single(np.c_[d["xy"][use], d["certainty"][use], d["fb"][use]], step)
        if ACTIVE.index(a) > ACTIVE.index(b):
            a, b = b, a
            q = q[:, [2, 3, 0, 1, 4, 5]]
        data[a, b].append(q)
    out = {}
    for (a, b), v in data.items():
        q = single(np.vstack(v).astype("d"), step)
        out[a, b] = np.c_[clean(a, q[:, :2]), clean(b, q[:, 2:4]), q[:, 4:]]
    return out


def shelf_tracks(base, data, step=23):
    E = {2: [], 3: []}
    stats = {}
    for keys, obs in tracks(data, step, stations=ACTIVE):
        if not any(k in FREE for k in keys):
            continue
        mat = np.stack([base[k] for k in keys])
        p = space(mat, obs)
        e, n, h = p.T
        sel = (
            (e > -7.85)
            & (e < 4.1)
            & (n > -13.2)
            & (n < -0.71)
            & (h > 15.8)
            & (h < 21.73)
        )
        # Reject grossly inconsistent ties, including moving spray.
        err = np.max(
            np.linalg.norm(np.stack([screen(P, p) for P in mat], 1) - obs, axis=-1),
            axis=1,
        )
        sel &= err < 17.1
        if sel.sum() < 5:
            continue
        w = np.minimum(1, (117.0 / sel.sum()) ** 0.5)
        ui = obs[sel]
        stats[str(keys)] = len(ui)
        mask = (
            np.floor(e[sel] / 0.42)
            + 3 * np.floor(n[sel] / 0.61)
            + np.floor(h[sel] / 0.49)
        ) % 7 == 2
        E[len(keys)].append(
            (
                np.tile([ACTIVE.index(k) for k in keys], (len(ui), 1)),
                ui,
                mask,
                np.full(len(ui), w),
            )
        )

    def batch(hold):
        out = []
        for entries in E.values():
            if not entries:
                continue
            i, q, m, w = map(np.concatenate, zip(*entries, strict=True))
            out.append((i[m == hold], q[m == hold], w[m == hold]))
        return out

    return batch(False), batch(True), stats


def solve(p, base):
    c = dict(base)
    for k, v in zip(FREE, p.reshape(-1, 7)):
        c[k] = adjust(
            base[k],
            v
            * np.array([1, 1, 0.59, 0.82, 0.82, 0.82, 0.57])
            * (0.53 if k in [76, 32] else 1),
        )
    return c


def loss(p, base, entries, check=False):
    c = solve(p, base)
    m = np.stack([c[k] for k in ACTIVE])
    rows = [] if check else [p * 0.75]
    if not check:
        targets = np.array(
            [
                [2.31, -8.52, 18.9],
                [2.64, -8.51, 16.2],
                [2.23, -11.8, 17.4],
                [2.21, 1.66, 18.8],
                [1.722, -1.67, 16.89],
                [3.12, 1.33, 14.71],
                [5.06, 8.21, 18.11],
            ]
        )
        for k in FREE:
            # Isolated bearing control. The distant ridge is never used.
            use = (
                targets[3:]
                if type(k) == str
                else targets
                if k in (32, 76)
                else targets[2:]
            )
            cost = screen(c[k], use) - screen(base[k], use)
            rows.append(np.tile(cost.ravel(), 17) * (0.63 if k in [32, 76] else 0.26))
    for i, u, w in entries:
        d = m[i]
        scale = (d @ np.array([0.25, -6.1, 18.9, 1.0]))[:, :, 2, None, None]
        a = (d[:, :, :2] - d[:, :, 2:] * u[:, :, :, None]) / scale
        a = a.reshape(len(d), -1, 4)
        at = a[:, :, :3].transpose(0, 2, 1)
        y = np.linalg.solve(at @ a[:, :, :3], -(at @ a[:, :, 3:]))
        t = d[:, :, :, :3] @ y[:, None, :, :] + d[:, :, :, 3:]
        r = t[:, :, :2, 0] / t[:, :, 2:, 0] - u
        rows.append(
            np.linalg.norm(r, axis=2).ravel()
            if check
            else (r * w[:, None, None]).ravel()
        )
    return np.concatenate(rows)


def run():
    base = cameras()
    train, test, stats = shelf_tracks(base, matches())
    print([len(x[0]) for x in train], [len(x[0]) for x in test], flush=True)
    start = np.zeros(len(FREE) * 7)
    x = least_squares(
        loss,
        start,
        args=(base, train),
        loss="soft_l1",
        f_scale=0.53,
        x_scale="jac",
        ftol=1e-6,
        max_nfev=47,
        verbose=1,
    )
    data = {
        "delta": x.x.tolist(),
        "pairs": stats,
        "camera_names": FREE,
        "iterations": x.nfev,
    }
    for name, p in [("before", start), ("local", x.x)]:
        a = loss(p, base, test, True)
        data[name] = [len(a), *np.percentile(a, [50, 90]).tolist()]
        print(name, data[name], np.linalg.norm(p), flush=True)
    (DIR / "adjust.json").write_text(json.dumps(data, indent=1))


def adjusted():
    return solve(
        np.asarray(json.loads((DIR / "adjust.json").read_text())["delta"]), cameras()
    )


if __name__ == "__main__":
    run()
