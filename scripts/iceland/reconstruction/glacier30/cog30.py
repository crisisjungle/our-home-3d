"""Decode only a window of a public tiled GeoTIFF with explicit byte offsets."""

import math
import subprocess
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO

import numpy as np
import tifffile
from rasterio.io import MemoryFile
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds


def get(url, offset, size):
    limit = 768 * 1024
    if size > limit:
        return b"".join(
            get(url, p, min(offset + size - p, limit))
            for p in range(offset, offset + size, limit)
        )
    last = None
    for _ in range(2):
        run = subprocess.run(
            [
                "curl",
                "-sfSL",
                "--max-time",
                "72",
                "--range",
                f"{offset}-{offset + size - 1}",
                "--max-filesize",
                str(size),
                url,
            ],
            check=False,
            capture_output=True,
        )
        if not run.returncode and len(run.stdout) == size:
            return run.stdout
        last = (run.returncode, len(run.stdout), run.stderr[:128])
    raise RuntimeError((url, offset, size, last))


def read(url, crs, bounds, margin):
    pre = 131072 if "arcticdem" not in url.lower() else 262144
    header = bytearray(get(url, 0, pre))
    with tifffile.TiffFile(BytesIO(header)) as t:
        p = t.pages[0]
        if not p.is_tiled or p.planarconfig != 1:
            raise ValueError("Expected contiguous tiled data")
        nx = math.ceil(p.imagewidth / p.tilewidth)
        tw, th = p.tilewidth, p.tilelength

        def tag(k):
            spec = p.tags[k]
            dtype = t.byteorder + {3: "u2", 4: "u4", 16: "u8"}[int(spec.dtype)]
            if spec.valueoffset + spec.valuebytecount > len(header):
                raise ValueError("Need a longer header")
            return np.frombuffer(
                header, dtype=dtype, count=spec.count, offset=spec.valueoffset
            )

        offsets, sizes = tag(324), tag(325)
    with MemoryFile(bytes(header)) as m, m.open() as src:
        bb = transform_bounds(crs, src.crs, *bounds, densify_pts=26)
        win = (
            from_bounds(
                *[x + (-margin if j < 2 else margin) for j, x in enumerate(bb)],
                transform=src.transform,
            )
            .round_offsets()
            .round_lengths()
        )
        if any(
            [
                win.col_off < 0,
                win.row_off < 0,
                win.col_off + win.width > src.width,
                win.row_off + win.height > src.height,
            ]
        ):
            raise ValueError(("Outside raster", bb, src.bounds))
    r0 = math.floor(win.row_off / th)
    r1 = math.ceil((win.row_off + win.height) / th)
    c0 = math.floor(win.col_off / tw)
    c1 = math.ceil((win.col_off + win.width) / tw)
    idx = [i + j * nx for j in range(r0, r1) for i in range(c0, c1)]
    specs = {u: (int(offsets[u]), int(sizes[u])) for u in idx if int(sizes[u])}
    print(
        url.split("/")[-1],
        int(win.width),
        int(win.height),
        len(specs),
        sum(z[1] for z in specs.values()),
        flush=True,
    )
    if not specs or sum(z[1] for z in specs.values()) > 35 * 1024**2:
        raise ValueError("Invalid block request")
    offsets.fill(0)
    sizes.fill(0)
    body = bytearray()

    def fetch(k):
        start, n = specs[k]
        if start + n <= pre:
            return bytes(header[start : start + n])
        return get(url, start, n)

    with ThreadPoolExecutor(2) as pool:
        for k, buf in zip(specs, pool.map(fetch, specs)):
            offsets[k] = pre + len(body)
            sizes[k] = len(buf)
            body.extend(buf)
    with MemoryFile(bytes(header + body)) as m, m.open() as src:
        data = src.read(window=win)
        return data, src.window_transform(win), src.crs
