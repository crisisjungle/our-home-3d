"""Rectified details around the pillar, from the dark monument to the book support."""

import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from camera import read

# Coordinates on small drafting views, clockwise from upper left.
# For stand and rock use the corresponding crop of the original first.
sources = {
    "da179": (308, 326),
    "da180": (400, 603),
    "da181": (535, 358),
    "da182": (435, 289),
    23: (347, 590, 674, 1392, 1523, 2835),
    32: (458, 159, 0, 2551, 1920, 3216),
}
# Atlas coordinates (left,top,width,height). All dimensions are pixels.
samples = {
    "dragon": ("da179", (8, 8, 608, 620), [29, 33, 267, 31, 299, 296, 16, 304]),
    "stand": (23, (636, 8, 212, 521), [49, 109, 168, 111, 169, 469, 49, 436]),
    "console": (23, (865, 8, 121, 183), [161, 106, 222, 106, 224, 214, 167, 214]),
    "fillet": (23, (1001, 8, 62, 514), [169, 217, 215, 216, 212, 470, 169, 470]),
    "escutcheon": ("da180", (1082, 8, 136, 186), [59, 365, 85, 364, 84, 410, 55, 410]),
    "rosette": ("da181", (1080, 210, 168, 168), [241, 36, 321, 44, 310, 106, 235, 94]),
    "rock": (32, (637, 543, 611, 101), [93, 58, 361, 59, 376, 114, 85, 111]),
    "ambrose": ("da181", (8, 661, 210, 498), [86, 126, 166, 135, 145, 274, 70, 261]),
    "jerome": ("da182", (232, 661, 192, 498), [325, 106, 383, 104, 416, 241, 360, 242]),
    "tomb": ("da182", (439, 660, 684, 498), [79, 43, 276, 58, 310, 238, 66, 231]),
    "angel": ("da180", (1148, 982, 102, 156), [91, 164, 111, 163, 113, 190, 90, 192]),
}


def warp(base, key):
    q, (l, t, w, h), rect = samples[key]
    im = read(base, q)
    W, H, *crop = sources[q]
    if crop:
        x, y, X, Y = crop
        im = im[y:Y, x:X]
    source = np.array(rect, "f").reshape((4, 2)) * np.array([im.shape[1] / W, im.shape[0] / H], "f")
    dest = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    return cv.warpPerspective(
        im,
        cv.getPerspectiveTransform(source, dest),
        (w, h),
        flags=cv.INTER_CUBIC,
        borderMode=cv.BORDER_REFLECT_101,
    )


def tone(key, im):
    x = im.astype("f")
    grey = cv.cvtColor(x, cv.COLOR_BGR2GRAY)
    k = grey[:, :, None]
    if key in ("stand", "console", "fillet"):
        # Red and direct lamp glare on the 2024 photo should not be painted
        # onto the 2025 marble. Preserve the edges and local recesses.
        y = np.clip(70 + grey * 0.72, 33, 230)[:, :, None]
        return np.clip(y * [0.82, 0.95, 1.06], 0, 255)
    if key == "rock":
        return np.clip((k * 0.92 + 40) * [0.93, 1.0, 1.02], 0, 255)
    if key == "dragon":
        z = grey - cv.GaussianBlur(grey, (27, 27), 8)
        return np.clip((k * 0.75 + 31 + z[:, :, None] * 0.9) * [0.88, 0.99, 1.07], 0, 255)
    if key == "rosette":
        return x
    return np.clip((x * 0.45 + k * 0.55) * [0.92, 1.0, 1.029], 0, 255)


def shapes(key, patch):
    w, h, rel = {
        "dragon": (76, 80, 0.053),
        "escutcheon": (19, 27, 0.038),
        "ambrose": (28, 65, 0.23),
        "jerome": (28, 64, 0.22),
        "tomb": (80, 65, 0.236),
        "rock": (64, 10, 0.019),
    }[key]
    Y = (
        cv.resize(cv.cvtColor(patch, cv.COLOR_BGR2GRAY), (w, h), interpolation=cv.INTER_AREA).astype("f")
        / 255.0
    )
    if key in ("dragon", "escutcheon", "rock"):
        z = Y - cv.GaussianBlur(Y, (15, 15), 4.9)
        m = 0.4 + z * 0.82
        if key == "dragon":
            y, x = np.mgrid[0:h, 0:w]
            m = (0.28 + z * 0.705) + 0.35 * np.exp(
                -(((x - w * 0.5) / (w * 0.19)) ** 2) - ((y - h * 0.43) / (h * 0.22)) ** 2
            )
    else:
        silhouette = (Y > 0.355).astype("uint8")
        roundness = cv.distanceTransform(silhouette, cv.DIST_L2, 3)
        r = 3.5 if key == "tomb" else 5.0
        m = 0.53 * np.tanh(roundness / r) + 0.56 * Y
    if key == "tomb":
        y, x = np.mgrid[0:h, 0:w]
        m += 0.31 * np.exp(-(((y - 47) / 6.0) ** 4))
    m[[0, -1], :] = 0
    m[:, [0, -1]] = 0
    val = cv.GaussianBlur(m, (3, 3), 0.79)
    return w, h, rel, np.rint(np.clip(val, 0, 1) * 255).astype("u1")


def write(base, out):
    H, W = 1168, 1264
    atlas = np.zeros((H, W, 3), "u1")
    regs = {}
    depth = bytearray()
    for key, (q, (l, t, w, h), rect) in samples.items():
        patch = tone(key, warp(base, key)).astype("uint8")
        atlas[t - 5 : t + h + 5, l - 5 : l + w + 5] = cv.copyMakeBorder(
            patch, 5, 5, 5, 5, cv.BORDER_REPLICATE
        )
        regs[key] = [
            round((l + 0.5) / W, 7),
            round(1 - (t + h - 0.5) / H, 7),
            round((w - 1) / W, 7),
            round((h - 1) / H, 7),
        ]
        if key in ("dragon", "escutcheon", "rock", "ambrose", "jerome", "tomb"):
            a, b, r, z = shapes(key, patch)
            regs[key].extend([a, b, r, len(depth)])
            depth.extend(z.tobytes())
    (out / "surround.json").write_text(json.dumps(regs, ensure_ascii=False, indent=2) + "\n")
    (out / "surround.bin").write_bytes(depth)
    cv.imwrite(str(out / "surround.webp"), atlas, [cv.IMWRITE_WEBP_QUALITY, 85])


if __name__ == "__main__":
    write(Path(sys.argv[1]), Path(sys.argv[2]))
