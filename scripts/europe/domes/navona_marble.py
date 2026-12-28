"""Follow the real bands on three rounded faces and the south-west angle of
the upper basin. Pixel traces in the indicated proportional contact crops
are resampled against the profile in neptune.js. Exclude water and statues.
Run from the photo cache used by navona_fountain.py.
"""

from pathlib import Path

import cv2
import numpy as np
from navona_elevations import read

FILE = Path(__file__).resolve().parents[3] / "web/europe/place/navona/portasanta.webp"
# Columns run from camera left to right. Each row below lists the edge,
# upper torus, neck, ledge, lower fillet, convex band, foot and waterline.
TRACES = [
    (
        "n55-hi",
        (680, 2440, 2900, 3340, 888),
        [
            [187, 36, 44, 67, 83, 101, 164, 177, 223, 236, 244, 257],
            [279, 42, 60, 77, 93, 118, 192, 207, 248, 265, 281, 294],
            [420, 50, 63, 84, 102, 132, 206, 224, 273, 291, 303, 317],
            [525, 49, 61, 85, 103, 131, 209, 224, 274, 293, 306, 316],
            [632, 44, 56, 79, 97, 121, 198, 214, 257, 278, 292, 300],
            [725, 36, 45, 65, 82, 103, 170, 185, 230, 241, 248, 258],
        ],
    ),
    (
        "n60-hi",
        (826, 1510, 2076, 1980, 800),
        [
            [87, 23, 29, 44, 57, 74, 139, 150, 190, 204, 211, 219],
            [174, 25, 35, 52, 63, 91, 158, 171, 215, 236, 247, 255],
            [322, 31, 38, 60, 73, 102, 172, 183, 234, 254, 263, 277],
            [475, 31, 40, 60, 72, 103, 174, 185, 236, 255, 267, 277],
            [609, 29, 36, 56, 65, 96, 169, 182, 223, 245, 255, 263],
            [731, 21, 25, 43, 55, 75, 141, 156, 195, 208, 219, 224],
        ],
    ),
    (
        "n56-hi",
        (490, 1830, 2120, 2450, 815),
        [
            [167, 27, 36, 58, 74, 100, 157, 174, 213, 226, 235, 242],
            [261, 42, 55, 77, 87, 118, 180, 197, 248, 260, 275, 285],
            [396, 50, 60, 84, 98, 128, 195, 212, 264, 279, 296, 306],
            [504, 49, 57, 79, 95, 124, 189, 206, 252, 271, 283, 294],
            [633, 39, 43, 68, 79, 103, 171, 186, 225, 243, 248, 257],
        ],
    ),
    (
        "n35-hi",
        (0, 2460, 1670, 3648, 668),
        [
            [7, 84, 103, 138, 158, 199, 301, 325, 388, 414, 433, 440],
            [192, 114, 133, 171, 197, 244, 357, 385, 454, 465, 467, 469],
            [396, 88, 107, 140, 168, 207, 310, 333, 405, 448, 455, 466],
        ],
    ),
]
Y = [0, 34, 62, 83, 115, 201, 225, 284, 307, 323, 340]


def unwrap(name, crop, points):
    x, y, r, _b, width = crop
    scale = (r - x) / width
    p = np.asarray(points)
    # Cylindrical portions are foreshortened toward either end.
    g = np.linspace(-1, 1, 1040)
    t = np.sin(1.15 * g) / np.sin(1.15) if len(points) > 3 else g
    col = p[0, 0] + (t + 1) * 0.5 * (p[-1, 0] - p[0, 0])
    anchor = np.array([np.interp(col, p[:, 0], ys) for ys in p[:, 1:].T])
    rows = np.array([np.interp(np.arange(340), Y, line) for line in anchor.T]).T
    u, v = np.broadcast_arrays(x + col * scale, y + rows * scale)
    plate = cv2.remap(read(name), u.astype("f"), v.astype("f"), cv2.INTER_LINEAR)
    # Keep the natural ledge shadows while limiting differences in daylight.
    average = np.percentile(plate, (28, 72), axis=(0, 1)).mean(0)
    target = np.array([139, 150, 166], float)
    exposure = 0.72 * target / average + 0.28
    out = (plate.astype(float) - average) * exposure * 0.84 + target
    return np.pad(np.clip(out, 0, 255).astype("u1"), ((8, 8), (8, 8), (0, 0)), mode="edge")


def moving():
    # Reflection patches either side of the southern and northern horses.
    # Average the low-frequency colours while preserving the ripple crests.
    sunny = read("n55-hi")[2285:2466, 1142:1549]
    shade = read("n56-hi")[1753:1891, 1885:2079]
    u = cv2.resize(sunny, (400, 164), interpolation=cv2.INTER_AREA).astype("f")
    v = cv2.resize(shade, (400, 164), interpolation=cv2.INTER_LINEAR).astype("f")
    pool = np.clip((0.59 * u + 0.41 * v) * [1.117, 1.073, 1.051] + 6, 0, 255).astype("u1")
    # Extract a vertical strip inside the real plume, excluding the marble
    # and the lettering in the background. The x limits follow the spray.
    ctrl = np.float32(
        [[99, 158, 184], [122, 136, 192], [154, 104, 185], [188, 92, 177], [226, 70, 179], [262, 63, 172]]
    )
    y = np.linspace(99, 262, 256)[:, None]
    left = np.interp(y, ctrl[:, 0], ctrl[:, 1])
    right = np.interp(y, ctrl[:, 0], ctrl[:, 2])
    x = left + (right - left) * np.linspace(0, 1, 142)
    jet = cv2.remap(
        read("n106"),
        np.float32(62 + x * 428 / 308),
        np.broadcast_to(np.float32(825 + y * 428 / 308), x.shape).copy(),
        cv2.INTER_LINEAR,
    )
    gray = cv2.cvtColor(jet, cv2.COLOR_BGR2GRAY).astype("f")
    detail = (gray - cv2.GaussianBlur(gray, (0, 0), 11.44)) * 0.82
    val = (gray - 83) * 0.79 + detail + 173
    spray = np.clip(val[:, :, None] * [1.045, 1.02, 1.0], 0, 255).astype("u1")
    for key, image in [("pool", pool), ("spray", spray)]:
        if not cv2.imwrite(str(FILE.with_name(key + ".webp")), image, [cv2.IMWRITE_WEBP_QUALITY, 94]):
            raise OSError(key)


if __name__ == "__main__":
    moving()
    out = np.vstack([unwrap(*item) for item in TRACES])
    if not cv2.imwrite(str(FILE), out, [cv2.IMWRITE_WEBP_QUALITY, 93]):
        raise OSError(FILE)
    print(FILE, out.shape)
