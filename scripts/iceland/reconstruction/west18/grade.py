"""Test the southern extrapolation on west slopes against DSM and stereo."""

import base64
import zlib

import numpy as np
import rasterio as rio
from scipy.optimize import least_squares

from field18 import A, Ground, original_layers

g = Ground(True)
layers = original_layers()
r = next(v for v in layers if v["kind"] == "escarpment")


def val(record):
    return (
        np.frombuffer(zlib.decompress(base64.b64decode(record["offsets"])), "i1")
        .reshape(record["ny"], record["nx"])
        .astype("f")
        * record["unit"]
    )


def readr(row, e, n):
    t = [row["pitch"], row["e"], row["n"], 0.0, 0.0, val(row)]
    d = Ground._at(t, e, n)
    inside = (
        (e >= t[1])
        & (e <= t[1] + t[0] * (row["nx"] - 1))
        & (n <= t[2])
        & (n >= t[2] - t[0] * (row["ny"] - 1))
    )
    return d * inside


gully = next(v for v in layers if v["kind"] == "western-gullies")


def observations():
    with rio.open(A / "pgc/consensus.tif") as f:
        z, c, m, _d, dh = f.read()
        y, x = np.where((c >= 4) & (m < 0.52) & (z > 0.0))
        yield "pgc", np.stack([-1040 + 2 * x, 2290 - 2 * y, z[y, x] - dh[y, x]], -1)
    for f in sorted((A / "stereo").glob("h*-west.npz")):
        a = np.load(f)
        mask = (
            (a["ncc_raw"] > 0.76)
            & (a["ncc_highpass"] > 0.52)
            & (a["reverse_px"] < 0.53)
        )
        yield f.stem, a["xyz"][mask]


def fit(data):
    for name, obs in data:
        x, y, z = obs.T
        mask = (x >= -49) & (x < 106) & (y > 1250) & (y < 1936)
        x, y, z = obs[mask].T
        old = g.height(x, y)
        dz = old - z
        phase = readr(r, x, y)
        ok = (abs(dz) < 18) & (abs(phase) > 0.09)
        print(name, "count", len(x))
        for lo, hi in [
            (176, 216),
            (216, 240),
            (240, 266),
            (266, 284),
            (284, 310),
            (310, 350),
        ]:
            sub = (old >= lo) & (old < hi) & ok
            if sub.sum() < 20:
                continue
            d = dz[sub]
            p = phase[sub]
            D = np.c_[p, np.ones(len(d))]
            B = least_squares(
                lambda x, D=D, d=d: D @ x - d, [0.0, 0.0], loss="soft_l1", f_scale=0.43
            ).x
            print(
                " ",
                lo,
                hi,
                len(d),
                "offset/slope",
                round(B[1], 2),
                round(B[0], 2),
                "rho",
                round(np.corrcoef(d, p)[0, 1], 3),
                "mae",
                *(
                    round(np.median(abs(a)), 2)
                    for a in [d, d - p, d - np.median(d), d - p - np.median(d - p)]
                ),
            )


if __name__ == "__main__":
    fit(observations())
