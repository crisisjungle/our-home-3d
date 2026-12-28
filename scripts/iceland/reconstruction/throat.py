"""Northern basalt of the stepped upper outlet, metres in the local frame.

The exposed face is not a plan height map. Treat east as a function of
north and height, including the undercut but not invisible internal
cavities. The sparsely observed foot fades towards estimated sections.
Reserve an interleaved set of blocks and the external station 68.
"""

import json
from pathlib import Path

import numpy as np
from alcove_views import sam
from banks import smooth
from elbow import WEB, encode
from elbow_views import cross
from scipy.ndimage import gaussian_filter, map_coordinates
from throat_views import DIR, FAR, calibrated_wall, matches

LOW, BOTTOM, STEP = 6.11, 10.52, 0.035
NX, NY = 375, 286
PROFILE = np.array(
    json.loads(Path(__file__).with_name("throat-profile.json").read_text())["wall"]
)
CREDIT = (
    "Upper cascade north wall. CC BY-SA 4.0. Lee Vilenski (CC BY-SA 4.0), "
    "Eric Kilby (CC BY-SA 2.0), Thomas Heins (CC BY 4.0), Joe deSousa, Jeremy Bishop "
    "and Koushik C (CC0). See THIRD-PARTY.txt. Unobserved parts estimated."
)


def section(n, k):
    return np.interp(n, PROFILE[:, 0], PROFILE[:, k])


def prior(n, h):
    mid = section(n, 1)
    foot = section(n, 4)
    top = section(n, 5)
    return (
        mid
        + (foot - mid) * smooth(17.31, 13.81, h)
        + (top - mid) * smooth(-2.11, 0.08, h - section(n, 2))
    )


def sample_error(q, m):
    # Sensitivity to a one-pixel displacement, in metres along E.
    j = []
    for a in m:
        u = q @ a[:, :3].T + a[:, 3]
        xy = (u[:, :2] / u[:, 2:])[:, :, None]
        j.append((a[:2, :3] - xy * a[2, :3]) / u[:, 2:, None])
    j = np.concatenate(j, axis=1)
    return np.sqrt(np.linalg.inv(j.transpose(0, 2, 1) @ j)[:, 0, 0])


def measurements():
    cam = calibrated_wall()
    pts = []
    counts = {}
    for (a, b), q in matches(FAR, 1.69, 0.283).items():
        p = cross(q, cam[a], cam[b])
        e, n, h = p.T
        err = abs(sam(q, cam[a], cam[b]))
        # Reject water, the upstream terrace and the line of grass
        # in front of the rock without baking a seasonal colour mask.
        keep = (n > 6.24) & (n < 18.76) & (err < 1.28) & (q[:, 5] < 1.07)
        keep &= (h > 11.04) & (h < section(n, 2) + 0.13) & (abs(e - prior(n, h)) < 1.16)
        keep &= h > 11.52 + 3.69 * smooth(11.85, 16.93, n)
        if keep.sum() < 9:
            continue
        p = p[keep]
        r = sample_error(p, (cam[a], cam[b]))
        w = q[keep, 4] / (1 + (err[keep] / 0.58) ** 2 + (q[keep, 5] / 0.86) ** 2)
        w /= 1.0 + (r / 0.116) ** 1.37
        use = r < 0.335
        if use.sum() < 9:
            continue
        counts[f"{a}-{b}"] = int(use.sum())
        pts.append(np.c_[p, w, r, np.full(len(p), a), np.full(len(p), b)][use])
    return np.vstack(pts), counts


def chart(pts):
    j, i = np.mgrid[:NY, :NX]
    n, h = LOW + i * STEP, BOTTOM + j * STEP
    d = prior(n, h)
    x, y, z, importance = pts.T[:4]
    u, v = (y - LOW) / STEP, (z - BOTTOM) / STEP
    k = np.rint(v).astype(int) * NX + np.rint(u).astype(int)
    for sigma, length, penalty in [
        (14.0, 0.548, 0.031),
        (7.0, 0.37, 0.035),
        (3.61, 0.218, 0.018),
        (1.72, 0.143, 0.018),
        (0.88, 0.086, 0.047),
        (0.46, 0.042, 0.075),
    ]:
        # Robust residuals in the local tangent chart, from broad
        # strata to cracks. Retain a separate coverage channel.
        def spread(values, sigma=sigma):
            a = np.bincount(k, weights=values, minlength=NX * NY).reshape(NY, NX)
            return gaussian_filter(a, sigma)

        error = x - map_coordinates(d, [v, u], order=1, mode="nearest")
        w = importance / (1 + (error / length) ** 2)
        s = spread(w)
        d += spread(w * error) / (s + penalty)
        if sigma == 1.72:
            support = smooth(0.014, 0.416, s)
    rim = smooth(6.27, 7.16, n) * smooth(18.71, 17.77, n)
    roof = smooth(0.12, -0.49, h - section(n, 2))
    coverage = np.maximum(support, gaussian_filter(support, 7.13))
    gain = smooth(0.025, 0.24, coverage) * rim * roof
    return d, support, gain


def compare(p, d):
    e, n, h = p.T[:3]
    actual = map_coordinates(d, [(h - BOTTOM) / STEP, (n - LOW) / STEP], order=1, mode="nearest")

    def report(error):
        return {
            "median_p90_m": np.percentile(abs(error), [50, 90]).tolist(),
            "bias_m": float(np.median(error)),
        }

    return {"samples": len(p), "profile": report(e - prior(n, h)), "surface": report(e - actual)}


def run():
    obs, counts = measurements()
    mask = obs[:, 6] == 68
    train, external = obs[~mask], obs[mask]
    e, n, h = train.T[:3]
    test = (np.floor(n / 0.245) + 2 * np.floor(h / 0.245)) % 5 == 3
    d, s, g = chart(train[~test])

    def realized(d, g):
        j, i = np.mgrid[:NY, :NX]
        return g * d + (1 - g) * prior(LOW + i * STEP, BOTTOM + j * STEP)

    split = compare(train[test], realized(d, g))
    d, s, g = chart(train)
    stats = dict(
        pairs=counts,
        total=len(train),
        blocks=split,
        comparison_68=compare(external, realized(d, g)),
        direct=int(((s > 0.35) & (g > 0.72)).sum()),
    )
    (DIR / "depth.json").write_text(json.dumps(stats, indent=2) + "\n")
    print({k: v for k, v in stats.items() if k != "pairs"})
    record = encode(d, s, g, LOW, BOTTOM, STEP, CREDIT)
    (WEB / "throat.json").write_text(json.dumps(record, separators=(",", ":")) + "\n")
    np.savez(DIR / "chart.npz", east=d, confidence=s, gain=g, measurements=obs)


if __name__ == "__main__":
    run()
