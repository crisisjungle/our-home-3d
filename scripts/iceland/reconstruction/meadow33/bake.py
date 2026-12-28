import base64
import json
import warnings
import zlib
from pathlib import Path

import numpy as np
import scipy.ndimage as ndi

from field33 import ground, map_data
from readings import chart, grid, obs


def ramp(a, b, x):
    y = np.clip((x - a) / (b - a), 0.0, 1.0)
    return y * y * (3.0 - 2.0 * y)


def smooth(a, s):
    return ndi.gaussian_filter(a, s)


def emit():
    Path("runtime").mkdir(exist_ok=True)
    e, n = grid(4)
    z = ground.height(e, n)
    o, a, b, c, d = obs(e, n)
    # Mask saturated roofs and cloud shadow. Require two summer or September
    # observations supporting land. The line work comes from the 1991 ortho.
    support = []
    for x in (20230711, 20230813, 20260613, 20260908):
        i = chart(str(x) + "_scl", e, n)[..., 0]
        support.append((i > 3.4) & (i < 5.5))
    good = np.stack(support)
    rgb = np.stack([a, b, c, d])
    r, g, h = np.moveaxis(rgb, -1, 0)
    keep = good & (g > 21) & (r < 120) & (g < 134) & (h < 99)
    season = np.array([0.0, -5.0, -7.0, -14.0])[:, None, None]

    def centre(values, fallback=0.5):
        x = np.where(keep, values, np.nan)
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", RuntimeWarning)
            y = np.nanmedian(x, axis=0)
        return np.nan_to_num(y, nan=fallback)

    # Relative green/red response. Reeds and dry peat carry much less living
    # foliage than the mown ground immediately south of the nearer roofs.
    leaf = centre(ramp(3, 29, g - r - season))
    cuts = (ramp(179, 224, smooth(o, 0.87)) * ramp(61, 78, a[..., 1])) ** 0.65
    cuts *= ramp(-875, -952, e) * ramp(2810, 2730, n)
    # Recheck ridges and ditches against four registered passes (or better).
    pgc = np.load("local/scan.npz")
    dh = pgc["z"] - pgc["v"]
    reliable = (pgc["c"] >= 4) & (pgc["mad"] < 0.55) & (pgc["v"] > 1.4)
    i = np.stack(((3050 - n) / 2.0, (e + 1490) / 2.0))
    delta = ndi.map_coordinates(np.where(reliable, dh, 0.0), i, order=1)
    delta = np.clip(smooth(delta, 0.64) - smooth(delta, 4.54), -0.78, 0.78)
    detail = smooth(o, 0.67) - smooth(o, 4.35)
    keepIntensity = centre((g + 2 * r) / 3.0, 48)
    tone = keepIntensity - smooth(keepIntensity, 5)
    contrast = 0.5 + 0.00388 * detail + 0.0066 * tone + 0.156 * delta
    # Mowing strips have independent confirmation in the summer satellite
    # image. Preserve the orientation, omit the former buildings.
    dry = ramp(-1263, -954, e) * ramp(3530, 3030, n) * ramp(2250, 2430, n)
    witness = ramp(1.0, 3.0, good.sum(axis=0)) * ramp(32.0, 122.0, o)
    weight = ramp(
        0, 56, np.minimum.reduce([e + 1512, -608 - e, 3872 - n, n - 2200])
    ) * smooth(witness, 0.93)
    weight *= ramp(0.65, 2.01, z) * ramp(34.0, 22.0, z)
    for id, x, y, w, L, theta in map_data["houses"]:
        if n.min() < y < n.max() and e.min() < x < e.max():
            u = (e - x) * np.cos(theta) + (n - y) * np.sin(theta)
            v = (e - x) * np.sin(theta) - (n - y) * np.cos(theta)
            edge = np.hypot(
                np.maximum(0.0, abs(u) - 0.51 * w), np.maximum(0.0, abs(v) - 0.51 * L)
            )
            bare = 1.0 - ramp(1, 13, edge)
            contrast = (1.0 - bare) * contrast + bare * 0.249
            cuts *= 1.0 - bare
            leaf *= 1.0 - bare
    crop = 0.13 * dry + 0.87 * cuts
    field = np.stack([weight, leaf, contrast, crop], axis=-1)
    field = np.where(weight[..., None] > 0.016, field, 0.0)
    # One 4-bit sample per feature at every 4 m. Deflate repeated zeros.
    codes = np.uint8(np.clip(field * 15 + 0.5, 0, 15))
    buf = np.ascontiguousarray(codes[..., ::2] + 16 * codes[..., 1::2])
    cells = base64.b64encode(zlib.compress(buf.tobytes(), 9)).decode()
    obj = {
        "e": -1512,
        "n": 3872,
        "nx": e.shape[1],
        "ny": e.shape[0],
        "step": 4,
        "field": cells,
    }
    Path("runtime/coastal-meadow.json").write_text(
        json.dumps(obj, separators=(",", ":")) + "\n"
    )
    print(
        "field",
        e.shape,
        len(cells),
        np.count_nonzero(codes[..., 0]),
        "observations",
        reliable.sum(),
    )
    for x, y in [
        (-1100, 2430),
        (-850, 2590),
        (-799, 2600),
        (-888, 2640),
        (-940, 2910),
        (-1240, 2960),
        (-780, 3190),
        (-1330, 2510),
    ]:
        i = int((3872 - y) / 4)
        j = int((x + 1512) / 4)
        print(
            x,
            y,
            codes[i, j],
            np.round(field[i - 3 : i + 3, j - 3 : j + 3].mean((0, 1)), 2),
        )


if __name__ == "__main__":
    emit()
