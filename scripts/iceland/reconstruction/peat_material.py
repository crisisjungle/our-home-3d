"""Bake the upper pool’s seasonal reflectance and its angular clasts.

#32 resolves the dry water margin. #76 and #99 contribute contrast
where they agree. #24 and #36 describe dry pasture, with spray masked
and a fallback to the measured shelf. The lower part of the atlas holds
UVs individually unwrapped around closed rock meshes. Unseen sides,
roots and fine debris are estimates. No video is used as a texture.

The two derived assets peat.webp and peat.json are CC BY-SA 4.0.
"""

import json
import os
from pathlib import Path

import cv2
import numpy as np
import rasterio as rio
from alcove_views import screen
from depth import backproject, centre, depth, triangle_depth, visibility
from elbow_color import TOWN
from nose_check import crop_camera
from PIL import Image
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree
from tooth_views import IMAGES, lens, size

from peat_match import WORK
from peat_mesh import H, W, packed, smooth, surface_wrt_n
from peat_registration import calibrated

WEB = Path(os.environ.get("PEAT_WEB", Path(__file__).resolve().parents[3] / "web/iceland"))
cv2.setNumThreads(1)
rng = np.random.default_rng(182854)


def im(k):
    return cv2.imread(str(IMAGES[k][0]))


def ortho(pitch=0.02, left=1, top=25, right=28, bottom=5):
    with rio.open("refs/newangles/cove-local.tif") as f:
        raw = f.read().transpose(1, 2, 0)
        x, y = np.meshgrid(
            np.arange(left + pitch * 0.5, right, pitch), np.arange(top - pitch * 0.5, bottom, -pitch)
        )
        uv = (
            np.stack([(x - f.bounds.left) / f.res[0], (f.bounds.top - y) / f.res[1]], -1).astype("f")
            - 0.5
        )
        return cv2.remap(raw, uv, None, cv2.INTER_LINEAR)


def origin(k, mode=1):
    if mode == 2:
        return crop_camera(m[k], [11.2, 13.75, 13.59], 7.33)
    if mode == 3:
        return crop_camera(m[k], [18.42, 13.48, 12.28], 8.02)
    if mode == 5:
        return crop_camera(m[k], [13.9, 18.48, 16.34], 9.46)


def normalize(v):
    return v / np.maximum(0.000001, np.linalg.norm(v, axis=-1, keepdims=True))


def normals(mesh):
    return normalize(np.cross(np.gradient(mesh, axis=1), np.gradient(mesh, axis=0)))


def resize(a, shape):
    return cv2.resize(a, (shape[1], shape[0]), interpolation=cv2.INTER_LINEAR)


def to8(a):
    return np.round(np.clip(a, 0, 255)).astype("uint8")


def mesh_channels(scale=4):
    a = np.load(WORK / "grid.npz")
    g = a["grid"].astype("f")
    alpha = a["alpha"].astype("f")
    shape = np.array(g.shape[:2]) * scale
    gg = resize(g, shape)
    ns = normalize(resize(normals(g), shape))
    return g, gg, ns, resize(alpha, shape)


def sample_camera(k, g, gg, ns):
    P = calibrated()[k]
    size0 = size(k)
    d = depth(g, P, *size0)
    d = triangle_depth(faces, P, *size0, d)
    v, x, y = visibility(gg, ns, P.astype("f"), d, 0.095)
    # Distortion is smooth over a few centimetres of this patch. Evaluate
    # the displacement field on the coarse chart before applying it.
    q = g @ P[:, :3].T + P[:, 3]
    uv = q[..., :2] / q[:, :, 2, None]
    dv = lens(k, uv.reshape(-1, 2)).reshape(uv.shape) - uv
    xy = np.dstack([x, y]) + resize(dv.astype("f"), x.shape) - 0.5
    pic = cv2.remap(im(k), xy.astype("f"), None, cv2.INTER_CUBIC)
    return pic[:, :, ::-1].astype("f"), v


def sample_aerial(gg):
    # Local E/N transport from unbroken rock to water level.
    e, n, _h = gg.transpose(2, 0, 1)
    pic = ortho(0.016, 2, 26, 30, 4)[:, :, :3]
    de = 1.18 + 0.145 * smooth(16, 11, n) - 0.13 * smooth(16, 19, n)
    dn = -0.22 + 0.11 * smooth(15, 12, n) - 0.18 * smooth(16, 20, n)
    xy = np.dstack([(e + de - 2) / 0.016, (26 - n - dn) / 0.016]).astype("f") - 0.5
    return cv2.remap(pic, xy, None, cv2.INTER_CUBIC).astype("f")


def samples(scale=4):
    g, gg, ns, _alpha = mesh_channels(scale)
    aerial = sample_aerial(gg)
    np.save(WORK / "aerial.npy", to8(aerial))
    for k in [32, 76, 99, 36, 24]:
        pic, v = sample_camera(k, g, gg, ns)
        print(k, round(float((v > 0.21).mean()), 3), flush=True)
        np.save(WORK / f"chart{k}.npy", to8(np.dstack([pic, 255 * v])))


def read(k):
    q = np.load(WORK / f"chart{k}.npy")
    return q[:, :, :3].astype("f"), q[:, :, 3].astype("f") / 255.0


def blur(a, sigma):
    return cv2.GaussianBlur(a, (0, 0), sigma)


def lum(c):
    return c[:, :, 0] * 0.32 + c[:, :, 1] * 0.56 + c[:, :, 2] * 0.12


def blend(c, d, f):
    return c + (d - c) * f[:, :, None]


def fix_empty(a, wet):
    possible = ~wet
    i, j = distance_transform_edt(~possible, return_distances=False, return_indices=True)
    return np.where(wet[..., None], a[i, j], a)


def compose():
    _g, gg, ns, alpha = mesh_channels()
    e, n, h = gg.transpose(2, 0, 1)
    topo = np.load(WORK / "aerial.npy").astype("f")
    base = read(32)
    c, v = base
    q, b = read(99)
    z, s = read(76)

    # Discard water, fields obscured by the flood-season jets, and sky.
    def mask(a):
        r, _g, b = a.transpose(2, 0, 1)
        return (
            ((b > r * 1.063) & (h < 11.51))
            | (lum(a) < 5.0)
            | (lum(a) > 239)
            | ((b > r * 0.98) & (n < 13.49) & (e < 8.43) & (h < 12.05))
        )

    xa = mask(topo)
    fallback = fix_empty(topo, xa)
    fallback = blend(
        fallback,
        190.0
        * np.array([0.44, 0.412, 0.35], dtype="f")
        * np.clip((lum(fallback) / 117.0) ** 0.82, 0.52, 1.46)[:, :, None],
        smooth(11.53, 10.99, h),
    )
    # Unlike the high water pair, #32 sees the cobble apron. Use only
    # its chart for recently exposed soil and neutralize fixed shading.
    m = mask(c)
    c0 = fix_empty(c, m)
    q0 = fix_empty(q, mask(q))
    z0 = fix_empty(z, mask(z))
    confidence = smooth(0.026, 0.44, v) * ~m
    confidence = blur(confidence.astype("f"), 1.6)
    # Add high frequencies from other dry faces when they support the
    # same patch. Preserve the location of scars that changed between years.
    gain = np.zeros_like(h)
    for alt, av in [(q0, b), (z0, s)]:
        high = (lum(alt) - blur(lum(alt), 3.4)) / (blur(lum(alt), 3.4) + 21.0)
        close = smooth(102.0, 43.0, abs(blur(lum(c0), 2.1) - blur(lum(alt), 2.1)))
        gain += np.clip(high, -0.54, 0.56) * close * smooth(0.23, 0.91, av)
    ground0 = blend(fallback, c0, 0.13 + 0.87 * confidence)
    # The central dry basalt is rendered as a real volume, so remove its
    # footprint and foreshortened image from the ground chart.
    _, offset, factor = origin(32, 2)
    xy = (screen(calibrated()[32], gg.reshape(-1, 3)) - offset) / factor * (934 / 1440)
    x, y = xy.reshape(gg.shape[:2] + (2,)).transpose(2, 0, 1)
    block = ((x - 884.0) / 56.0) ** 2 + ((y - 416.0) / 41.0) ** 2
    hole = smooth(1.83, 0.81, block)
    patch = np.roll(c0, -104, axis=1)
    ground0 = blend(ground0, patch, hole)
    # Retain detail at close range while rolling bright overcast turf into
    # the neighboring ortho’s lower exposure toward the grassy crest.
    y = lum(ground0)
    herb = smooth(0.0, 0.17, (ground0[:, :, 1] - ground0[:, :, 0]) / (y + 1))
    color = ground0 * np.array([0.943, 0.929, 0.959], "f")
    color = blend(color, color * np.array([1.04, 0.958, 1.12], "f"), herb)
    color *= np.clip(1.0 + 0.158 * gain + 0.186 * (y - blur(y, 2.41)) / (y + 25.0), 0.69, 1.37)[
        :, :, None
    ]
    wet = smooth(11.7, 10.91, h) * 0.31
    # A fixed plant clinging to the wall should not paint the entire
    # background. At the upper seam reduce the old fixed stone contrast.
    steep = smooth(0.31, 0.74, ns[:, :, 2])
    warm = smooth(20.6, 22.6, n) * steep
    color = blend(color, blend(fallback, color, 0.61 + 0.0 * warm), warm)
    color *= ((0.894 + 0.106 * smooth(0.03, 0.67, alpha)) * (1.0 - wet))[:, :, None]
    color = np.clip(color, 11.0, 233.0)
    return color


# Basalt, lichen and moss masses on the near edge, in the 934-pixel
# registration print for #32, west to east. The fourth coordinate is the
# approximate visible height. The last is the fraction of moss cover.
west = [
    (46, 368, 41, 39, 0.41),
    (101, 335, 45, 30, 0.73),
    (127, 348, 42, 34, 0.82),
    (141, 381, 38, 22, 0.59),
    (57, 430, 28, 44, 0.77),
    (119, 440, 51, 29, 0.86),
    (163, 451, 36, 25, 0.77),
    (91, 414, 29, 28, 0.92),
    (173, 415, 34, 26, 0.72),
    (185, 398, 21, 22, 0.59),
    (213, 412, 37, 24, 0.68),
    (223, 447, 27, 18, 0.84),
    (250, 436, 27, 16, 0.51),
    (259, 405, 33, 19, 0.64),
    (285, 423, 18, 21, 0.27),
    (296, 442, 23, 16, 0.66),
    (329, 442, 41, 18, 0.58),
    (309, 382, 13, 9, 0.06),
    (302, 409, 18, 22, 0.31),
    (333, 401, 17, 23, 0.11),
    (351, 391, 13, 10, 0.18),
    (368, 278, 14, 8, 0.11),
    (367, 410, 23, 19, 0.24),
    (382, 439, 22, 11, 0.22),
    (424, 447, 23, 14, 0.10),
    (445, 376, 55, 38, 0.03),
    (389, 350, 14, 14, 0.32),
    (466, 439, 21, 13, 0.1),
    (481, 459, 16, 9, 0.42),
    (503, 447, 22, 17, 0.38),
    (506, 386, 14, 12, 0.22),
    (530, 451, 16, 11, 0.19),
    (548, 410, 41, 29, 0.22),
    (551, 462, 15, 9, 0.47),
    (595, 433, 28, 15, 0.25),
    (615, 466, 19, 12, 0.16),
    (637, 391, 39, 13, 0.24),
    (652, 406, 24, 21, 0.39),
    (658, 454, 34, 28, 0.21),
    (658, 494, 47, 24, 0.1),
    (694, 432, 21, 13, 0.12),
    (706, 489, 31, 27, 0.14),
    (728, 474, 21, 14, 0.14),
    (791, 468, 34, 14, 0.15),
    (827, 491, 28, 14, 0.09),
]


def cloth(k=32, mode=2, width=934):
    _, s, r = origin(k, mode)
    scale = 1440 / width
    P = m[k].copy()
    P[:2] -= P[2] * s[:, None]
    P[:2] /= r * scale
    return P


east = [
    (312, 359, 19, 14, 0.15),
    (336, 344, 22, 16, 0.19),
    (381, 364, 24, 19, 0.22),
    (467, 241, 22, 16, 0.13),
    (483, 290, 31, 19, 0.18),
    (548, 320, 13, 9, 0.14),
    (580, 279, 22, 14, 0.28),
    (657, 359, 27, 17, 0.22),
    (715, 263, 23, 18, 0.47),
    (744, 339, 31, 22, 0.1),
    (787, 314, 37, 24, 0.11),
    (827, 298, 34, 24, 0.13),
    (841, 277, 17, 16, 0.12),
    (883, 322, 36, 19, 0.18),
]

F, G = 20, 8
tw, th = 126, 76
ncols = 10
sheet_w = ncols * tw
sheet_h = th * 8


def top(e, n):
    return map_coordinates(h_full, [(n - jr[0]) / 0.025, (e - ir[0]) / 0.025], order=1, mode="nearest")


def marks(mode, groups):
    P = cloth(32, mode)
    d = depth(mesh, P, 934, 526)
    xyz = backproject(P, d)
    result = []
    for i, (u, v, r, b, k) in enumerate(groups):
        p = xyz[v, u]
        e, n, h = p
        if not (5.58 < e < 24.7 and 8.13 < n < 21.62 and 10.61 < h < 19.71):
            continue
        focal = np.linalg.norm(P[0, :3] - u * P[2, :3])
        radius = np.clip(r * d[v, u] / focal, 0.085, 0.83)
        rise = np.clip(b * d[v, u] / focal, 0.077, 0.66)
        width = radius * rng.uniform(0.61, 0.96)
        pt = np.array([e, n, h])
        result.append((pt, radius, rise, width, k, mode, i))
    return result


def stone(center, r, rise, width, moss, mode, idx):
    e, n, h = center
    # The landmarks are face points. Offset the buried centre slightly
    # toward the slope. The visible face stays near the measured depth.
    angle = rng.uniform(-0.33, 0.34)
    if mode == 2 and idx == 25:
        angle = 0.13
    n += 0.162 * width
    if mode == 5:
        n -= 0.34 * width
    if mode == 2 and idx == 0:
        e = 5.93
    if mode == 2 and idx == 21:
        e = 9.71
        n = 13.78
        h = 13.23
    # A base on the mesh, including the rock below a torn lip.
    actual = float(top(np.array([e]), np.array([n]))[0])
    if mode != 5:
        h = min(h, actual + 0.20 * rise)
    else:
        h = 0.79 * h + 0.21 * actual - 0.21 * rise
    ca, sa = np.cos(angle), np.sin(angle)
    theta = np.arange(F) * (2 * np.pi / F) + rng.uniform(0, 0.31)
    theta += rng.uniform(-0.086, 0.086, F)
    u, v = np.cos(theta), np.sin(theta)
    t = rng.uniform(0.46, 0.88)
    x, y = np.sign(u) * abs(u) ** t, np.sign(v) * abs(v) ** t
    zbase = np.array([-1.15, -0.73, -0.37, -0.067, 0.35, 0.62, 0.84, 0.961])[:, None]
    radius = np.array([0.45, 0.76, 0.94, 1.0, 0.96, 0.83, 0.65, 0.37])[:, None]
    # Broken joint faces retain a coherent tilt across the entire block.
    joint = rng.uniform(-0.073, 0.064, F) + 0.043 * np.sin(4 * theta) + 0.035 * np.cos(3 * theta)
    chip = rng.uniform(-0.069, 0.061, (G, F)) - 0.095 * (rng.random((G, F)) < 0.046)
    tilt = rng.uniform(-0.37, 0.29)
    lean = rng.uniform(-0.21, 0.21)
    nx = radius * (1.0 + joint + chip)
    de = r * (x * nx + 0.18 * zbase * rng.uniform(-0.68, 0.68))
    dn = width * (y * nx + 0.17 * zbase * rng.uniform(-0.78, 0.78))
    east = e + ca * de - sa * dn
    north = n + sa * de + ca * dn
    z = h + rise * (zbase + (tilt * x + lean * y) * radius + rng.uniform(-0.074, 0.08, (G, F)))
    z[0] = np.maximum(z[0], h - 1.41 * rise)
    arr = np.stack([east, north, z], axis=2)
    # Collapse both rows to single poles for a closed mesh. Sampling
    # duplicates the UV seam but every geometric edge is paired.
    centre0 = np.array([e, n, min(np.min(z[0]) - 0.031, actual - 0.09)])
    centre1 = np.array([e, n, h + rise * (1.0 + rng.uniform(-0.079, 0.078))])
    cap0 = np.broadcast_to(centre0, (1, F, 3))
    cap1 = np.broadcast_to(centre1, (1, F, 3))
    arr = np.concatenate([cap0, arr, cap1], axis=0)
    arr = np.rint(arr / 0.002).astype("i2").astype("f") * 0.002
    return np.concatenate([arr, arr[:, :1]], axis=1)


def render_all():
    items = marks(2, west) + marks(3, east)
    # The upper stones have a very oblique footprint. Their centres come
    # directly from triangulation near the registered views of the ridge.
    items += [
        (np.array([e, n, h]), radius, rise, width, coat, 5, i)
        for i, (e, n, h, radius, rise, width, coat) in enumerate(
            [
                (8.64, 19.93, 19.02, 0.61, 0.28, 0.55, 0.32),
                (11.91, 21.08, 18.46, 0.38, 0.337, 0.43, 0.14),
                (13.16, 22.38, 19.19, 0.45, 0.216, 0.39, 0.21),
            ]
        )
    ]
    items += [
        (np.array([5.78, 12.82, 12.68]), 0.396, 0.44, 0.34, 0.69, 2, 60),
        (np.array([5.95, 13.33, 13.19]), 0.43, 0.31, 0.336, 0.74, 2, 61),
        (np.array([6.34, 13.62, 13.35]), 0.342, 0.26, 0.34, 0.62, 2, 62),
        (np.array([5.79, 11.53, 11.47]), 0.44, 0.41, 0.55, 0.87, 2, 63),
        (np.array([15.69, 9.06, 11.39]), 0.438, 0.422, 0.52, 0.12, 2, 64),
        (np.array([15.86, 8.83, 11.23]), 0.38, 0.47, 0.52, 0.25, 2, 65),
        (np.array([14.72, 9.89, 11.07]), 0.34, 0.36, 0.36, 0.14, 2, 66),
        (np.array([15.42, 9.53, 11.26]), 0.32, 0.39, 0.52, 0.24, 2, 67),
    ]
    rocks = np.array([stone(*item) for item in items])
    return rocks, np.array([item[4] for item in items], "f")


def xyz_sheet(stones):
    # Rasterise the actual rock triangles on an unwrapped, padded chart.
    v, u = np.meshgrid(
        np.clip((np.arange(th) - 3) / (th - 7), 0, 1) * (G + 1),
        np.clip((np.arange(tw) - 3) / (tw - 7), 0, 1) * F,
        indexing="ij",
    )
    i = np.minimum(u.astype(int), F - 1)
    j = np.minimum(v.astype(int), G)
    u = u - i
    v = v - j
    m = np.minimum(1.0 - u - v, 0.0)
    s = np.maximum(1.0 - u - v, 0.0)
    r = np.minimum(u, 1 - v)
    t = np.minimum(v, 1 - u)
    out = []
    for stone in stones:
        a = stone[j, i]
        b = stone[j, i + 1]
        c = stone[j + 1, i]
        d = stone[j + 1, i + 1]
        out.append(a * s[:, :, None] + b * r[:, :, None] + c * t[:, :, None] - d * m[:, :, None])
    return np.array(out, "f")


def macro(stones, moss):
    sh = xyz_sheet(stones)
    _e, _n, _h = sh.transpose(3, 0, 1, 2)
    normal = normalize(np.cross(np.gradient(sh, axis=2), np.gradient(sh, axis=1)))
    # Use neighbouring derivatives on the two poles.
    normal[:, :, :4] = normal[:, :, 4:5]
    normal[:, :, -4:] = normal[:, :, -5:-4]
    normal[:, :4] = normal[:, 4:5]
    normal[:, -4:] = normal[:, -5:-4]
    points = sh.reshape(-1, th * tw, 3)
    p = calibrated()[32]
    cam = normalize(centre(p) - sh)
    quality = np.sum(cam * normal, axis=3)
    uv = lens(32, screen(p, points.reshape(-1, 3))).reshape(points.shape[:2] + (2,)).astype("f")
    c = cv2.remap(im(32), uv - 0.5, None, cv2.INTER_CUBIC)[:, :, ::-1].astype("f").reshape(sh.shape)
    r, g, b = c.transpose(3, 0, 1, 2)
    coverage = (
        smooth(0.026, 0.46, quality)
        * smooth(-14.0, 9.0, r - b)
        * smooth(8.0, 33.0, g)
        * smooth(212.0, 163.0, b)
    )
    # A lichen cover at the top and wet basalt beneath. The unseen back
    # comes from the aerial mosaic combined with mineral reflectance.
    growth = np.clip(moss[:, None, None] * 1.38 + 0.38 * normal[:, :, :, 2] - 0.22, 0.0, 1.0)
    rock = (
        np.array([94, 86, 74]) * (1.0 - growth[..., None]) + np.array([121, 123, 53]) * growth[..., None]
    )
    step = sample_aerial(points).reshape(sh.shape)
    ratio = smooth(0.3, 0.83, normal[:, :, :, 2]) * smooth(
        -7.0, 22.0, step[:, :, :, 0] - step[:, :, :, 2]
    )
    host = rock + ratio[..., None] * (step - rock) * 0.42
    color = host + (c - host) * coverage[..., None] * 0.897
    return np.clip(color * 0.98, 14.0, 225.0)


def export_stones():
    rocks, moss = render_all()
    print("anchors", len(rocks), "extent", rocks.min((0, 1, 2)), rocks.max((0, 1, 2)))
    tex = macro(rocks, moss)
    out = np.zeros((sheet_h, sheet_w, 3), "uint8")
    assert len(rocks) <= 8 * ncols
    for i, tile in enumerate(tex):
        row, col = divmod(i, ncols)
        out[row * th : (row + 1) * th, col * tw : (col + 1) * tw] = to8(tile)
    pos = np.rint(rocks / 0.002).astype("<i2")
    # Delta coded around the perimeter of a ring.
    diff = np.diff(pos, axis=2, prepend=np.zeros(pos.shape[:2] + (1, 3), "<i2"))
    data = {
        "count": len(rocks),
        "cols": ncols,
        "width": tw,
        "height": th,
        "atlas": sheet_h,
        "rows": G + 2,
        "sides": F,
        "unit": 0.002,
        "points": packed(diff),
        "moss": packed(to8(moss * 255)),
    }
    (WORK / "rubble.json").write_text(json.dumps(data))
    np.save(WORK / "blocks.npy", rocks)
    np.save(WORK / "tiles.npy", out)
    print("bytes for rock positions", len(data["points"]))


def seasonal(color):
    _g, grid, _ns, _alpha = mesh_channels()
    e, n, h = grid.transpose(2, 0, 1)
    fall, s = read(36)
    cold, q = read(24)

    def reliability(pic, source):
        r, _g, b = pic.transpose(2, 0, 1)
        tone = lum(pic)
        stable = smooth(9.0, 31.0, tone) * smooth(207.0, 153.0, tone)
        skin = smooth(-8.0, 6.0, r - b)
        weight = smooth(0.03, 0.41, source) * stable * skin
        return blur(weight, 2.0)

    # Pale, backlit spray in the winter view is not a bank sample.
    visible = smooth(11.46, 12.29, h) * smooth(6.32, 8.62, e)
    primary = reliability(cold, q) * visible * smooth(20.7, 17.86, n)
    primary *= smooth(24.0, 19.4, e)
    primary *= 1.0 - smooth(15.38, 11.28, n) * smooth(14.0, 17.28, e)
    secondary = reliability(fall, s) * smooth(11.45, 11.92, h) * smooth(22.61, 21.18, n)
    secondary *= smooth(24.3, 21.0, e)
    topsoil = smooth(21.83, 22.91, n)
    dried = np.array([1.0, 0.793, 0.57], "f") * lum(color)[:, :, None]
    # Preserve the cloudless oblique camera’s profile of dry hillocks.
    # Suppress its broad exposure gradient and a little of its yellow cast.
    cold0 = blend(dried, cold, primary * 0.86)
    fall0 = blend(dried, fall, secondary * 0.92)
    winter = blend(cold0, fall0, 0.178 + np.zeros_like(primary))
    autumn = blend(fall0, cold0, 0.28 + np.zeros_like(primary))
    foreground = smooth(12.67, 11.7, h) * smooth(15.0, 13.21, n)
    wetStone = smooth(13.58, 11.87, h) * smooth(65.0, 22.0, color[:, :, 1] - color[:, :, 2])
    wetStone = np.maximum(wetStone, foreground * 0.52)
    neutral = blend(dried, color, 0.77 * wetStone)
    winter = blend(winter, neutral, np.maximum(topsoil, wetStone))
    autumn = blend(autumn, neutral, np.maximum(topsoil, wetStone))
    winter *= np.array([0.824, 0.759, 0.711], "f")
    autumn *= np.array([1.078, 1.138, 1.144], "f")
    # Keep current, survey-year undercuts: only tone and fine-scale mat
    # vary with the season, not ground elevations or order of visibility.
    min0 = np.maximum(14.0, 0.458 * lum(color))
    for target in [winter, autumn]:
        y = lum(target)
        target *= np.clip(y, min0, lum(color) * 1.24)[:, :, None] / np.maximum(1.0, y)[:, :, None]
    shape = (color.shape[1] // 2, color.shape[0] // 2)
    return np.hstack([cv2.resize(x, shape, interpolation=cv2.INTER_AREA) for x in (winter, autumn)])


def ambient(grid):
    rocks = np.load(WORK / "blocks.npy")
    blocks = rocks.reshape(-1, 3)
    cliff = faces[:, 0].copy()
    near = np.vstack([blocks, cliff])

    def proximity(q, p, r):
        d = cKDTree(q).query(p, distance_upper_bound=r * 3.25)[0]
        return np.exp(-((d / r) ** 1.27)).astype("f")

    d = proximity(near, grid, 0.117)
    rim = proximity(near, grid, 0.293)
    return np.clip(1.0 - 0.247 * d - 0.179 * rim, 0.51, 1.0)


def build():
    color = compose()
    g, _gg, _ns, _alpha = mesh_channels()
    ao = resize(ambient(g), color.shape[:2])
    color *= ao[:, :, None] ** 0.45
    fall = seasonal(color)
    color *= ao[:, :, None] ** 0.34
    color = to8(color)
    caption = np.vstack([color, to8(fall), np.load(WORK / "tiles.npy")])
    np.save(WORK / "main.npy", color)
    Image.fromarray(caption).save(WEB / "peat.webp", quality=88, method=5)
    print("size", caption.shape, (WEB / "peat.webp").stat().st_size)


def encapsulate(grid, active, stones):
    # Conservative top for each 25 cm flight cell. Insert the complete cell
    # footprint of every triangle, not just its three vertices.
    x0 = 5.0
    y0 = 6.0
    step = 0.25
    bounds = np.zeros((76, 90), "<u2")
    valid = active[:-1, :-1] & active[1:, :-1] & active[:-1, 1:] & active[1:, 1:]
    v = np.stack([grid[:-1, :-1], grid[1:, :-1], grid[:-1, 1:], grid[1:, 1:]], axis=2)[valid]

    def add(v, margin, span=0.0):
        low = np.floor((v[:, :, :2].min(1) - span - [x0, y0]) / step).astype(int)
        hi = np.floor((v[:, :, :2].max(1) + span - [x0, y0]) / step).astype(int)
        z = np.ceil(100.0 * (v[:, :, 2].max(1) + margin)).astype("<u2")
        assert (low >= 0).all() and np.all(hi < bounds.shape[::-1])
        for m in range((hi - low).max(0)[1] + 1):
            for l in range((hi - low).max(0)[0] + 1):
                i = low[:, 0] + l
                j = low[:, 1] + m
                ok = (i <= hi[:, 0]) & (j <= hi[:, 1])
                np.maximum.at(bounds, (j[ok], i[ok]), z[ok])

    add(v, 0.211, 0.228)
    add(stones, 0.126)
    # Maintain the existing free-jet allowance over the submerged apron.
    bounds[bounds > 0] = np.maximum(1128, bounds[bounds > 0])
    return {
        "e": x0,
        "n": y0,
        "pitch": step,
        "nx": bounds.shape[1],
        "ny": bounds.shape[0],
        "ceilings": packed(bounds),
    }


def plant(mesh, active, delta):
    e, n, h = mesh.transpose(2, 0, 1)
    rgba = cv2.resize(np.load(WORK / "main.npy").astype("f"), (W, H), interpolation=cv2.INTER_AREA)
    r, g, b = rgba.transpose(2, 0, 1)
    up = np.cross(np.gradient(mesh, axis=1), np.gradient(mesh, axis=0))
    up = up[:, :, 2] / np.maximum(0.00001, np.linalg.norm(up, axis=2))
    stem = (
        smooth(-5.0, 18.0, g - r)
        * smooth(14.0, 51.0, g - b)
        * smooth(55.0, 113.0, g)
        * smooth(-0.18, 0.28, up)
    )
    stem += 0.43 * smooth(34.0, 72.0, g - b) * smooth(-5.0, 9.0, g - r) * smooth(0.36, 0.83, up)
    stem *= smooth(11.04, 11.65, h)
    rock = smooth(11.12, 10.78, h) + smooth(55.0, 26.0, g - b) * smooth(14.0, -8.0, g - r)
    rock = np.maximum(
        rock,
        0.83
        * smooth(10.91, 11.32, h)
        * smooth(12.96, 12.11, h)
        * smooth(14.0, 15.43, e)
        * smooth(13.0, 11.71, n),
    )
    rock *= smooth(13.08, 11.48, h) * smooth(-0.22, 0.3, up)
    weights = np.clip(stem - 0.99 * rock, -1.0, 1.0)
    weights *= smooth(0.04, 0.29, delta) * active * smooth(10.78, 10.99, h)
    field = np.rint(weights * 15.0).astype("i1")
    print("positive", int((field > 0).sum()), "negative", int((field < 0).sum()), np.mean(abs(field)))
    return packed(field)


def write():
    a = np.load(WORK / "grid.npz")
    mesh, active, delta = a["grid"], a["active"], a["delta"]
    out = dict(
        credit="North bank of Kirkjufellsfoss. Geometry and seasonal surface CC BY-SA 4.0. Manuelarosi and Lee Vilenski (CC BY-SA 4.0), Thomas Heins and Náttúrufræðistofnun (CC BY 4.0), Joe deSousa, Jeremy Bishop and Koushik C (CC0). Measured and estimated parts, local ENU metres.",
        **json.loads((WORK / "profile.json").read_text()),
    )
    out["field"] = plant(mesh, active, delta)
    out["rubble"] = json.loads((WORK / "rubble.json").read_text())
    blocks = np.load(WORK / "blocks.npy")
    # Set the two exposed blocks farther into the graded shoulder. Keep
    # all original colours, texture coordinates and vegetation samples.
    crest = blocks[:, 0, 0, 1] > 20.33
    assert crest.sum() == 2
    blocks[crest, :, :, 2] -= 0.252
    positions = np.rint(blocks / 0.002).astype("<i2")
    origin = np.zeros_like(positions[:, :, :1])
    out["rubble"]["points"] = packed(np.diff(positions, axis=2, prepend=origin))
    a = np.load(WORK / "graded.npz")
    mesh, active = a["grid"], a["active"]
    cells = np.stack(
        [blocks[:, :-1, :-1], blocks[:, 1:, :-1], blocks[:, :-1, 1:], blocks[:, 1:, 1:]], axis=3
    )
    out["flight"] = encapsulate(mesh, active, stones=cells.reshape(-1, 4, 3))
    (WEB / "peat.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print((WEB / "peat.json").stat().st_size)


if __name__ == "__main__":
    WEB.mkdir(exist_ok=True, parents=True)
    m = calibrated()
    mesh = np.load(WORK / "grid.npz")["grid"]
    faces = np.fromfile(TOWN / "outer-faces.bin", "<f4").reshape(-1, 3, 3)
    ir = np.arange(5.25, 26.7, 0.025)
    jr = np.arange(7.0, 23.5, 0.025)
    h_full = surface_wrt_n(mesh[:, :, 2], ir, jr)
    samples()
    export_stones()
    build()
    write()
