"""Warp three registered CC0 views onto the east-facing cliff chart."""

import numpy as np
from depth import centre
from scipy.ndimage import distance_transform_edt
from scipy.ndimage import gaussian_filter as blur
from source import original

from chart import normals, proj, remap, sample_chart, shot, viewport


def ease(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def per_camera(k, q, nrm, valid, scale=0.25):
    raw = original(k)
    y = raw.astype(np.float32) @ np.array([0.2126, 0.7152, 0.0722], "f")
    del raw
    P = viewport(k)
    # Reproject in the original sensor area. Black and sky pixels must stay out
    # of any blur support. Use the camera model, not an approximate crop.
    uv = proj(q.reshape(-1, 3), P).reshape(q.shape)
    M, d = shot(k)
    small = proj(q.reshape(-1, 3), M).reshape(q.shape)
    mask = remap(d, small)
    ray = centre(M) - q
    ray /= np.linalg.norm(ray, axis=-1, keepdims=True)
    look = (ray * nrm).sum(axis=-1)
    y = remap(y, uv)
    keep = valid & (np.abs(mask - small[:, :, 2]) < 2.4) & (look > 0.093) & (y > 5)
    z0 = q[:, :, 2]
    lo, median, hi = np.percentile(y[keep & (z0 > 274) & (z0 < 348)], [5, 50, 95])
    contrast = max(7, 0.5 * (hi - lo))
    keep &= (y < median + 2.61 * contrast) & (z0 >= 265)
    gate = ease((look - 0.11) / 0.31) * ease(
        (distance_transform_edt(keep) * scale - 0.17) / 1.35
    )
    log = np.arcsinh((y - median) / contrast).astype("f")

    def smooth(d):
        num = blur(log * gate, d / scale)
        den = blur(gate, d / scale)
        return num / np.maximum(den, 0.00015)

    p = smooth(0.33)
    peak = smooth(1.85)
    trend = smooth(8.6)
    shelf = smooth(19.0)
    mid = peak - trend
    fine = p - peak
    print(
        k,
        "raw",
        np.round([lo, median, hi], 2),
        "SD",
        np.std(mid[gate > 0.41]),
        np.std(fine[gate > 0.41]),
    )
    return np.stack([0.52 * (trend - shelf) + mid, fine, gate], axis=-1)


def fuse(names=("south81", "south82", "bay97"), scale=0.25):
    q, valid = sample_chart(
        1150 + scale / 2, 1302 - scale / 2, 264 + scale / 2, 368 - scale / 2, scale
    )
    nrm = normals(q[:, :, 0], q[:, :, 1], 1.5)
    stack = np.stack([per_camera(k, q, nrm, valid, scale) for k in names])
    coarse, fine, vis = stack.transpose(3, 0, 1, 2)
    strength = np.array([0.76, 1.05, 1.32])[:, None, None]
    x = np.sum(vis * strength, axis=0)
    w = vis * strength / np.maximum(x, 0.0001)
    # Bound disagreements. Equal weight goes to cameras that resolve the
    # same feature. A single camera only supplies limited fine detail.
    provisional = (w * coarse).sum(axis=0)
    robust = w / np.sqrt(1.0 + ((coarse - provisional) / 0.43) ** 2)
    robust /= np.maximum(np.sum(robust, axis=0), 0.0001)
    f = (fine * robust).sum(axis=0)
    m = (coarse * robust).sum(axis=0)
    dev = np.sqrt(np.sum((coarse - m) ** 2 * w, axis=0))
    coverage = (
        ease(x / 1.34)
        * (0.43 + 0.57 * ease(x / 1.96))
        * (1.0 - 0.36 * ease(dev / 0.57))
    )
    coverage *= valid
    # At a folded or occluded surface, stored E rejects the back projection.
    e = q[:, :, 0]
    ref = blur(e, 1.1)
    confidence = coverage * (1.0 - ease(np.abs(ref - e) / 2.3))
    c = np.stack(
        [
            np.clip(0.5 + 0.66 * m, 0.0, 1.0),
            np.clip(0.5 + 0.89 * f, 0.0, 1.0),
            (e - 248) / 152.0,
            confidence,
        ],
        axis=-1,
    )
    return np.uint8(np.rint(255 * np.clip(c, 0.0, 1.0)))
