"""Fetch small windows of two satellite products covering the SW peaks."""

import json
import subprocess
from pathlib import Path

import certifi
import numpy as np
import rasterio as rio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject

from core30 import LOCAL, sha

FOLDER = Path("source")
BOUNDS = (-5200, -5400, 0, -400)


def fetchurl(url):
    return subprocess.check_output(
        ["curl", "-fsSL", "--retry", "1", "--retry-delay", "2", "--max-time", "55", url]
    )


def write(k, data, info):
    file = FOLDER / (k + ".npz")
    np.savez_compressed(file, **data)
    info["shapes"] = {name: list(t.shape) for name, t in data.items()}
    info["sha256"] = {name: sha(t.tobytes()) for name, t in data.items()}
    (FOLDER / (k + ".json")).write_text(
        json.dumps(info, indent=1, ensure_ascii=False) + "\n"
    )


def cogs(url, gsd, dtype="u1", bounds=BOUNDS):
    from cog30 import read

    raw, transform, src_crs = read(url, LOCAL, bounds, 2 * gsd)
    w, h = [round((bounds[i + 2] - bounds[i]) / gsd) for i in [0, 1]]
    out = np.zeros((len(raw), h, w), dtype=dtype)
    reproject(
        raw,
        out,
        src_transform=transform,
        src_crs=src_crs,
        dst_transform=from_origin(bounds[0], bounds[3], gsd, gsd),
        dst_crs=LOCAL,
        resampling=Resampling.nearest
        if len(raw) == 1 and dtype == "u1"
        else Resampling.bilinear,
    )
    return out


def env():
    return rio.Env(
        GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
        CURL_CA_BUNDLE=certifi.where(),
        GDAL_HTTP_TIMEOUT="32",
        GDAL_HTTP_MAX_RETRY="1",
        GDAL_HTTP_MULTIRANGE="PARALLEL",
    )


def sentinel(i):
    if (FOLDER / (i + ".npz")).exists():
        return
    url = (
        "https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/"
        + i
    )
    a = json.loads(fetchurl(url))
    p = a["properties"]
    item = {
        key: a["assets"][key]["href"].replace(
            "s3://sentinel-cogs/", "https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
        )
        for key in ["visual", "scl"]
    }
    with env():
        scl = cogs(item["scl"], 20)[0]
        valid = np.isin(scl, [2, 3, 4, 5, 6, 7, 11]).mean()
        print(i, "clear", valid, "snow", np.mean(scl == 11), flush=True)
        if valid < 0.81:
            return
        rgb = cogs(item["visual"], 10).transpose(1, 2, 0)
    write(
        i,
        {"rgb": rgb, "scl": scl},
        dict(
            **item,
            url=url,
            datetime=p["datetime"],
            product=p.get("s2:product_uri"),
            bounds=BOUNDS,
            credit="Contains modified Copernicus Sentinel data " + i.split("_")[2][:4],
            legal="https://dataspace.copernicus.eu/terms-and-conditions",
        ),
    )
