"""Recompute hill exposure on the same receiver grid as exposure.py."""

import json

import cv2
import numpy as np

from field18 import ROOT, blur, pgc, step


def sun(g):
    # Identical metre centres and occlusion radii. A 326 m guard band
    # protects the low-angle sunlight rays. The northern limit is the
    # same as the original for the last 14 m.
    W, N = -386.0, 2272.0
    Q = g.points(W + 0.5, 440.0, 902.5, N, 1.0)[::-1].copy().astype("f")
    Z = Q[:, :, 2].copy()
    # The fixed gully measurements predate the de-terracing. Retain their
    # positions. Re-estimate the larger normal field on the long slopes
    # adjoining these vertices from the co-registered 2 m surface.
    support, dz = pgc(Q).transpose(2, 0, 1)
    valid = support * step(4.0, 1.9, np.abs(dz))
    weight = blur(valid, 0.92)
    offset = blur(valid * dz, 0.92) / np.maximum(0.01, weight)
    amplitude = 0.94 * step(0.08, 0.71, weight) * step(318.0, 265.0, Z)
    # Recast the light only. All rays and collisions still use the triangles.
    Z += amplitude * offset
    rows, cols = Z.shape

    def shift(dx, dy):
        m = np.array([[1.0, 0.0, dx], [0.0, 1.0, dy]], "f")
        return cv2.warpAffine(
            Z,
            m,
            (cols, rows),
            flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
            borderMode=cv2.BORDER_REPLICATE,
        )

    def low(v, r):
        return cv2.GaussianBlur(v, (0, 0), r)

    dn, de = np.gradient(low(Z, 0.78))
    up = 1.0 / np.sqrt(1.0 + de * de + dn * dn)
    visibility = np.zeros_like(up)
    for j in range(20):
        t = (j + 0.2) * np.pi / 10.0
        u, v = np.cos(t), np.sin(t)
        facing = -(de * np.float32(u) + dn * np.float32(v)) * up
        horizon = np.zeros_like(up)
        for d in np.geomspace(1.65, 125.0, 14):
            np.maximum(
                horizon, (shift(u * d, v * d) - Z - 0.23) / np.float32(d), out=horizon
            )
        alt = np.maximum(np.arctan(horizon), np.arctan2(-facing, up))
        visibility += facing * (
            0.25 * np.pi - 0.5 * alt - 0.25 * np.sin(2.0 * alt)
        ) + 0.5 * up * (1.0 - np.sin(alt) ** 2)
    ratio = low(visibility * 0.2 / (1.0 + up), 0.63)
    detail = sum(
        scale * np.tanh(gain * (Z - low(Z, n)) * up)
        for scale, gain, n in (
            (0.54, 2.5, 1.93),
            (0.28, 0.97, 4.87),
            (0.18, 0.43, 10.0),
        )
    )
    cavity = np.clip(0.52 + 0.31 * detail + 0.59 * (ratio - 0.898), 0.021, 0.96)

    def direct(west, h, north):
        flat = np.hypot(west, north)
        shade = np.zeros_like(up)
        for d in np.geomspace(1.3, 325.0, 62):
            z = (
                shift(-d * west / flat, -d * north / flat)
                - Z
                - np.float32(h * d / flat)
            )
            np.maximum(shade, (z - 0.38) / np.float32(1.16 + d * 0.018), out=shade)
        return low(step(1.0, 0.03, shade), 0.93)

    vec = json.loads((ROOT / "web/iceland/sun.json").read_text())
    value = np.dstack([direct(*vec["day"]), cavity, direct(*vec["dusk"])])
    # Receiver centres E=-49.5..107.5, N=1248.5..1935.5
    field = np.dstack([de * up, up, dn * up]) * 0.5 + 0.5
    return np.dstack([value, field])[
        int(N - 1936) : int(N - 1248), int(-50 - W) : int(108 - W)
    ]


def shadeband(rgba, g):
    # Keep a transparent gutter above/below this separate chart for mips.
    assert rgba.shape[:2] == (3712, 2368)
    sub = sun(g)[::-1].transpose(1, 0, 2)
    assert sub.shape == (158, 688, 6)
    padded = np.hstack(
        [
            np.pad(c, ((5, 5), (16, 16), (0, 0)), mode="edge")
            for c in np.split(sub, 2, axis=2)
        ]
    )
    assert not (rgba[-168:, :, 3] > 115).any()
    rgba[-168:, :1440, :3] = np.uint8(np.clip(padded[::-1] * 255 + 0.5, 0, 255))
    rgba[-168:, :1440, 3] = 255
