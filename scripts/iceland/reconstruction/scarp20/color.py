"""Bake observed dry surface colours onto the stereo relief.

Use native magnification where the bank is visible and the lichen and
pasture in the 2021 aerial for upward faces. Reject white spray, street
fixtures beyond the lip and occluded fragments. No frame-time projection.
"""

from functools import lru_cache

import cv2
import numpy as np
from depth import triangle_depth, visibility
from peat_material import blend, blur, lum, normalize, normals, ortho, resize, to8
from peat_registration import calibrated
from PIL import Image
from scipy.ndimage import distance_transform_edt
from tooth_views import IMAGES, lens, size

from scarp import BASE, DEST, TMP, read_scene, smooth, surveys

cv2.setNumThreads(1)
SCALE = 3


def photos():
    g, _ = read_scene()
    banks = surveys()[:1]
    for b in banks:
        b.load()
        g[b.tag] = b.faces
        b.shape = (b.ny * SCALE, b.nx * SCALE)
        b.surface = resize(b.mesh, b.shape)
        b.normals = normalize(resize(normals(b.mesh), b.shape))
    for k, P in calibrated().items():
        if k not in (99, 32, 76):
            continue
        w, h = size(k)
        d = None
        for key in ("T", "E", "D", "bank"):
            d = triangle_depth(g[key], P, w, h, d)
        photo = cv2.imread(IMAGES[k][0])
        for b in banks:
            m = b.mesh
            v, x, y = visibility(b.surface, b.normals, P.astype("f"), d, 0.106)
            proj = m @ P[:, :3].T + P[:, 3]
            uv = proj[:, :, :2] / proj[:, :, 2, None]
            dx = lens(k, uv.reshape(-1, 2)).reshape(uv.shape) - uv
            p = np.dstack([x, y]) + resize(dx.astype("f"), b.shape) - 0.5
            raw = cv2.remap(photo, p, None, cv2.INTER_CUBIC)
            rgb = raw[:, :, ::-1].astype("f")
            np.save(TMP / f"{b.tag}{k}.npy", to8(np.dstack([rgb, v * 255.0])))
            print(k, b.tag, "front", round((v > 0.29).mean(), 3))
    top = ortho(0.016, 2, 25, 34, 6)
    for b in banks:
        e, n, h = b.surface.transpose(2, 0, 1)
        de = 1.18 + 0.145 * smooth(16, 11, n) - 0.13 * smooth(16, 19, n)
        dn = -0.22 + 0.11 * smooth(15, 12, n) - 0.18 * smooth(16, 20, n)
        xy = np.dstack([(e + de - 2) / 0.016, (25 - n - dn) / 0.016]).astype("f") - 0.5
        a = cv2.remap(top, xy, None, cv2.INTER_CUBIC)
        np.save(TMP / (b.tag + "top.npy"), a)


def read(tag, k):
    p = np.load(TMP / f"{tag}{k}.npy").astype("f")
    return p[:, :, :3], p[:, :, 3] / 255.0


def clean(a, v):
    y = lum(a)
    valid = (y > 8) & (y < 234) & (a[:, :, 2] < a[:, :, 0] * 1.27) & (np.min(a, 2) < 198)
    return v * valid


def pad(img, mask):
    i, j = distance_transform_edt(~mask, return_distances=False, return_indices=True)
    return img[i, j]


@lru_cache(1)
def turf():
    return cv2.imread(str(BASE / "web/iceland/bank.webp"))[:, :, ::-1]


def land(g):
    a = turf()
    x, y, _z = g.transpose(2, 0, 1)
    uv = np.dstack([(112.0 + x) * a.shape[1] / 256.0, (112.0 - y) * a.shape[0] / 256.0]).astype("f")
    return cv2.remap(a, uv - 0.5, None, cv2.INTER_CUBIC).astype("f")


def interior(b):
    top = ortho(0.016, 17.8, 10.4, 27.2, -5.6)
    shape = (SCALE * b.ny, SCALE * b.nx)
    mesh = resize(b.mesh, shape)
    e, n, _z = mesh.transpose(2, 0, 1)
    uv = np.dstack([(e - 17.8) / 0.016, (10.4 - n) / 0.016]).astype("f")
    dry = cv2.remap(top[:, :, :3], uv - 0.5, None, cv2.INTER_CUBIC).astype("f")
    base = land(mesh)
    gravel = smooth(0.27, 1.97, n)
    path = smooth(5.0, 27.0, dry[:, :, 0] - dry[:, :, 1]) * smooth(143.0, 105.0, lum(dry))
    dry = blend(dry, dry * np.array([0.94, 0.975, 0.978], "f"), gravel)
    dry = blend(dry, dry * np.array([0.83, 0.8, 0.772], "f"), path * 0.74)
    v = lum(dry)
    dry *= np.clip(1.0 + 0.32 * (v - blur(v, 2.3)) / (v + 15.0), 0.71, 1.3)[:, :, None]
    confidence = smooth(0.31, 0.96, resize(b.zone, shape))
    # The adjacent low grass receives a veiled light and has lower
    # reflectance than the exposed rocky lip. Match the chroma at the
    # junction while retaining the photographed reddish soil.
    track = smooth(0.7, -1.18, n)
    green = smooth(22.0, 5.0, dry[:, :, 0] - dry[:, :, 1])
    tone = 1.0 - track * (0.176 + 0.147 * green) - (1.0 - track) * 0.034
    hue = np.array([1.041, 0.995, 0.971], "f")
    col = blend(base, dry, confidence * (0.82 - 0.23 * green * track))
    return to8(col * tone[:, :, None] * (1.0 + (hue - 1.0) * track[:, :, None]))


def reflectance(b):
    if b.tag == "interior":
        return interior(b)
    tag = b.tag
    c, v = read(tag, 99)
    q, r = read(tag, 32)
    s, t = read(tag, 76)
    aerial, av = read(tag, "top")
    v = clean(c, v)
    r = clean(q, r)
    t = clean(s, t)
    av = clean(aerial, av)
    g = resize(b.mesh, v.shape)
    ns = normalize(resize(normals(b.mesh), v.shape))
    e, n, h = g.transpose(2, 0, 1)
    # De-emphasise low-angle texture and keep localized exposure changes.
    edge = resize(b.zone, v.shape)
    z = smooth(0.21, 0.91, ns[:, :, 2])
    ac = av * (0.11 + 0.58 * z)
    confidence = smooth(0.018, 0.58, v)
    fallback = land(g)
    support = blur(smooth(0.05, 0.42, r), 2.2) * 0.68 + smooth(0.03, 0.45, t) * 0.32
    # Neutralize direct sunlight in the late-June reference. Keep crisp
    # cracks, without painting a hard cast shadow back onto each facet.
    y = lum(c)
    diffuse = blur(y, 16.0)
    key = np.clip(((105.0 + 26) / (diffuse + 26.0)) ** 0.35, 0.74, 1.37)
    c = c * (key * (1.04 + 0.08 * (1.0 - z)))[:, :, None]
    c *= np.array([0.986, 1.015, 1.032], "f")
    q *= np.array([0.981, 0.944, 0.943], "f")
    s *= np.array([1.08, 1.06, 1.05], "f")
    other = blend(s, q, smooth(0.04, 0.41, r))
    other = blend(blend(fallback, aerial, av), other, support)
    col = blend(other, c, confidence)
    top = blur(ac * smooth(0.72, 0.98, ns[:, :, 2]), 1.6) * 0.56
    col = blend(col, aerial, top)
    col = blend(fallback, col, blur(smooth(0.04, 0.44, v + 0.42 * support + av), 2.4))
    # High frequencies from neighbouring stations only where disagreement
    # is under half a stop. Coarse cracks stay aligned to the measured mass.
    detail = np.zeros_like(y)
    for alt, vis in [(q, r), (s, t), (aerial, av * z)]:
        ay = lum(alt)
        high = (ay - blur(ay, 3.2)) / (blur(ay, 3.2) + 30.0)
        close = smooth(65.0, 14.0, abs(blur(ay, 2.6) - blur(lum(col), 2.6)))
        detail += smooth(0.06, 0.74, vis) * np.clip(high, -0.43, 0.48) * close
    aux = lum(col)
    inner = (aux - blur(aux, 2.24)) / (aux + 37.0)
    col *= np.clip(1.0 + 0.23 * detail + 0.184 * inner, 0.69, 1.36)[:, :, None]
    soil = smooth(11.55, 12.24, h) * smooth(15.45, 14.4, h) * smooth(0.53, 0.13, ns[:, :, 2])
    col *= np.array([0.977, 0.973, 0.966], "f") * (1.0 - 0.08 * soil)[:, :, None]
    col *= np.array([1.0, 1.0, 1.0], "f") - np.array([0.02, 0.082, 0.136], "f") * soil[:, :, None]
    # Blend the overlap in the same physical coordinates as the older
    # stereo peat chart. On the dry sides grade into the orthographic map.
    sides = blur(smooth(0.42, 0.955, edge), 3.1)
    grass = blur(smooth(0.33, 0.87, ns[:, :, 2]), 5.8)
    ground = blend(fallback, aerial, av * 0.16)
    turf0 = cv2.imread(str(BASE / "web/iceland/peat.webp"))[:, :, ::-1]
    uv = np.dstack(
        [((e - 5.25) / 0.068 + 0.5) * 4, ((n + 1.9 * (h - 11) - 6.4) / 0.088 + 0.5) * 4]
    ).astype("f")
    peat = cv2.remap(turf0, uv - 0.5, None, cv2.INTER_CUBIC).astype("f")
    ground = blend(
        ground,
        peat,
        smooth(22.72, 20.44, n)
        * smooth(25.21, 22.85, e)
        * smooth(8.25, 10.44, n)
        * smooth(1508.0, 1414.0, uv[:, :, 1]),
    )
    w = blur(smooth(0.018, 0.132, v + 0.41 * support), 4.9)
    crown = smooth(18.6, 19.49, h) * smooth(20.21, 22.04, n) * grass
    sides *= 1.0 - 0.77 * crown * (1.0 - w)
    col = blend(col, ground, smooth(151.0, 205.0, lum(col)) * grass * 0.38)
    east = blur(smooth(26.41, 30.92, e) * 0.87, 2.3)
    mix = 1.0 - (1.0 - east) * (1.0 - (1.0 - sides) * 0.975)
    col = blend(col, ground, mix)
    active = resize(b.active.astype("f"), v.shape) > 0.15
    col = pad(col, active)
    return to8(np.clip(col, 10, 232))


def atlas(banks, tail, blocks):
    from plants import contact

    w = max(b.nx for b in banks) * SCALE
    h = sum(b.ny for b in banks) * SCALE + 16 * (len(banks) - 1)
    w = max(w, tail.shape[1])
    start = h + 16
    h = start + tail.shape[0]
    image = np.zeros((h, w, 3), "uint8")
    image[start:, : tail.shape[1]] = tail
    image[start:, tail.shape[1] :] = tail[:, -1:]
    image[start - 8 : start] = image[start]

    j = 0
    for b in banks:
        b.color = reflectance(b)
        contact(b, blocks)
        rgb = b.color
        ny, nx = rgb.shape[:2]
        image[j : j + ny, :nx] = rgb
        image[j : j + ny, nx:] = rgb[:, -1:]
        if j:
            image[j - 8 : j] = image[j]
        if j + ny < h:
            image[j + ny : j + ny + 8] = image[j + ny - 1]
        b.sheet = [j, nx, ny]
        j += ny + 16
    Image.fromarray(image).save(DEST / "scarp.webp", "WEBP", quality=94, method=6)
    return {"width": w, "height": h, "scree": start}


if __name__ == "__main__":
    photos()
