"""Retire the extrapolated lower west benches only where independent surveys agree."""

import base64
import zlib

import cv2
import numpy as np
import rasterio as rio
from scipy.ndimage import distance_transform_edt

from field18 import A, Ground, sample, step
from grade import g, gully, observations, r, readr


def proposal():
    n0, x0, nx, ny = 1936, -50, 159, 689
    N, X = np.mgrid[n0 : n0 - ny : -1, x0 : x0 + nx]
    H = g.height(X, N)
    phase = readr(r, X, N).astype("f")
    # At the even metre sites the historical PGC comparison is unresampled.
    with rio.open(A / "pgc/consensus.tif") as f:
        z, c, m, _d, dh = f.read()
        i = (X[::2, ::2] + 1040) // 2
        j = (2290 - N[::2, ::2]) // 2
        Z = z[j, i] - dh[j, i]
        V = ((c[j, i] >= 4) & (m[j, i] < 0.52) & (z[j, i] > 0)).astype("f")
    P = phase[::2, ::2]
    res = H[::2, ::2] - Z

    # A local offset is not evidence that a contact has been extrapolated.
    # Regress relative relief over a 24 m footprint, requiring sufficient
    # independent dates, slope and explained variation.
    def B(v):
        return cv2.GaussianBlur(v, (0, 0), 6.0)

    weight = V * step(6.0, 2.3, abs(P - res))
    counts = B(weight)

    def avg(v):
        return B(weight * v) / np.maximum(0.002, counts)

    p = avg(P)
    r0 = avg(res)
    xy = avg(P * res) - p * r0
    xx = np.maximum(0.002, avg(P * P) - p * p)
    yy = np.maximum(0.002, avg(res * res) - r0 * r0)
    correlation = xy / np.sqrt(xx * yy)
    fitted = xy / xx
    gain = (
        step(0.35, 0.81, correlation)
        * step(0.32, 0.83, fitted)
        * step(0.14, 0.58, counts)
    )
    gain *= step(0.007, 0.135, xx)
    # Retain at least six percent of the survey-guided prior. No additional
    # shift, rotation or disconnected points. Both sides of a bed taper.
    gain = 0.94 * sample(gain, (X - x0) / 2.0, (n0 - N) / 2.0)
    gain *= step(1252.0, 1358.0, N - 0.76 * np.maximum(X, 0.0)) * step(
        1932.0, 1886.0, N
    )
    gain *= step(106.0, 89.0, X) * step(-49.0, -37.0, X) * step(313.0, 277.0, H)
    edge = distance_transform_edt(np.abs(readr(gully, X, N)) < 0.001)
    gain *= step(0.0, 7.0, edge)
    change = np.clip(-phase * gain, -2.85, 2.85)
    quant = np.rint(change / 0.025).astype("i1")
    assert not any(
        t.any() for t in (quant[:, 0], quant[:, -1], quant[0, :], quant[-1, :])
    )
    assert not (quant[(abs(readr(gully, X, N)) > 0.001)] != 0).any()
    data = {
        "kind": "western-runout",
        "pitch": 1,
        "parent": 5,
        "e": x0,
        "n": n0,
        "nx": nx,
        "ny": ny,
        "unit": 0.025,
        "offsets": base64.b64encode(zlib.compress(quant.tobytes(), 9)).decode(),
    }
    info = {
        "grid": [x0, n0, nx, ny],
        "n": int(np.count_nonzero(quant)),
        "range_m": [float(quant.min() * 0.025), float(quant.max() * 0.025)],
        "unaltered_previous_vertices": int(np.count_nonzero(readr(gully, X, N))),
    }
    new = Ground(True)
    new.details([data])
    T = new.height(X, N)
    assert np.max(np.abs(T - H - quant * 0.025)) < 0.00004
    assert new.height(238, 1452) == g.height(238, 1452) == 463.0
    area = quant != 0

    def slopes(z):
        return np.hypot(*np.gradient(z))

    info["slope_before_after"] = [
        np.percentile(slopes(Z)[area], [50, 95, 99, 100]).round(4).tolist()
        for Z in (H, T)
    ]
    info["observations"] = {}
    for name, obs in observations():
        x, y, z = obs.T
        mask = (x >= x0) & (x <= x0 + nx - 1) & (y >= n0 - ny + 1) & (y <= n0)
        x, y, z = obs[mask].T
        old = g.height(x, y)
        diff = new.height(x, y) - old
        dz = old - z
        ok = (abs(diff) > 0.009) & (abs(dz) < 18)
        phase = readr(r, x, y)
        p = phase[ok]
        u = dz[ok]
        v = u + diff[ok]
        if len(u) < 30:
            continue

        def score(a, p=p):
            return {
                "abs50_90": np.percentile(abs(a), [50, 90]).round(4).tolist(),
                "median": round(float(np.median(a)), 4),
                "centered_abs50": round(float(np.median(abs(a - np.median(a)))), 4),
                "rho": round(float(np.corrcoef(p, a)[0, 1]), 4),
            }

        info["observations"][name] = {
            "n": len(u),
            "before": score(u),
            "after": score(v),
        }
    return data, info
