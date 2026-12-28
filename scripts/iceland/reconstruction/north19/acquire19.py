"""Optional acquisition of missing public stills and bounded orthophoto windows."""

import hashlib
import subprocess
from urllib.parse import parse_qs, urlsplit

import numpy as np
import rasterio as rio
from rasterio.io import MemoryFile
from rasterio.transform import from_bounds, from_origin
from rasterio.warp import Resampling, reproject, transform_bounds


def request(url):
    if urlsplit(url).scheme != "https":
        raise ValueError(url)
    return subprocess.check_output(
        [
            "curl",
            "--fail",
            "--silent",
            "--show-error",
            "--location",
            "--max-time",
            "150",
            "--retry",
            "2",
            "--proto",
            "=https",
            url,
        ]
    )


def still(url, path, expected):
    if not path.exists():
        data = request(url)
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError(f"Unrecognised image: {url}")
        path.parent.mkdir(exist_ok=True, parents=True)
        with path.open("xb") as f:
            f.write(data)


def ortho(entry, dest):
    if dest.is_file():
        return
    crs = entry["crs"]
    bounds = entry["bounds"]
    w, h = entry["shape"]
    gsd = entry.get("gsd_m", 10)
    ref = from_origin(bounds[0], bounds[3], gsd, gsd)
    data = np.zeros((entry["count"], h, w), dtype="uint8")
    if "visual" in entry:
        with (
            rio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="2"),
            rio.open("/vsicurl/" + entry["visual"]) as f,
        ):
            l, b, r, t = transform_bounds(crs, f.crs, *bounds, densify_pts=21)
            win = (
                rio.windows.from_bounds(
                    l - 2 * gsd, b - 2 * gsd, r + 2 * gsd, t + 2 * gsd, f.transform
                )
                .round_offsets()
                .round_lengths()
            )
            if win.width > 1100 or win.height > 1000:
                raise ValueError("Unexpected satellite window.")
            reproject(
                f.read(window=win),
                data,
                src_transform=f.window_transform(win),
                src_crs=f.crs,
                dst_transform=ref,
                dst_crs=crs,
                resampling=Resampling.bilinear,
            )
    else:
        for tile in entry["queries"]:
            url = tile["url"]
            q = parse_qs(urlsplit(url).query)
            bbox = list(map(float, q["bbox"][0].split(",")))
            l, b, r, t = tile["local_bbox_m"]
            layer = np.zeros(
                (round((t - b) / gsd), round((r - l) / gsd)), dtype="uint8"
            )
            with MemoryFile(request(url)) as mem, mem.open() as f:
                if f.count == 4 and not (f.read(4) > 0).all():
                    raise ValueError(f"Incomplete historical tile {url}")
                reproject(
                    f.read(1),
                    layer,
                    src_transform=from_bounds(*bbox, f.width, f.height),
                    src_crs="EPSG:3057",
                    dst_transform=from_origin(l, t, gsd, gsd),
                    dst_crs=crs,
                    resampling=Resampling.bilinear,
                )
            x = round((l - bounds[0]) / gsd)
            y = round((bounds[3] - t) / gsd)
            data[0, y : y + layer.shape[0], x : x + layer.shape[1]] = layer
    if hashlib.sha256(data.tobytes()).hexdigest() != entry["array_sha256"]:
        raise ValueError(f"Unexpected source values for {dest}.")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with rio.open(
        dest,
        "w",
        driver="GTiff",
        width=w,
        height=h,
        count=entry["count"],
        dtype="uint8",
        crs=crs,
        transform=ref,
        compress="deflate",
        predictor=2,
        tiled=True,
    ) as f:
        f.write(data)


def fetch(sources, refs, root, cache, iceland, need):
    if need & {"terrain", "bake"}:
        for file, entry in sources["ortho"].items():
            ortho(entry, iceland / "ortho" / file)
    if need & {"bake", "views"}:
        for row in sources["native"]:
            if "views" in need or row["purpose"] == "bake":
                still(row["url"], root / row["file"], row["sha256"])
    if "views" in need:
        row = refs["ground_photo"]
        still(row["url"], cache / "west/65.jpg", row["file"]["sha256"])
    for row in sources["historical"]:
        if (row["purpose"] == "reference" and "views" in need) or (
            row["purpose"] == "bake" and need & {"bake", "terrain"}
        ):
            still(row["source"], root / "refs/air10" / row["full_local"], row["sha256"])
