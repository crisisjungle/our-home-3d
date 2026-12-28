"""Build the summer snow support from two June Sentinel-2 scenes."""

import base64
import json
import sys
import zlib
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter

sources = ["S2B_26WPT_20180620_0_L2A", "S2C_26WPT_20260613_0_L2A"]


def smooth(t, a, b):
    x = np.clip((t - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def encode(dest):
    means = []
    for i in sources:
        file = Path("source", i + ".npz")
        raw = np.load(file)
        img = raw["rgb"].astype("f")
        scl = raw["scl"]
        kind = cv2.resize(
            scl, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_NEAREST
        )
        blue = img[:, :, 2]
        red = img[:, :, 0]
        # Include pale snow in topographic shade but suppress lit dry rock.
        cool = smooth(blue - red, -16, 4.0)
        bright = smooth(img.mean(-1), 90, 209)
        frost = smooth(blue, 120, 215) * cool
        snow = kind == 11
        prob = np.maximum(
            0.65 * bright + 0.35 * frost,
            snow * (0.466 + 0.287 * bright + 0.247 * frost),
        )
        if i == sources[1]:
            prob = np.where((kind > 7) & (kind < 11), means[0], prob)
        means.append(prob)
    main, other = means
    observed = 0.727 * main + 0.273 * other
    observed = gaussian_filter(
        0.68 * observed + 0.32 * maximum_filter(observed, 3), 0.725
    )
    # Output samples at integer ground vertices. The RGB pixels are centred
    # half a sampling interval east and south of the source tile corner.
    step = 20
    e = -4800
    n = -400
    v, u = np.indices((221, 235), dtype="f")
    at = np.stack([(e + 5200 + u * step) / 10.0 - 0.5, v * step / 10.0 - 0.5], -1)
    vals = cv2.remap(np.float32(observed), at, None, cv2.INTER_LINEAR)
    from inlet30 import solve

    vals, (loc, refined, _) = solve(vals, e, n, step)
    tex = np.uint8(np.clip(np.rint(vals * 31.0), 0, 31))
    data = base64.b64encode(zlib.compress(tex.tobytes(), 9)).decode()
    m = {
        "e": e,
        "n": n,
        "step": step,
        "nx": tex.shape[1],
        "ny": tex.shape[0],
        "data": data,
    }
    local = np.uint8(np.clip(np.rint(refined * 31.0), 0, 31))
    fine = base64.b64encode(zlib.compress(local.tobytes(), 9)).decode()
    m["fine"] = {
        "e": loc[0],
        "n": loc[1],
        "step": loc[2],
        "nx": loc[3],
        "ny": loc[4],
        "data": fine,
    }
    dest = Path(dest)
    dest.mkdir(exist_ok=True, parents=True)
    (dest / "western-snow.json").write_text(json.dumps(m, separators=(",", ":")) + "\n")
    print("mask", tex.shape, len(data), np.mean(tex >= 16))


if __name__ == "__main__":
    encode(sys.argv[1])
