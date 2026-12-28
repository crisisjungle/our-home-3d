"""Embed the broken basalt shelf and stones beside the low southern run.

The orthomosaic resolves their planforms but has no height band. Heights
follow estimates from adjacent ledges and side views, never pixel luminance.
Treat reflected sky, deep water and the unobserved flanks as unknowns.
"""

import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np
from moss_rim import RIM, fit
from orthomosaic import resample
from scipy.ndimage import gaussian_filter1d

SETUP = json.loads(Path(__file__).with_suffix(".json").read_text())
ORIGIN, SCALE = RIM["top"]
SHIFT = fit()[0]


def encode(q):
    return base64.b64encode(zlib.compress(q.tobytes(), 9)).decode()


def rim(points, rng):
    loop = np.array(points + points[:1], float)
    path = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(loop, axis=0), axis=1))]
    count = max(26, round(path[-1] * SCALE / 0.031))
    length = np.arange(count) * path[-1] / count
    xy = np.column_stack([np.interp(length, path, c) for c in loop.T])
    xy = gaussian_filter1d(xy, 0.76, axis=0, mode="wrap")
    # Convert from top-left raster coordinates into the local ENU survey.
    p = (ORIGIN - SHIFT) + (xy + 0.5) * [SCALE, -SCALE]
    area = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - p[:, 1] * np.roll(p[:, 0], -1))
    if area < 0:
        p = p[::-1]
    pc = p.mean(axis=0)
    notch = gaussian_filter1d(rng.standard_normal(count), 1.17, mode="wrap")
    return pc, (p - pc) * (1 + 0.042 * notch[:, None])


def blocks():
    out = []
    for i, (poly, tip, coat, dx, dy, thickness) in enumerate(SETUP["stones"]):
        rng = np.random.default_rng(37250 + i)
        center, shape = rim(poly, rng)
        columns = len(shape)
        rows = np.array(
            [
                [0.12, 0.997],
                [0.26, 0.985],
                [0.42, 0.981],
                [0.56, 0.974],
                [0.687, 0.959],
                [0.805, 0.94],
                [0.91, 0.923],
                [0.964, 0.883],
                [0.987, 0.827],
                [1, 0.727],
                [0.99, 0.599],
                [0.933, 0.472],
                [0.912, 0.337],
                [0.84, 0.24],
                [0.707, 0.15],
                [0.584, 0.092],
                [0.351, 0.037],
            ]
        )
        flat = shape[None] * rows[:, None, :1]
        z = np.broadcast_to(thickness * (rows[:, 1:2] - 1), flat.shape[:2]).copy()
        z += (flat @ np.array([dx, dy])) * (0.27 + 0.73 * rows[:, 1:])
        e, n = np.moveaxis(center + flat, -1, 0)
        fracture = np.sin(e * 11.37 + n * 4.23 + 1.9 * z)
        wrinkles = np.cos(n * 36.8 - e * 7.91 - 4.91 * z)
        cap = np.clip((rows[:, 1:2] - 0.59) * 3, 0, 1)
        chip = (0.5 + 0.5 * np.cos(3.36 * n - e * 4.19 + 0.76 * z)) ** 11
        step = (
            0.024 * np.tanh(5.23 * (fracture - 0.23 * wrinkles))
            + 0.009 * wrinkles
            - 0.057 * chip
        )
        z += cap * step
        flat *= (
            1
            + 0.048 * wrinkles
            + 0.091 * step
            - 0.054 * chip
            + 0.023 * rng.standard_normal(z.shape)
        )[:, :, None]
        q = np.stack([*np.moveaxis(flat, -1, 0), z], -1).reshape(-1, 3)
        q = np.vstack([[0, 0, step[0].mean()], q, [0, 0, -thickness]])
        origin = np.r_[center, tip - 0.5 * thickness]
        q[:, 2] += 0.5 * thickness
        # Use the same closed ring topology and compressed millimetre
        # coordinates as the stereo stones. Keep a separate material tag.
        out.append(
            {
                "name": "inlet",
                "c": origin.round(4).tolist(),
                "cols": columns,
                "rows": len(rows) + 1,
                "moss": coat,
                "xyz": encode(np.rint(q * 1000).astype("<i2")),
                "support": encode(np.zeros(len(q), "u1")),
            }
        )
    return out


def tile(atlas):
    x, y = ORIGIN
    # Same registration as the overhanging moss tooth at the downstream end.
    src = resample((708, 540), ["upper"], x - 0.016 * 34, y + 0.016 * 186, SCALE)
    rgb = src[:, :, :3].astype("f") / 255.0
    area = np.zeros(src.shape[:2], "u1")
    for poly, *_ in SETUP["stones"]:
        cv2.fillPoly(area, [np.array(poly, "i") + [34, 186]], 1)
    expanded = cv2.dilate(area, np.ones((5, 5), "u1"))
    border = cv2.distanceTransform(expanded, cv2.DIST_L2, 5)
    valid = np.clip((border - 0.1) / 2.61, 0, 1) * (src[:, :, 3] > 225)
    r, g, b = rgb.transpose(2, 0, 1)
    # Disallow white foam, sky reflections and the dark pools.
    valid *= np.clip((0.69 * r + 0.31 * g - b + 0.016) * 13.0, 0, 1)
    valid *= np.clip((0.81 - b) * 9.4, 0, 1)
    lum = rgb.mean(2)
    color = rgb + 0.319 * (rgb - cv2.GaussianBlur(rgb, (0, 0), 1.19))
    color *= [0.917, 0.99, 1.09]
    color *= np.clip((0.537 / np.maximum(lum, 0.138)) ** 0.13, 0.71, 1.26)[:, :, None]
    bleed = cv2.GaussianBlur(color * valid[:, :, None], (0, 0), 1.78)
    bleed /= np.maximum(0.001, cv2.GaussianBlur(valid, (0, 0), 1.78))[:, :, None]
    color = np.where((valid > 0.07)[:, :, None], color, bleed)
    tex = np.dstack([color[:, :, ::-1], valid])
    assert atlas.shape == (708, 3068, 4)
    dry = np.uint8(np.rint(np.clip(tex[:, :320], 0, 1) * 255))
    return np.hstack([atlas, dry, lichen()])


def lichen():
    """Fine relief only. Rob Tuytel, Mossy Rock, Poly Haven, CC0."""

    def read(key):
        path = Path("refs/ground22") / f"mossy_rock_{key}_2k.jpg"
        q = cv2.imread(str(path))
        assert q.shape[:2] == (2048, 2048)
        return (
            cv2.resize(q, (672, 672), interpolation=cv2.INTER_AREA).astype("f") / 255.0
        )

    b, g, r = np.moveaxis(read("diff"), -1, 0)
    occ = read("ao")[:, :, 0]
    z = read("disp")[:, :, 0]
    _, y, x = np.moveaxis(read("nor_gl"), -1, 0)
    light = 0.26 * r + 0.46 * g + 0.28 * b
    bl = cv2.GaussianBlur(np.pad(light, 44, mode="wrap"), (0, 0), 9.0)[44:-44, 44:-44]
    tone = (
        0.5
        + 1.4 * (light - bl)
        + 0.59 * (bl - 0.428)
        + 0.44 * (occ - 0.735)
        + 0.21 * (z - z.mean())
    )
    growth = np.clip(5.34 * (g - b - 0.017), 0, 1)
    # Preserve slopes in the colour channels of a single sample. Keep
    # alpha above 1/3 so premultiplied decoding retains colour precision.
    panel = np.dstack([y, x, tone, 0.34 + 0.66 * growth])
    panel = np.uint8(np.rint(255 * np.clip(panel, 0.0, 1.0)))
    return np.pad(panel, ((18, 18), (18, 18), (0, 0)), mode="wrap")
