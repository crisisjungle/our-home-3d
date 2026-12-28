"""Co-register PGC DSM epochs on stable terrestrial blocks, keeping measured and game heights distinct."""

import hashlib
import json
import warnings

import certifi
import cv2
import rasterio as rio
from common import (
    ALLOW,
    CACHE,
    LOCAL,
    OUT,
    REPLAY,
    ROOT,
    Ground,
    checked,
    digest,
    np,
    sources,
    strips,
)
from rasterio.warp import transform
from rasterio.windows import Window
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares

cv2.setNumThreads(2)
directory = OUT / "pgc"
directory.mkdir(exist_ok=True)
ids = REPLAY["raw_rows"]


def source(k, asset):
    row = strips[str(k)]
    rec = row["sources"][asset]
    path = CACHE / f"pgc/w{k:02d}-{asset}.tif"
    if not path.exists():
        if not ALLOW:
            raise FileNotFoundError(
                f"{path} missing, use --download to retrieve public COG windows."
            )
        path.parent.mkdir(parents=True, exist_ok=True)
        with (
            rio.Env(
                GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
                CURL_CA_BUNDLE=certifi.where(),
                GDAL_HTTP_TIMEOUT="100",
                GDAL_HTTP_MAX_RETRY="2",
                GDAL_HTTP_MAX_TOTAL_CONNECTIONS="3",
            ),
            rio.open("/vsicurl/" + rec["url"]) as f,
        ):
            checked(
                (f.width, f.height, f.crs.to_epsg()),
                (row["width"], row["height"], 3413),
                rec["url"],
            )
            w = Window(*row["window"])
            a = f.read(1, window=w)
            checked(
                hashlib.sha256(a.tobytes()).hexdigest(),
                rec["array_sha256"],
                rec["url"],
            )
            with rio.open(
                path,
                mode="w",
                driver="GTiff",
                width=a.shape[1],
                height=a.shape[0],
                count=1,
                dtype=a.dtype,
                crs=f.crs,
                transform=f.window_transform(w),
                compress="deflate",
                nodata=f.nodata,
                tiled=True,
                blockxsize=256,
                blockysize=256,
            ) as dst:
                dst.write(a, 1)
                dst.update_tags(
                    source=rec["url"],
                    id=row["id"],
                    author=sources["satellite"]["credit"],
                    license=sources["satellite"]["license"],
                )
    with rio.open(path) as f:
        checked(
            hashlib.sha256(f.read(1).tobytes()).hexdigest(), rec["array_sha256"], path
        )
    return path


extent = (-1040, 940, -250, 2290)
pitch = 2


def locations():
    e0, e1, n0, n1 = extent
    return np.meshgrid(
        np.arange(e0, e1, pitch, dtype="f"), np.arange(n1, n0, -pitch, dtype="f")
    )


def stats(v):
    v = v[np.isfinite(v)]
    if not len(v):
        return {"n": 0}
    return {
        "n": len(v),
        "median": float(np.median(v).round(3)),
        "mad": float(np.median(abs(v - np.median(v))).round(3)),
        "p10_50_90": np.round(np.percentile(v, [10, 50, 90]), 4).tolist(),
        "abs50_90": np.round(np.percentile(abs(v), [50, 90]), 4).tolist(),
    }


def basis(X, Y):
    x = X.astype(float) / 1000
    y = Y.astype(float) / 1000
    return np.stack(
        [
            np.ones_like(x),
            x,
            y,
            x * x,
            x * y,
            y * y,
            x * x * x,
            x * x * y,
            x * y * y,
            y * y * y,
        ],
        axis=-1,
    )


def approx(T):
    a, b, c, d = extent
    x, y = np.meshgrid(np.linspace(a, b, 23), np.linspace(c, d, 25))
    x = x.ravel()
    y = y.ravel()
    X, Y = transform(LOCAL, "EPSG:3413", x, y)
    u, v = ~T * (np.array(X), np.array(Y))
    valid = np.arange(len(u)) % 5 > 0
    B = basis(x, y)
    P = np.linalg.lstsq(B[valid], np.c_[u[valid] - 0.5, v[valid] - 0.5], rcond=None)[0]
    drift = (B[~valid] @ P - [0.0, 0.0]) - np.c_[u[~valid] - 0.5, v[~valid] - 0.5]
    assert abs(drift).max() < 0.0002
    return P


class Strip:
    def __init__(self, k):
        self.k = k

        def path(name):
            return source(k, name)

        with rio.open(path("dem")) as src:
            self.src = src.read(1)
            self.geo = approx(src.transform)
        with rio.open(path("mask")) as mask, rio.open(path("matchtag")) as match:
            assert src.transform == mask.transform == match.transform
            self.cover = (
                (mask.read(1) == 0)
                & (match.read(1) == 1)
                & (self.src > 5)
                & (self.src < 650)
            ).astype("f")
            self.src *= self.cover

    def sample(self, T, X, Y):
        # Fixed map coordinates receive raw samples from (X + T0, Y + T1),
        # offset height by T2. Every positive-weight bilinear source cell must have direct matchtag support.
        px = basis(X + T[0], Y + T[1]) @ self.geo
        coord = np.stack((px[..., 1], px[..., 0]))
        val = map_coordinates(self.src, coord, order=1, prefilter=False)
        weight = map_coordinates(self.cover, coord, order=1, prefilter=False)
        return np.where(weight > 0.999975, val - T[2], np.nan).astype("f")

    def fit(self, X, Y, Z):
        b = self.sample([0, 0, 0], X, Y)
        sy, sx = np.gradient(Z, pitch)
        slope = np.hypot(sx, sy)
        exclude = (
            (Z > 275)
            | (Z < 9)
            | ((abs(X) < 375) & (Y < 450))
            | ((X < -410) & (Y > 230) & (Y < 860))
            | ((X > -350) & (X < 590) & (Y < 885))
            | (slope > 1.25)
        )
        valid = (X // 95 + 3 * (Y // 98)) % 5 == 2
        # Retain only stationary marks at least a few source pixels from invalid regions.
        mask = cv2.erode(np.uint8(np.isfinite(b)), np.ones((11, 11), "uint8")).astype(
            bool
        )
        fit = mask & (~exclude) & (~valid)
        d = np.where(fit, b - Z, np.nan)
        base = np.nanmedian(d)
        sel = np.flatnonzero(fit & (np.abs(d - base) < 14))
        ids = sel[:: max(1, len(sel) // 19000)]
        x, y, z = [a.ravel()[ids].astype(float) for a in (X, Y, Z)]
        assert len(x) > 550, (self.k, len(x))

        def res(v):
            err = self.sample(v, x, y).astype(float) - z
            return np.nan_to_num(err, nan=12.0)

        def jac(v):
            A = np.zeros((len(x), 3), float)
            for i in [0, 1]:
                eps = np.eye(3)[i] * 0.3
                A[:, i] = (res(v + eps) - res(v - eps)) / 0.6
            A[:, 2] = -1
            return A

        start = np.array([0.0, 0.0, base])
        sol = least_squares(
            res,
            start,
            jac=jac,
            loss="soft_l1",
            f_scale=0.94,
            bounds=([-8, -8, base - 8], [8, 8, base + 8]),
            x_scale="jac",
            max_nfev=38,
        )
        out = self.sample(sol.x, X, Y)
        kept = valid & ~exclude
        report = {
            "row": self.k,
            "datetime": strips[str(self.k)]["date"],
            "archive_id": strips[str(self.k)]["id"],
            "raw_coverage": float(np.isfinite(b).mean()),
            "fit": len(x),
            "shift": sol.x.round(6).tolist(),
            "start": start.round(6).tolist(),
            "before_holdout": stats((b - base - Z)[kept]),
            "after_holdout": stats((out - Z)[kept]),
            "terrain_relief_sha256": digest(ROOT / "web/iceland/relief.json"),
            "regions": {},
        }
        for label, h in masks(X, Y, Z).items():
            report["regions"][label] = stats((out - Z)[h])
        print(
            self.k,
            len(ids),
            sol.x.round(3),
            report["after_holdout"].get("abs50_90"),
            report["regions"]["ridge"].get("abs50_90"),
            report["regions"]["northtop"].get("median"),
            flush=True,
        )
        (directory / f"w{self.k:02d}-fit.json").write_text(json.dumps(report, indent=1))
        return out


def masks(x, y, z):
    high = (x > -320) & (x < 830) & (y > 760) & (y < 2200)
    return {
        "land": z > 4,
        "ridge": high & (z > 300),
        "peak": high & (z > 440),
        "northtop": high & (z > 400) & (y >= 1725) & (y <= 1900),
        "west": high & (x < 195) & (z > 120),
        "north": high & (y > 1800) & (z > 30),
        "east": high & (x > 324) & (z > 90),
        "myrar": (x > -940) & (x < -660) & (y > 360) & (y < 625),
        "farm": (x > -285) & (x < 610) & (y > 430) & (y < 875),
        "falls": (abs(x) < 200) & (abs(y) < 190) & (z > 6),
        "lip": (abs(x) < 62) & (abs(y) < 62) & (z > 5),
    }


def write(path, arr, names):
    a, _b, _c, d = extent
    with rio.open(
        path,
        mode="w",
        driver="GTiff",
        width=arr[0].shape[1],
        height=arr[0].shape[0],
        count=len(arr),
        dtype="float32",
        crs=LOCAL,
        transform=rio.transform.from_origin(a - pitch / 2, d + pitch / 2, pitch, pitch),
        compress="deflate",
        nodata=-9999,
        tiled=True,
        blockxsize=256,
        blockysize=256,
        predictor=3,
    ) as f:
        for i, row in enumerate(arr):
            f.write(np.nan_to_num(row, nan=-9999).astype("f"), i + 1)
        f.descriptions = names
        f.update_tags(
            author="Polar Geospatial Center, University of Minnesota",
            license="https://creativecommons.org/licenses/by/4.0/",
            note="PGC ArcticDEM strips reprojected and translated in local game datum. No filling or ground interpolation.",
        )


def fade(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def envelope(x, y, b):
    # Recover aggregate mosaic datum that terrain.py removes. This is NOT
    # applied to the acquired observations; only to a separate comparison.
    # Reproduce the pre-existing summit convention from survey.json. The local parent
    # mosaic had 467.920837 m before its standard 463 m constraint. The raw
    # satellite agreement is also stored separately, unaltered.
    coef = REPLAY["site_offset"]
    adj = coef["mosaic_adjustment"]
    top = (x > -460) & (x < 940) & (y > 580) & (y < 2460)
    # Invert h=raw-corr*smoothstep((raw-330)/120) using fixed-point iteration.
    u = b.copy()
    for _ in range(7):
        u = b + adj * fade((u - 330.0) / 120.0) * top
    return u - b, coef


def read_aligned(k):
    with rio.open(directory / f"w{k:02d}-aligned.tif") as f:
        a = f.read(1)
        a[a == f.nodata] = np.nan
        return a


def aggregate():
    tuples = [
        (k, json.loads((directory / f"w{k:02d}-fit.json").read_bytes())) for k in ids
    ]
    # Reject unreliable registrations before testing consistency on the target.
    ids_ok = [
        k
        for k, row in tuples
        if row["after_holdout"]["abs50_90"][1] < 1.4 and row["raw_coverage"] > 0.08
    ]
    print("retained", ids_ok, flush=True)
    X, Y = locations()
    B = Ground().height(X, Y)
    T = Ground(details=True).height(X, Y)
    bias, coef = envelope(X, Y, B)
    stack = np.stack([read_aligned(k) for k in ids_ok])
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", message="All-NaN slice encountered")
        center = np.nanmedian(stack, axis=0)
        dev = np.nanmedian(np.abs(stack - center), axis=0)
        # Require a strict metric band around the first robust center.
        agree = np.abs(stack - center) < 1.15
        ns = agree.sum(axis=0)
        enough = (
            (ns >= 3)
            & (np.sum(np.isfinite(stack), axis=0) <= ns * 2 - 1)
            & (dev < 0.78)
        )
        accepted = np.where(agree, stack, np.nan)
        result = np.where(enough, np.nanmedian(accepted, axis=0), np.nan)
        dispersion = np.where(
            enough, np.nanmedian(np.abs(accepted - result), axis=0), np.nan
        )
        before = [i for i, k in enumerate(ids_ok) if k > 3]
        after = [i for i, k in enumerate(ids_ok) if k <= 3]
        diff = np.nanmedian(stack[after], axis=0) - np.nanmedian(stack[before], axis=0)
        # This time consistency check uses every valid source before filtering.
        overlap = (np.isfinite(stack[before]).sum(axis=0) >= 2) & (
            np.isfinite(stack[after]).sum(axis=0) >= 1
        )
        diff[~overlap] = np.nan
    delta = result - T - bias
    valid = np.isfinite(result)
    totals = {
        "dem_ids": ids_ok,
        "site_offset": coef,
        "scale_m": pitch,
        "raw_rows": ids,
        "extent": list(extent),
        "bands": [
            "Median matched surface in local height datum before summit adjustment",
            "Number of accepted epochs",
            "MAD of accepted elevations (m)",
            "Difference to detailed game height after removing summit bias (m)",
            "Comparison correction for 463m game convention (m)",
        ],
        "terrain_sha256": digest(ROOT / "web/iceland/relief.json"),
        "details_sha256": digest(ROOT / "web/iceland/detail.json"),
        "coverage": int(valid.sum()),
        "region": {},
    }
    for label, mask in masks(X, Y, B).items():
        sel = valid & mask
        record = {
            "surface_cells": int(mask.sum()),
            "accepted_cells": int(sel.sum()),
            "support": stats(ns[sel]),
            "raw_minus_ground": stats((result - B)[mask]),
            "adjusted_minus_ground": stats((result - B - bias)[mask]),
            "adjusted_minus_detailed": stats(delta[mask]),
            "compare_2024_minus_prior_before_filter": stats(diff[mask]),
        }
        totals["region"][label] = record
        print(
            label,
            record["surface_cells"],
            record["accepted_cells"],
            record["raw_minus_ground"].get("median"),
            record["adjusted_minus_detailed"].get("abs50_90"),
            record["compare_2024_minus_prior_before_filter"].get("abs50_90"),
            flush=True,
        )
    bands = [
        result,
        np.where(valid, ns, 0.0),
        dispersion,
        delta,
        np.where(valid, bias, np.nan),
    ]
    write(directory / "consensus.tif", bands, totals["bands"])
    totals["consensus_sha256"] = digest(directory / "consensus.tif")
    (directory / "consensus.json").write_text(json.dumps(totals, indent=1))


def evaluate():
    X, Y = locations()
    Z = Ground().height(X, Y)
    for k in ids:
        val = Strip(k).fit(X, Y, Z)
        write(
            directory / f"w{k:02d}-aligned.tif",
            [val],
            ["Surface in local vertical datum (m)"],
        )
    aggregate()
