"""Cross-check the maritime apron against the trusted subset of stereo strips."""

import json
import warnings

import numpy as np
from rasterio.warp import transform
from scipy.ndimage import map_coordinates

from field19 import CACHE, HERE, D, Ground, ortho, out, rio


def samples(x, y):
    manifest = json.loads((D / "north17/sources.json").read_bytes())
    meta = json.loads((D / "north17/survey.json").read_bytes())
    fixed = json.loads((HERE / "sources.json").read_bytes())["pgc_shift"]
    row = []
    for k in meta["dem_ids"]:
        dx, dy, dz = fixed[str(k)]
        with rio.open(CACHE / f"pgc/w{k:02d}-dem.tif") as f:
            z = f.read(1)
            T = f.transform
        with rio.open(CACHE / f"pgc/w{k:02d}-mask.tif") as f:
            mask = f.read(1) == 0
        with rio.open(CACHE / f"pgc/w{k:02d}-matchtag.tif") as f:
            mask &= f.read(1) == 1
        mask &= (z > 5) & (z < 650)
        # All positions refer to original ground samples, in EN metres.
        X, Y = transform(
            manifest["crs"], "EPSG:3413", (x + dx).ravel(), (y + dy).ravel()
        )
        i, j = ~T * (np.array(X), np.array(Y))
        coords = np.asarray([j - 0.5, i - 0.5]).reshape((2, *x.shape))
        H = map_coordinates(z, coords, order=1, prefilter=False)
        wt = map_coordinates(mask.astype("f"), coords, order=1, prefilter=False)
        row.append(np.where(wt > 0.999975, H - dz, np.nan))
    stack = np.stack(row)
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", message="All-NaN slice encountered")
        center = np.nanmedian(stack, axis=0)
        agree = abs(stack - center) < 1.15
        n = agree.sum(0)
        keep = (n >= 3) & (np.isfinite(stack).sum(0) < 2 * n)
        take = np.where(keep & agree, stack, np.nan)
        median = np.nanmedian(take, axis=0)
        mad = np.nanmedian(abs(take - median), axis=0)
    return (
        np.nan_to_num(median),
        np.where(keep, n, 0),
        np.nan_to_num(mad, nan=100),
        stack,
    )


if __name__ == "__main__":
    g = Ground(True)
    Q = g.points(-640, 682, 1900, 2802, 2.0)[::-1].copy()
    x, y, h = Q.transpose(2, 0, 1)
    z, c, m, t = samples(x, y)
    np.savez_compressed("maritime.npz", x=x, y=y, h=h, z=z, c=c, m=m, t=t)
    good = (c >= 4) & (m < 0.52)
    r = ortho(Q, "2023")
    o = ortho(Q, "1991")
    out(
        np.dstack([np.maximum(z - h, 0) * 72, good * 180, np.maximum(h - z, 0) * 72]),
        "heightcheck",
    )
    out(np.where(good, 26 + 44 * np.clip(z - h, -0.5, 5), 0), "offset")
    for label, zone in [
        ("sandNW", (x < 0) & (y > 2380)),
        ("NWcove", (x < -340) & (y > 2040) & (y < 2380)),
        ("tip", (x > 0) & (x < 400) & (y > 2420)),
        ("cliff", (x > 400) & (y > 2140) & (y < 2690)),
        ("all", y > 1900),
    ]:
        print(label)
        for lo, hi in [
            (-5.0, 0),
            (0, 1.5),
            (1.5, 4),
            (4, 9),
            (9, 19),
            (19, 69),
            (69, 130),
            (130, 210),
        ]:
            idx = zone & (h >= lo) & (h < hi)
            a = idx & good
            if a.sum() < 10:
                continue
            print(
                lo,
                int(a.sum()),
                round(float(a.sum() / idx.sum()), 3),
                np.quantile(z[a] - h[a], [0.1, 0.5, 0.9]).round(2),
                np.quantile(r[a, 0], [0.1, 0.5, 0.9]).round(1),
                np.quantile(o[a], [0.1, 0.5, 0.9]).round(1),
            )
