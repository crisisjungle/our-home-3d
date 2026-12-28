"""The former Lesser Town Arsenal and the low house across the lane.

Extract only the steep roof of no. 76126. The lower annex is not a
continuation of it. Retain the original order and centimetre keys.
"""

import json, sys
from pathlib import Path
import numpy as np
import cv2 as cv
from plates import write_atlas, RES, fetch, roofs, axis, april_tile, spring_sample, rebalance
from photos import Bake
from sources import MeshData
from court_heights import fit

BOUNDS = [-139.0, -345.0, -6.0, -215.0]
AXES = {
    "A1": [[-82.8, -272.6], [-49.0, -289.45]],
    "A2": [[-94.9, -294.6], [-82.8, -272.6]],
    "A3": [[-101.75, -317.3], [-94.9, -294.6]],
    "A4": [[-49.0, -289.45], [-45.95, -322.4]],
    "Y2": [[-102.6, -256.1], [-103.65, -269.1]],
    "Y3": [[-103.65, -269.1], [-112.1, -272.75]],
}

# Intersect the two measured wall planes below the overhang. End values
# are depths sampled by projecting the same IPR faces from + and -1.08 m.
# At the occluded east corner continue the visible return under the tree.
depths = {
    "A1": [-0.546, -0.657],
    "A2": [-0.053, -0.393],
    "A3": [-0.422, -0.327],
    "A4": [-0.49, -0.604],
    "Y2": [-0.45, -0.399],
    "Y3": [-0.35, -0.18],
}


def end(a, b, D):
    e, n, L = axis(a, b)
    return [a + n * D[0], b + n * D[1]]


def cross(a, b, c, d):
    x, y = np.linalg.solve(np.array([b - a, c - d]).T, c - a)
    return a + x * (b - a)


wall = {k: end(*ab, depths[k]) for k, ab in AXES.items()}
for k, j in [("A2", "A1"), ("A1", "A4"), ("A3", "A2"), ("Y2", "Y3")]:
    wall[k][1] = wall[j][0] = cross(*wall[k], *wall[j])


def section(code):
    t = roofs(code)
    if code == "76126":
        return t[(t[:, :, 1].min(1) > 7.5) & (t[:, :, 0].max(1) > -113.0)]
    return t[t[:, :, 1].min(1) > 9.0]


def surface(x, z, table):
    grid = np.dstack([x - BOUNDS[0], z - BOUNDS[1]]) / RES - 0.5
    return cv.remap(table, grid.astype("f4"), None, cv.INTER_LINEAR).reshape(x.shape)


def adjust():
    table = np.load("heightPark.npz")["y"].astype("f4") * 0.001
    return {k: fit(k, table, section=section, surface=surface) for k in ["75176", "76126"]}


def reproject(image, x, z, h):
    # Same eaves in the 7–8 April 2026 orthophoto. Only high growth
    # obscures the eaves in the IPR 2023 model. Intersect the summer DSM
    # mask with the two roof polygons, never substitute a neighbour's tiles.
    photo = april_tile()
    for k, xoff, zoff in [("A1", 0.798, 0.266), ("A4", 0.213, -0.425)]:
        a, b = AXES[k]
        e, n, L = axis(a, b)
        u = (x - a[0]) * e[0] + (z - a[1]) * e[1]
        d = (x - a[0]) * n[0] + (z - a[1]) * n[1]
        region = (
            (u > 0.04)
            & (u < L - 0.03)
            & (d > -5.12)
            & (d < 0.17)
            & (d > -np.minimum(L - u, u) * 3.8 - 0.41)
        )
        valid = region & ((u > 17.5) if k == "A1" else (u < 23.6))
        a0, b0 = np.where(valid)
        area = np.s_[a0.min() : a0.max() + 1, b0.min() : b0.max() + 1]
        old = image[area].astype("f4")
        new = spring_sample(x[area] + xoff, z[area] + zoff, photo).astype("f4")
        cloud = (h[area] > 14.66) | (old[:, :, 2] < old[:, :, 1] + 11.0) | (old.mean(2) < 74.0)
        select = cloud & valid[area]
        # Retain natural copper, clay and rooflights. Shaded branches in the
        # April photo still cross some tiles. Leave that uncertainty visible.
        warmth = np.clip((new[:, :, 2] - new[:, :, 0] - 7) / 22.0, 0.0, 1.0)
        terrain = np.clip((new.mean(2) - 40.0) / 60.0, 0.0, 1.0)
        mask = cv.GaussianBlur(cv.dilate(select.astype("f4"), np.ones((7, 7), "u1")), (0, 0), 2.35)
        strength = 0.965 + 0.035 * warmth * terrain
        fade = mask * region[area] * strength
        print(k, "spring contribution", round(float(fade.sum()) * RES**2, 2), "m2")
        ref = valid[area] & ~cloud & (warmth > 0.8) & (old.mean(2) > 125.0)
        if ref.sum() > 104:
            illum = np.clip(np.median(old[ref], axis=0) / np.median(new[ref], axis=0), 0.78, 1.35)
        else:
            illum = np.ones(3)
        # The two-season scan is not uniformly lit. Estimate albedo on this
        # pitch from clear clay, recover the row signal attenuated by the
        # bare crown from its own unobscured courses at matching depths.
        sample = (u > 9.65) & (u < 10.92) if k == "A1" else (u > 26.02) & (u < 27.114)
        clear = sample & (d > -4.91) & (d < -0.14)
        col = np.median(image[clear], axis=0)
        profile = np.arange(-5.65, 0.4, RES)
        parts = []
        for frac in np.linspace(0.07, 0.96, 22):
            p = np.array(a) + e * ((9.69 if k == "A1" else 26.06) + frac) + n * profile[:, None]
            coord = (p - np.array([x[0, 0], z[0, 0]])) / [x[0, 1] - x[0, 0], z[1, 0] - z[0, 0]]
            parts.append(cv.remap(image, coord[None].astype("f4"), None, cv.INTER_LINEAR)[0].mean(1))
        row = np.mean(parts, axis=0)
        diff = row - cv.GaussianBlur(row[:, None], (1, 21), 3.6)[:, 0]
        line = np.interp(d[area], profile, np.clip(diff, -24.0, 19.0))
        blend = new * illum
        dye = np.clip((blend - blend.mean((0, 1))) * 0.56, -42.0, 21.0)
        tilt = old.mean(2)
        shadow = np.clip((116.0 - tilt) / 44.0, 0.0, 1.0)
        old += shadow[:, :, None] * (
            np.clip(col * 0.84 + (old - old.mean(2, keepdims=True)) * 0.18, 0, 255) - old
        )
        shade = col + dye + line[:, :, None] * 1.21
        edge = cv.GaussianBlur(fade, (0, 0), 3.0)
        fused = old + (shade - old) * edge[:, :, None]
        # Retain the measured high frequencies but balance this elevation
        # to the darker overcast clay seen in DSC 5754 and 5755.
        image[area] = np.uint8(np.clip(fused, 0, 255))


def roof_map(k, img, table, limits):
    x, z, X, Z = limits
    w, h = round((X - x) / RES), round((Z - z) / RES)
    Xg, Zg = np.meshgrid(np.linspace(x, X, w, dtype="f"), np.linspace(z, Z, h, dtype="f"))
    grid = np.dstack((Xg - BOUNDS[0], Zg - BOUNDS[1])) / RES - 0.5
    pixels = cv.remap(img, grid, None, cv.INTER_CUBIC)
    if k == "75176":
        reproject(pixels, Xg, Zg, surface(Xg, Zg, table))
    mask = np.zeros((h, w), "u1")
    for t in section(k):
        uv = (t[:, [0, 2]] - [x, z]) * [(w - 1) / (X - x), (h - 1) / (Z - z)]
        cv.fillConvexPoly(mask, np.rint(uv).astype("i4"), 1)
    mask = cv.dilate(mask, np.ones((59, 59), "u1"))
    pixels[mask == 0] = 0
    return pixels, limits, int(mask.sum())


def faces(scene, k):
    a, b = wall[k]
    e, n, L = axis(a, b)
    top = 10.51 if k[0] == "A" else 7.31
    h, w = round((top - 3.27) / 0.036), round(L / 0.036)
    origin = a + e * (L / w * 0.5)
    desc = (
        [origin[0], top - (top - 3.27) / h * 0.5, origin[1]],
        [*e[:1], 0, e[1]],
        [0, -1, 0],
        [n[0], 0, n[1]],
        L / w,
        (top - 3.27) / h,
        0.447,
        0,
        0,
        w,
        h,
    )
    image, score = scene.sample(w, h, [desc], False)
    return image, [0, top, float(L), 3.27], int((score < 99).sum())


def colour(k, bgr):
    if k[0] == "Y":
        return rebalance(k, bgr)
    if k[0] == "A":
        # Sunset-pink mineral render. Colour datum from the February images.
        # Keep the local grain from the city's wall survey in front of the
        # arcade. Suppress baked openings, branches and the long tree shadow.
        low = cv.GaussianBlur(bgr.astype("f"), (0, 0), 4.3)
        light = low.mean(2)
        mask = np.clip((light - 100.0) / 57.0, 0.0, 1.0) * np.clip(
            (low[:, :, 2] - low[:, :, 0] - 3.0) / 17.0, 0.0, 1.0
        )
        detail = (bgr - low) * 1.14 + (light[:, :, None] - 177.0) * 0.2
        return np.uint8(np.clip([142, 169, 218] + np.clip(detail, -9, 8) * mask[:, :, None], 0, 255))
    if k == "76126":
        return rebalance("old", bgr)
    # Luminance bounds for the two sunlit pitches and shaded street.
    raw = bgr.astype("f4")
    low = cv.GaussianBlur(raw, (0, 0), 3.1)
    lum = low.mean(2, keepdims=True)
    hue = low / np.maximum(3.0, lum)
    piece = 0.52 * hue + 0.48 * np.array([0.726, 0.876, 1.411])
    return np.uint8(
        np.clip(piece * np.clip(109.0 + (lum - 119.0) * 0.497, 64.0, 143.0) + (raw - low) * 1.45, 0, 255)
    )


def pack(out):
    image = cv.imread("iprPark.png")
    table = np.load("heightPark.npz")["y"].astype("f4") * 0.001
    pages = {
        "75176": roof_map("75176", image, table, [-104.1, -329.95, -44.9, -271.54]),
        "76126": roof_map("76126", image, table, [-113.71, -273.77, -101.66, -255.16]),
    }
    cache, scene = MeshData(), Bake()
    try:
        levels = json.loads(Path("iprPark.json").read_text())
        for k, bias in [("14", 1.7), ("15", 0.81), ("16", 0.0)]:
            scene.add(cache.read, levels[k], bias)
        for k in wall:
            pages[k] = faces(scene, k)
    finally:
        scene.close()
        cache.close()
    axes = {k: np.round(row, 5).tolist() for k, row in wall.items()}
    write_atlas(out, pages, axes, 2160, "park", "park", colour)


if __name__ == "__main__":
    if sys.argv[1] == "fetch":
        fetch("Park", BOUNDS)
    else:
        out = Path(sys.argv[1])
        out.mkdir(exist_ok=True, parents=True)
        if "--atlas" in sys.argv:
            pack(out)
        else:
            (out / "arsenal.json").write_text(json.dumps(adjust(), separators=(",", ":")) + "\n")
