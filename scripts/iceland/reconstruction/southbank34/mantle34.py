"""Drape dry parts of the 17 Aug 2021 monitoring mosaic over the brow.

The stereo-pair's similarity is local. Map local lip stations to the
corresponding break in the nadir mosaic, attenuating that correction on
the landward side. Camera parallax, season and occlusion all contribute
to differences. This is a material mask, not a second height survey.
"""

import base64
import json
import subprocess
import zlib
from pathlib import Path

import cv2
import numpy as np
import rasterio
from orthomosaic import blur
from relief34 import W, chart, smooth
from scipy.ndimage import distance_transform_edt

PHOTO = Path("refs/newangles/lower-local.tif")
PITCH = 1 / 64
WEST, NORTH = 56, -1
WIDTH, HEIGHT = 896, 576
# Manually traced dry edge, in the source DEM's metre frame. Bedrock,
# drift and shadow on the water side are handled by separate meshes.
EDGE = np.array(
    [
        (55.5, -1.53),
        (56.6, -1.92),
        (57.1, -2.86),
        (57.86, -2.28),
        (58.85, -2.39),
        (59.86, -2.89),
        (60.64, -3.32),
        (61.34, -3.24),
        (62.02, -3.38),
        (62.38, -2.62),
        (62.9, -2.06),
        (63.44, -2.33),
        (63.86, -1.32),
        (64.39, -0.61),
        (64.9, -0.24),
        (65.1, -0.32),
        (65.51, -0.36),
        (66.08, -0.82),
        (66.44, -1.16),
        (66.6, -1.47),
        (67.18, -1.73),
        (67.74, -2.07),
        (68.27, -2.48),
        (69.01, -2.75),
        (69.52, -3.05),
        (70.28, -3.41),
        (71.04, -3.99),
        (71.9, -4.36),
        (72.81, -4.91),
        (73.28, -5.04),
    ]
)
# Dry breaks in the face, along-station offset from the downstream
# chart to the ortho in easting and northing. Suppress foreshortened
# projected grass just inside the wet edge.
CONTROL = np.array(
    [
        [-4.0, 1.41, 0.72],
        [-2.0, 1.86, 1.28],
        [-1.0, 2.54, 1.99],
        [-0.29, 2.43, 2.2],
        [0.5, 2.66, 1.96],
        [1.4, 2.36, 2.02],
        [2.3, 2.36, 2.19],
        [4.2, 2.18, 2.37],
        [5.3, 2.04, 2.48],
        [7.21, 1.7, 2.06],
        [9.3, 1.36, 0.89],
    ]
)


def path(e):
    return np.interp(e, [52.94, 61.48, 65.05, 70.90, 74.65], [-16.55, -10.96, -9.91, -8.4, -7.15])


def corrected(e, n):
    s, _, r = chart(np.stack([e, n, n * 0], axis=-1))
    de, dn = [np.interp(s, CONTROL[:, 0], x) for x in CONTROL.T[1:]]
    off = 0.78 + 0.22 * smooth(-5.3, -0.44, r)
    return e + de * off, n + dn * off


def dry():
    with rasterio.open(PHOTO) as src:
        assert src.width == 2292 and src.height == 2044
        pixels = src.read().transpose(1, 2, 0)
        T = src.transform
        assert abs(T.a - 0.01614) < 1.0e-7
    j, i = np.mgrid[:HEIGHT, :WIDTH]
    e = WEST + (i + 0.5) * PITCH
    n = NORTH - (j + 0.5) * PITCH
    x, y = corrected(e, n)
    u = ((x - T.c) / T.a - 0.5).astype("f")
    v = ((y - T.f) / T.e - 0.5).astype("f")
    source = cv2.remap(pixels, u, v, cv2.INTER_CUBIC)
    r, g, b, a = source.astype("f").transpose(2, 0, 1)
    shore = np.interp(x, EDGE[:, 0], EDGE[:, 1])
    wet = smooth(0.0, 0.25, shore - y)
    light = 0.3 * r + 0.57 * g + 0.13 * b
    keep = (a > 245) & (light < 215) & (g * 1.24 > b)
    keep &= (n > path(e) + 0.98) & (y > path(x) + 1.09)
    edge = smooth(0.0, 0.38, np.minimum.reduce([e - WEST, WEST + 14 - e, NORTH - n, n - NORTH + 9]))
    region = keep.astype("f") * wet * edge
    region *= smooth(0.0, 6.0, cv2.distanceTransform(np.uint8(keep), cv2.DIST_L2, 5))
    # Aerial pixels are in direct sun. Use wide and narrow frequency
    # bands separately so the old cast shadow is not baked in again.
    green = smooth(0.12, 0.43, (g - b) / (g + 14)) * smooth(-0.31, 0.065, (g - r) / (light + 16))
    mean = blur(light, 19.0)
    small = blur(light, 1.11)
    luma = np.clip(
        92.0 + 0.58 * (mean - 125.0) + 0.94 * (small - mean) + 1.48 * (light - small), 18.0, 185.0
    )
    rgb = np.stack(
        [
            luma + 0.46 * (r - light) - 13.0 * green,
            luma + 0.58 * (g - light) + 8.0 * green,
            luma + 0.73 * (b - light) - 3.0 * green,
        ],
        axis=-1,
    )
    d, ix = distance_transform_edt(region < 0.07, return_indices=True)
    rgb[d > 0] = rgb[tuple(ix)][d > 0]
    turf = np.clip(green * (0.79 + 0.27 * (g - mean) / 32.0), 0.0, 1.0)
    soil = np.clip(0.45 + (light - mean) / 87.0, 0, 1)
    # This low-band layer controls density of stones and stems only.
    # Geometry amplitudes at those sites are sampled, not measured.
    small = tuple(int(x / 4) + 1 for x in (WIDTH, HEIGHT))

    def shrink(t):
        return cv2.resize(blur(np.float32(t), 1.18), small, interpolation=cv2.INTER_LINEAR)

    packed = np.rint(
        np.dstack([shrink(region * turf), shrink(region * soil), shrink(region)]) * 255
    ).astype("u1")

    def encode(a):
        return base64.b64encode(zlib.compress(a.tobytes(), 9)).decode("ascii")

    rec = {
        "w": int(small[0]),
        "h": int(small[1]),
        "cover": encode(packed),
        "brow": encode(np.load(W / "brow.npy")),
    }
    (W / "sod-cover.json").write_text(json.dumps(rec, separators=(",", ":")) + "\n")
    raw = np.uint8(np.clip(np.rint(np.dstack([rgb[:, :, ::-1], region * 255])), 0, 255))
    path0 = W / "sod-ground.png"
    cv2.imwrite(str(path0), raw)
    cv2.imwrite(
        str(W / "skyline.jpg"), np.uint8(raw[:, :, :3] * np.minimum(1.0, region[:, :, None] * 1.34))
    )
    subprocess.run(
        [
            "cwebp",
            "-quiet",
            "-sharp_yuv",
            "-q",
            "95",
            "-m",
            "6",
            "-alpha_q",
            "93",
            str(path0),
            "-o",
            str(W / "sod-ground.webp"),
        ],
        check=True,
    )


if __name__ == "__main__":
    dry()
