"""Adaptive anisotropic Gaussian samples on a curved, observed surface.

The final camera does not contribute to initialization or optimization.
The draw format uses a local east/north/height offset and 0.5 mm units.
"""

import base64
import json
import zlib

import cv2
import numpy as np
from banks import smooth
from fit import combine, solve
from scipy.ndimage import binary_erosion, gaussian_filter


def normalize(p):
    return p / np.maximum(1.0e-7, np.linalg.norm(p, axis=-1, keepdims=True))


def adaptive(G, normal, du, dv, visibility, rgb, keep, pitch):
    # Subdivide a coarse site when its observed contrast or relief would
    # be lost. Each 2x2 block either contributes the centre of its valid
    # samples or four independent Gaussians, with a matched metric radius.
    ny, nx = keep.shape
    assert ny % 2 == 0 and nx % 2 == 0
    value = rgb @ np.array([0.299, 0.587, 0.114], "f")
    c = gaussian_filter(keep.astype("f"), 1.6).clip(0.0001, 1.0)
    mean = gaussian_filter(value * keep, 1.6) / c
    contrast = gaussian_filter(abs(value - mean) * keep, 1.03) / c
    roughness = 1.0 - np.linalg.norm(gaussian_filter(normal, (1.12, 1.12, 0)), axis=2)
    area = np.linalg.norm(np.cross(du, dv), axis=2) / pitch**2
    importance = (
        contrast + 0.144 * roughness + 0.015 * np.clip(area - 1.0, 0.0, 2.5)
    ) * np.clip(0.46 + 0.32 * visibility, 0, 1.38)

    def block(x):
        return x.reshape(ny // 2, 2, nx // 2, 2, *x.shape[2:])

    weight = block(keep).sum((1, 3))
    eligible = weight > 1
    score = block(importance * keep).sum((1, 3)) / np.maximum(1, weight)
    sharp = eligible & (score > np.percentile(score[eligible], 84.0))
    large = eligible & ~sharp
    for a in [G, normal, du, dv, rgb]:
        centers = block(a * keep[:, :, None]).sum((1, 3)) / np.maximum(
            1, weight[:, :, None]
        )
        a[::2, ::2][large] = centers[large]
    normal[:] = normalize(normal)
    v = block(visibility * keep).sum((1, 3)) / np.maximum(1, weight)
    visibility[::2, ::2][large] = v[large]
    keep &= sharp.repeat(2, 0).repeat(2, 1)
    keep[::2, ::2] |= large
    factor = np.ones((ny, nx), "f")
    factor[::2, ::2][large] = 2.0
    return factor[keep]


def fuse(G, normal, views, weights, weight_mask=None):
    rgb = np.zeros_like(G)
    support = np.zeros(G.shape[:2], "f")
    visibility = np.zeros_like(support)
    for v in views[:-1]:
        k, A = v["key"], v["M"]
        q = G @ A[:, :3].T + A[:, 3]
        xy = q[:, :, :2] / q[:, :, 2:] - 0.5
        im = cv2.remap(v["ref"], xy, None, cv2.INTER_LINEAR)
        d = cv2.remap(v["depth"], xy, None, cv2.INTER_NEAREST)
        C = -np.linalg.solve(A[:, :3], A[:, 3])
        angle = np.sum(normal * normalize(C - G), axis=-1)
        valid = smooth(0.054, 0.009, abs(d - q[:, :, 2])) * im[:, :, 3]
        valid *= smooth(0.105, 0.69, angle)
        if weight_mask:
            valid *= weight_mask(k, G)
        weight = weights[k] * valid**1.5
        support += weight
        visibility += valid
        rgb += im[:, :, :3] * weight[:, :, None]
    rgb /= np.maximum(support[:, :, None], 0.001)

    return rgb, visibility


def samples(G, normal, du, dv, visibility, rgb, keep, pitch, refine, views, loss, out, balance=None):
    # Don't give a single outlier a broad ellipse across a discontinuity.
    area = np.linalg.norm(np.cross(du, dv), axis=2)
    keep &= (
        (area > pitch**2 * 0.18) & (area < pitch**2 * 8.4) & (normal[:, :, 0] > 0.02)
    )
    factor = (
        adaptive(G, normal, du, dv, visibility, rgb, keep, pitch)
        if refine
        else np.ones(np.count_nonzero(keep), "f")
    )
    co = normal[keep]
    t1 = normalize(np.column_stack([co[:, 1], -co[:, 0], np.zeros(len(co), "f")]))
    t2 = np.cross(co, t1)
    rotation = np.stack([t1, t2, co], axis=1)
    scale = np.empty_like(co)
    for i, t in enumerate([t1, t2]):
        cover = np.hypot(np.sum(du[keep] * t, axis=1), np.sum(dv[keep] * t, axis=1))
        scale[:, i] = np.clip(cover, 0.77 * pitch, 2.55 * pitch) * 0.679
    scale[:, 2] = pitch * 0.207
    scale *= factor[:, None]
    if refine:
        pitch *= 1.5
    p = np.zeros((len(co), 10), "f")
    p[:, :3] = G[keep]
    p[:, 3:6] = rgb[keep]
    p[:, 6] = 0.865
    s = combine(p, rotation, scale)
    for v in views:
        # Use the same interior mask on both renderings. Holdout masks are
        # created here, with no feedback to the remaining optimisation.
        test = v is views[-1]
        initial = solve(s, v)
        region = v["ref"][:, :, 3] > (0.93 if test else 0.19)
        region &= initial[:, :, 3] > (0.929 if test else 0.65)
        v["ref"][:, :, 3] = binary_erosion(region, iterations=3 if test else 1)
        if np.count_nonzero(v["ref"][:, :, 3]) < 400:
            raise ValueError(v["key"])
        if not test:
            if balance is not None:
                balance(v["ref"], initial)
            v["ref"][:, :, 3] *= loss[v["key"]]
    np.savez_compressed(out / "sample.npz", n=normal[keep], visibility=visibility[keep])
    return p, rotation, scale, pitch, views, G, keep


def write_field(s, normal, alpha, keep, origin, credit, out):
    std = np.linalg.norm(s[:, 7:].reshape(-1, 3, 3), axis=2)
    keep &= alpha > 0.059
    packed = np.empty((len(s), 15), "u1")
    pos = np.rint((s[:, :3] - origin) * 2000.0)
    if pos.min() < 0 or pos.max() > 65535:
        raise ValueError("splat bounds")
    packed[:, :6] = pos.astype("<u2").view("u1")
    packed[:, 6:9] = np.rint(s[:, 3:6] * 255)
    packed[:, 9] = np.rint(alpha * 255)
    packed[:, 10] = np.rint(
        (np.arctan2(normal[:, 1], normal[:, 0]) / np.pi * 0.5 + 0.5) * 255
    )
    packed[:, 11] = np.rint((normal[:, 2] * 0.5 + 0.5) * 255)
    packed[:, 12:] = np.rint(np.clip((np.log2(std) + 10.0) / 6.0, 0.0, 1.0) * 255)
    raw = packed[keep].T.copy()
    # Row-major traversal of the patch. Delta coding is unsigned mod 256.
    raw[:6, 1:] -= raw[:6, :-1]
    payload = base64.b64encode(zlib.compress(raw.tobytes(), 9)).decode()
    record = {"credit": credit, "count": int(keep.sum()), "bytes": payload}
    out.write_text(json.dumps(record, separators=(",", ":")) + "\n")
    print("runtime", keep.sum(), "of", len(s), "bytes", out.stat().st_size, flush=True)
