"""Render a fixed orthographic layer. Discard visibility holes and unsupported signs."""

import cv2
import numpy as np
from splat import render

from field18 import GAM, LAM, N1, U0, blur, step


def local_field(Q, guide, q0, support, pitch):
    source = np.load("models/west-film-7655-hp/layer.npz")
    base = 2e6
    M = np.array(
        [
            [GAM / pitch, 0, LAM / pitch, -U0 / pitch],
            [0, -1.0 / pitch, 0, N1 / pitch],
            [LAM / base, 0, -GAM / base, 1.0],
        ]
    )
    h, w = Q.shape[:2]
    rgb = render(source["splats"], M, w, h, lowpass=0.10, limit=32.0, threads=3)
    a = rgb[:, :, 3]
    shade = rgb[:, :, 0] / np.maximum(a, 0.1)
    mask = step(0.9, 0.993, a) * step(
        3.0, 23.0, cv2.distanceTransform((a > 0.78).astype("u1"), cv2.DIST_L2, 5)
    )
    X, Y, _H = Q.transpose(2, 0, 1)
    mask *= (
        step(-97.0, -84.0, X)
        * step(44.0, 29.0, X)
        * step(1522.0, 1540.0, Y)
        * step(1823.0, 1803.0, Y)
    )
    mask *= step(0.22, 0.68, q0) * step(0.14, 0.78, support)
    # Highpass luminance. Never invent an isolated joint from one plate.
    signal = np.tanh((shade - 0.5) * 4.65)
    compatibility = step(0.99, 0.29, blur(abs(signal - guide), 1.3 / pitch))
    mask *= compatibility
    valid = mask > 0.52
    print(
        "3DGS supported footprint",
        int(valid.sum() * pitch**2),
        "mean signal correlation",
        np.corrcoef(guide[valid], signal[valid])[0, 1],
    )
    return guide + mask * 0.32 * (signal - guide)
