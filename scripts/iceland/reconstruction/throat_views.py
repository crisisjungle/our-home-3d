"""A local adjustment at the two-stage northern outlet.

The cliff is seen through the spray from two sides. It is behind the
divider in the southern photos. First align the farther rock wall to
stations 24, 83 and 84 using independent photo pairs and three-camera
cycles. Use only the crest and dry joints as surface samples afterwards.
The comparison from 68 is not included in the local adjustment.
"""

import json
from functools import lru_cache

import numpy as np
from alcove_views import single
from nose_views import space, tracks
from scipy.optimize import least_squares
from throat_match import CAMS, DIR, pairs
from tooth_registration import adjust, calibrated
from tooth_views import lens

ACTIVE = CAMS[:-1]
LOCAL = [76, 106, 32, 36, 99]
FAR = ("wall", "arch", "elbow")


@lru_cache(2)
def matches(groups, step=1.87, minimum=0.33):
    data = {}
    for name, a, b, x, y, f in pairs():
        if name not in groups:
            continue
        with np.load(f) as d:
            if not np.array_equal([d["a"], d["b"]], [x, y]):
                raise ValueError(f"Stale crop {f}")
            q = np.c_[d["xy"], d["certainty"], d["fb"]]
        data.setdefault((a, b), []).append(q[(q[:, 4] > minimum) & (q[:, 5] < 1.17)])
    out = {}
    for (a, b), v in data.items():
        q = single(np.vstack(v).astype("d"), step)
        if len(q):
            out[a, b] = np.c_[lens(a, q[:, :2], True), lens(b, q[:, 2:4], True), q[:, 4:]]
    return out


def aligned(p, base):
    a = dict(base)
    for k, u in zip(LOCAL, np.asarray(p).reshape(-1, 7), strict=True):
        # Rotation, focal length and position are already constrained in
        # the downstream cameras by the face immediately south of the jet.
        scales = (
            [0.25, 0.25, 0.24, 0.15, 0.15, 0.15, 0.08]
            if k in (106, 76)
            else [1, 1, 0.72, 1, 1, 1, 0.61]
        )
        a[k] = adjust(base[k], u * scales)
    return a


def observations(base, data):
    entries = {2: [], 3: []}
    for ks, obs in tracks(data, 18, stations=ACTIVE):
        c = np.stack([base[k] for k in ks])
        e, n, h = space(c, obs).T
        loc = (e > 1.0) & (e < 9) & (n > 3.0) & (n < 18.65) & (h > 10.6) & (h < 21.9)
        obs = obs[loc]
        if len(obs) < 5:
            continue
        test = (np.floor(n[loc] / 0.37) + 3 * np.floor(h[loc] / 0.49)) % 5 == 2
        entries[len(ks)].append(
            (
                np.tile([ACTIVE.index(k) for k in ks], (len(obs), 1)),
                obs,
                test,
                np.full(len(obs), min(1.0, (142.0 / len(obs)) ** 0.5)),
            )
        )

    def packed(test):
        groups = []
        for group in entries.values():
            i, u, use, w = [np.concatenate(seq) for seq in zip(*group, strict=True)]
            groups.append((i[test == use], u[test == use], w[test == use]))
        return groups

    return packed(False), packed(True)


def residual(p, base, groups, inspect=False):
    cam = aligned(p, base)
    bundle = np.stack([cam[k] for k in ACTIVE])
    rows = [] if inspect else [p * 0.72]
    for i, u, w in groups:
        # Each row uses its own cameras. Eliminate the 3D point with
        # a weighted linear solve, then compare in native sensor pixels.
        c = bundle[i]
        scale = (c @ np.array([4.81, 9.72, 16.3, 1.0]))[:, :, 2, None, None]
        a = (c[:, :, :2] - c[:, :, 2:] * u[:, :, :, None]) / scale
        a = a.reshape(len(c), -1, 4)
        at = a[:, :, :3].transpose(0, 2, 1)
        y = np.linalg.solve(at @ a[:, :, :3], -(at @ a[:, :, 3:]))
        t = c[:, :, :, :3] @ y[:, None, :, :] + c[:, :, :, 3:]
        r = t[:, :, :2, 0] / t[:, :, 2:, 0] - u
        rows.append(
            np.linalg.norm(r, axis=2).ravel() if inspect else (r * w[:, None, None]).ravel()
        )
    return np.concatenate(rows)


def calibrate():
    base = calibrated()
    train, check = observations(base, matches(FAR))
    start = np.zeros(7 * len(LOCAL))
    x = least_squares(
        residual, start, args=(base, train), loss="soft_l1", f_scale=0.343, ftol=1e-5, max_nfev=45
    )
    if not x.success:
        raise RuntimeError(x.message)
    result = {"delta": x.x.tolist()}
    for key, p in [("before", start), ("local", x.x)]:
        error = residual(p, base, check, True)
        result[key] = {
            "pixels_median_p90": np.percentile(error, [50, 90]).tolist(),
            "measurements": len(error),
        }
    return result


def calibrated_wall():
    report = json.loads((DIR / "poses.json").read_text())
    return aligned(report["delta"], calibrated())


if __name__ == "__main__":
    report = calibrate()
    (DIR / "poses.json").write_text(json.dumps(report, indent=2) + "\n")
    print(report["before"], report["local"])
