"""High resolution terrain on the far side of Grundarfjörður."""

import certifi
import numpy as np
import rasterio as rio
from block import W
from fetch import LOCAL, NATIONAL, region

path = W / "east10.tif"


def raw():
    with rio.Env(
        GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
        CURL_CA_BUNDLE=certifi.where(),
        GDAL_HTTP_TIMEOUT="49",
        GDAL_HTTP_MAX_RETRY="2",
        GDAL_HTTP_MULTIRANGE="PARALLEL",
    ):
        region(path, NATIONAL.format(10), (2150.0, 1500.0, 12300.0, 11300.0))
    return path


def field(x0, y1, w, h, pitch):
    from rasterio.warp import Resampling, reproject

    with rio.open(raw()) as src:
        t = rio.transform.from_origin(x0 - pitch * 0.5, y1 + pitch * 0.5, pitch, pitch)
        out = np.zeros((h, w), "f")
        reproject(
            rio.band(src, 1),
            out,
            dst_transform=t,
            dst_crs=LOCAL,
            dst_nodata=-1.0,
            resampling=Resampling.bilinear,
            num_threads=3,
        )
        return out


if __name__ == "__main__":
    print(raw())
    a = field(2600.0, 11000.0, 941, 911, 10.0)
    print(a.shape, np.percentile(a, [0, 1, 20, 50, 90, 99, 100]))


def elevation():
    from horizon import encode

    e, n, w, h = 4400, 8640, 369, 361
    raw = field(e, n, w, h, 10.0)
    assert np.isfinite(raw).all() and raw.max() < 450 and raw.min() > -15
    return encode(e, n, 10, 4, np.maximum(-4, raw))
