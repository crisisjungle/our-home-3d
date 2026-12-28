"""Western Iceland 50 m survey window for the opposite shore of Breiðafjörður."""

from pathlib import Path

import certifi
import numpy as np
import rasterio as rio
from fetch import LOCAL, NATIONAL
from rasterio.warp import transform_bounds
from rasterio.windows import Window, from_bounds

W = Path("work/horizon33")
W.mkdir(exist_ok=True)
file = W / "northwest.tif"


def retrieve():
    if file.exists():
        return
    with (
        rio.Env(
            GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
            CURL_CA_BUNDLE=certifi.where(),
            GDAL_HTTP_TIMEOUT="35",
            GDAL_HTTP_MAX_RETRY="2",
            GDAL_HTTP_MULTIRANGE="PARALLEL",
        ),
        rio.open("/vsicurl/" + NATIONAL.format(50)) as src,
    ):
        box = transform_bounds(
            LOCAL, src.crs, -79000, 14200, 103000, 138000, densify_pts=100
        )
        win = from_bounds(*box, transform=src.transform).round_offsets().round_lengths()
        win = win.intersection(Window(0, 0, src.width, src.height))
        print(win, src.dtypes, src.nodata, flush=True)
        data = src.read(1, window=win)
        assert data.shape == (int(win.height), int(win.width))
        with rio.open(
            file,
            "w",
            driver="GTiff",
            width=win.width,
            height=win.height,
            count=1,
            dtype=data.dtype,
            crs=src.crs,
            transform=src.window_transform(win),
            compress="deflate",
            nodata=src.nodata,
        ) as dst:
            dst.write(data, 1)


def crop():
    from rasterio.warp import Resampling, reproject

    retrieve()
    with rio.open(file) as src:
        t = rio.transform.from_origin(-79025, 138025, 50.0, 50.0)
        dst = np.zeros((2477, 3641), "f")
        reproject(
            rio.band(src, 1),
            dst,
            dst_transform=t,
            dst_crs=LOCAL,
            dst_nodata=0.0,
            resampling=Resampling.bilinear,
            num_threads=3,
        )
        return np.maximum(dst, 0.0)


if __name__ == "__main__":
    a = crop()
    print(a.shape, np.percentile(a, [0, 35, 50, 75, 90, 100]))
    for angle in np.arange(-40, 39, 2.0):
        d = np.arange(25800, 123000, 50.0)
        i = np.round((79000 + d * np.sin(np.radians(angle))) / 50.0).astype(int)
        j = np.round((138000 - d * np.cos(np.radians(angle))) / 50.0).astype(int)
        good = (i >= 0) & (i < 3641) & (j >= 0) & (j < 2477)
        d = d[good]
        h = a[j[good], i[good]]
        elev = np.degrees(np.arctan2(h - 92.0 - d * d / (2 * 6371000), d))
        k = elev.argmax()
        print(f"{int(angle)} {int(h[k])} {d[k] / 1.0e3:.2f} {elev[k]:.2f}")
