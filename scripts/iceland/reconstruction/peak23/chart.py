"""A front-facing metric chart of the upper ledges, south and southwest."""

import json
from functools import lru_cache
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np
from depth import centre, depth
from east22.source import original
from geo import Ground
from scipy.ndimage import distance_transform_edt

cv2.setNumThreads(2)
HERE = Path(__file__).resolve().parent
poses = json.loads((HERE / "cameras.json").read_bytes())
manifest = json.loads((HERE / "manifest.json").read_bytes())


def terrain_layers():
    from geo import ROOT

    web = ROOT / "web/iceland"
    assert (
        sha256((web / "relief.json").read_bytes()).hexdigest()
        == manifest["relief_sha256"]
    )
    current = {v["kind"]: v for v in json.loads((web / "detail.json").read_bytes())}
    layers = []
    for layer in manifest["ground"]:
        v = current[layer["kind"]]
        digest = sha256(
            json.dumps(v, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest()
        assert digest == layer["data_sha256"], layer["kind"]
        layers.append(v)
    return layers


def basis():
    terrain = Ground()
    terrain.details(terrain_layers())
    return terrain


controls = ["south82", "south99", "south81"]
G = basis()
origin = (68.0, 20.0)
size = (300.0, 360.0)
pitch = 0.3125
slope = 0.36


def ease(z):
    t = np.clip(z, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def smooth(a, b, z):
    return ease((z - a) / (b - a))


def full(k):
    p = poses[k]
    x, y, w, h = p["crop"]
    return np.array([[w / 1600.0, 0, x], [0, h / 900.0, y], [0, 0, 1.0]]) @ np.array(
        p["P"]
    )


def normals(e, n, span=1.15):
    de = (G.height(e + span, n) - G.height(e - span, n)) / (2 * span)
    dn = (G.height(e, n + span) - G.height(e, n - span)) / (2 * span)
    v = np.stack([-de, -dn, np.ones_like(de)], axis=-1)
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def chart():
    U = np.arange(origin[0] + pitch / 2, origin[0] + size[0], pitch)
    V = np.arange(origin[1] + size[1] - pitch / 2, origin[1], -pitch)
    ray = np.arange(1110.0, 1641.0, 0.2)
    n = np.broadcast_to(ray[:, None], (len(ray), len(U)))
    h = G.height(U[None] + slope * (n - 1390.0), n)
    s = 0.56 * (n - 1160.0) + 0.83 * (h - 300.0)
    front = np.maximum.accumulate(s, axis=0)
    pos = np.empty((len(V), len(U), 3), "f")
    for i in range(len(U)):
        pos[:, i, 1] = np.interp(V, front[:, i], ray)
    n = pos[:, :, 1]
    e = pos[:, :, 0] = U[None] + slope * (n - 1390.0)
    z = pos[:, :, 2] = (V[:, None] - 0.56 * (n - 1160.0)) / 0.83 + 300.0
    norm = normals(e, n)
    normal = np.array([-0.36, -1.0, 0.56 / 0.83])
    normal /= np.linalg.norm(normal)
    dot = norm @ normal
    check = np.abs(G.height(e, n) - z)
    edge = cv2.GaussianBlur(n, (0, 0), 2.2)
    valid = (check < 0.5) & (dot > 0.111) & (abs(edge - n) < 2.4)
    valid &= (
        (e >= 110) & (e <= 346) & (n >= 1144) & (n <= 1558) & (z > 301) & (z <= 463)
    )
    return pos, norm, valid


@lru_cache
def terrain():
    return G.points(35, 470, 1017, 1770, 0.5)[::-1].copy().astype("f")


def sample(k, xyz, norm, valid):
    P = full(k)
    src = np.ascontiguousarray(original(k)[:, :, ::-1])
    # The depth check uses a tighter crop than the image. The support of
    # the source remains at native resolution for the colour measurement.
    use = xyz[valid]
    uvw = use @ P[:, :3].T + P[:, 3]
    uv = uvw[:, :2] / uvw[:, 2:]
    lo = np.maximum([0, 0], np.floor(uv.min(0) - 52.0)).astype(int)
    hi = np.minimum(src.shape[1::-1], np.ceil(uv.max(0) + 52.0)).astype(int)
    M = P.copy()
    M[:2] -= lo[:, None] * P[2]
    d = depth(terrain(), M, *(hi - lo))
    xyz = xyz.astype("f")
    uvw = xyz @ M[:, :3].astype("f").T + M[:, 3].astype("f")
    uv = uvw[:, :, :2] / uvw[:, :, 2:] - 0.5
    z = cv2.remap(d, uv, None, cv2.INTER_LINEAR)
    observer = centre(P).astype("f") - xyz
    observer /= np.linalg.norm(observer, axis=-1, keepdims=True)
    front = np.sum(observer * norm, axis=-1)
    keep = valid & (np.abs(uvw[:, :, 2] - z) < 1.8) & (front > 0.11)
    rgb = cv2.remap(src, uv + lo.astype("f"), None, cv2.INTER_CUBIC).astype("f")
    del src
    b, g, r = rgb.transpose(2, 0, 1)
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    keep &= (y > 4) & (y < 229)
    mask = keep & (xyz[:, :, 2] > 335) & (xyz[:, :, 2] < 448)
    # An imperfect silhouette can place sky or mist in the rock chart.
    # Reject camera samples several metres inside the occluding edge.
    focal = np.linalg.norm(P[0, :3] - (P[0, :3] @ P[2, :3]) * P[2, :3])
    screen = cv2.distanceTransform((d < 8000).astype("u1"), cv2.DIST_L2, 5)
    pixels = cv2.remap(screen, uv, None, cv2.INTER_LINEAR)
    margin = pixels * uvw[:, :, 2] / focal
    w = smooth(0.17, 1.21, distance_transform_edt(keep) * pitch) * smooth(
        0.093, 0.463, front
    )
    w *= smooth(1.86, 4.96, margin)
    # The sensor has no absolute colour calibration. Normalise the yellow
    # excess over neutral rock separately for each photograph.
    tone = (0.61 * g + 0.39 * r - b) / (y + 21.0)
    pigment = np.percentile(tone[mask], [13, 87])
    grade = smooth(pigment[0], pigment[1], tone)
    log = np.log(y + 21.0)
    print(
        k,
        "samples",
        int(mask.sum()),
        "Y",
        np.percentile(y[mask], [10, 50, 90]).round(1),
        "GB",
        pigment.round(3),
        "B",
        np.percentile(b[mask], [10, 50, 90]).round(1),
    )
    return np.stack([log, grade, w, y], axis=2).astype("f")


def components(q, k):
    Y, grade, w, lum = q.transpose(2, 0, 1)

    def blur(field, s):
        return cv2.GaussianBlur(field, (0, 0), s / pitch)

    def low(field, s):
        return blur(field * w, s) / np.maximum(0.004, blur(w, s))

    fine = low(Y, 0.24) - low(Y, 1.24)
    band = low(Y, 1.18) - low(Y, 5.83)
    # Normalise luminance variations separately. Exclude the skyline, where
    # a small camera error produces far larger differences than real joints.
    ok = (w > 0.41) & (lum < 180)
    avg = np.percentile(np.abs(fine[ok]), 86)
    mass = np.percentile(np.abs(band[ok]), 86)
    print(k, "residual", round(avg, 3), round(mass, 3))
    fine = np.tanh(fine / np.clip(avg * 1.41, 0.117, 0.43))
    band = np.tanh(band / np.clip(mass * 1.37, 0.134, 0.48))
    amount = low(grade, 0.49) * 2 - 1
    return np.stack([amount, band, fine, w], axis=2).astype("f")


def bake():
    xyz, norm, valid = chart()
    measurements = [components(sample(k, xyz, norm, valid), k) for k in controls]
    arr = np.stack(measurements, axis=0)
    e, n, h = xyz.transpose(2, 0, 1)
    # Lower oblique observers vote less when the southwestern wall closes
    # toward the silhouette. A disagreement reduces the final residual.
    a = arr[:, :, :, :3]
    w = arr[:, :, :, 3] * np.asarray([1.09, 1.0, 0.55], "f")[:, None, None]
    support = w.sum(axis=0)
    base = (w[:, :, :, None] * a).sum(axis=0) / np.maximum(0.001, support[:, :, None])
    robust = w[:, :, :, None] / np.sqrt(1.0 + ((a - base) / 0.64) ** 2)
    avg = (a * robust).sum(axis=0) / np.maximum(0.001, robust.sum(axis=0))
    dev = (np.abs(a - avg) * w[:, :, :, None]).sum(axis=0) / np.maximum(
        0.001, support[:, :, None]
    )
    quality = smooth(0.02, 0.71, support) * (0.71 + 0.29 * smooth(0.56, 1.86, support))
    quality *= (
        smooth(311.0, 333.0, h)
        * smooth(1582.0, 1481.0, n)
        * smooth(340.0, 302.0, e)
        * smooth(112.0, 156.0, e)
    )
    quality *= valid
    # Suppress silhouettes and unreliable single-view hue on the summit.
    quality *= 1.0 - smooth(437.0, 461.0, h) * 0.38 * (
        1.0 - smooth(0.66, 1.63, support)
    )
    bound = 0.5 + 0.468 * avg * quality[:, :, None] * (
        1.0 - 0.47 * smooth(0.19, 0.55, dev)
    )
    position = np.where(quality > 0.015, (n - 1136.0) / 448.0, 0.0)
    rgba = np.concatenate([bound, position[:, :, None]], axis=-1)
    rgba = np.uint8(np.clip(np.rint(255.0 * rgba), 0.0, 255.0))
    rgba[position == 0, :3] = 128
    return rgba
