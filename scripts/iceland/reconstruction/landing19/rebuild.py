"""Bake the indexed surfaces, collision envelope and single WebP colour atlas."""

import hashlib
import json

import cv2
import numpy as np
from banks19 import (
    approach,
    bell,
    bridge,
    grade,
    mix,
    noise,
    packed,
    paintLane,
    paper,
    pieces,
    rebuild,
    save,
    smooth,
    topsoil,
    wall,
)
from PIL import Image
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree
from stations19 import WEB, A, W, cams, cases, crop_camera, lens, native, photo, screen

bounds = [-16.75, -19.25, 0.25, 87, 121]


class Ceiling:
    def __init__(self):
        self.high = np.zeros((bounds[4], bounds[3]))

    def add(self, v, offset=0, extent=0):
        x, n, h = v.reshape(-1, 3).T
        extent = int(np.ceil(extent / 0.25))
        for a in range(-extent, extent + 1):
            for b in range(-extent, extent + 1):
                i = np.floor((x - bounds[0]) / 0.25).astype("i") + a
                j = np.floor((n - bounds[1]) / 0.25).astype("i") + b
                active = (i >= 0) & (j >= 0) & (i < bounds[3]) & (j < bounds[4])
                np.maximum.at(self.high, (j[active], i[active]), h[active] + offset)

    def pack(self):
        h = maximum_filter(self.high, 3)
        v = np.ceil(h * 100.0).astype("<u2")
        return {
            "e": bounds[0],
            "n": bounds[1],
            "pitch": bounds[2],
            "nx": bounds[3],
            "ny": bounds[4],
            "heights": packed(v),
        }


def pack(i, p, tag, g, rect):
    ny, nx, _ = p.shape
    v = np.rint(p.reshape(-1, 3) * 500).astype("<i2")
    v = np.diff(v, axis=0, prepend=np.zeros_like(v[:1]))
    g.add(p, 0.31)
    weight = tag[:, :, 5]
    dry = tag[:, :, 6]
    if i < 2:
        x, _n, _y = p.transpose(2, 0, 1)
        d = tag[:, :, 2]
        path = tag[:, :, 4]
        wet = smooth(0.48, -0.05, d)
        field = np.clip(dry * (1.0 - path) - wet * (1.0 - 0.4 * dry), -1, 1)
        field *= smooth(0.27, 0.8, weight)
        if i == 0:
            field = np.clip(field - 0.58 * bell(d - 0.39, 0.39), -1, 1)
        else:
            field = np.clip(
                field
                + 0.28 * bell(d - 0.41, 0.27)
                - 0.54 * bell(d - 0.88, 0.34) * bell(x + 3.1, 1.02),
                -1,
                1,
            )
        rocks = chips(i, p, tag, g)
    else:
        field = tag[:, :, 6]
        rocks = pieces(p, tag, g) if i == 4 else []
    tone = np.rint(field * 23).astype("i1")
    return {
        "nx": nx,
        "ny": ny,
        "box": rect,
        "vertices": packed(v),
        "cover": packed(tone),
        "rocks": rocks,
    }


def chips(i, p, tag, g):
    rng = np.random.default_rng(4013 + i)
    _u, t, d, _trust, path, w, _high = tag.transpose(2, 0, 1)
    good = (w > 0.88) & (p[:, :, 2] > 19.68)
    x, _n, _h = p.transpose(2, 0, 1)
    # Bright boulders on the orthophoto. The smaller fragments are estimated.
    anchors = [
        [
            (-8.63, 3.34, 0.179, 0.32),
            (-8.41, 3.07, 0.243, 0.367),
            (-8.12, 2.94, 0.172, 0.273),
            (-8.48, 3.61, 0.141, 0.381),
            (-7.86, 3.17, 0.213, 0.324),
            (-7.43, 3.04, 0.16, 0.288),
            (-8.25, 3.84, 0.224, 0.25),
            (-8.44, 4.79, 0.151, 0.53),
            (-8.09, 3.33, 0.226, 0.41),
            (-7.01, 3.45, 0.27, 0.43),
            (-6.59, 3.28, 0.307, 0.27),
            (-6.66, 3.71, 0.207, 0.41),
            (-6.08, 3.31, 0.384, 0.14),
            (-5.93, 3.71, 0.236, 0.44),
            (-5.18, 3.17, 0.361, 0.177),
            (-4.86, 3.28, 0.369, 0.385),
            (-4.39, 3.39, 0.39, 0.317),
            (-4.07, 3.61, 0.274, 0.29),
            (-6.79, 2.93, 0.212, 0.19),
            (-6.11, 2.92, 0.225, 0.25),
            (-5.55, 2.81, 0.184, 0.29),
            (-5.32, 2.89, 0.275, 0.17),
            (-4.93, 2.97, 0.251, 0.23),
            (-4.74, 3.06, 0.22, 0.26),
            (-4.54, 3.13, 0.153, 0.33),
            (-3.73, 3.9, 0.284, 0.29),
            (-3.63, 4.37, 0.17, 0.39),
        ],
        [
            (-5.76, -6.809, 0.144, 0.25),
            (-5.473, -6.825, 0.151, 0.245),
            (-5.217, -6.901, 0.146, 0.372),
            (-4.955, -6.723, 0.151, 0.283),
            (-5.321, -7.526, 0.164, 0.208),
            (-5.61, -7.216, 0.218, 0.302),
            (-6.042, -7.111, 0.171, 0.354),
            (-6.172, -7.329, 0.153, 0.253),
            (-6.192, -7.622, 0.159, 0.291),
            (-6.628, -6.65, 0.164, 0.233),
            (-6.356, -6.994, 0.144, 0.217),
            (-5.94, -6.27, 0.26, 0.28),
            (-5.79, -6.37, 0.198, 0.36),
            (-5.55, -6.29, 0.26, 0.36),
            (-5.29, -6.23, 0.211, 0.29),
            (-5.07, -6.55, 0.245, 0.18),
            (-4.91, -6.69, 0.191, 0.276),
            (-4.67, -6.77, 0.216, 0.26),
            (-4.32, -7.01, 0.197, 0.284),
            (-4.16, -7.15, 0.257, 0.297),
            (-3.98, -7.31, 0.195, 0.164),
            (-3.71, -7.57, 0.177, 0.299),
            (-5.79, -7.27, 0.165, 0.32),
            (-5.47, -7.12, 0.182, 0.37),
            (-5.11, -7.57, 0.224, 0.34),
            (-5.49, -7.97, 0.182, 0.41),
            (-4.94, -7.91, 0.178, 0.29),
            (-4.45, -7.89, 0.145, 0.24),
            (-3.96, -7.82, 0.211, 0.29),
            (-3.58, -8.25, 0.137, 0.23),
            (-3.33, -8.53, 0.24, 0.17),
            (-1.42, -9.43, 0.265, 0.41),
            (-1.12, -9.6, 0.189, 0.46),
            (-1.05, -9.95, 0.211, 0.35),
            (-0.79, -10.07, 0.142, 0.33),
            (-0.64, -10.53, 0.13, 0.38),
            (-0.33, -10.45, 0.124, 0.38),
            (0.063, -12.78, 0.16, 0.211),
            (0.204, -12.71, 0.073, 0.19),
        ],
    ][i]
    choices = cKDTree(p[:, :, :2].reshape(-1, 2))
    result = []

    def place(k, r, coat):
        xi, ni, yi = p.reshape(-1, 3)[k]
        if yi < 19.32 or w.flat[k] < 0.41:
            return
        if i == 1 and d.flat[k] > 3.6 and xi < -4.263:
            return
        _, _, along, gap, _floor = bridge(xi, ni)
        if (
            0.037 < along < 1.0 + r * 0.69
            and -0.239 - r * 1.56 < gap < 0.429 + r * 1.54
        ):
            return
        if r < 0.12 and (
            d.flat[k] < 0.18 or (t.flat[k] < 0.45 and i == 1 and xi < -4.91)
        ):
            return
        result.extend([int(k), round(1000 * r), round(coat * 100)])
        g.add(p.reshape(-1, 3)[k], r * 1.31 + 0.071, r * 1.79)

    for e, z, r, coat in anchors:
        _, k = choices.query([e, z])
        place(k, r, coat)
    strand = bell(d - 0.37, 0.31) * (0.65 + 0.35 * np.sin(x * 3.4))
    prob = (0.0023 + (0.137 if i == 0 else 0.063) * strand + 0.064 * path) * good
    for k in np.flatnonzero(rng.uniform(size=x.shape) < prob):
        r = 0.028 + 0.089 * rng.uniform() ** 2
        if path.flat[k] > 0.5:
            r *= 0.663
        place(k, r, 0.06 + 0.38 * rng.uniform())
    print("blocks", i, len(result) // 3)
    return result


def clearWings(g):
    # Conservative upper envelope of the two abutments. The obstacle in
    # footbridge.js already covers the deck and rail at the centre.
    c = 8.07 / np.hypot(8.07, 2.36)
    s = 2.36 / np.hypot(8.07, 2.36)

    def sample(a, b, h):
        g.add(np.stack([-10.38 + a * c - b * s, -1.935 + a * s + b * c, h], -1), 0.193)

    a, b = np.meshgrid(np.arange(-1.978, 2.021, 0.061), np.arange(-5.53, 5.736, 0.061))
    sample(a, b, np.where(abs(b) < 4.26, 24.149, 23.072))
    u, t = np.meshgrid(np.linspace(0.0, 1.0, 86), np.linspace(-0.31, 1.0, 8))
    for sx, sz, width, length, drop in [
        [1, -1, 2.08, 1.75, 2.59],
        [1, 1, 1.83, 1.09, 2.34],
        [-1, -1, 2.81, 2.39, 2.47],
        [-1, 1, 1.49, 1.54, 2.41],
    ]:
        sample(
            sx * (1.83 + u * width - t * 0.164),
            sz * (3.995 + u * length + t * 0.227),
            23.43 - drop * u,
        )


def write():
    out = paper()
    mesh = np.load(A / "mesh.npz")
    out["grade"] = grade(native(), mesh["native"])
    g = Ceiling()
    clearWings(g)
    data = []
    for i, r in enumerate([[4, 4, 1016, 584], [4, 604, 1528, 786]]):
        data.append(pack(i, mesh[f"p{i}"], mesh[f"t{i}"], g, r))
    # The elevations of the reverse slope are estimated from oblique
    # visibility bounds. Their exact thickness is not measurable.
    for i in [0, 1]:
        p, tag = topsoil(i)
        data.append(pack(i + 2, p, tag, g, [1036, 4 + 291 * i, 491, 282]))
    p, tag = approach()
    data.append(pack(4, p, tag, g, [1084, 1399, 448, 133]))
    out["slopes"] = data
    out["flight"] = g.pack()
    save(out)
    print("clock", (WEB / "landing.json").stat().st_size)


aligned = {
    int(k): np.array(v) for k, v in json.loads((A / "aligned.json").read_text()).items()
}


def mapchart(p, k):
    if k == 0:
        import rasterio

        with rasterio.open("refs/newangles/cove-local.tif") as r:
            src = r.read()[:3].transpose(1, 2, 0)
            sy, sx = p[:, :, 1], p[:, :, 0]
            return cv2.remap(
                src,
                ((sx + 17) / r.transform.a - 0.5).astype("f"),
                ((25 - sy) / r.transform.a - 0.5).astype("f"),
                cv2.INTER_LINEAR,
            )
    xy = screen(aligned[k], p.reshape(-1, 3))
    uv = lens(k, xy).reshape(*p.shape[:2], 2).astype("f")
    return cv2.remap(photo(k), uv - 0.5, None, cv2.INTER_CUBIC)[:, :, ::-1].copy()


def smoothchart(v, size):
    return cv2.resize(v, size, interpolation=cv2.INTER_LINEAR)


def blend(a, b, v):
    return mix(a, b, v[:, :, None])


def gradecolor(n, img):
    # Remove broad baked illumination but retain the fine structure.
    a = img.astype("f") / 255
    lum = 0.31 * a[:, :, 0] + 0.59 * a[:, :, 1] + 0.10 * a[:, :, 2]
    blur = cv2.GaussianBlur(lum, (0, 0), 5)
    (a[:, :, 2] > 0.51) & (a[:, :, 2] > a[:, :, 0] + 0.036)
    if n == 145:
        out = np.array([0.93, 1.0, 0.59]) * (0.45 + 1.04 * (a - 0.5))
    elif n in [36, 135]:
        leaf = np.clip((a[:, :, 0] - a[:, :, 2]) / 0.3, 0, 1)
        out = a * np.array([0.88, 0.9, 1.04]) + leaf[:, :, None] * np.array(
            [-0.054, 0.122, 0.032]
        )
    else:
        gains = {
            0: [0.92, 1.03, 0.98],
            32: [0.78, 0.795, 0.72],
            76: [0.96, 1.0, 1.09],
            99: [1.1, 1.04, 1.08],
            106: [1.08, 1.095, 1.05],
            84: [1.0, 1.0, 1.13],
        }
        out = a * np.array(gains[n])
    out = out + 0.47 * (lum - blur)[:, :, None]
    return np.clip(out, 0.061, 0.87)


def surfacecolor(p, t, sign, shape):
    v = smoothchart(p, shape)
    tag = smoothchart(t, shape)
    _u, _r, d, trust, path, _mask, _high = tag.transpose(2, 0, 1)
    x, n, z = v.transpose(2, 0, 1)
    a = gradecolor(0, mapchart(v, 0))
    if sign > 0:
        dry = gradecolor(32, mapchart(v, 32))
        fall = gradecolor(36, mapchart(v, 36))
        third = gradecolor(99, mapchart(v, 99))
        # Stay above the lip, below the path, and east of its wall.
        area = smooth(0.54, 1.17, d) * smooth(3.17, 2.23, d)
        area *= smooth(-9.05, -8.23, x) * smooth(-3.14, -3.94, x)
        valid = smooth(0.0, 0.118, dry[:, :, 1] - dry[:, :, 2])
        a = blend(a, dry, area * valid * (0.19 + 0.48 * trust))
        d1 = smooth(0.0, 0.15, third[:, :, 1] - third[:, :, 2])
        a = blend(a, third, area * d1 * (0.38 + 0.29 * trust))
        a = blend(a, fall, area * d1 * 0.134)
    else:
        dry = gradecolor(106, mapchart(v, 106))
        fall = gradecolor(135, mapchart(v, 135))
        detail = gradecolor(145, mapchart(v, 145))
        area = (
            smooth(0.22, 0.74, d)
            * smooth(3.66, 2.47, d)
            * smooth(-6.25, -5.45, x)
            * smooth(-1.13, -2.03, x)
        )
        valid = smooth(0.0, 0.081, dry[:, :, 1] - dry[:, :, 2])
        a = blend(a, dry, area * valid * (0.31 + 0.52 * trust))
        a = blend(a, fall, area * valid * 0.17)
        side = (
            smooth(-2.47, -1.78, x)
            * smooth(0.63, 0.02, x)
            * smooth(1.17, 2.36, d)
            * smooth(4.07, 3.77, d)
        )
        a = blend(a, detail, 0.28 * side)
    exposure = smooth(-0.08, 0.47, d)
    a = blend(np.full_like(a, [0.261, 0.224, 0.166]), a, exposure)
    mineral = np.clip((a[:, :, 0] - a[:, :, 1] + 0.057) * 5, 0, 1)
    a = blend(a, a * np.array([0.91, 0.965, 0.941]), mineral)
    if sign > 0:
        east = smooth(-4.24, -3.31, x) * smooth(3.37, 4.13, n)
        edge = strand(v, 145, (517, 52, 132, 107), 0.38, 194)
        rng = np.random.default_rng(225)
        lum = (
            0.384
            + 0.079 * noise(x, 14.0, rng)
            + 0.054 * noise(x, 3.86, rng)
            + 0.022 * noise(x, 0.91, rng)
        )
        tea = (lum + 0.79 * edge)[:, :, None] * np.array([0.991, 1.057, 0.566])
        cold = smooth(21.33, 20.02, z + 0.123 * noise(x, 8.6, rng))
        tea = blend(
            tea,
            (lum * 0.69 + 0.64 * edge)[:, :, None] * np.array([1.181, 1.138, 0.938]),
            cold,
        )
        a = blend(a, tea, 0.921 * east)
    if sign < 0:
        # The turn in the shore falls on the same orthophoto patch as the
        # projecting moss rib. Use the local offset of its eleven marks
        # only here. Don't transfer the adjacent pool into the soil.
        toe = smooth(-3.47, -2.48, x) * smooth(1.28, 0.14, x)
        toe *= smooth(-12.09, -10.98, n) * smooth(-7.94, -8.57, n)
        drift = np.array([1.83425, 0.29717, 0.0])
        patch = mapchart(v + drift, 0).astype("f") / 255.0
        dry = smooth(0.027, 0.135, patch[:, :, 1] - patch[:, :, 2])
        dry *= smooth(0.081, -0.023, patch[:, :, 0] - patch[:, :, 1])
        mats = smooth(-0.21, 0.12, d)
        edge = strand(v, 145, (517, 52, 132, 107), 0.32, 283)
        stalk = np.array([0.413, 0.437, 0.209]) + edge[:, :, None] * 0.82
        blades = blend(stalk, patch * [0.963, 1.064, 0.82], 0.95 * dry)
        soil = np.array([0.314, 0.253, 0.205]) + edge[:, :, None] * 0.724
        a = blend(a, blend(soil, blades, mats), 0.95 * toe)
    # Aerial pixels adjacent to the deck are often concrete, angled
    # ramps or rails. Restrict their transfer to the dry grass itself.
    wallSide = smooth(-4.33, -6.39, x) * smooth(2.71, 3.17, n * sign)
    if sign > 0:
        wallSide *= smooth(5.93, 4.83, n) * smooth(-10.52, -9.63, x)
    else:
        wallSide *= smooth(-9.06, -7.14, n)
    detail = strand(v, 145, (533, 64, 122, 92), 0.507, 282 if sign > 0 else 653)
    rng = np.random.default_rng(5827)
    tone = (
        0.386
        + 0.048 * noise(x, 20.3, rng)
        + 0.041 * noise(x, 4.18, rng)
        + 0.029 * noise(x, 0.91, rng)
        + 0.82 * detail
    )
    straw = tone[:, :, None] * np.array([1.037, 1.063, 0.667])
    a = blend(a, straw, wallSide * 0.69)
    a = blend(
        a,
        (a.mean(2) * 0.87 + 0.068)[:, :, None] * np.array([0.982, 0.967, 0.946]),
        path * 0.815,
    )
    return np.clip(np.rint(a * 255), 12, 236).astype("uint8")


def strand(v, source, rect, scale, seed):
    # Transfer the fine texture of an unobstructed patch to steep slopes.
    # Sample in metres. Back projection of the same horizon onto the return
    # would compress a single row of pixels into a long, visible stripe.
    e, n, h = v.transpose(2, 0, 1)
    rng = np.random.default_rng(seed)
    x, y, w, d = rect
    u = (
        (0.81 * e + 0.51 * n + 0.29 * h) * scale
        + 0.034 * noise(e, 7.2, rng)
        + 0.009 * noise(e, 2.1, rng)
    )
    t = (
        (h - 0.29 * n + 0.41 * e) * scale
        + 0.031 * noise(e, 6.7, rng)
        + 0.013 * noise(e, 2.4, rng)
    )
    a = x + w * abs(2.0 * np.mod(u, 1.0) - 1.0)
    b = y + d * abs(2.0 * np.mod(t, 1.0) - 1.0)
    _, org, step = crop_camera(cams[source], *cases["south"])
    uv = lens(source, org + step * (np.dstack([a, b]) + 0.5) * W / 874)
    im = cv2.remap(photo(source), uv.astype("f") - 0.5, None, cv2.INTER_CUBIC)
    y = im.mean(2) / 255.0
    return y - cv2.GaussianBlur(y, (0, 0), 7.0)


def contactShade(p, tag, shape, i):
    # Local, view-independent occlusion underneath embedded clasts. Use
    # surface distances so dark contacts do not project onto the back face.
    face = json.loads((WEB / "landing.json").read_text())["slopes"][i]
    u = smoothchart(p, shape)
    shade = np.ones(u.shape[:2], "f")
    ratio = np.array(shape[::-1]) / np.array(p.shape[:2])
    for k, r, _ in np.array(face["rocks"]).reshape(-1, 3):
        if r < 39:
            continue
        row, col = np.unravel_index(k, p.shape[:2])
        e, n, h = p[row, col]
        x, y = np.rint(np.array([row, col]) * ratio).astype("i")
        extent = round(0.354 * r) + 3
        sl = np.s_[max(x - extent, 0) : x + extent, max(y - extent, 0) : y + extent]
        a, b, c = u[sl].transpose(2, 0, 1)
        radius = r * 0.001
        d = (
            (a - e) ** 2 + (b - n) ** 2 + 0.53 * (c - h + 0.242 * radius) ** 2
        ) / radius**2
        shade[sl] = np.minimum(shade[sl], 0.572 + 0.428 * smooth(0.274, 2.673, d))
    return shade


def paint():
    d = np.load(A / "mesh.npz")
    sheet = np.full([1536, 1536, 3], 80, "uint8")
    wall(sheet)
    paintLane(sheet)
    rects = [(0, 0, 1024, 592), (0, 600, 1536, 794)]
    for i, (x, y, w, h) in enumerate(rects):
        p, t = d[f"p{i}"], d[f"t{i}"]
        color = surfacecolor(p, t, 1 if i == 0 else -1, (w, h))
        shade = contactShade(p, t, (w, h), i)
        sheet[y : y + h, x : x + w] = np.rint(color * shade[:, :, None]).astype("uint8")
    # The lip is seen from above on the reverse exposure. Transfer
    # its colour onto the closed, irregular return in its own chart.
    for i in [0, 1]:
        p, t = topsoil(i)
        v = smoothchart(p, (499, 289))
        mask = smoothchart(t, (499, 289))
        im = mapchart(v, 145) / 255.0
        y = im.mean(2)
        u = mask[:, :, 1]
        dry = mask[:, :, 6]
        low = cv2.GaussianBlur(y, (0, 0), 9.0)
        moss = strand(v, 145, (201, 238, 118, 53), 0.52, 914 + i)
        grass = strand(v, 145, (553, 53, 92, 94), 0.448, 716 + i)
        rng = np.random.default_rng(i + 1018)
        core = 0.236 + 0.204 * dry + 0.054 * smooth(0.56, 0.91, u)
        texture = (
            0.054 * noise(u, 6.0, rng)
            + 0.029 * noise(u, 1.91, rng)
            + 0.019 * noise(u, 0.61, rng)
        )
        lum = core + 0.226 * (low - 0.394) + texture + 0.75 * mix(moss, grass, dry)
        lum += 0.117 * np.clip(y - low, -0.25, 0.25)
        rear = smooth(0.571, 0.827, u)
        rng = np.random.default_rng(i + 921)
        tone = (
            0.321
            + 0.037 * noise(u, 7.45, rng)
            + 0.028 * noise(u, 1.5, rng)
            + 0.017 * noise(u, 0.66, rng)
        )
        path = bell(v[:, :, 0] - 0.233 - 0.51 * (v[:, :, 1] + 14.59), 0.316)
        tone += 0.049 * dry - 0.055 * path
        lum = mix(lum, tone, rear)
        color = lum[:, :, None] * np.array([1.043, 0.943, 0.793]) + dry[
            :, :, None
        ] * np.array([-0.023, 0.051, -0.126])
        color = blend(
            color, tone[:, :, None] * np.array([0.985, 0.981, 0.937]), path * rear
        )
        y0 = 291 * i
        sheet[y0 : y0 + 289, 1032:1531] = np.clip(np.rint(255 * color), 8, 231)
    target = WEB
    target.mkdir(exist_ok=True, parents=True)
    Image.fromarray(sheet).save(target / "landing.webp", quality=86, method=5)
    print("atlas bytes", (target / "landing.webp").stat().st_size)


if __name__ == "__main__":
    rebuild()
    write()
    paint()
    for filename in ["landing.json", "landing.webp"]:
        path = WEB / filename
        print(path, hashlib.sha256(path.read_bytes()).hexdigest())
