"""Register individual stone caps on the upper approach to Kirkjufellsfoss.

A small boulder is better parameterized by rays from inside it than by a
height field. Begin with manually placed, closed superellipsoids. Deform
their measured sides by trimmed averages of nearby rays from stereo. Keep
the covers of unseen rocks as estimates. The few geometric ties behind
falling water do not provide a second view of the bed.

Colour only comes from the #32 dry polygons. A per-vertex confidence
prevents projecting the colour onto an occluding face or over a rim.
No source pixels are assigned to the other side or submerged skirt.
"""

import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np
from chute_cloud import image, raw, sensor, uv
from chute_reference import DIR
from depth import centre
from geo import ROOT
from scipy.spatial import cKDTree

SETUP = json.loads(Path(__file__).with_name("chute-controls.json").read_text())
WINDOWS = SETUP["outlines"]
W, H = 2360, 354
X, Y = 104, 40


def window(keys):
    dst = np.zeros((540, 960), np.uint8)
    for key in keys:
        if key in WINDOWS:
            cv2.fillPoly(dst, [np.asarray(WINDOWS[key], dtype="i")], 1)
    return dst


def shelf_texture():
    # Keep separate padding for the old vertical bank. The #32 photo
    # resolves just under one sample per pixel here, avoid upsampling.
    y, x = np.mgrid[0:H, 0:W]
    xy = np.stack([x + X, y + Y], axis=-1).astype("f") + 0.5

    # Map the crop back to the native, distorted sensor exactly once.
    from nose_check import crop_camera
    from tooth_registration import calibrated

    _, o, step = crop_camera(calibrated()[32], [1.84, -6.85, 18.91], 5.24)
    st = raw(32, (o + 1.5 * step * xy[:, :636]).reshape(-1, 2))
    photo = cv2.remap(
        image(32), (st.reshape(H, 636, 2) - 0.5).astype("f"), None, cv2.INTER_CUBIC
    )
    photo = photo.astype("f") / 255.0
    ok = window(WINDOWS)[Y : Y + H, X : X + 636]
    blue, green, red = photo.transpose(2, 0, 1)
    dry = (blue < (red + green) * 0.5 - 0.01) | ((blue < green + 0.01) & (green < 0.48))
    valid = ok * dry * (green < 0.876)
    border = cv2.distanceTransform(valid, cv2.DIST_L2, 5)
    alpha = np.clip((border - 0.55) / 3.1, 0, 1)
    veil = cv2.GaussianBlur(alpha, (0, 0), 2.8)
    mean = cv2.GaussianBlur(photo * alpha[:, :, None], (0, 0), 2.8) / np.maximum(
        0.001, veil[:, :, None]
    )
    # The image has high local contrast. Leave highlights un-clipped.
    col = np.maximum(0.012, 0.92 * photo + 0.036)
    col += 0.21 * (col - cv2.GaussianBlur(col, (0, 0), 1.16))
    rgb = np.where((alpha > 0.037)[:, :, None], col, mean)
    atlas = np.zeros((H, W, 4), np.uint8)
    atlas[:, :636] = np.uint8(np.rint(255 * np.clip(np.dstack([rgb, alpha]), 0.0, 1.0)))
    return atlas


def masks():
    q = np.load(DIR / "dense.npy")
    e, n, h, _, _, w, valid, _, _, x, y = q[:, :11].T
    ok = (
        (w > 0.039)
        & (valid == 1)
        & (x >= 108)
        & (x < 804)
        & (y >= 45)
        & (y < 438)
        & (h > 16)
        & (h < 21.6)
        & (n < -0.64)
        & (n > -12)
        & (e > -9)
        & (e < 4.2)
    )
    x, y = x[ok].astype(int), y[ok].astype(int)
    q = q[ok]
    return {k: q[window([k])[y, x].astype(bool)] for k in WINDOWS}


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def boulder(idx, parameters, points):
    key, e, n, h, a, b, d, angle, moss = parameters
    c, s = np.cos(angle), np.sin(angle)
    center = np.array([e, n, h - 0.5 * d])
    basis = np.array([[a * c, a * s, 0], [-b * s, b * c, 0], [0, 0, d * 0.5]])
    inv = np.linalg.inv(basis)
    cushion = key in ("tuft", "rimstone")
    cols = int(np.ceil(2 * np.pi * max(a, b) / (0.029 if cushion else 0.057)))
    rows = int(
        np.ceil(0.52 * np.pi * max(d, 2 * a, 2 * b) / (0.031 if cushion else 0.066))
    )
    u, v = np.meshgrid(
        np.arange(cols) * 2 * np.pi / cols, np.arange(1, rows) * np.pi / rows
    )
    directions = np.column_stack(
        [
            (np.cos(u) * np.sin(v)).ravel(),
            (np.sin(u) * np.sin(v)).ravel(),
            np.cos(v).ravel(),
        ]
    )
    directions = np.vstack([[0.0, 0.0, 1.0], directions, [0.0, 0.0, -1.0]])
    order = 3.72 + 0.72 * np.sin(idx * 9.612)

    def norm(x):
        return (np.sum(np.abs(x) ** order, axis=-1)) ** (1 / order)

    rays = directions / norm(directions)[:, None]
    unit = rays @ basis
    prior = unit + center
    x, y, z = prior.T
    # Small strata and chips complete the surfaces facing away from
    # the surveyed bank. Limit the relief on smaller stones.
    grain = 0.059 * np.sin(x * 5.1 + y * 3.32 + 1.29 * z) + 0.054 * np.sin(
        9.78 * y - 3.27 * x + 4.09 * z
    )
    grain += 0.022 * np.cos(18.13 * x - 7.6 * y + 13.57 * z) + 0.026 * np.sin(
        11.63 * x + 16.54 * y + 8.2 * z
    )
    rnd = np.random.default_rng(725225 + idx)
    grain += rnd.uniform(-0.016, 0.016, len(rays))
    if cushion:
        from moss_rim import tufts

        grain = 0.84 * grain + 0.051 * tufts(prior)
    offset = grain
    confidence = np.zeros(len(rays))
    used = 0
    if key in points:
        q = points[key]
        t = (q[:, :3] - center) @ inv
        r = norm(t)
        use = (r > 0.65) & (r < 1.49) & (t[:, 2] > -0.74)
        used = int(use.sum())
        if used > 4:
            t = t[use]
            r = r[use]
            tree = cKDTree(t / np.linalg.norm(t, axis=1)[:, None])
            dist, j = tree.query(directions, min(len(t), 48))
            w = np.exp(-((dist / 0.134) ** 2)) * np.sqrt(q[use, 5][j])
            radius = r[j] - 1.0
            for spread in [0.32, 0.18, 0.096]:
                mode = (w * radius).sum(axis=1) / np.maximum(w.sum(axis=1), 1e-6)
                w = w * np.exp(-(((radius - mode[:, None]) / spread) ** 2))
            confidence = ramp(w.sum(axis=1), 0.082, 1.38) * ramp(
                dist[:, 0], 0.301, 0.063
            )
            offset = grain * (1 - 0.72 * confidence) + confidence * np.clip(
                mode, -0.251, 0.314
            )
    p = center + unit * (1.0 + offset[:, None])
    # 1 mm storage, with < 1 mm rounding error on supported points.
    xyz = np.round((p - center) * 1000).astype("<i2")
    xyzstr = base64.b64encode(zlib.compress(xyz.tobytes(), 9)).decode()
    # Apply the texture only on the corresponding facet. Atlas pixels
    # are darkened by mist at the site. The local shader relights them.
    outward = directions @ inv.T
    outward /= np.linalg.norm(outward, axis=1)[:, None]
    view = centre(sensor(32)) - p
    view /= np.linalg.norm(view, axis=1)[:, None]
    crop = uv(32, p)
    xx, yy = np.clip(crop.astype(int), 0, [959, 539]).T
    mask = window([key])
    valid = cv2.dilate(mask, np.ones((11, 11), np.uint8))[yy, xx]
    src = np.einsum("ij,ij->i", view, outward)
    alpha = ramp(src, 0.114, 0.51) * ramp(confidence, 0.012, 0.724) * valid
    packed = base64.b64encode(
        zlib.compress(np.rint(alpha * 255).astype("u1").tobytes(), 9)
    ).decode()
    obj = {
        "name": key,
        "c": center.round(4).tolist(),
        "cols": cols,
        "rows": rows,
        "moss": moss,
        "xyz": xyzstr,
        "support": packed,
    }
    return obj, [
        used,
        len(p),
        int((confidence > 0.26).sum()),
        int((alpha > 0.15).sum()),
    ]


def run():
    from forebay import blocks

    cloud = masks()
    data = []
    sizes = []
    for i, cfg in enumerate(SETUP["caps"]):
        cap, stats = boulder(i, cfg, cloud)
        data.append(cap)
        sizes.append(stats)
    camera = sensor(32)
    obj = {
        "credit": "Kirkjufellsfoss rock shelf, approximate local alignment. CC BY-SA 4.0. Sources and reconstruction in THIRD-PARTY.txt.",
        "projection": camera.round(10).tolist(),
        "origin": [X, Y],
        "size": [W, H],
        "stones": data + blocks(),
    }
    f = ROOT / "web/iceland/chute-caps.json"
    f.write_text(json.dumps(obj, separators=(",", ":")) + "\n")
    print("Mask support", {k: len(p) for k, p in cloud.items()})
    print(
        "Nonunique support / vertices / influenced / photo",
        np.sum(sizes, axis=0),
        f.stat().st_size,
    )
    (DIR / "cap-stats.json").write_text(json.dumps(sizes))


if __name__ == "__main__":
    run()
