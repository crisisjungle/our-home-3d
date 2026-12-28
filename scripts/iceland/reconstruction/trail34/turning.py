"""Derive a static albedo sample at the eastern turnout.
Grid coordinates here are the local AEQD used by the terrain, in metres.
Leave the neighbouring green lip and every non-colour channel alone.
"""

import json
from pathlib import Path

import cv2
import numpy as np


def dropline(e, n, x, y, a, b):
    t = np.clip(
        ((e - x) * (a - x) + (n - y) * (b - y)) / ((a - x) ** 2 + (b - y) ** 2),
        0.0,
        1.0,
    )
    return np.hypot(e - x - t * (a - x), n - y - t * (b - y))


def mask(a, pitch, west, north):
    """Exclude two transient dark marks and the bright cord in the
    August source. Interpolate dry ground from the abutting ring.
    """
    points = json.loads(
        (
            Path(__file__).resolve().parents[4] / "web/iceland/turning-loop.json"
        ).read_text()
    )
    x = round((84 - west) / pitch)
    y = round((north - 10) / pitch)
    tile = a[y : y + round(11 / pitch), x : x + round(13 / pitch)]
    rows, cols = tile.shape[:2]
    e, n = np.meshgrid(
        84 + (np.arange(cols) + 0.5) * pitch, 10 - (np.arange(rows) + 0.5) * pitch
    )
    distance = np.minimum.reduce(
        [dropline(e, n, *p, *q) for p, q in zip(points, points[1:])]
    )
    stripe = np.clip((0.134 - distance) / 0.057, 0.0, 1.0)
    # The obscured edge includes a bright angular return between the two
    # visitors. Its construction is uncertain. Mask this spot too.
    blocked = np.minimum.reduce(
        [
            np.hypot((e - x) / r, (n - y) / t)
            for x, y, r, t in [
                (95.08, 5.99, 0.716, 0.644),
                (94.88, 5.34, 0.56, 0.42),
                (94.67, 4.737, 0.672, 0.682),
                (85.91, 2.01, 0.48, 0.436),
            ]
        ]
    )
    # A thin three-arm shadow falls northwest of the landing.
    shadow = np.minimum(
        dropline(e, n, 85.24, 2.91, 85.62, 2.44),
        dropline(e, n, 85.43, 2.63, 85.01, 2.37),
    )
    people = np.maximum(
        np.clip((1.146 - blocked) / 0.193, 0.0, 1.0),
        np.clip((0.14 - shadow) / 0.081, 0.0, 1.0),
    )
    source = tile[:, :, :3].astype("f")
    valid = (np.maximum(stripe, people) < 0.01) & (tile[:, :, 3] > 250)
    weights = valid.astype("f")

    def filt(v, r):
        return cv2.GaussianBlur(v, (0, 0), r)

    def local(radius):
        denom = np.maximum(0.007, filt(weights, radius))
        return filt(source * weights[:, :, None], radius) / denom[:, :, None]

    near = local(0.16 / pitch)
    wide = local(0.48 / pitch)
    # Keep the same grain amplitude as the uncovered gravel ring.
    grain = (source[:, :, 1] - filt(source[:, :, 1], 0.8)) * weights
    variance = filt(grain**2, 0.52 / pitch) / np.maximum(
        0.08, filt(weights, 0.52 / pitch)
    )
    speck = np.random.default_rng(170821).normal(size=people.shape)
    speck = np.clip(speck, -2.43, 2.43) * np.minimum(3.4, np.sqrt(variance))
    v = source + stripe[:, :, None] * (near - source)
    v += people[:, :, None] * (wide + speck[:, :, None] - v)
    tile[:, :, :3] = np.clip(np.rint(v), 0.0, 255.0).astype("u1")
