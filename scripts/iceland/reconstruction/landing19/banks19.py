"""Local triangulation, supported terrain sheets and return slopes."""

import base64
import json
import zlib
from functools import lru_cache

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from stations19 import WEB, A, W, cams, cases, crop_camera, lens, native, photo, support


def packed(d):
    return base64.b64encode(
        zlib.compress(np.ascontiguousarray(d).tobytes(), 9)
    ).decode()


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def mix(a, b, k):
    return a + (b - a) * k


def regular(x, seq, axis=1):
    t = np.asarray(seq)
    return PchipInterpolator(t[:, 0], t[:, axis])(x)


def bell(x, w):
    return np.exp(-((x / w) ** 2))


def planes(p, x, y):
    e, n = p[0, 0, :2]
    step = p[0, 1, 0] - e
    u = np.clip((x - e) / step, 0, p.shape[1] - 1.00001)
    v = np.clip((n - y) / step, 0, p.shape[0] - 1.00001)
    i = u.astype("i")
    j = v.astype("i")
    u -= i
    v -= j
    z = p[:, :, 2]
    return np.where(
        u + v < 1,
        z[j, i] * (1.0 - u - v) + z[j, i + 1] * u + z[j + 1, i] * v,
        z[j, i + 1] * (1.0 - v)
        + z[j + 1, i] * (1.0 - u)
        + z[j + 1, i + 1] * (u + v - 1),
    )


def bridge(e, n):
    co = 8.07 / np.hypot(8.07, 2.36)
    si = 2.36 / np.hypot(8.07, 2.36)
    a = (e + 10.38) * co + (n + 1.935) * si
    b = (n + 1.935) * co - (e + 10.38) * si
    high = b > 0
    east = a > 0
    width = np.where(east, np.where(high, 1.83, 2.08), np.where(high, 1.49, 2.81))
    length = np.where(east, np.where(high, 1.09, 1.75), np.where(high, 1.54, 2.39))
    drop = np.where(east, np.where(high, 2.34, 2.59), np.where(high, 2.41, 2.47))
    t = np.maximum(0, (abs(a) - 1.83) / width)
    d = abs(b) - (3.967 + 0.028 + t * length)
    return a, b, t, d, drop


def clip(r):
    p = r.copy()
    e, n, h = p.transpose(2, 0, 1)
    a, b, t, d, drop = bridge(e, n)
    # Lower the triangles visible through the retaining wings. The soft
    # limit on the dry return continues behind the complete masonry volume.
    cap = 23.43 - drop * t
    room = smooth(1.338, 0.937, t) * smooth(1.03, 0.52, d)
    outer = smooth(1.32, 1.0, t) * smooth(1.31, 0.56, d)
    limit = mix(19.015, np.maximum(19.51, cap - 0.34), smooth(0.166, 0.513, d))
    h[:] = mix(h, np.minimum(h, limit), room)
    h[:] = mix(h, np.minimum(h, cap - 0.115), outer * smooth(0.72, 1.04, abs(a) / 1.83))
    # Front corners have to descend into the wall before the broad
    # native half-metre triangles interpolate back to the surface.
    crease = mix(
        smooth(1.171, 0.976, t) * smooth(0.415, 0.178, d),
        smooth(1.281, 1.018, t) * smooth(0.845, 0.385, d),
        smooth(-1.37, -2.11, a) * smooth(1.0, 2.0, b),
    )
    h[:] = mix(h, np.minimum(h, 18.847), crease)
    # The upstream tip of the southern wing meets the outer water grid.
    # Keep its shelf buried even in the trough of the animated ripples.
    shelf = 19.443 * bell(e + 13.0, 0.45) * bell(n + 9.5, 0.48)
    h[:] = np.maximum(h, np.minimum(r[:, :, 2], shelf))
    return p


def grade(p, t):
    a = np.rint((t[:, :, 2] - p[:, :, 2]) * 500).astype("<i2")
    yy, xx = np.nonzero(a)
    l, r = xx.min() - 1, xx.max() + 2
    u, b = yy.min() - 1, yy.max() + 2
    v = a[u:b, l:r]
    e, n = p[u, l, :2]
    print("ground cut", v.shape, np.count_nonzero(v), [e, n], v.min() * 0.002)
    return {
        "e": float(e),
        "n": float(n),
        "nx": int(r - l),
        "ny": int(b - u),
        "pitch": 0.5,
        "unit": 0.002,
        "correction": packed(v),
    }


def paper():
    return {
        "credit": "Kirkjufellsfoss footbridge and banks. CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ Derived from 2021 orthomosaic by Náttúrufræðistofnun, CC BY 4.0. Lee Vilenski, Manuelarosi, Jakub Hałun (CC BY-SA 4.0), Thomas Heins and Simon Strehl (CC BY 4.0), Eric Kilby (CC BY-SA 2.0), Koushik C, Joe deSousa and Nicholas Kampouris (CC0). Local registration, triangulation, relief interpolation and texture adaptation. Obscured detail estimated."
    }


def save(out):
    (WEB / "landing.json").write_text(json.dumps(out, separators=(",", ":")))


def wall(sheet):
    # Daylight on the dry concrete near the mouth of the north abutment.
    # Only a clean rectangle on the angled wall is used as material.
    m = cams[32]
    _, org, step = crop_camera(m, *cases["open"])
    y, x = np.mgrid[:288, :944]
    uv = (
        org
        + step
        * (np.dstack([398 + x * 0.169, 191 + y * 0.19]) + np.array([0.5, 0.5]))
        * W
        / 860
    )
    im = cv2.remap(photo(32), lens(32, uv).astype("f") - 0.5, None, cv2.INTER_CUBIC)[
        :, :, ::-1
    ].astype("f")
    lum = im.mean(2)
    base = gaussian_filter(lum, 31)
    tone = 128.0 + (lum - base) * 1.62 + 0.23 * (base - base.mean())
    rgb = im - 0.71 * lum[:, :, None] + (tone - 0.29 * lum)[:, :, None]
    sheet[-132:, :1080] = cv2.resize(
        np.clip(rgb, 38, 217).astype("uint8"), (1080, 132), interpolation=cv2.INTER_AREA
    )


# e, distance north/south to the wet contact, h at .30, 1.2, 2.6, 4.4 m.
NORTH = [
    (-11.2, 2.69, 21.8, 22.7, 22.85, 22.72),
    (-9.89, 2.56, 21.6, 22.74, 22.79, 22.63),
    (-9.47, 2.74, 21.3, 22.23, 22.49, 22.65),
    (-8.48, 3.25, 20.61, 21.18, 22.31, 22.43),
    (-7.85, 3.14, 20.34, 21.13, 22.12, 22.35),
    (-7.26, 3.14, 20.56, 21.33, 21.95, 22.19),
    (-6.51, 3.02, 20.58, 21.18, 21.86, 22.07),
    (-5.94, 3.09, 20.57, 20.95, 21.79, 21.94),
    (-5.41, 2.97, 20.6, 20.83, 21.67, 21.78),
    (-4.94, 3.04, 20.27, 20.83, 21.58, 21.74),
    (-4.47, 3.33, 20.57, 21.2, 21.37, 21.7),
    (-4.04, 3.57, 20.27, 21.11, 21.52, 21.65),
    (-3.43, 3.93, 20.37, 20.96, 21.46, 21.72),
    (-2.96, 4.28, 20.23, 20.68, 21.32, 21.53),
    (-2.6, 4.51, 20.2, 20.55, 21.12, 21.33),
    (-2.18, 4.78, 20.25, 20.44, 20.92, 21.04),
]
SOUTH = [
    (-8.68, 5.79, 21.96, 22.85, 22.95, 22.81),
    (-7.37, 5.49, 22.32, 22.84, 22.89, 22.72),
    (-6.67, 5.97, 21.97, 22.42, 22.76, 22.81),
    (-6.18, 6.29, 21.62, 22.33, 22.61, 22.73),
    (-5.49, 6.62, 21.34, 22.13, 22.36, 22.64),
    (-4.84, 6.98, 21.14, 21.63, 22.04, 22.43),
    (-4.35, 7.16, 20.87, 21.36, 21.99, 22.33),
    (-3.99, 7.46, 20.54, 21.06, 21.84, 22.18),
    (-3.37, 8.01, 20.38, 20.79, 21.2, 21.92),
    (-2.91, 8.47, 20.38, 20.79, 21.17, 21.8),
    (-2.46, 8.74, 20.29, 20.48, 20.82, 21.43),
    (-2.14, 8.9, 20.11, 20.31, 20.79, 21.23),
    (-1.68, 9.22, 20.05, 20.28, 20.59, 21.03),
    (-1.25, 9.43, 19.92, 20.15, 20.51, 20.81),
    (-0.84, 9.56, 19.89, 19.98, 20.17, 20.45),
    (-0.4, 9.86, 19.85, 19.92, 20.12, 20.39),
    (-0.06, 10.08, 19.77, 19.86, 20.07, 20.3),
    (0.47, 10.58, 19.63, 19.76, 20.03, 20.29),
    (0.97, 11.25, 19.61, 19.86, 20.17, 20.39),
    (1.34, 11.83, 19.62, 19.89, 20.25, 20.4),
    (1.63, 12.25, 19.71, 19.97, 20.23, 20.37),
    (1.92, 13.58, 19.83, 20.1, 20.25, 20.34),
    (2.18, 14.61, 19.85, 20.1, 20.26, 20.46),
]


def noise(grid, s, rng):
    q = gaussian_filter(rng.standard_normal(grid.shape), s)
    return q / max(np.std(q), 0.01)


def fit(x, y, z, sign):
    # Balance neighbourhoods by rejecting unstable depth and samples from
    # the far bank. Do not transfer a sky or walker's parallax into grass.
    p = np.load(A / "dense.npy")
    m = (
        (p[:, 4] > 0.097)
        & (p[:, 3] > 0.083)
        & (p[:, 1] * sign > 2.18)
        & (p[:, 2] < 23.08)
    )
    if sign > 0:
        m &= (p[:, 0] > -9.64) & (p[:, 0] < -2.65) & (p[:, 1] > 3.28) & (p[:, 1] < 7.51)
    else:
        m &= (
            (p[:, 0] > -6.06)
            & (p[:, 0] < -1.52)
            & (p[:, 1] < -6.56)
            & (p[:, 1] > -13.63)
        )
        m &= np.all(~np.isin(p[:, 8:10], [32, 76, 114, 145]), axis=1)
    p = p[m]
    v = np.stack([x, y], -1)
    # At most one vote from each local 3 cm bucket for each photo pair.
    _, ii = np.unique(
        np.c_[np.rint(p[:, :2] * 31.0), p[:, 8:10]], axis=0, return_index=True
    )
    p = p[ii]
    d, i = cKDTree(p[:, :2]).query(v, k=32)
    delta = p[i, 2] - z[:, :, None]
    w = p[i, 3] * np.exp(-np.square(d / 0.184) - np.square(delta / 0.329))
    confidence = np.clip(w.sum(2) / 2.66, 0, 1)
    offset = (w * delta).sum(2) / (w.sum(2) + 0.16)
    relief = (0.65 * offset + 0.35 * gaussian_filter(offset, 0.95)) * confidence
    print(
        "slope",
        sign,
        "controls",
        len(p),
        "cells",
        int((confidence > 0.13).sum()),
        "median",
        float(np.median(abs(offset[confidence > 0.13]))),
    )
    return relief, confidence


def channel(chart, sign, nx, ny, seed):
    rng = np.random.default_rng(seed)
    u, t = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny))
    x = mix(chart[0][0], chart[-1][0], u)
    x += 0.013 * noise(x, 0.71, rng) * smooth(0, 0.067, np.minimum(u, 1 - u))
    d = regular(
        t,
        [
            (0, -0.71),
            (0.112, -0.166),
            (0.253, 0.245),
            (0.489, 1.29),
            (0.74, 2.93),
            (1.0, 5.74),
        ],
    )
    crest = regular(x, chart, 1)
    if sign < 0:
        crest -= (
            0.24 * bell(x + 2.99, 1.34)
            + 0.421 * bell(x + 5.36, 1.21)
            + 0.118 * bell(x + 1.0, 0.71)
            + 0.095 * bell(x + 0.17, 0.748)
        )
    else:
        crest -= 0.177 * bell(x + 7.32, 0.67) + 0.243 * bell(x + 5.23, 1.39)

    und = 0.036 * noise(x, 1.6, rng) + 0.015 * noise(x, 0.74, rng)
    n = sign * (crest + d + und)
    at = [regular(x, chart, i) for i in [2, 3, 4, 5]]
    start = mix(19.7, 19.49, smooth(-2.0, 0.7, x)) if sign < 0 else 19.79
    low = mix(start - 0.9, start, smooth(-0.644, 0.0, d))
    val = low
    slope = 0.487 * bell(x + 5.26, 1.33) if sign < 0 else 0.272 * bell(x + 5.57, 1.86)
    grade = d * (1.0 - slope * bell(d, 0.971))
    # Interpolate the local wall vertically first, flattening at each crest.
    for a, b, za, zb in zip(
        [0.0, 0.3, 1.2, 2.6], [0.3, 1.2, 2.6, 4.4], [start, *at[:-1]], at
    ):
        w = np.clip((grade - a) / (b - a), 0.0, 1.0)
        val = mix(val, zb, 0.79 * w + 0.21 * w * w * (3.0 - 2.0 * w))
    offset, confidence = fit(x, n, val, sign)
    val += offset * 0.81
    soil = (
        noise(x, 1.25, rng) * 0.048
        + noise(x, 2.92, rng) * 0.084
        + noise(x, 0.46, rng) * 0.023
    )
    if sign > 0:
        path = bell(x + 8.49 + 0.446 * (n - 4.72), 0.319 + 0.18 * smooth(4.0, 6.0, n))
        val -= 0.116 * path * smooth(3.27, 4.39, n)
        val += 0.139 * bell(x + 7.15, 0.94) * bell(n - 4.15, 0.65)
    else:
        stream = -9.221 - 0.84 * (x + 2.61) - 0.34 * np.sin(x * 2.44)
        path = bell(n - stream, 0.381) * smooth(-4.0, -2.8, x)
        path = np.maximum(
            path,
            bell(x - 0.071 + 0.426 * (n + 13.47) - 0.184 * np.sin(n * 3.4), 0.414)
            * smooth(-10.71, -12.66, n),
        )
        val -= path * 0.091
        val += 0.11 * bell(x + 2.7, 0.98) * bell(n + 10.51, 1.37)
        val += 0.179 * bell(x + 0.44, 0.479) * bell(n + 14.63, 2.27)
        val += 0.41 * bell(x + 0.81, 0.647) * bell(n + 16.06, 2.61)
    soil *= 1.0 - 0.52 * path
    val += soil
    return np.stack([x, n, val], -1), np.stack([u, t, d, confidence, path], -1)


def fade(chart, props, sign):
    x, n, _z = chart.transpose(2, 0, 1)
    _u, _t, d, _, _path = props.transpose(2, 0, 1)
    a, _b, f, gap, _drop = bridge(x, n)
    reach = smooth(-0.65, -0.266, d) * smooth(5.61, 3.46, d)
    if sign > 0:
        reach *= smooth(-10.87, -9.48, x) * smooth(-2.29, -3.41, x)
        reach *= smooth(9.77, 7.84, n)
        reach *= mix(smooth(0.017, 0.49, gap), 1.0, smooth(0.54, 1.11, f)) * smooth(
            1.91, 2.32, a
        )
        reach *= smooth(1.219, 1.719, a)
    else:
        reach *= smooth(-8.18, -6.29, x) * smooth(2.01, 1.03, x)
        reach *= smooth(-17.88, -15.42, n)
        reach *= mix(smooth(-0.083, 0.41, gap), 1.0, smooth(0.63, 1.09, f)) * smooth(
            1.86, 2.52, a
        )

    return np.clip(reach, 0, 1)


def output(patches, base):
    # Keep the bed below the fitted sheet, with native triangles outside it.
    t = clip(base)
    x, _n, z = t.transpose(2, 0, 1)
    for (chart, props), sign in zip(patches, [1, -1]):
        m = fade(chart, props, sign)
        v = chart[:, :, :2].reshape(-1, 2)
        idx = cKDTree(v).query(t[:, :, :2])[1]
        c = chart.reshape(-1, 3)[idx]
        mask = m.ravel()[idx]
        r = np.linalg.norm(c[:, :, :2] - t[:, :, :2], axis=2)
        use = smooth(0.7, 0.97, mask) * smooth(0.17, 0.041, r)
        if sign < 0:
            use *= smooth(-3.69, -5.41, x)
        else:
            use *= smooth(-3.12, -4.23, x)
        z[:] = mix(z, np.minimum(c[:, :, 2] - 0.158, z), use)
    return t


def surface(patches, base):
    for (chart, props), sign in zip(patches, [1, -1]):
        x, n, z = chart.transpose(2, 0, 1)
        _u, _t, d, _confidence, _path = props.transpose(2, 0, 1)
        # On the east face of both wing walls, the masonry disappears
        # under a shallow tongue of earth plus the old wall-side apron.
        a, _b, wing, gap, drop = bridge(x, n)
        weight = fade(chart, props, sign)
        shoulder = smooth(-0.07, 0.38, d) * smooth(5.58, 4.23, d)
        if sign > 0:
            apron = bell(x + 8.31, 1.012)
            n -= 0.309 * apron * bell(d, 0.99)
            z += 0.289 * apron * bell(d - 0.48, 1.19)
            edge = smooth(0.515, 0.869, wing) * smooth(1.51, 0.936, wing)
            weight = np.maximum(weight, edge * shoulder)
            backing = (
                smooth(1.855, 2.077, a)
                * smooth(0.086, 0.437, gap)
                * smooth(-10.92, -9.98, x)
            )
            weight = np.maximum(weight, backing * shoulder)
            ledge = smooth(2.97, 2.18, a) * smooth(0.16, 0.534, gap)
            z = mix(z, np.maximum(z, 23.134 - 0.797 * (a - 2.01)), ledge)
        else:
            edge = bell(x + 5.615, 0.968)
            n += 0.13 * edge * bell(d, 0.796)
            z += 0.357 * edge * bell(d - 0.45, 0.86)
            z += 0.159 * bell(x + 0.65, 0.884) * bell(n + 10.2, 0.51)
            # Blend the existing grassy step into the guardrail approach.
            behind = smooth(1.852, 2.097, a) * smooth(0.119, 0.436, gap)
            toe = smooth(0.573, 0.894, wing) * smooth(1.519, 1.03, wing)
            apron = (
                np.maximum(behind, toe)
                * shoulder
                * smooth(-8.19, -7.048, x)
                * smooth(-2.38, -3.53, x)
            )
            weight = np.maximum(weight, apron)
            z += 0.093 * bell(x + 5.231, 1.27) * bell(n + 9.87, 1.8)
            z += 0.077 * bell(x + 4.686, 1.54) * bell(n + 9.55, 1.26)
            z += 0.141 * bell(x + 6.557, 0.923) * bell(n + 6.49, 0.723)
            ledge = smooth(2.93, 2.12, a) * smooth(0.124, 0.491, gap)
            z = mix(z, np.maximum(z, 23.13 - 0.749 * (a - 2.078)), ledge)
        datum = planes(base, x, n)
        # Deep cells on the eastern return are invisible behind measured rock.
        retain = datum + 0.05 + 0.04 * smooth(0.3, 0.8, weight)
        if sign < 0:
            z += 0.1 * bell(x + 5.94, 0.57) * bell(n + 7.14, 0.77)
            z += 0.167 * bell(x + 0.13, 0.879) * bell(n + 10.415, 0.564)
            # Leave a broad joining shoulder behind the diagonal wall.
            z += 0.165 * bell(x + 5.57, 0.63) * bell(n + 7.65, 1.09)
        land = np.maximum(retain, z)
        # The backslope joins each concrete cap below its exposed lip.
        a, _b, wing, gap, drop = bridge(x, n)
        rim = (
            smooth(0.02, 0.159, wing)
            * smooth(1.159, 0.965, wing)
            * smooth(0.67, 0.357, abs(gap))
        )
        land = mix(land, np.minimum(land, 23.298 - wing * drop), rim)
        skirt = 0.186 + 0.379 * smooth(18.6, 14.0, datum)
        land = mix(datum - skirt, land, weight)
        high = weight * smooth(-0.46, 0.37, d)
        xyz = np.stack([x, n, land], -1)
        yield xyz, np.dstack([props, weight, high])


def forebay(p, tag):
    """Continue the low, grassy southern toe behind the small cascade.

    The original wall chart assumed that the steep pitch under the bridge
    continued to the lip. On the 2021 orthophoto the dry path turns away
    from the water. Blend the observed bend into the supported bank. Leave
    the submerged skirt unchanged, and estimate the bed under the water.
    """
    x, n, z = p.transpose(2, 0, 1)
    # Planimetric break between the grassy bench and the wet shelf.
    bend = [
        (-4.0, -7.93),
        (-3.29, -8.56),
        (-2.97, -8.81),
        (-2.52, -8.95),
        (-1.75, -9.09),
        (-1.27, -9.20),
        (-0.93, -9.39),
        (-0.643, -9.73),
        (-0.38, -10.34),
        (-0.29, -10.86),
        (0.28, -11.21),
        (1.1, -11.42),
        (2.36, -13.74),
    ]
    reach = smooth(-3.79, -2.36, x) * smooth(1.077, 0.48, x)
    rough = np.random.default_rng(693522)
    rim = regular(x, bend)
    shore = rim - n + 0.042 * noise(n, 2.7, rough) + 0.024 * noise(n, 0.84, rough)
    depth = shore * (1.0 - 0.524 * bell(x + 0.38, 0.43))
    light = smooth(-0.158, 0.37, depth)
    level = 19.13 + 0.31 * smooth(0.72, -1.89, x)
    target = level + 0.246 * light + 0.22 * smooth(0.13, 1.056, depth)
    target -= 0.307 * smooth(0.061, -0.29, depth)
    target += light * (0.044 * noise(n, 1.57, rough) + 0.026 * noise(n, 0.56, rough))
    change = reach * smooth(1.57, 0.27, depth) * smooth(0.0, 0.71, tag[:, :, 5])
    # The chart already has a buried edge. Avoid lifting it when making
    # the shoulder shallower. Keep its position fixed against the terrain.
    z[:] = mix(z, np.minimum(target, z + 0.13 * light), change)
    tag[:, :, 2] = mix(tag[:, :, 2], depth, change)
    tag[:, :, 6] = mix(tag[:, :, 6], smooth(-0.21, 0.187, depth), change)


def rebuild():
    base = native()
    patches = [channel(NORTH, 1, 155, 88, 2803), channel(SOUTH, -1, 183, 109, 3781)]
    t = output(patches, base)
    out = paper()
    out["grade"] = grade(base, t)
    data = {"native": t}
    for i, (xyz, tag) in enumerate(surface(patches, t)):
        if i == 1:
            forebay(xyz, tag)
        data[f"p{i}"] = xyz
        data[f"t{i}"] = tag
    np.savez(A / "mesh.npz", **data)
    save(out)


def topsoil(i):
    rng = np.random.default_rng(84 + i)
    # East-west strip over the western and eastern banks of the eroded path.
    cols, rows = (85, 73) if i == 0 else (71, 74)
    u, t = np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows))
    weight = 1.0 if i == 0 else 0.91
    x = (
        mix(-0.85, 2.38, u)
        if i == 0
        else mix(1.54, 3.012 - 0.14 * bell(t - 0.74, 0.176), u)
    )
    x = x + 0.0075 * noise(u, 0.99, rng) + 0.024 * noise(u, 3.25, rng)
    if i == 0:
        front = regular(
            x,
            [
                (-1.0, -11.58),
                (-0.64, -11.48),
                (0.0, -11.34),
                (0.37, -11.24),
                (0.84, -11.06),
                (1.31, -11.19),
                (1.72, -11.44),
                (2.29, -11.93),
                (2.58, -12.11),
            ],
        )
        high = regular(
            x,
            [
                (-1.0, 20.43),
                (-0.59, 20.31),
                (0.04, 20.26),
                (0.42, 20.53),
                (0.93, 20.705),
                (1.46, 20.78),
                (1.94, 20.58),
                (2.21, 20.23),
                (2.54, 20.12),
            ],
        )
        end = smooth(-0.81, 0.122, x) * smooth(2.32, 1.84, x)
        rise = regular(
            t,
            [
                (0.0, -1.23),
                (0.061, -0.91),
                (0.17, -0.79),
                (0.28, -0.57),
                (0.39, -0.281),
                (0.49, -0.148),
                (0.56, -0.029),
                (0.64, -0.023),
                (0.811, -0.073),
                (1.0, 0.05),
            ],
        )
        shift = regular(
            t,
            [
                (0.0, 0.522),
                (0.123, 0.299),
                (0.259, 0.19),
                (0.38, 0.032),
                (0.46, 0.066),
                (0.54, 0.22),
                (0.642, 0.76),
                (0.75, 1.49),
                (0.83, 2.28),
                (1.0, 4.34),
            ],
        )
    else:
        front = regular(
            x,
            [
                (1.37, -11.5),
                (1.83, -11.72),
                (2.2, -11.93),
                (2.54, -12.16),
                (3.0, -12.62),
                (3.35, -12.69),
                (3.78, -13.21),
            ],
        )
        high = regular(
            x,
            [
                (1.37, 20.37),
                (2.01, 20.33),
                (2.29, 20.61),
                (2.51, 20.766),
                (2.9, 20.78),
                (3.18, 20.79),
                (3.78, 20.75),
            ],
        )
        end = smooth(1.68, 2.26, x) * smooth(
            2.963 - 0.129 * bell(t - 0.74, 0.179),
            2.46 - 0.046 * bell(t - 0.74, 0.213),
            x,
        )
        rise = regular(
            t,
            [
                (0.0, -1.17),
                (0.071, -0.953),
                (0.171, -0.734),
                (0.29, -0.456),
                (0.4, -0.242),
                (0.52, -0.09),
                (0.62, -0.022),
                (0.84, 0.013),
                (1.0, 0.08),
            ],
        )
        shift = regular(
            t,
            [
                (0.0, 0.504),
                (0.123, 0.36),
                (0.226, 0.17),
                (0.38, 0.025),
                (0.46, 0.067),
                (0.54, 0.223),
                (0.642, 0.64),
                (0.75, 1.18),
                (0.83, 1.69),
                (1.0, 3.4),
            ],
        )
    n = front - shift + 0.037 * noise(u, 2.63, rng) + 0.009 * noise(u, 1.25, rng)
    z = high + rise + 0.047 * noise(u, 2.6, rng) + 0.018 * noise(u, 0.77, rng)
    # The rear return drops gradually toward the winding gravel slope.
    path = smooth(0.621, 0.993, t)
    if i == 0:
        path *= smooth(-0.08, 1.13, x)
        end *= 1.0 - 0.71 * path
        z -= path * 0.21
    else:
        path *= smooth(3.1, 2.27, x)
        end *= 1.0 - 0.61 * path
        z -= path * 0.18
    base = support("turf" + str(i), x, n)
    weight = np.clip(
        end
        * smooth(0.02, 0.186, t)
        * smooth(0.986, 0.799, t)
        * smooth(19.12, 19.4, base),
        0.0,
        1.0,
    )
    # Seated into the upper side of the existing measured rock stream.
    # Return the entire border to the same mesh, with broad overlap.
    weight *= smooth(0.0, 0.068, np.minimum(u, 1.0 - u))
    if i == 1:
        weight *= 1.0 - 0.89 * smooth(0.62, 0.824, t)
    # Keep the visible crown coherent near a reverse view. Recess the
    # buried side even where the original ground has a drop of metres.
    rest = np.maximum(base, 19.02)
    upper = np.maximum(rest + 0.098, z)
    land = mix(base - 0.218, upper, weight)
    land = mix(land, gaussian_filter(land, 1.2), 0.71 * smooth(0.5, 0.89, t) * weight)
    mask = smooth(0.39, 0.578, t + 0.039 * noise(u, 1.0, rng))
    mask *= smooth(0.945, 0.662, t) * smooth(0.36, 0.84, weight)
    mask = np.maximum(mask, smooth(0.17, 0.41, t) * 0.284)
    return np.dstack([x, n, land]), np.dstack([u, t, shift, path, high, weight, mask])


@lru_cache(1)
def approach():
    rng = np.random.default_rng(532)
    cols, rows = 71, 86
    u, t = np.meshgrid(np.linspace(0.0, 1.0, cols), np.linspace(0.0, 1.0, rows))
    n = -12.34 - 6.08 * t + 0.03 * noise(u, 2.69, rng) + 0.014 * noise(u, 1.19, rng)
    n += 0.263 * np.sin(9.944 * u) * smooth(0.5, 0.09, t) + 0.18 * np.cos(
        22.76 * u
    ) * smooth(0.44, 0.08, t)
    e = mix(
        -2.06, 2.794 - 0.67 * smooth(0.64, 0.92, t) - 0.562 * smooth(0.24, 0.05, t), u
    )
    e += 0.021 * noise(u, 2.2, rng) + 0.012 * noise(u, 1.25, rng)
    center = regular(
        n,
        [
            (-19.0, 0.01),
            (-18.13, 0.099),
            (-17.62, 0.306),
            (-17.22, 0.355),
            (-16.85, 0.556),
            (-16.53, 0.783),
            (-16.21, 0.978),
            (-15.76, 1.199),
            (-15.27, 1.678),
            (-14.57, 1.653),
            (-13.68, 1.556),
            (-12.28, 1.921),
            (-11.98, 2.11),
        ],
    )
    center += 0.066 * noise(u, 8.93, rng) + 0.034 * noise(u, 1.45, rng)
    width = 0.448 + 0.079 * bell(n + 16.311, 1.716) + 0.023 * noise(u, 2.6, rng)
    trail = smooth(1.13, 0.69, abs(e - center) / width)
    ridge = regular(
        n,
        [
            (-18.8, 21.61),
            (-18.24, 21.42),
            (-17.38, 21.34),
            (-16.61, 21.07),
            (-16.15, 20.98),
            (-15.39, 20.82),
            (-14.66, 20.66),
            (-13.54, 20.49),
            (-12.46, 20.32),
            (-11.53, 20.21),
        ],
    )
    ridge += 0.208 * bell(e + 0.74, 0.61) * bell(n + 16.24, 1.14) + 0.195 * bell(
        e + 0.91, 0.93
    ) * bell(n + 14.2, 1.72)
    ridge += 0.092 * bell(e - 2.11, 0.54) * bell(n + 14.7, 1.68)
    ridge -= 0.126 * bell(e - 1.51, 1.12) * bell(n + 13.53, 0.83)
    ridge += (
        0.063 * noise(u, 4.19, rng)
        + 0.037 * noise(u, 1.62, rng)
        + 0.024 * noise(u, 0.61, rng)
    )
    bed = support("ramp", e, n)
    weight = (
        smooth(0.033, 0.24, u)
        * smooth(0.995, 0.859, u)
        * smooth(0.007, 0.316, t + 0.043 * noise(u, 4.71, rng) * smooth(0.0, 0.12, t))
        * smooth(0.995, 0.792, t)
    )
    weight *= smooth(-1.63, -0.72, e)
    weight *= smooth(19.21, 19.84, bed)
    top = np.maximum(np.minimum(bed + 0.081, ridge + 0.131), ridge - 0.059 * trail)
    top -= 0.058 * smooth(0.412, 0.175, t)
    top = 0.48 * top + 0.52 * gaussian_filter(top, 1.36)
    deep = 0.272 + smooth(19.0, 15.0, bed) * 0.36
    land = mix(bed - deep, top, weight)
    edge = smooth(0.292, 0.087, t)
    cover = (1.0 - trail * (1.0 - 0.71 * edge)) * smooth(0.54, 0.93, weight)
    trail *= 1.0 - 0.84 * edge
    return np.dstack([e, n, land]), np.dstack(
        [u, t, center, width, trail, weight, cover]
    )


def pieces(p, tag, ceiling):
    rng = np.random.default_rng(279763)
    _x, _n, _h = p.transpose(2, 0, 1)
    u, _t, _center, _w, trail, weight, cover = tag.transpose(2, 0, 1)
    tree = cKDTree(p[:, :, :2].reshape(-1, 2))
    out = []

    def add(k, r, tone):
        q = p.reshape(-1, 3)[k]
        ceiling.add(q, r * 1.28 + 0.03, r * 1.81)
        out.extend([int(k), round(r * 1000), round(tone * 100)])

    # Isolated light boulder at the southwest edge and smaller estimated chips.
    for e, z, r in [
        (-0.138, -15.961, 0.351),
        (-0.376, -15.843, 0.136),
        (0.128, -15.827, 0.114),
        (-0.311, -15.59, 0.084),
        (0.371, -16.718, 0.107),
        (0.596, -16.192, 0.066),
        (0.18, -13.536, 0.084),
        (0.253, -13.769, 0.129),
        (0.687, -13.79, 0.091),
        (0.959, -13.539, 0.105),
        (1.232, -13.81, 0.061),
        (1.714, -13.835, 0.078),
        (1.866, -13.927, 0.104),
        (2.183, -13.824, 0.149),
        (1.841, -15.23, 0.138),
        (1.873, -14.87, 0.09),
        (2.018, -14.227, 0.089),
        (2.107, -14.027, 0.144),
    ]:
        _, k = tree.query([e, z])
        add(k, r, 0.066)
    prob = 0.101 * trail + 0.026 * cover
    for k in np.flatnonzero((weight > 0.83) & (rng.uniform(size=u.shape) < prob)):
        add(k, 0.013 + 0.058 * rng.uniform() ** 3, 0.053 + 0.166 * rng.uniform())
    return out


def paintLane(sheet):
    p, tag = approach()
    rng = np.random.default_rng(23141)
    shape = (456, 141)
    cv2.resize(p, shape, interpolation=cv2.INTER_LINEAR)
    fields = cv2.resize(tag, shape, interpolation=cv2.INTER_LINEAR)
    u, t, _center, _w, trail, _weight, _cover = fields.transpose(2, 0, 1)
    # Clean copy of loose gravel by the path. No boulders, vegetation or sky.
    _, org, step = crop_camera(cams[145], *cases["south"])
    x0 = 165 + np.abs(2.0 * np.mod(6.27 * u, 1.0) - 1.0) * 91.0
    y0 = 157 + np.abs(2.0 * np.mod(8.61 * t + 0.14 * u, 1.0) - 1.0) * 32.0
    xy = org + step * (np.dstack([x0, y0]) + 0.5) * W / 874
    uv = lens(145, xy)
    im = cv2.remap(photo(145), uv.astype("f") - 0.5, None, cv2.INTER_CUBIC)
    lum = im.mean(2) / 255.0
    fine = lum - cv2.GaussianBlur(lum, (0, 0), 2.1)
    ash = 0.451 + 0.71 * fine + 0.044 * noise(u, 2.6, rng) + 0.026 * noise(u, 0.59, rng)
    path = ash[:, :, None] * np.array([0.965, 1.0, 1.038])
    grass = (
        0.381
        + 0.036 * noise(u, 4.56, rng)
        + 0.051 * noise(u, 1.59, rng)
        + 0.022 * noise(u, 0.57, rng)
    )
    verge = grass[:, :, None] * np.array([0.926, 1.0, 0.589])
    f = trail[:, :, None]
    sample = path * f + verge * (1.0 - f)
    sheet[1395:1536, 1080:1536] = np.clip(np.rint(sample * 255), 17, 231)
