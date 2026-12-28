"""Infer cloud extinction from calibrated sky silhouettes under bounded wind drift.
Vertical structure is regularized by the procedural cloud prior. This is not a
triangulation of matching voxels. Darkness and colour are never projected here.
"""

from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.sparse import csr_matrix, vstack

from angles29 import P, T, az, centre, el, rays, smooth


def sample(k, skip):
    a = np.load(f"obs/{k}.npz")
    values = a["alpha"].astype("f") / 255.0
    w = a["mask"].astype("f") / 255.0
    weight = w * smooth(el, 7.71, 10.21) * smooth(az, -38.0, -46.0)
    take = (
        (weight > 0.1)
        & ((np.arange(len(az))[:, None] + k) % skip == 0)
        & ((np.arange(az.shape[1])[None, :] + k * 3) % skip == 0)
    )
    if not take.any():
        raise ValueError(k)
    # Soft contact edges reduce ringing from thin wisps and optical shifts.
    den = gaussian_filter(w, 2.05)
    target = (gaussian_filter(w * values, 2.05) / np.maximum(0.001, den))[take]
    c = centre(P[k])[[0, 2, 1]] * [-0.001, 0.001, 0.001]
    directions = rays[take][:, [0, 2, 1]] * [-1, 1, 1]
    return c, directions, target, weight[take]


def matrix(k, skip, L, D, S):
    c, ray, target, weight = sample(k, skip)
    # One sample per height cell. Integrate the slant path in kilometres,
    # including the shear between the shallow shelf and higher turrets.
    X, Y, Z = S.tolist()
    altitude = L[1] + (np.arange(Y) + 0.5) * D[1]
    phase = smooth(altitude, 1.384, 2.142)
    wind = np.array([3.375 - 1.549 * phase, 1.337 - 0.974 * phase]) * 0.001
    t = (altitude - c[1]) / ray[:, 1, None]
    x = (c[0] + ray[:, 0, None] * t + T[k] * wind[0] - L[0]) / D[0] - 0.5
    z = (c[2] + ray[:, 2, None] * t + T[k] * wind[1] - L[2]) / D[2] - 0.5
    i = np.int32(np.floor(x))
    j = np.int32(np.floor(z))
    pos = i + X * (np.arange(Y)[None, :] + Y * j)
    row = np.broadcast_to(np.arange(len(t))[:, None], t.shape)
    ok = (i >= 0) & (i < X - 1) & (j >= 0) & (j < Z - 1)
    t0 = D[1] / ray[:, 1]
    cols = np.stack([pos[ok] + q for q in (0, 1, X * Y, X * Y + 1)], 1)
    u = (x - i)[ok]
    v = (z - j)[ok]
    vals = np.float32(
        np.stack([(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], 1)
        * t0[row[ok], None]
    )
    idx = 4 * np.r_[0, np.cumsum(ok.sum(1))]
    M = csr_matrix(
        (vals.ravel(), np.int32(cols).ravel(), np.int32(idx)),
        shape=(len(ray), X * Y * Z),
    )
    return M, target, weight


def fit(initial, prior, L, D, S):
    # 177, 178, 176, 172, 170, 166 and 167 do not enter the fit. Some
    # share a near-identical station with the fitted views.
    weights = {173: 1.0, 174: 0.686, 175: 1.12, 171: 0.76, 168: 0.484}
    obs = [matrix(i, 4, L, D, S) for i in weights]
    M = vstack([v[0] for v in obs], format="csr")
    obs_weight = np.concatenate(
        [v[2] * weights[k] for k, v in zip(weights, obs)]
    ).astype("f")
    attrs = np.concatenate([v[1] for v in obs]).astype("f")
    slope = np.asarray(M.sum(axis=1)).ravel()
    ok = slope > 0.125
    w = obs_weight * ok
    print("fit rays", len(slope), int(ok.sum()), "entries", M.nnz, flush=True)
    tau = -np.log(np.maximum(0.012, 1.0 - attrs * 0.989))

    def predict(r):
        return 1.0 - np.exp(-M @ r.ravel())

    def stats(tag, F, pred):
        err = np.abs(pred - attrs)
        mask = w > 0.26
        print(
            tag,
            "mean",
            round(float(np.average(err, weights=w)), 3),
            "p90",
            round(float(np.quantile(err[mask], 0.9)), 3),
            "IoU",
            round(
                np.sum((pred > 0.55) & (attrs > 0.55) & mask)
                / np.sum(((pred > 0.55) | (attrs > 0.55)) & mask),
                3,
            ),
            "sum",
            int(F.sum()),
            flush=True,
        )

    seed = initial.copy()
    r = seed.copy()
    stats("prior", r, predict(r))
    support = gaussian_filter((seed > 1.0).astype("f"), (4.4, 4.75, 5.2))
    add = np.clip(3.0 * support, 0.068, 1.0) * prior
    for j in range(14):
        old = M @ r.ravel()
        miss = tau - old
        miss = np.where((attrs > 0.88) & (miss < 0), miss * 0.196, miss)
        miss = np.clip(miss / np.maximum(0.61, slope), -2.08, 2.36)
        sig = 2.37 - 0.133 * j

        def spread(m, sig=sig):
            return gaussian_filter(
                np.reshape(M.T @ m, seed.shape), (sig * 0.95, sig * 0.78, sig)
            )

        gt = spread(miss * w)
        den = spread(w)
        gradient = gt / np.maximum(0.019, den)
        loss = np.minimum(0, gradient) * (np.float32(0.077) + np.minimum(2.02, r))
        gain = np.maximum(0, gradient) * (0.19 * r + add)
        r += np.float32(0.84) * (loss + gain) + np.float32(0.036) * (seed - r)
        r = np.clip(r, 0.0, 4.47)
        if j in (4, 8, 13):
            stats("step" + str(j + 1), r, predict(r))
    r = np.float32(0.72 * r + 0.28 * gaussian_filter(r, (0.88, 0.52, 0.88)))
    r *= smooth(r, 0.045, 0.29)
    for k in (166, 167, 169, 170, 172, 176, 178):
        if not Path(f"obs/{k}.npz").is_file():
            continue
        A, v, kweights = matrix(k, 5, L, D, S)
        test = (np.asarray(A.sum(axis=1)).ravel() > 0.125) & (kweights > 0.26)
        print(
            "held",
            k,
            int(test.sum()),
            *[
                round(float(np.mean(np.abs(1.0 - np.exp(-A @ f.ravel()) - v)[test])), 3)
                for f in (seed, r)
            ],
        )
    return r
