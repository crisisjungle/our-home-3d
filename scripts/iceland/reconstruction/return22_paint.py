"""Reproject the measured outward faces. Leave unknown and moving surfaces uncovered."""

from scipy.ndimage import map_coordinates
import cv2, numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt
from basin_color import coating, chart, blur, normals, smooth
from basin_samples import cameras, dims, radial, pixels, P
from basin_match import IMAGES, check
from orthomosaic import resample
from depth import visibility, triangle_depth

import subprocess

cv2.setNumThreads(3)


def mesh(folder, name):
    return np.fromfile(folder / f"{name}.bin", "<f4").reshape(-1, 3, 3)


def raster(t, n0, z0, w, h, k=64, top=False):
    g = t if not top else t[:, :, [2, 0, 1]]
    g = g[
        (g[:, :, 1].max(axis=1) > n0)
        & (g[:, :, 1].min(axis=1) < n0 + w / k)
        & (g[:, :, 2].max(axis=1) > z0 - h / k)
        & (g[:, :, 2].min(axis=1) < z0)
    ]
    points = (g[:, :, [1, 2]] - [n0, z0]) * [k, -k] - 0.5
    lo = np.maximum(np.ceil(points.min(1)).astype(int), 0)
    hi = np.minimum(np.floor(points.max(1)).astype(int) + 1, [w, h])
    size = np.maximum(hi - lo, 0)
    counts = np.prod(size, axis=1)
    rows = np.repeat(np.arange(len(g), dtype="i"), counts)
    p, q, r = points.transpose(1, 0, 2)
    x1, y1 = (q - p).T
    x2, y2 = (r - p).T
    offsets = (np.arange(len(rows)) - (counts.cumsum() - counts)[rows]).astype("i")
    x = lo[rows, 0] + offsets % size[rows, 0]
    y = lo[rows, 1] + offsets // size[rows, 0]
    det = x1 * y2 - x2 * y1
    dx = x - p[rows, 0]
    dy = y - p[rows, 1]
    with np.errstate(divide="ignore", invalid="ignore"):
        a = (dx * y2[rows] - dy * x2[rows]) / det[rows]
        b = (dy * x1[rows] - dx * y1[rows]) / det[rows]
        active = (a >= -1e-6) & (b >= -1e-6) & (a + b <= 1.000001)
    v = g[rows[active], :, 0]
    e = v[:, 0] + a[active] * (v[:, 1] - v[:, 0]) + b[active] * (v[:, 2] - v[:, 0])
    u = np.full((h, w), -1.0e5, "f")
    np.maximum.at(u, (y[active], x[active]), e)
    return u


def bank(raw, occ, source):
    # Exclude water, bright sky and patches above the cliff lip.
    rgb = raw.astype("f")
    r, g, b = rgb.transpose(2, 0, 1)
    y = 0.26 * r + 0.56 * g + 0.18 * b
    warm = smooth(-4.0, 6.0, np.minimum(g - b + 3.0, r - b + 2.0))
    dark = 0.81 * smooth(123.0, 51.0, y) * smooth(-11.0, -0.3, r - b)
    wet = np.maximum(warm, dark) * smooth(181.0, 143.0, y) * smooth(8.0, 21.0, y)
    wet *= smooth(164.0, 109.0, b) * smooth(0.05, 0.38, occ)
    if source == 106:
        wet *= smooth(147.0, 109.0, b)
    return gaussian_filter(wet, 0.81)


def face(tag):
    t = mesh(tag, "bank")
    e = raster(t, 13.25, 9.5, 240, 416)
    z = 9.5 - (np.arange(416) + 0.5) / 64
    n = 13.25 + (np.arange(240) + 0.5) / 64
    N, Z = np.meshgrid(n, z)
    accept = (e > 58.5) & (e < 62.51) & (N < 16.95)
    d, ii = distance_transform_edt(~accept, return_indices=True)
    E = e[ii[0], ii[1]]
    grid = np.dstack([E, N, Z]).astype("f")
    norm = normals(grid)
    cover = smooth(13.55, 13.92, N) * smooth(16.9, 16.5, N) * smooth(3.23, 4.22, Z) * smooth(9.08, 8.75, Z)
    support = smooth(58.76, 60.14, E) * smooth(0.1, 0.92, gaussian_filter(accept.astype("f"), 2.33))
    weight = cover * support
    mix = np.zeros_like(grid)
    score = np.zeros_like(e)
    scene = np.vstack([t, mesh(tag, "sill")])
    for k, gain in [(83, 0.91), (84, 1.3), (106, 0.76)]:
        check(*IMAGES[k])
        p = cameras()[k]
        w, h = dims(k)
        A = P(k, p).astype("f")
        dep = triangle_depth(scene, A, w, h)
        occ, u, v = visibility(grid, norm, A, dep, epsilon=0.092, edge=18)
        uv = radial(k, p, np.dstack([u, v])).astype("f")
        raw = cv2.remap(pixels(k), uv - 0.5, None, cv2.INTER_CUBIC)[:, :, ::-1]
        valid = bank(raw, occ, k)
        v = weight * gain * valid * valid
        score += v
        mix += coating(k, raw) * v[:, :, None]
        print("camera", k, int((v > 0.26).sum()), flush=True)
    mix /= np.maximum(1e-6, score[:, :, None])
    valid = smooth(0.075, 0.69, score)
    sm = blur(valid, 2.18)
    detail = blur(mix * valid[:, :, None], 2.18) / np.maximum(sm[:, :, None], 0.091)
    mix += 0.48 * np.clip(mix - detail, -0.13, 0.125) * smooth(0.14, 0.56, sm)[:, :, None]
    return chart(np.clip(mix, 0.033, 0.8), valid)


def deck():
    m = resample(
        (360, 456), ["valley", "falls-probe", "lower-probe", "lower-detail", "lower"], 51.0, 25.75, 1 / 24
    )
    r, g, b, a = m.astype("f").transpose(2, 0, 1)
    y = 0.27 * r + 0.55 * g + 0.18 * b
    N, E = np.mgrid[0:360, 0:456].astype("f")
    E = 51.0 + (E + 0.5) / 24
    N = 25.75 - (N + 0.5) / 24
    warm = smooth(-1.0, 10.0, np.minimum(r - b, g - b + 5))
    land = smooth(0.026, 0.18, (r + g - 2 * b) / (g + r + 2))
    white = smooth(234.0, 206.0, y) * smooth(22.0, 58.0, y)
    cut = smooth(10.84, 11.38, N) * smooth(68.91, 68.13, E)
    valid = smooth(0.13, 0.76, blur((0.49 * warm + 0.67 * land) * white * smooth(239.0, 254.0, a), 1.04))
    valid *= cut
    small = blur(y, 6.2)
    grey = 0.72 * small + 1.09 * (y - small) + 0.47 * (y - blur(y, 0.88))
    grass = smooth(13.0, 47.0, g - b) * smooth(33.0, 1.0, r - g)
    rgb = np.dstack([grey + 0.67 * (r - y) - 10 * grass, grey + 0.82 * (g - y), grey + 0.57 * (b - y) + 4.0])
    return chart(np.clip(rgb, 19.0, 205.0) / 255.0, valid)


def pack(tag, old):
    out = tag
    assert np.max(old[640:1104, 0:850, 3]) == 0
    edge = cv2.resize(face(tag), (150, 260), interpolation=cv2.INTER_AREA)
    for name, x, y, panel in [
        ("bank", 32, 656, edge),
        ("deck", 232, 672, cv2.resize(deck(), (304, 240), interpolation=cv2.INTER_AREA)),
    ]:
        panel[..., 3] = np.round(panel[..., 3].astype("f") / 15) * 15
        old[y : y + panel.shape[0], x : x + panel.shape[1]] = panel
        print(name, panel.shape, int(np.sum(panel[..., 3] > 160)))
    tmp = out / "reduced.png"
    cv2.imwrite(str(tmp), old[:, :, [2, 1, 0, 3]], [cv2.IMWRITE_PNG_COMPRESSION, 1])
    subprocess.run(
        ["cwebp", "-quiet", "-q", "94", "-m", "6", "-alpha_q", "93", str(tmp), "-o", str(out / "piers.webp")],
        check=True,
    )
    tmp.unlink()


def screen(tag, old):
    g = np.fromfile(tag / "slab.bin", "<f4").reshape(-1, 372, 3)[:, :, [0, 2, 1]]
    c = np.fromfile(tag / "chart.bin", "<f4").reshape(-1, 372, 3)
    # Coordinates are in the original pre-registration station frame.
    z, s = np.mgrid[0:662, 0:1320].astype("f")
    z = 9.8 - z * 0.01
    s = s * 0.01 - 5.8
    x = (s + 5.8) / 0.04 + 21
    top = map_coordinates(c[27, :, 1] * 8.0 + 1.805, [x], order=1)
    r = (top - z) / (top - 1.72) * 170 + 27
    take = z < top + 0.027
    grid = np.stack(
        [map_coordinates(g[..., i], [np.maximum(r, 27), x], order=1) for i in range(3)], -1
    ).astype("f")
    norm = normals(grid)
    # Retain measured full-resolution colour on the outward face.
    g0 = mesh(tag, "sill")
    g1 = mesh(tag, "bank")
    scene = np.ascontiguousarray(np.vstack([g0, g1]), "f")
    score = 0.0
    mix = np.zeros_like(grid)
    for k, gain in [(83, 1.18), (84, 1.39), (106, 0.63)]:
        check(*IMAGES[k])
        p = cameras()[k]
        w, h = dims(k)
        A = P(k, p).astype("f")
        dep = triangle_depth(scene, A, w, h)
        occ, u, v = visibility(grid, norm, A, dep, epsilon=0.067, edge=17)
        uv = radial(k, p, np.dstack([u, v])).astype("f")
        raw = cv2.remap(pixels(k), uv - 0.5, None, cv2.INTER_CUBIC)[:, :, ::-1]
        valid = bank(raw, occ, k) * take
        if k != 83:
            valid *= s < 3.78
        v = gain * valid**1.75
        score = score + v
        mix += coating(k, raw) * v[:, :, None]
        print("camera", k, int((v > 0.21).sum()), flush=True)
    mix /= np.maximum(1e-6, score[:, :, None])
    valid = smooth(0.07, 0.71, score)
    sm = blur(valid, 2.18)
    detail = blur(mix * valid[:, :, None], 2.18) / np.maximum(sm[:, :, None], 0.091)
    mix += 0.39 * np.clip(mix - detail, -0.16, 0.16) * smooth(0.14, 0.56, sm)[:, :, None]
    mapped = chart(np.clip(mix, 0.03, 0.79), valid)
    patch = old[:662, :1320]
    mask = smooth(-5.46, -4.89, s) * smooth(0.17, -0.27, s) * smooth(7.32, 7.71, z)
    # Only 83 sees the outer end. Do not transfer colour across the
    # grass boundary or into the hidden underside.
    extra = smooth(3.67, 4.12, s) * smooth(3.78, 4.61, z)
    mask = np.maximum(mask, extra)
    mapped[..., 3] = np.uint8(np.clip(17 * np.rint(mapped[..., 3].astype("f") / 17), 0, 255))
    out = patch * (1 - mask[:, :, None]) + mapped * mask[:, :, None]
    patch[:] = np.rint(out).astype("u1")
    path = tag / "sill.webp"
    ok, data = cv2.imencode(".webp", old[:, :, [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, 91])
    if not ok:
        raise ValueError("Sill encode failed")
    path.write_bytes(data.tobytes())
