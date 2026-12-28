"""Direct nearest-neighbor SCL sampling from a tiny native Sentinel-2 20 m window."""

import base64
import json
import subprocess
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio as rio
import scipy.ndimage as ndi
from rasterio import windows
from rasterio.crs import CRS
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform, transform_bounds

from bake import corner, dates, original


def capture(key):
    path = Path("observed") / (key + ".npy")
    if path.exists():
        return np.load(path)
    href = (
        "https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/"
        + key
    )
    item = json.loads(
        subprocess.check_output(
            ["curl", "-fsSL", "--max-time", "30", "--retry", "2", href]
        )
    )
    url = item["assets"]["scl"]["href"]
    box = (-790.0, 2400.0, -630.0, 2690.0)
    crs = CRS.from_proj4(
        "+proj=aeqd +lat_0=64.926214 +lon_0=-23.312376 +datum=WGS84 +units=m +no_defs"
    )
    with (
        rio.Env(
            GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
            GDAL_HTTP_MAX_RETRY="2",
            GDAL_HTTP_TIMEOUT="20",
            CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",
        ),
        rio.open("/vsicurl/" + url) as f,
    ):
        a, b, c, d = transform_bounds(crs, f.crs, *box)
        win = (
            windows.from_bounds(a - 20, b - 20, c + 20, d + 20, f.transform)
            .round_offsets()
            .round_lengths()
        )
        assert win.width < 25 and win.height < 25
        raw = f.read(1, window=win)
        assert abs(f.transform.a - 20) < 1e-6
        X, Y = corner
        e, n = np.meshgrid(X + np.arange(136), Y - np.arange(264))
        xx, yy = transform(crs, f.crs, e.ravel(), n.ravel())
        i, j = ~f.window_transform(win) * (np.array(xx), np.array(yy))
        assert (
            i.min() > 0 and i.max() < win.width and j.min() > 0 and j.max() < win.height
        )
        out = (
            raw[np.floor(j).astype(int), np.floor(i).astype(int)].reshape(e.shape) == 6
        )
        np.save(path, out)
        print(key, out.sum(), flush=True)
        return out


crs = CRS.from_proj4(
    "+proj=aeqd +lat_0=64.926214 +lon_0=-23.312376 +datum=WGS84 +units=m +no_defs"
)


def cut(url, gsd=10):
    box = (-905, 2245, -525, 2815)
    with (
        rio.Env(
            GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
            GDAL_HTTP_MAX_RETRY="2",
            GDAL_HTTP_TIMEOUT="20",
            CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",
        ),
        rio.open("/vsicurl/" + url) as f,
    ):
        a, b, c, d = transform_bounds(crs, f.crs, *box)
        win = (
            windows.from_bounds(a - 20, b - 20, c + 20, d + 20, f.transform)
            .round_offsets()
            .round_lengths()
        )
        assert win.width < 65 and win.height < 72
        raw = f.read(1, window=win)
        out = np.zeros((57, 38), "float32")
        reproject(
            raw,
            out,
            src_transform=f.window_transform(win),
            src_crs=f.crs,
            dst_transform=from_origin(box[0], box[3], 10, 10),
            dst_crs=crs,
            resampling=Resampling.nearest if gsd == 20 else Resampling.bilinear,
        )
        return out


def auxiliary(record, idx):
    item = json.loads(
        subprocess.check_output(
            ["curl", "-fsSL", "--max-time", "30", "--retry", "2", record["source"]]
        )
    )

    def sample(band):
        x = cut(item["assets"][band]["href"], 20 if band == "scl" else 10)
        return ndi.map_coordinates(x, idx, order=0 if band == "scl" else 1)

    g = sample("green")
    nir = sample("nir")
    scl = sample("scl")
    # The three products already have the BOA offset removed.
    assert (
        not item["assets"]["green"]["raster:bands"][0].get("offset", 0)
        or item["properties"]["earthsearch:boa_offset_applied"]
    )
    nd = (g - nir) / np.maximum(g + nir, 0.1)
    return (nd > 0.12) & (g > 35) & (nir > 0.9) & (scl >= 4) & (scl <= 6)


def regenerate():
    a = original()
    idx = np.stack([(2810.0 - a["n"]) / 10.0, (a["e"] + 900.0) / 10.0])
    existing = {str(k): mask for k, mask in zip(dates, a["water"])}
    rows = json.loads((Path(__file__).resolve().parent / "sources.json").read_bytes())[
        "sentinel"
    ]["days"]
    Path("observed").mkdir(exist_ok=True)

    def vote(record):
        p = record["id"]
        day = p.split("_")[2]
        if day in existing:
            mask = existing[day]
        else:
            mask = capture(p)
            if "nir" in record["fields"]:
                mask |= auxiliary(record, idx)
        return day, base64.b64encode(
            zlib.compress(np.packbits(mask.ravel()).tobytes(), 9)
        ).decode()

    with ThreadPoolExecutor(3) as workers:
        days = dict(workers.map(vote, rows))
    assert len(days) == len(rows)
    Path("runtime").mkdir(exist_ok=True)
    Path("runtime/days.json").write_text(json.dumps(days, indent=1) + "\n")


if __name__ == "__main__":
    regenerate()
