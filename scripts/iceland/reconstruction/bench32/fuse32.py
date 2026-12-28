"""Estimate stable local luminance and dry grass contrast in surface space."""

import base64
import json
import sys
import zlib

import cv2
import numpy as np
from check31 import KEYS
from slanted import ORIGIN, PITCH, SIZE, W, blur, smooth

LUMA = np.array([0.2126, 0.7152, 0.0722], "f")


def consensus(directory):
    tilt = np.load(directory / "topo.npz")
    weight = tilt["go"]
    xyz = tilt["xyz"]
    observations = []
    for key in KEYS[:9]:
        with np.load(directory / (key + ".npz")) as q:
            rgb = q["rgb"].astype("f")
            mask = q["weight"]
        y = rgb @ LUMA
        gold = rgb[..., 0] - rgb[..., 2] - 0.57 * y
        observations.append((y, gold, mask))
    y, gold, w = map(np.asarray, zip(*observations))
    overlap = (w.sum(0) > 6.9) & (weight > 0.91)
    core = np.median(y[:, overlap], axis=0)
    gains = []
    for k in range(len(y)):
        sel = (w[k, overlap] > 0.65) & (core > 20.0)
        current = np.median(np.log(core[sel] + 6) - np.log(y[k][overlap][sel] + 6))
        y[k] = (y[k] + 6) * np.exp(current) - 6
        gains.append(round(float(np.exp(current)), 4))

    def robust(q, noise):
        average = (q * w).sum(0) / np.maximum(0.0001, w.sum(0))
        for _ in range(3):
            estimate = w / np.sqrt(1 + ((q - average) / noise) ** 2)
            average = (q * estimate).sum(0) / np.maximum(0.00001, estimate.sum(0))
        return average, estimate.sum(0)

    level, confidence = robust(y, 4.4)
    warmth, _ = robust(gold, 6.0)
    valid = (w > 0.22).sum(0) >= 3
    weight = weight * smooth(0.85, 4.62, confidence) * valid
    print("exposure", gains, "consensus", int((weight > 0.15).sum()))
    return xyz, weight, level, warmth


def extract(root):
    xyz, w, y, color = consensus(root)
    _, n, h = xyz.transpose(2, 0, 1)

    def filtered(v, metres, weight=w):
        v = np.asarray(v, dtype="f")
        sigma = metres / PITCH
        if sigma > 18:
            # Mask-normalized downsampling, so a hole in one view never
            # contributes zero radiance to interpolation on the rim.
            b = cv2.resize(
                np.dstack([v * weight, weight]),
                (SIZE[0] // 6, SIZE[1] // 6),
                interpolation=cv2.INTER_AREA,
            )
            b = cv2.resize(blur(b, sigma / 6), SIZE, interpolation=cv2.INTER_CUBIC)
            return b[..., 0] / np.maximum(1.0e-5, b[..., 1])
        return blur(v * weight, sigma) / np.maximum(1.0e-5, blur(weight, sigma))

    logy = np.log(np.maximum(0, y) + 8.0)
    fine = filtered(logy, 0.475)
    local = filtered(logy, 3.155)
    middle = filtered(logy, 14.4)
    sky = filtered(logy, 50.3)
    cap = smooth(198.0, 305.0, h)
    toe = 1.0 - smooth(98.0, 129.0, h)
    b = (1.223 + 0.437 * cap + 0.275 * toe) * (fine - local)
    b += (0.982 + 0.042 * cap + 0.105 * toe) * (local - middle) + (
        1.012 + 0.143 * cap + 0.147 * toe
    ) * (middle - sky)
    c = np.clip((filtered(color, 1.82) - filtered(color, 44.7)) / 13.0, -1.0, 1.0)
    # Fill sub-metre raster holes but don't cross a major depth change.
    fw = blur(w, 0.87)
    f = smooth(0.025, 0.31, fw) * np.maximum(0.79 * fw, w)
    valid = (f > 0.03) & (h > 31.0) & (h < 467.0)
    b = np.where(valid, np.clip(b, -0.53, 0.53), 0.0)
    c = np.where(valid, c, 0.0)
    print(
        "cover", valid.sum(), np.round(np.percentile(b[valid], [1, 5, 50, 95, 99]), 3)
    )
    for a, top in [(37, 119), (119, 173), (173, 270), (270, 347), (347, 465)]:
        sel = valid & (h > a) & (h < top)
        print(
            a,
            sel.sum(),
            np.round(
                [
                    y[sel].mean(),
                    b[sel].mean(),
                    b[sel].std(),
                    c[sel].std(),
                    f[sel].mean(),
                ],
                3,
            ),
        )
    # 7, 5 and 5 effective bits, with quarter-metre to five metre
    # interpolation accuracy in the fourth channel for visibility.
    pack = np.stack(
        [
            128 + 4 * np.round(59.0 * b),
            128 + 8 * np.round(15 * c),
            8 * np.round(31.0 * f),
            np.round((n - 529.0) / 4),
        ],
        -1,
    )
    pack = np.clip(pack, 0, 255).astype("u1")
    pack[~valid] = [128, 128, 0, 0]
    return pack


def save(tag):
    view = extract(W / tag)
    # Predictive delta within a scanline, then zlib. Alpha is a depth
    # coordinate, not opacity. Preserve every input byte during decode.
    delta = np.diff(view, axis=1, prepend=np.zeros((SIZE[1], 1, 4), "u1"))
    buf = zlib.compress(delta.tobytes(), 9)
    payload = {
        "size": SIZE,
        "pitch": PITCH,
        "origin": ORIGIN,
        "bytes": base64.b64encode(buf).decode("ascii"),
    }
    file = W / tag / "bench.json"
    file.write_text(json.dumps(payload, separators=(",", ":")) + "\n")
    print(file, file.stat().st_size)
    return file


if __name__ == "__main__":
    save(sys.argv[1])
