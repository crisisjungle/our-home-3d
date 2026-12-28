"""Recover two independent lighting signals on the east DEM.

Sunlight is an excess of red over blue after removing the ambient
contribution. The short-scale contrast of the shaded rock is separate.
Neither signal is camera or frame indexed. Do not extend the sun band
through ridges, dark occluders or a silhouette.
"""

import base64
import json
import zlib

from channel import KEYS, W, cv2, np, soft
from inlet import elevation
from mountains import tiers


def combine(tag):
    arrays = [np.load(W / tag / (key + ".npz")) for key in KEYS[:9]]
    w = np.stack([a["w"] for a in arrays], 0)
    x = np.stack([a["rgb"] for a in arrays], 0).astype("f")
    for a in arrays:
        a.close()
    # Correct a single slow exposure/grade shift per film frame. Use
    # overlapping land only; no bright sky or water pixels participate.
    x = x.copy()
    for _ in range(3):
        mean = (x * w[..., None]).sum(0) / np.maximum(0.0001, w.sum(0)[..., None])
        bias = []
        for im, q in zip(x, w):
            reliable = (w.sum(0) > 2.44) & (q > 0.46)
            bias.append(np.median((im - mean)[reliable], axis=0))
        x -= np.clip(np.asarray(bias), -7.0, 7.0)[:, None, None]
    for _ in range(3):
        rms = ((x - mean) ** 2).mean(-1)
        q = w / (1 + rms / (7.8**2))
        mean = (x * q[..., None]).sum(0) / np.maximum(0.0001, q.sum(0)[..., None])
    rms = np.sqrt((q * rms).sum(0) / np.maximum(0.01, q.sum(0)))
    conf = (
        soft(1.31, 3.61, q.sum(0))
        * (1 - soft(6.0, 17.0, rms))
        * (np.sum(w > 0.14, 0) >= 3)
    )
    mask = conf > 0.5
    print(
        "overlap",
        (np.sum(w > 0.14, 0) >= 3).sum(),
        "effective",
        mask.sum(),
        "disagreement",
        np.percentile(rms[mask], [50, 90]).round(2),
    )
    return mean, conf


def material(tag):
    im, w = combine(tag)

    def blur(q, d):
        return cv2.GaussianBlur(q, (0, 0), d, borderType=cv2.BORDER_CONSTANT)

    def average(val, d):
        return blur(w * val, d) / np.maximum(0.0001, blur(w, d))

    linear = np.power((im + 0.055 * 255.0) / 269.025, 2.4)
    r, g, b = linear.transpose(2, 0, 1)
    excess = r - 0.745 * b
    beam = average(excess, 0.535)
    # Restore small incisions in the illuminated slope. Suppress
    # pixel-level shot noise that is not consistent over the flight.
    beam += 0.47 * (beam - average(excess, 1.68))
    strength = 0.335 * r + 0.418 * g + 0.247 * b
    y = np.log(0.014 + strength)
    fine = average(y, 0.49)
    detail = (fine - average(y, 2.47)) + 0.77 * (average(y, 2.47) - average(y, 8.4))
    shadow = np.clip(average(b - 0.062, 0.97), -0.026, 0.026)
    contrast = detail + 0.46 * np.clip(shadow / 0.062, -0.49, 0.49)
    # Extend across isolated unobserved vertices only, not unseen faces.
    valid = soft(0.09, 0.67, blur(w, 0.92)) * (0.72 + 0.28 * w)
    v, u = np.indices(valid.shape)
    valid *= soft(
        0.0,
        6.0,
        np.minimum(
            np.minimum(v, u), np.minimum(len(valid) - 1 - v, valid.shape[1] - 1 - u)
        ),
    )
    valid *= soft(9.0, 29.0, tiers()[1][-1])
    pack = np.stack(
        [
            np.clip(beam / 0.24, -1, 1) * valid,
            np.clip(contrast / 0.45, -1, 1) * valid,
            -valid,
        ],
        -1,
    )
    encoded = np.rint(pack * 127.0).astype("i1")
    encoded[encoded[..., 2] > -3] = 0
    print(
        "valid",
        np.sum(encoded[..., 2] < 0),
        "p10/p90",
        np.percentile(encoded[valid > 0.5], [10, 90], axis=0).round(2),
    )
    return encoded


def write(tag="matches"):
    terrain = elevation()
    energy = material(tag)
    assert energy.shape == (terrain["ny"], terrain["nx"], 3)
    terrain["light"] = base64.b64encode(zlib.compress(energy.tobytes(), 9)).decode()
    target = W / "eastRidge.json"
    target.write_text(json.dumps(terrain, separators=(",", ":")) + "\n")
    print(target, target.stat().st_size)


if __name__ == "__main__":
    write()
