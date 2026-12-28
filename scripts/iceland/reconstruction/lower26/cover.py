"""Fuse local cover and the five short contacts. Never write a DEM."""

import base64
import hashlib
import zlib
from pathlib import Path

import cv2
import numpy as np
from projection import (
    blur,
    cams,
    contacts,
    east_strip,
    footprint,
    highpass,
    photo_plane,
    save,
    shifts,
    training,
    upper,
)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2 * t)


def blend(q):
    p, norm, _good = footprint()
    e, n, h = p.transpose(2, 0, 1)
    rise = norm[:, :, 2]
    use = ["bay97", "bay166", "bay170", "south81", "south82"]
    families = [0, 1, 1, 2, 2]
    dark = np.stack([q[k][0] for k in use])
    weight = np.sqrt(dark) * step(0.07, 0.26, dark)
    eye = []
    for key in use:
        delta = np.array(cams[key]["eye"]).astype("f") - p
        eye.append(
            delta / np.maximum(0.1, np.linalg.norm(delta, axis=-1, keepdims=True))
        )
    co = np.zeros_like(weight)
    for i, a in enumerate(eye):
        for j, b in enumerate(eye[:i]):
            if families[i] == families[j]:
                continue
            dot = np.sum(a * b, axis=-1)
            stereo = step(np.cos(np.deg2rad(8)), np.cos(np.deg2rad(16)), dot)
            joint = np.minimum(weight[i], weight[j]) * stereo
            np.maximum(co[i], joint, out=co[i])
            np.maximum(co[j], joint, out=co[j])
    weight *= step(0, 0.46, co)
    # The two views of the same summer afternoon must not dominate the
    # colour of the CC0 panorama and the southern ground observations.
    for a, b in [(1, 2), (3, 4)]:
        f = np.maximum(0.91, weight[a] + weight[b])
        weight[a] /= f
        weight[b] /= f
    den = np.maximum(0.001, np.sum(weight, axis=0))
    weight /= den
    quality = step(0.05, 0.56, np.max(co, axis=0))
    edge = (
        step(243.0, 292.0, e)
        * step(611.0, 567.0, e)
        * step(736.0, 823.0, n)
        * step(1630.0, 1524.0, n)
    )
    edge *= step(29.0, 57.0, h) * step(223.0, 164.0, h) * step(0.49, 0.707, rise)
    support = edge * quality * step(0.14, 0.65, blur(quality, 4))

    def agree(raw, scale):
        values = np.stack(raw)
        # Local log luminance and g-b residuals are bounded before assessing
        # cross-observer agreement. Never transfer exposure, sun or sky colour.
        v = scale * 3.6 * np.tanh(values / (scale * 3.6))
        mean = np.sum(v * weight, axis=0)
        var = np.sum((v - mean) ** 2 * weight, axis=0)
        strong = 1.0 / (1.0 + 0.76 * var / (scale * scale))
        return mean * strong

    micro = agree([q[k][2] for k in use], 0.049)
    meso = agree([q[k][3] for k in use], 0.061)
    macro = agree([q[k][4] for k in use], 0.052)
    green = agree([q[k][5] for k in use], 0.046)
    lum = 1.16 * micro + 1.02 * meso + 0.381 * macro
    result = np.stack([lum, green], axis=-1) * support[:, :, None]
    ok = support > 0.33
    print(
        "support",
        int(ok.sum()),
        "area",
        float(support.sum()),
        "std",
        result[ok].std(axis=0),
    )
    return result, support


def ledges():
    scale = 3
    p, good = east_strip(1040, 1310, 126, 164, scale)
    _e, n, h = p.transpose(2, 0, 1)
    # A photo-alignment correction of order 1–3 native pixels is significant
    # for 1–4 m contacts. Do not apply these biases to the DEM or the camera API.
    offsets = {k: shifts[k] for k in ("bay97", "bay166", "bay170")}
    values = []
    for k, dz in offsets.items():
        obs = p.copy()
        obs[:, :, 2] += dz
        raw = photo_plane(k, obs)
        values.append(np.maximum(0.0, -highpass(raw, scale)))
    east, south, coast = values
    score = np.sqrt(np.maximum(0.0, east * (0.38 * south + 0.62 * coast)))
    contact = (
        step(0.039, 0.227, score)
        * step(0.032, 0.097, east)
        * step(0.038, 0.097, np.maximum(south, coast))
        * good
    )
    field = np.zeros_like(h)
    for code, n0, n1, z0, dz in contacts:
        rim = z0 + dz * (n - n0)
        edge = (
            step(n0 - 2, n0 + 3, n)
            * step(n1 + 2, n1 - 3, n)
            * step(3.56, 1.52, abs(h - rim))
        )
        field = np.maximum(field, edge * contact)
    field = blur(np.float32(field), 0.573 * scale)
    k, s = footprint()[:2]
    x, y, z = k.transpose(2, 0, 1)
    remap = cv2.remap(
        field,
        np.float32((y - 1040) * scale),
        np.float32((164 - z) * scale),
        cv2.INTER_LINEAR,
    )
    remap *= (
        step(424.0, 443.0, x) * step(585.0, 559.0, x) * step(0.22, 0.48, s[:, :, 0])
    )
    print(
        "registered rock cells",
        int(np.count_nonzero(remap > 0.1)),
        int(np.count_nonzero(remap > 0.42)),
        "max",
        round(float(remap.max()), 3),
    )
    return remap


def chart(folder):
    p, norm, mask = footprint()
    q = {k: upper(p, norm, k, mask) for k in training}
    raw, _confidence = blend(q)
    rocks = ledges()
    r = blur(np.float32(raw), 0.54)
    nn, ee = np.mgrid[728:1633:1, 240:617:1].astype("f")
    value = cv2.remap(r, ee - 232.5, nn - 688.5, cv2.INTER_LINEAR)
    lip = cv2.remap(rocks, ee - 232.5, nn - 688.5, cv2.INTER_LINEAR)
    coded = np.int8(np.round(np.clip(value * np.array([179.0, 284.0]), -39, 89)))
    # Negative tail of the second signed byte is reserved for bare rock.
    # This does not replace the vegetation measurement on open grass.
    coded[:, :, 1] = np.where(
        lip > 0.116,
        np.minimum(coded[:, :, 1], -np.int8(np.round(np.clip(173.0 * lip, 0, 125)))),
        coded[:, :, 1],
    )
    z = zlib.compress(coded.tobytes(), 9)
    packet = {
        "east": 240,
        "north": 728,
        "width": int(ee.shape[1]),
        "height": int(ee.shape[0]),
        "scale": [179, 284],
        "data": base64.b64encode(z).decode("ascii"),
    }
    path = Path(folder) / "lower-cover.json"
    j, i = np.where(rocks > 0.103)
    x, y = i + 232, j + 688
    if not np.all((x > 420) & (x < 676) & (y > 1050) & (y < 1306)):
        raise ValueError("Contact outside eastern chart")
    blocks = np.uint8(
        np.stack((x - 420, y - 1050, np.round(rocks[j, i] * 255)), axis=1)
    )
    packet["contacts"] = base64.b64encode(zlib.compress(blocks.tobytes(), 9)).decode(
        "ascii"
    )
    save(path, packet)
    print("json", path.stat().st_size, hashlib.sha256(path.read_bytes()).hexdigest())
