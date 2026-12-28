"""Integrate foreshore stereo and terrain, preserving the parent lattice at all shared edges."""

import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
from scipy.stats import binned_statistic_2d

from stereo28 import inverse
from world28 import HERE, G, centre, osm, photo, raster, read

e0, n0, e1, n1, step = 1140, -340, 1360, -480, 0.5
E, N = np.meshgrid(np.arange(e0, e1 + 0.01, step), np.arange(n0, n1 - 0.01, -step))
NY, NX = E.shape


def blur(a, r=0.6):
    return gaussian_filter(a, r / step)


def smooth(x, a=0, b=1):
    q = np.clip((x - a) / (b - a), 0, 1)
    return q * q * (3.0 - 2.0 * q)


def chart(x, pts):
    v = np.array(pts)
    return PchipInterpolator(v[:, 0], v[:, 1])(x.clip(v[0, 0], v[-1, 0]))


def wave(prev, amount, X=E, Y=N):
    return np.sin(prev + X * amount) * np.sin(0.71 * prev + Y * 0.86 * amount)


def stereo():
    m = np.load("block.npz")
    pts = m["M"]
    rgb = m["C"]
    e, n, z = pts.T
    # Omit moving water and the upper fencing. Its posts are separate.
    b, g, a = rgb.astype(float).T
    ok = (
        (e >= 1219)
        & (e <= 1292)
        & (n >= -442)
        & (n <= -400)
        & (z >= -0.38)
        & (z <= 4.35)
        & (b < a * 1.15 + 2)
        & (g >= 25)
    )
    ok &= ((e > 1266) | (z < 1.78)) & ((n > -438) | (z < 1.8))
    edges = (np.arange(NY + 1) - 0.5, np.arange(NX + 1) - 0.5)

    def stat(v, var):
        return binned_statistic_2d(
            (n0 - n[ok]) / step, (e[ok] - e0) / step, v[ok], statistic=var, bins=edges
        )[0]

    pop = stat(z, "count")
    avg = stat(z, "median")
    std = stat(z, "std")
    used = (pop >= 6) & (std < 0.25)
    cov = blur(used.astype(float), 0.45)
    zz = blur(np.where(used, avg, 0.0), 0.45) / np.maximum(cov, 0.0001)
    obs = used & (abs(avg - zz) < 0.37)
    return pts[ok], np.where(obs, avg, 0.0), obs, pop


def shape():
    # Liquid edge from the rectified 170+172 stereo cloud and side view 173. A different stage
    # exposes the two bars on the 1991 film farther to the north.
    shore = chart(
        E,
        [
            (1140, -450),
            (1160, -446.8),
            (1177, -443),
            (1191, -441),
            (1199, -437),
            (1207, -431),
            (1217, -426),
            (1222, -423),
            (1226, -422),
            (1230, -414),
            (1235, -408.6),
            (1238, -408),
            (1240, -413),
            (1242, -418),
            (1244, -416),
            (1247, -411),
            (1250, -413),
            (1257, -414.1),
            (1261, -417.7),
            (1267, -418.5),
            (1273, -415),
            (1281, -413.1),
            (1287, -411.8),
            (1298, -407.1),
            (1312, -401.7),
            (1320, -400),
            (1337, -394),
            (1360, -382),
        ],
    )
    r = np.random.default_rng(20150628)

    def rough(s):
        q = blur(r.normal(size=E.shape), s)
        return q / q.std()

    a, b, c, d = rough(0.19), rough(0.59), rough(1.38), rough(2.94)
    # Independently observed outer wrack line and the 1991 fan. The
    # summer water reaches past the wet bar; it is not a tidal datum.
    shore += (
        smooth(E, 1237, 1216) * (4.27 + 0.29 * c)
        + smooth(E, 1262, 1275) * smooth(E, 1317, 1292) * 2.06
    )
    tide = shore - N + 0.37 * c + 0.15 * b + 0.73 * d
    sill = chart(
        E,
        [
            (1140, -460),
            (1160, -454.5),
            (1180, -451.6),
            (1200, -449),
            (1218, -452),
            (1235, -456),
            (1243, -460),
            (1250, -468),
            (1257, -461),
            (1264, -454),
            (1269, -449),
            (1271, -441),
            (1272, -436),
            (1275, -428),
            (1279, -430),
            (1286, -435),
            (1301, -432),
            (1315, -428),
            (1325, -423),
            (1340, -414),
            (1360, -399),
        ],
    )
    # A narrow grass cap backs the talus, with both exposed flanks.
    crest = chart(
        N,
        [
            (-480, 1268),
            (-449, 1276),
            (-440, 1279),
            (-434, 1277),
            (-429, 1274),
            (-425, 1273),
            (-420, 1273),
        ],
    )
    radius = chart(
        N,
        [
            (-470, 22),
            (-443, 12),
            (-438, 8.53),
            (-433, 6.35),
            (-428, 5.13),
            (-425, 3.74),
            (-422, 0.1),
        ],
    )
    cap = np.minimum(radius - np.abs(E - crest), -N - 422.0)
    zcap = chart(
        N,
        [
            (-456, 5.1),
            (-441, 3.2),
            (-438, 3.06),
            (-435, 3.55),
            (-432, 3.84),
            (-427, 3.81),
            (-424, 3.25),
            (-421, 2.32),
        ],
    )
    mcap = smooth(cap, -2.55, 1.45) * smooth(N, -443, -437)
    dr = sill - N + 0.37 * b + 0.53 * c + 0.1 * a
    west = smooth(E, 1254, 1230)
    dcliff = dr + 0.66 * d + 0.27 * c
    inland = smooth(dcliff, -0.52, 0.5)
    dry = np.minimum(np.maximum(tide, 0) * (0.078 - 0.012 * west), 1.16)
    dry += 0.28 * smooth(tide, 15, 29) + 0.25 * smooth(tide, 7, 27) * smooth(
        E, 1265, 1289
    )
    dry -= 0.28 * smooth(E, 1240, 1213) * smooth(N, -451, -435)
    dry = np.maximum(
        0.036 * smooth(tide, -0.2, 0.1) + 0.1 * smooth(tide, 1.0, 7.0), dry
    )
    wet = np.minimum(tide, 0) * (0.069 + 0.023 * smooth(E, 1275, 1310))
    bed = dry + wet
    # A low western weed shelf rises to the grass scarp. Retain the
    # warm shingle ridge between the mouth and green cap on the east.
    bed = np.minimum(
        bed,
        0.27
        + 0.85 * smooth(-N, 425, 446)
        + 0.32 * c * 0.1
        + 1.18 * (1 - smooth(E, 1252, 1235)),
    )
    bed -= 0.31 * smooth(E, 1228, 1240) * smooth(E, 1256, 1242) * smooth(N, -435, -413)
    bed += 0.13 * d * smooth(tide, -5, 3)
    z = bed + inland * (0.95 + 0.21 * c + 0.13 * b) * west
    z = np.maximum(
        z,
        np.minimum(2.9, 2.32 + 0.063 * dcliff + 0.11 * c) * inland * west
        - 2.5 * (1 - inland * west),
    )
    pgc = raster("arctic2", e0 - step * 0.5, n0 + step * 0.5, NX, NY, step) - 63.92
    z += (pgc - 0.19 - z) * smooth(dcliff, -1.9, 8.4) * (1 - 0.39 * west)
    z += (pgc - 0.26 - z) * smooth(-N, 455, 466)
    z += mcap * (zcap - z - 0.145 * c + 0.091 * b + 0.073 * a)
    # Retain all dry stereo bins above water where both views resolved
    # the same stone. Only extrapolate small holes, not shaded faces.
    pts, data, obs, pop = stereo()
    cov = blur(obs.astype(float), 0.82)
    interp = blur(data, 0.82) / np.maximum(cov, 0.0001)
    rep = blur(obs.astype(float), 0.275)
    local = blur(data, 0.275) / np.maximum(rep, 0.0001)
    estimate = np.where(obs, 0.77 * data + 0.23 * local, interp)
    score = np.maximum(0.91 * obs, 0.85 * smooth(cov, 0.021, 0.72))
    score *= smooth(abs(z - estimate), 2.0, 0.75)
    z += score * (estimate - z)
    # Dark reef heads at the northern end of each bar, with a distinct
    # wet channel between. The dry height is a tide-dependent estimate.
    for x, y, u, v, h in [
        (1246, -406, 2.0, 2.12, 0.26),
        (1244, -409, 1.22, 1.37, 0.13),
        (1234, -411, 3.67, 6.0, 0.21),
        (1238, -417, 1.56, 2.5, 0.27),
        (1253, -418, 3.7, 1.8, 0.34),
        (1263, -416, 1.72, 2.32, 0.13),
    ]:
        z = np.maximum(
            z, h - 0.21 * (((E - x) / u) ** 2 + ((N - y) / v) ** 2) + 0.026 * b
        )
    # The stream bends across the foot of the pasture, with an outlet
    # narrowest between the dense stereo observations. Below the camera
    # the historical branch is set back from the modern parking spur.
    spine = (
        chart(
            N,
            [
                (-480, 1258),
                (-469, 1259),
                (-463, 1256),
                (-457, 1251),
                (-452, 1249),
                (-444, 1250),
                (-438, 1249.9),
                (-434, 1249.3),
                (-426, 1247.5),
                (-419, 1245.8),
                (-412, 1242),
                (-401, 1241),
            ],
        )
        + 0.22 * b
        + 0.30 * c
    )
    width = chart(
        N,
        [
            (-480, 0.6),
            (-460, 0.8),
            (-455, 1.1),
            (-451, 1.8),
            (-448, 1.93),
            (-443, 2.45),
            (-438, 1.72),
            (-429, 1.94),
            (-420, 1.9),
            (-410, 3.6),
            (-396, 4.9),
        ],
    )
    dist = np.abs(E - spine) - width * 0.994
    z -= (
        smooth(dist, 6.0, 0.95)
        * smooth(-N, 440, 458)
        * smooth(-N, 474, 462)
        * np.maximum(
            0, z - (0.31 + np.maximum(-N - 450, 0) * 0.151 + 0.18 * np.maximum(dist, 0))
        )
    )
    chan = -0.148 + 0.117 * smooth(-N, 440, 457) + 0.219 * np.maximum(0, dist + 0.36)
    z += (
        (np.minimum(z, chan) - z)
        * smooth(dist, 3.93, 0.08)
        * smooth(N, -460, -450)
        * smooth(N, -396, -410)
    )
    # Grade the southeast shoulder from the wire posts and the exposed
    # western cheek. Keep the buried rock toe well below the skyline.
    grassLine = chart(
        E,
        [
            (1251, -462),
            (1257, -456),
            (1264, -449.3),
            (1268, -442.8),
            (1271, -440.5),
            (1276, -437.8),
            (1281, -436.2),
            (1287, -434.6),
            (1292, -433.0),
        ],
    )
    upland = grassLine - N
    farm = (
        smooth(E, 1251, 1263)
        * smooth(E, 1293, 1281)
        * smooth(N, -463, -453)
        * smooth(upland, -5.6, 0.2)
    )
    target = (
        1.91
        + 0.126 * np.maximum(0, upland)
        + 0.34 * smooth(E, 1260, 1280)
        + 0.04 * b
        + 0.057 * c
    )
    target += 0.038 * np.maximum(0, upland - 8)
    z += farm * (np.minimum(z, target) - z)
    # The backward-facing slabs stand on the crest of the pasture,
    # not in the meadow. Use the stereo return up to their buried toe.
    slab = (
        smooth(N, -439.2, -435.6) * smooth(E, 1265.1, 1271.5) * smooth(cov, 0.05, 0.39)
    )
    z += slab * (np.maximum(0, estimate - 0.125) - z)
    z = blur(z, 0.304)
    z -= (
        smooth(N, -432, -427)
        * smooth(N, -420, -426)
        * smooth(cap, -0.4, 1.6)
        * smooth(z, 2.1, 3.4)
        * (0.13 + smooth(E, 1276, 1271) * 0.23)
    )
    western = (
        smooth(E, 1252, 1243)
        * smooth(E, 1221, 1242)
        * smooth(N, -469, -456)
        * smooth(N, -441, -450)
    )
    z -= 0.42 * western
    # The two shoulder breaks are resolved in both 170 and 172. Only
    # vary the uncovered far side. Leave measured slabs and wire intact.
    for x, y, r, t, h in [
        (1270.5, -426.9, 1.89, 2.41, -0.36),
        (1272.82, -425.4, 1.41, 1.85, 0.13),
        (1276.3, -426.6, 1.83, 2.57, -0.52),
    ]:
        z += h * np.exp(-(((E - x) / r) ** 2) - ((N - y) / t) ** 2) * (1.0 - 0.81 * cov)
    z += 0.185 * np.exp(-(((E - 1272.5) / 2.74) ** 2) - ((N + 412.4) / 2.94) ** 2)
    z += 0.146 * np.exp(-(((E - 1216.7) / 6.8) ** 2) - ((N + 421.5) / 2.7) ** 2)
    z += (
        0.06
        * c
        * smooth(E, 1264, 1271)
        * smooth(E, 1290, 1280)
        * smooth(N, -431, -426)
        * smooth(N, -415, -426)
    )
    # Intertidal microrelief, damp margins and sunlight-exposed basalt.
    z += 0.031 * a + 0.024 * b + 0.021 * c
    z = blur(z, 0.22)
    grass = smooth(dcliff, -0.23, 1.12) * smooth(dist, 1.0, 3.12)
    slope = np.hypot(*np.gradient(z, step))
    rock = (
        np.maximum(0.0, 1.0 - smooth(np.abs(cap - 1.24), 0.58, 3.5))
        * smooth(-N, 422, 427)
        * smooth(N, -448, -435)
    )
    rock = np.maximum(rock, smooth(slope, 0.31, 0.72) * smooth(z, 0.58, 1.4))
    rock = np.maximum(
        rock,
        smooth(-N, 432, 434)
        * smooth(N, -441, -437)
        * smooth(E, 1268, 1272)
        * smooth(E, 1289, 1283)
        * (0.51 + 0.24 * c + 0.14 * b),
    )
    green = smooth(cap, 0.11, 1.41) * smooth(N, -445, -430)
    grass = np.maximum(grass, green) * (1 - 0.82 * rock)
    grass = np.maximum(
        grass,
        smooth(z, 3.21, 3.52)
        * smooth(N, -437, -426)
        * smooth(E, 1267, 1275)
        * smooth(E, 1291, 1281),
    )
    # Recover stable vegetation in well-observed stereo cells.
    grass = np.maximum(
        grass,
        smooth(upland, 0.26, 1.37)
        * smooth(E, 1257, 1267)
        * smooth(E, 1297, 1289)
        * smooth(dist, 0.66, 3.2),
    )
    grass = np.maximum(
        grass,
        smooth(z, 3.04, 3.61)
        * smooth(N, -440, -428)
        * smooth(E, 1263, 1274)
        * smooth(E, 1283, 1278),
    )
    grass *= smooth(z, 1.37, 2.19)
    grain = (0.024 * a + 0.034 * b + 0.06 * c) * smooth(z, 0.68, 2.1)
    grass = blur((grass + grain).clip(0, 1), 0.28)
    rock = blur((rock + 0.6 * grain).clip(0, 1), 0.21)
    parent = G.height(E, N)
    weight = (
        smooth(E, e0 + 1, e0 + 19)
        * smooth(E, e1 - 1, e1 - 20)
        * smooth(N, n0 - 1, n0 - 30)
        * smooth(N, n1 + 1, n1 + 16)
    )
    for ident, width, coords in osm["roads"]:
        if ident not in (298939350, 372165162, 64526787):
            continue
        for p, q in zip(coords, coords[1:]):
            p = np.array(p)
            q = np.array(q)
            if max(p[0], q[0]) < e0 - 12 or min(p[0], q[0]) > e1 + 12:
                continue
            a0, b0 = q - p
            t = np.clip(
                ((E - p[0]) * a0 + (N - p[1]) * b0) / max(0.01, a0 * a0 + b0 * b0), 0, 1
            )
            margin = np.hypot(E - p[0] - a0 * t, N - p[1] - b0 * t) - width * 0.5
            weight = np.minimum(weight, smooth(margin, 1.65, 6.06))
    z = parent + weight * (z - parent)
    return parent, z, grass, rock, obs, data, pts, dist


def serial(layer):
    return base64.b64encode(zlib.compress(layer.tobytes(), 9)).decode()


def run(folder):
    parent, z, grass, rock, obs, data, pts, dist = shape()
    path = Path(folder)
    path.mkdir(exist_ok=True)
    unit = 0.04
    diff = np.rint((z - parent) / unit)
    print(
        "delta",
        diff.min(),
        diff.max(),
        "at",
        np.unravel_index(diff.argmax(), z.shape),
        "clip",
        ((diff < -127) | (diff > 127)).sum(),
    )
    delta = np.int8(diff.clip(-127, 127))
    cover = np.uint8(np.rint(np.stack([grass, rock], -1) * 15) * 17)
    tile = dict(
        kind="town-foreshore",
        e=e0,
        n=n0,
        nx=NX,
        ny=NY,
        pitch=step,
        parent=1,
        insets=[2],
        unit=unit,
        offsets=serial(delta),
        cover=serial(cover),
    )
    (path / "foreshore.json").write_text(json.dumps(tile, separators=(",", ":")) + "\n")
    out = parent + unit * delta
    for label, a in [("parent", parent), ("current", out)]:
        zz = a[obs] - data[obs]
        print(
            label,
            "stereo bins",
            len(zz),
            "median / p90 abs residual",
            np.percentile(abs(zz), [50, 90]),
            "max",
            abs(zz).max(),
        )
        for k, p in list(read(HERE / "stations.json")["projections"].items())[:2]:
            e, n, h = centre(np.array(p))
            i, j = round((e - e0) / step), round((n0 - n) / step)
            print("clearance", k, h - a[j, i])
    np.savez(
        "cand.npz", parent=parent, z=out, cover=cover, obs=obs, data=data, dist=dist
    )
    im = np.uint8(
        np.where(
            (out < 0)[:, :, None],
            np.clip(np.array([170, 95, 38]) + out[:, :, None] * [16, 9, 5], 0, 255),
            np.clip(
                np.array([102, 131, 151])
                - grass[:, :, None] * [68, 0, 64]
                - rock[:, :, None] * [32, 47, 56],
                0,
                255,
            ),
        )
    )
    im = np.uint8(
        im.astype(float)
        * np.clip(
            1.09
            - 0.75 * np.gradient(out, axis=1)[:, :, None]
            + 0.33 * np.gradient(out, axis=0)[:, :, None],
            0.58,
            1.43,
        )
    )
    cv2.imwrite(
        "profile.jpg", cv2.resize(im, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    )


U0, V0 = 1226.0, -400.0
W, H, S = 1024, 768, 0.0625


def sample(img, x, y):
    import scipy.ndimage as ndi

    return ndi.map_coordinates(img, [y, x], order=1, mode="nearest", prefilter=False)


def material(k, coords, lens):
    uv = inverse(coords.copy().astype("f"), lens)
    img = cv2.imread(str(photo(k)), 0).astype("f")
    low = cv2.GaussianBlur(img, (31, 31), 5.07)
    high = cv2.GaussianBlur(img, (81, 81), 13.4)
    source = sample(img, *uv.T)
    ref = 0.58 * sample(low, *uv.T) + 0.42 * sample(high, *uv.T)
    delta = (source - ref) / np.maximum(ref, 42)
    return source, ref, delta


def gather():
    d = np.load("block.npz")
    M = d["M"]
    px = d["r"]
    qx = d["l"]
    e, n, z = M.T
    ground = np.load("cand.npz")
    height = ground["z"].astype("f")
    h = sample(height, (e - e0) / step, (n0 - n) / step)
    cov = sample(ground["obs"].astype("f"), (e - e0) / step, (n0 - n) / step)
    w = np.float32(read(HERE / "stations.json")["radial"])
    a, b, r = material(170, px, w)
    c, d, s = material(172, qx, w)
    # Reject water, inconsistent matches, fence posts and projected relief.
    good = (
        (z > 0.09)
        & (z < 4.17)
        & (e > U0)
        & (e < U0 + W * S)
        & (n < V0)
        & (n > V0 - H * S)
    )
    good &= (a > 15) & (c > 15) & (a < 249) & (c < 249) & (abs(r - s) < 0.38)
    good &= (
        ((n > -438.1) | (e < 1264.2)) & ((qx[:, 1] < 2080) | (e >= 1269)) & (cov > 0.06)
    )
    residual = np.clip(0.49 * r + 0.51 * s, -0.68, 0.68)
    agree = smooth(np.abs(r - s), 0.35, 0.07) * smooth(np.abs(z - h), 0.38, 0.09)
    quality = agree * good * smooth(cov, 0.07, 0.86)
    gx = (e - U0) / S - 0.5
    gy = (V0 - n) / S - 0.5
    ix = np.floor(gx).astype(int)
    iy = np.floor(gy).astype(int)
    out = np.zeros(W * H, "f")
    den = out.copy()
    for i, j in [(0, 0), (0, 1), (1, 0), (1, 1)]:
        index = ix + i + W * (iy + j)
        weight = quality * (1.0 - abs(gx - ix - i)) * (1.0 - abs(gy - iy - j))
        k = (weight > 1.0e-5) & (index >= 0) & (index < W * H)
        out += np.bincount(index[k], weights=(residual * weight)[k], minlength=W * H)
        den += np.bincount(index[k], weights=weight[k], minlength=W * H)
    out = out.reshape(H, W)
    den = den.reshape(H, W)

    def filt(a, b, r):
        return cv2.GaussianBlur(a, (0, 0), r) / np.maximum(
            0.0002, cv2.GaussianBlur(b, (0, 0), r)
        )

    x = filt(out, den, 0.46)
    lo = filt(out, den, 5.25)
    mask = cv2.GaussianBlur(np.minimum(den, 1), (0, 0), 2.2)
    broad = filt(out, den, 1.12)
    detail = x * smooth(den, 0.001, 0.17) + broad * smooth(den, 0.17, 0.001) - lo
    detail = detail * smooth(mask, 0.054, 0.44)
    detail -= cv2.GaussianBlur(detail, (0, 0), 12.5)
    # Quantize signed local contrast to 31 steps. Unobserved area is zero.
    chart = np.int8(np.clip(np.rint(detail * 26.0), -15, 15))
    chart[:4] = chart[-4:] = chart[:, :4] = chart[:, -4:] = 0
    print(
        "accepted",
        (quality > 0.15).sum(),
        "weighted support",
        (mask > 0.26).sum(),
        "std",
        float(chart[chart != 0].std()),
        "encoded",
        len(serial(chart)),
        flush=True,
    )
    cv2.imwrite("observed.jpg", np.uint8(chart.astype(float) * 7 + 128))
    return chart


def pack(folder):
    p = Path(folder) / "foreshore.json"
    tile = read(p)
    tile["contrast"] = serial(gather())
    p.write_text(json.dumps(tile, separators=(",", ":")) + "\n")
