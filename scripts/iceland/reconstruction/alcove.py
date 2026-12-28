"""Fit an overhanging wall, then project *static* reflectance onto it.

The wall is a 2.5D range surface in a vertical, diagonal coordinate frame.
It is separate from the horizontal terrain. The upper return, west seam,
partly hidden toe and unreconstructed gaps are estimates. Outlier weights,
surface support and invisible pixels are kept separate.

The two derived assets alcove.json and alcove.webp are CC BY-SA 4.0.
See THIRD-PARTY.txt for the source photographs and changes.
"""

import base64
import json
import subprocess
import zlib
from pathlib import Path

import cv2
import numpy as np
from alcove_hill import surface as dry_terrace
from alcove_match import IMAGES, check
from alcove_profile import PITCH, U0, U1, en, section, station
from alcove_views import OUTPUT, SIZE, matrix
from banks import smooth
from depth import depth, visibility
from elbow import scan as range_samples
from elbow_color import shoulder
from geo import ROOT, Ground
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

WEB = ROOT / "web/iceland"
WIDTH = 1 + round((U1 - U0) / PITCH)
FRONT = 140
BACK = 42
HEIGHT = FRONT + BACK + 1
UNIT = 0.002
CREDIT = (
    "Manuelarosi, Snæfellsnes 2025 02, Jakub Hałun, Kirkjufellsfoss 20230505 1402 5192 "
    "(CC BY-SA 4.0), Koushik C, Views like this and Joe deSousa, Kirkjufellsfoss (CC0). "
    "Adapted by triangulation, fitting, masking and projection. Terrain return inferred. "
    "CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/"
)
# In the 3840-wide reverse photo, relative to (1580,450). The yellow
# construction line cuts diagonally across the left side. Keep all
# construction equipment, snow, people, flowing water and sky out.
NORTH = np.array(
    [
        [196, 330],
        [262, 259],
        [307, 230],
        [381, 164],
        [438, 114],
        [551, 108],
        [682, 83],
        [764, 52],
        [821, 46],
        [912, 43],
        [979, 49],
        [1019, 91],
        [1008, 145],
        [961, 176],
        [989, 229],
        [1082, 277],
        [1083, 303],
        [1052, 343],
        [1027, 405],
        [1007, 496],
        [985, 602],
        [922, 641],
        [847, 670],
        [790, 673],
        [698, 667],
        [609, 640],
        [544, 604],
        [433, 609],
        [353, 544],
        [221, 533],
    ]
) + [1580, 450]
# The east view naturally covers the other side of the corner.
EAST = np.array(
    [
        [844, 1651],
        [925, 1645],
        [1033, 1683],
        [1165, 1656],
        [1360, 1685],
        [1574, 1733],
        [1723, 1784],
        [1848, 1825],
        [1949, 1862],
        [1957, 1939],
        [1919, 2043],
        [1897, 2089],
        [1716, 2091],
        [1479, 2106],
        [1406, 2070],
        [1308, 2006],
        [1163, 1961],
        [1034, 1932],
        [941, 1842],
    ]
)


def terrain():
    g = Ground(True)
    patch = json.loads((WEB / "overlook-bank.json").read_text())
    step, x, y, _, _, a = g.layers[3]
    assert step == patch["pitch"]
    shape = (patch["ny"], patch["nx"])
    raw = zlib.decompress(base64.b64decode(patch["correction"]))
    diff = np.frombuffer(raw, dtype="<i2").reshape(shape) * patch["unit"]
    left = round((patch["e"] - x) / step)
    top = round((y - patch["n"]) / step)
    a[top : top + shape[0], left : left + shape[1]] += diff
    return g.height


def prior(u, h):
    d, _, foot = section(u)
    # Vertical joints, a darker recessed band and the stepped corner
    # under the low turf lip. Stereo overrides this prior in covered areas.
    ledge = smooth(-7.0, -4.78, u) * smooth(-1.24, -2.81, u)
    d += ledge * (0.38 * smooth(18.0, 16.0, h) - 1.33 * smooth(19.61, 20.86, h))
    d += (
        0.42 * smooth(18.48, 19.92, h) * smooth(-2.65, -1.43, u) * smooth(1.81, 0.63, u)
    )
    d += 0.125 * np.sin(4.6 * h + 0.75 * u) * smooth(17.02, 19.84, h)
    d += 0.109 * np.cos(3.73 * u + 0.29 * h)
    d -= 0.23 * np.exp(-(((h - foot - 1.28) / 0.42) ** 2))
    d += 0.35 * smooth(foot + 1.32, foot - 0.75, h)
    return d


def filter_points(data):
    x, y, z = data["xyz"].T
    u, v = station(x, y)
    p = data["measure"]
    _, lip, foot = section(u)
    mask = (u > U0) & (u < U1) & (z < lip + 0.56) & (z > foot - 0.12)
    mask &= abs(v - prior(u, z)) < 1.42
    j = np.flatnonzero(mask)
    uv = np.c_[u[j], z[j]]
    d, i = cKDTree(uv).query(uv, k=16, distance_upper_bound=0.35)
    dep = np.r_[v[j], np.nan][i]
    dmed = np.nanmedian(dep, axis=1)
    keep = (abs(dmed - v[j]) < 0.18) & (d[:, 6] < 0.169)
    j = j[keep]
    # A cropped vegetation or metal rim is never a photometric sample.
    weight = np.minimum(1.0, p[j, 4] * 1.68) * np.exp(-0.42 * p[j, 5] ** 2)
    return np.stack([u[j], z[j], v[j], weight], axis=1)


def fit(points, u, h):
    # Coarse-to-fine residual. A measured patch influences only a small
    # neighbourhood, avoiding stripes between the separated cliff bands.
    x, y, d, w = points.T
    step = 0.05
    xmax, ymax = 401, 246
    jj, ii = np.mgrid[:ymax, :xmax]
    base = prior(ii * step + U0, jj * step + 10.25)
    sx = (x - U0) / step
    sy = (y - 10.25) / step
    ix = np.clip(np.rint(sx).astype(int), 0, xmax - 1)
    iy = np.clip(np.rint(sy).astype(int), 0, ymax - 1)
    residual = np.zeros_like(base)
    support = np.zeros_like(base)
    for sigma, limit in [(8.2, 0.95), (3.23, 0.41), (1.41, 0.23), (0.75, 0.092)]:
        pred = map_coordinates(base + residual, [sy, sx], order=1, mode="nearest")
        diff = d - pred
        weight = w / (1.0 + (diff / limit) ** 2)

        def grid(value):
            a = np.bincount(iy * xmax + ix, weights=value, minlength=base.size)
            return gaussian_filter(a.reshape(base.shape), sigma)

        amount = grid(weight)
        residual += grid(weight * diff) / (amount + 0.046)
        if sigma == 1.41:
            support = smooth(0.015, 0.331, amount)

    def sample(field):
        return map_coordinates(
            field, [(h - 10.25) / step, (u - U0) / step], order=1, mode="nearest"
        )

    return prior(u, h) + sample(residual), sample(support)


def roughness(u, h, support):
    # Cellular fissures only between measured ridges. Unlike white noise
    # on a tessellation these keep their direction over multiple faces.
    i, j = np.mgrid[-20:23, -4:47]
    rng = np.random.default_rng(1723)
    centres = np.c_[
        (j.ravel() + rng.uniform(-0.37, 0.37, j.size)) * 0.42 - 7.7,
        (i.ravel() + rng.uniform(-0.38, 0.38, i.size)) * 0.66 + 17.34,
    ]
    levels = rng.normal(0, 0.044, len(centres))
    pos = np.stack(
        [
            u + 0.082 * np.cos(0.66 * h) + 0.084 * (h - 16.0),
            h + 0.037 * np.sin(2.86 * u),
        ],
        axis=-1,
    )
    d, k = cKDTree(centres).query(pos, k=2)
    fissure = 1.0 - smooth(0.008, 0.114, d[:, :, 1] - d[:, :, 0])
    shell = 0.031 * np.cos(6.3 * u - 0.32 * h) * np.sin(5.17 * h + 0.66 * u)
    fold = 0.049 * np.cos(3.47 * u + 0.33 * h) + 0.074 * np.sin(4.27 * h + 0.71 * u)
    chips = shell + fold + levels[k[:, :, 0]] - 0.086 * fissure
    return (0.86 - 0.78 * support) * chips


def build(height, data):
    points = filter_points(data)
    # The other wall cuts diagonally across this chart. The oblique shots
    # see behind the outer edge. Fit the overlap in both parameterisations,
    # otherwise the inferred wing shadows the freshly reconstructed notch.
    xyz, _ = range_samples()
    e, n, z, w = xyz.T
    a, b = station(e, n)
    take = (a > U0) & (a < -3.15) & (z < section(a)[1] + 0.37)
    oblique = np.c_[a[take], z[take], b[take], w[take]]
    axis = np.linspace(U0, U1, WIDTH)
    distance, lip, foot = section(axis)
    lip += 0.043 * np.sin(axis * 3.17) + 0.031 * np.sin(6.12 * axis + 2.08)
    u, q = np.meshgrid(axis, np.linspace(0, 1, FRONT + 1))
    h = (1.0 - q) * (foot - 1.75) + q * lip
    v, s = fit(points, u, h)
    side, support = fit(np.vstack([points, oblique]), u, h)
    join = smooth(-2.91, -3.47, u) * smooth(0.05, 0.39, support)
    v += join * (side - v)
    s = np.maximum(s, support * join)
    # Place the closure a little behind the denser side chart. Preserve
    # the north-facing crag and the crest where this is the only surface.
    seat = smooth(-4.53, -5.79, u) * smooth(20.7, 20.06, h)
    # The underside of the projecting slab is in the second chart. Its
    # measured return is markedly deeper than the bank directly above it.
    low = smooth(-5.56, -6.48, u) * smooth(16.82, 15.57, h)
    v -= 0.26 * seat + 0.82 * low
    # Carry the buried end *behind* the entire measured vertical wall
    # before draping the edge down to the river bed. Otherwise its closing
    # strip crosses the hollow under the projecting rock like a thin fin.
    v -= 1.56 * smooth(-5.71, -7.49, u)
    # The hidden heel runs behind the observed face, not out over the
    # basin. Stagger it towards the floor before closing the bottom row.
    heel = smooth(-3.19, -4.48, u) * smooth(16.01, 14.32, h)
    v -= heel * (
        0.83 + 0.23 * smooth(14.14, 12.3, h) - 0.085 * np.sin(5.67 * u + 1.4 * h)
    )
    # A sharp multi-view ridge can span six to eight times the nominal
    # pitch inside one cell. Round the two most oblique creases just
    # enough for the mesh and its texture footprint to agree.
    ridge = smooth(-6.57, -5.18, u) * smooth(-4.03, -4.88, u) * smooth(17.46, 19.04, h)
    v += 0.62 * ridge * (gaussian_filter(v, (0.97, 1.3)) - v)
    # Conform the lower and lateral returns beneath the terrain. The bank
    # to the NW is already measured by the separate two-view brink plate.
    edge = smooth(U0, U0 + 2.35, u) * smooth(U1, U1 - 2.59, u)
    v += roughness(u, h, s)
    v -= 0.77 * (1 - edge)
    x, y = en(u, v)
    bowl = height(x, y)
    h -= smooth(0.182, 0.0, q) * np.maximum(0, h - bowl + 0.27)
    h -= (1.0 - edge) * np.maximum(0, h - bowl + 0.18)
    # Carry the coarse upper edge back into the ground. Exclude gravel,
    # ropes and the new platform from the colour of this unseen return.
    crest = v[-1]
    end = np.minimum(
        gaussian_filter(crest, 6.0) - 2.33, np.minimum(distance - 2.19, -3.6)
    )
    end = np.maximum(end, crest - 4.1)
    a, t = np.meshgrid(axis, np.arange(1, BACK + 1) / BACK)
    d = crest + (end - crest) * t
    tx, ty = en(a, d)
    # Do not follow the vertical cut in the underlying height field
    # along the top: terraced turf closes over the cut before dropping
    # below the intact bank behind it. Smooth only the hidden rim.
    rim = gaussian_filter(h[-1], 6.8)
    rock = h[-1] + smooth(0.0, 0.49, t) * (rim - h[-1])
    rock += 0.071 * np.sin(1.26 * a + 3.45 * d) * np.sin(np.pi * t)
    rock += 0.109 * np.cos(1.81 * a - 2.71 * d) * np.sin(np.pi * t)
    rock += 0.074 * np.sin(4.3 * a + 4.6 * d) * np.sin(np.pi * t)
    rock += 0.023 * np.sin(9.86 * a + 11.51 * d) * np.sin(np.pi * t)
    ground = height(tx, ty)
    goal = gaussian_filter(ground[-1], 5)[None, :] - 0.12
    top = rock + smooth(0.07, 0.91, t) * (goal - rock)
    top += smooth(0.75, 1.0, t) * (ground - top - 0.28)
    top -= 0.11 * np.sin(4.12 * a + 2.85 * d) * t * (1.0 - t)
    top += 0.055 * np.cos(4.72 * a + 1.19 * d) * np.sin(np.pi * t)
    # Top and face have different capture dates and slightly different
    # vertical references. Preserve the front edge, ease into the 2026
    # oblique pair only after the narrow moss cap and keep the closure.
    surveyed, weight = dry_terrace(tx, ty)
    blend = weight * smooth(0.021, 0.34, t) * smooth(0.96, 0.73, t)
    top += blend * np.clip(surveyed - top, -0.65, 0.94)
    relief = 0.027 * np.sin(10.57 * a + 6.42 * d) * np.sin(6.61 * d - 2.69 * a)
    relief += 0.054 * np.cos(3.81 * a + 1.46 * d) * np.cos(3.12 * d - 4.47 * a)
    top += relief * np.sin(np.pi * t)
    # Ensure the closure under the high landing never passes through it.
    top -= smooth(0.018, 0.3, t) * smooth(2.1, 3.9, tx) * np.maximum(top - 21.36, 0.0)
    top -= smooth(1.24, 0.18, np.minimum(a - U0, U1 - a)) * np.maximum(
        0.0, top - ground + 0.17
    )
    v = np.vstack([v, d])
    h = np.vstack([h, top])
    s = np.vstack([s, np.zeros_like(t)])
    raw = np.rint(np.stack([v, h], axis=-1) / UNIT).astype("<i2")
    v, h = (raw.astype("f") * UNIT).transpose(2, 0, 1)
    e, n = en(axis[None, :], v)
    grid = np.stack([e, n, h], axis=-1).astype("f")
    account(OUTPUT / "measure.json", data, grid, s, points)
    print(
        "samples",
        len(points),
        "front vertices supported",
        int((s > 0.38).sum()),
        "of",
        (FRONT + 1) * WIDTH,
    )
    print("e,n,h", grid.min((0, 1)), grid.max((0, 1)))
    # 2D delta coding of depth and height, not texture or world positions.
    values = raw.copy()
    values[:, 1:] -= values[:, :-1]
    values[1:] -= values[:-1]
    return (
        grid,
        s,
        {
            "credit": CREDIT,
            "start": U0,
            "step": PITCH,
            "scale": UNIT,
            "nx": WIDTH,
            "ny": HEIGHT,
            "front": FRONT,
            "vh": base64.b64encode(zlib.compress(values.tobytes(), 9)).decode(),
        },
    )


def account(name, data, grid, s, points):
    # Compare fitted to measured depth at the original local coordinates.
    u, v = station(grid[:, :, 0], grid[:, :, 1])
    pos = np.c_[points[:, 0], points[:, 1]]
    param = np.c_[u[: FRONT + 1].ravel(), grid[: FRONT + 1, :, 2].ravel()]
    close, k = cKDTree(param).query(pos)
    est = v[: FRONT + 1].ravel()[k]
    diff = np.abs(est - points[:, 2])
    visible = close < 0.071
    out = {
        "unit": "m",
        "metric": "Internal fit to locally filtered triangulated points. Includes prior and seams.",
        "triangulated": len(data["xyz"]),
        "filtered": len(points),
        "near_vertex": int(visible.sum()),
        "supported_vertices": int((s > 0.38).sum()),
        "q50_90_99": np.percentile(diff[visible], [50, 90, 99]).round(4).tolist(),
    }
    name.write_text(json.dumps(out, indent=2) + "\n")
    print(out)


def material(grid, s, data):
    """Photometric fusion in the parameterisation of the *final* mesh.

    For each surface sample estimate albedo, selecting only dry, visible
    views. The alpha channel is the validity of the measurement. No
    billboard, panorama or observation-camera transform is used at runtime.
    """
    cv2.setNumThreads(3)
    nx = (WIDTH - 1) * 6
    ny = FRONT * 6
    u, v = np.meshgrid(
        (0.5 + np.arange(nx, dtype="f")) / 6, (0.5 + np.arange(ny, dtype="f")) / 6
    )

    def sample(field):
        return cv2.remap(field, u, v, cv2.INTER_LINEAR)

    surface = sample(grid)
    dy, dx = np.gradient(gaussian_filter(grid, (1.0, 1.0, 0)), axis=(0, 1))
    normal = sample(np.cross(dy, dx))
    normal /= np.maximum(1.0e-8, np.linalg.norm(normal, axis=-1, keepdims=True))
    measured = sample(s.astype("f"))
    evidence = 0.0
    value = 0.0
    count = 0.0
    for k in (145, 84):
        w, h = SIZE[k]
        image = cv2.imread(str(check(*IMAGES[k])))
        mask = np.zeros((h, w), np.uint8)
        poly = NORTH * w / 3840 if k == 145 else EAST
        cv2.fillPoly(mask, [np.rint(poly).astype("i4")], 1)
        P = matrix(k, data["north"] if k == 145 else data["east"]).astype("f")
        z = depth(grid, P, w, h)
        visible, x, y = visibility(surface, normal, P, z, epsilon=0.094)

        def fetch(a):
            return cv2.remap(a, x - 0.5, y - 0.5, cv2.INTER_LINEAR)

        boundary = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
        coverage = smooth(3, 18, fetch(boundary)) * smooth(0.058, 0.735, visible)
        # Independently exposed views. Conserve the edge contrast but
        # reduce the November skylight cast and June's deep shadow bias.
        color = fetch(image)[:, :, ::-1] / np.float32(255.0)
        luminance = color @ np.array([0.295, 0.584, 0.121], "f")
        high = np.maximum(0, luminance - 0.5)
        if k == 145:
            color = color * [1.043, 1.0, 0.926]
            color = (color * 0.92 + 0.039) - high[:, :, None] * 0.19
            coverage *= 0.77 + 0.23 * measured
            weight = coverage * 1.52
        else:
            color = color * [1.22, 1.165, 1.158] + 0.049
            coverage *= 0.23 + 0.77 * measured
            weight = coverage * (0.47 + 0.53 * smooth(0.39, 0.85, normal[:, :, 0]))
        evidence = np.maximum(evidence, coverage)
        value += color * weight[:, :, None]
        count += weight
        print(k, "reprojection coverage", np.count_nonzero(coverage > 0.4))
    rgb = value / np.maximum(0.0001, count[:, :, None])
    valid = smooth(0.052, 0.86, evidence)
    shoulder(grid, rgb, valid)
    # Reject stretched footprints even where the photo reports high
    # confidence. Adjacent cells can face completely different cameras.
    edges = np.maximum(
        np.linalg.norm(np.gradient(grid, axis=1), axis=2),
        np.linalg.norm(np.gradient(grid, axis=0), axis=2),
    )
    reject = smooth(0.118, 0.265, sample(gaussian_filter(edges, 0.84)))
    side = smooth(-20.86, -18.32, surface[:, :, 1])
    valid *= 1.0 - 0.964 * reject * side
    # Extrapolate two texels at UV boundaries to protect mipmaps.
    dist, ids = distance_transform_edt(valid < 0.16, return_indices=True)
    rgb[dist > 0] = rgb[tuple(ids)][dist > 0]
    rgba = np.dstack((rgb, valid))
    raw = np.rint(np.clip(rgba[::-1], 0.0, 1.0) * 255).astype("u1")
    path = WEB / "alcove.webp"
    ok, packed = cv2.imencode(
        ".png", raw[:, :, [2, 1, 0, 3]], [cv2.IMWRITE_PNG_COMPRESSION, 1]
    )
    if not ok:
        raise ValueError("Invalid packed response map")
    buffer = OUTPUT / "map.png"
    buffer.write_bytes(packed.tobytes())
    try:
        subprocess.run(
            [
                "cwebp",
                "-quiet",
                "-q",
                "93",
                "-m",
                "6",
                "-alpha_q",
                "91",
                "-o",
                str(path),
                str(buffer),
            ],
            check=True,
        )
    finally:
        buffer.unlink()
    print(path.name, path.stat().st_size, "texels", int((valid > 0.18).sum()))


def run():
    data = np.load(OUTPUT / "south.npz")
    grid, s, record = build(terrain(), data)
    (WEB / "alcove.json").write_text(json.dumps(record, separators=(",", ":")) + "\n")
    subprocess.run(["node", Path(__file__).with_name("overlook-mesh.cjs")], check=True)
    material(grid, s, data)
    print("chart", WIDTH, HEIGHT, "vertices", WIDTH * HEIGHT)


if __name__ == "__main__":
    run()
