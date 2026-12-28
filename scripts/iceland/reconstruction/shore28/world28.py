"""Sources and local east, north and elevation coordinates."""

import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np
import rasterio
from rasterio.warp import Resampling, reproject

HERE = Path(__file__).resolve().parent
B = Path(os.environ.get("SHORE_RECONSTRUCTION", HERE.parent)).resolve()
R = B.parents[2]
sys.path.insert(0, str(B))
from depth import centre as centre
from geo import Ground

cv2.setNumThreads(2)
G = Ground(True)
read = lambda p: json.loads(Path(p).read_bytes())


def save(p, q):
    Path(p).write_text(json.dumps(q, indent=1, separators=(",", ":")) + "\n")


crs = "+proj=aeqd +lat_0=64.926214 +lon_0=-23.312376 +datum=WGS84 +units=m +type=crs"
cams = read(B / "peak23/cameras.json")
osm = read(R / "web/iceland/map.json")


def raster(name, e, n, w, h, step, kind=Resampling.bilinear, channel=1):
    data = np.zeros((h, w), "f")
    f = Path("arctic2.tif")
    if not f.exists():
        f = Path(name)
    with rasterio.open(f) as img:
        reproject(
            rasterio.band(img, channel),
            data,
            dst_transform=rasterio.transform.from_origin(e, n, step, step),
            dst_crs=crs,
            resampling=kind,
        )
    return data


def photo(k):
    return Path(f"{k}.jpg")


def projection(k):
    m = cams[f"bay{k}"]
    a, b, w, h = m["crop"]
    return np.array([[w / 1600, 0, a], [0, h / 900, b], [0, 0, 1.0]]) @ np.asarray(
        m["P"]
    )


def project(P, pts):
    q = np.asarray(pts) @ P[:, :3].T + P[:, 3]
    return q[..., :2] / q[..., 2:]
