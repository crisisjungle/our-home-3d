"""Map surveyed widths of the south ledges and the scars between them.

Only the manually measured contacts and the solved lens are required.
A band may terminate before reaching the corner of a scarp. Its visible
limit can be quite different from a complete contour of constant height.
Each observation is clipped against a depth buffer and transferred once
to the horizontal metric lattice. At runtime it stays put on a full orbit.
"""

import json
from itertools import pairwise
from pathlib import Path

import cv2
import numpy as np
from albedo import ramp
from crown_views import LENSES
from depth import backproject, depth, frontal
from geo import Ground
from tie import camera

src = json.loads(Path(__file__).with_name("crest-lines.json").read_text())
# Unused portions of alpha in the existing camera atlas. Units of x/y
# are texels from upper left. Ground lattices have north at their top.
CONTACT = (2192, 64, 1600, 1960, 90.0, 1530.0, 0.2)
# The long dimension follows the ascent. From the south-west corner
# columns advance north and rows advance east. See crestSurvey in strata.js.
# Both lower turns and the outlying stones fit without a larger atlas.
TRAIL = (48, 3220, 1520, 824, 186.5, 1154.0, 0.16)


def model(grid):
    K = LENSES["Bei"]
    l, t, w, h = src["crop"]
    P = np.diag([1614 / K["size"][0], 1058 / K["size"][1], 1.0]) @ camera(np.array(K["pose"]), K["size"])
    P[:2] -= np.array([[l], [t]]) * P[2]
    G = grid.points(35, 509, 1028, 1650, 0.5)[::-1].copy()
    D = depth(G, P, w, h)
    X = backproject(P, D)
    blocks = []
    for x, y, size in src["blocks"]:
        e, n, z = X[y, x]
        if 150.0 < e < 354.0 and 1133.0 < n < 1410.0 and 263.0 < z < 441.0:
            radius = np.clip(0.67 * D[y, x] / np.linalg.norm(P[1, :3]) * size, 0.17, 0.91)
            blocks.append([round(float(a), 3) for a in (e, n, radius)])
    records = []
    for row in src["rock"]:
        x, a, b = np.array(row).T
        top = X[a, x]
        bottom = X[b, x]
        ok = (top[:, 2] < 470) & (bottom[:, 2] > 129) & (top[:, 2] > bottom[:, 2])
        height = np.median(top[ok, 2])
        thickness = np.median((top - bottom)[ok, 2])
        records.append([round(float(u), 2) for u in (height, thickness)])
    print("projected ledges", records, "blocks", len(blocks))
    return P, D, X, blocks


def sample(grid, rect):
    _, _, w, h, west, north, pitch = rect
    e = west + (np.arange(w, dtype="f") + 0.5) * pitch
    n = north - (np.arange(h, dtype="f") + 0.5) * pitch
    return np.dstack((*np.meshgrid(e, n), grid.height(e[None, :], n[:, None])))


def faces(grid, P, D):
    G = sample(grid, CONTACT)
    xyz = G.transpose(2, 0, 1)
    e, n, z = xyz
    q = G @ P[:, :3].astype("f").T + P[:, 3].astype("f")
    q[q[:, :, 2] < 5] = [0.1, 0.1, 1.0]
    u, v = (q[:, :, :2] / q[:, :, 2:]).transpose(2, 0, 1)
    h, w = D.shape
    # Rasterise hand measurements of the upper and lower edges only. The
    # soft edge is in projected pixels, followed by a second filter in m.
    plate = np.zeros((h, w), "u1")
    for line in src["rock"]:
        x, a, b = np.array(line).T
        points = np.vstack([np.c_[x, a], np.c_[x, b][::-1]])
        cv2.fillPoly(plate, [points.astype("i")], 255)
    band = cv2.remap(
        cv2.GaussianBlur(plate.astype("f") / 255.0, (0, 0), 1.63), u - 0.5, v - 0.5, cv2.INTER_LINEAR
    )
    distance = cv2.remap(D, u - 0.5, v - 0.5, cv2.INTER_LINEAR)
    angle = frontal(G)
    ray = np.array(LENSES["Bei"]["pose"][:3], dtype="f") - G
    cosine = (ray * angle).sum(2) / np.maximum(0.1, np.linalg.norm(ray, axis=2))
    observed = ramp(2.83, 0.33, abs(distance - q[:, :, 2])) * ramp(0.042, 0.39, cosine)
    observed *= ramp(3.0, 34.0, np.minimum.reduce([u, w - u, v, h - v]))
    observed *= ramp(1533.0, 1456.0, n) * ramp(286.0, 312.0, z) * ramp(462.0, 445.0, z)
    observed *= ramp(105.0, 166.0, e) * ramp(354.0, 324.0, e)
    # The east side is sharply foreshortened. Do not copy vegetation
    # around a corner or colour a vertical alcove on an occluded wall.
    observed *= ramp(0.001, 0.4, angle[:, :, 2] + 0.29 * band)
    amount = cv2.GaussianBlur((2 * band - 1) * observed, (0, 0), 1.06)
    print("contacts m2", int((amount > 0.23).sum() * 0.04), "turf", int((amount < -0.23).sum() * 0.04))
    return amount


def path(X, blocks):
    _, _, w, h, west, south, step = TRAIL

    def chart(en):
        xy = (np.asarray(en) - [west, south])[..., ::-1] / step
        # The shader feathers its last 23 cells. A failed registration
        # should stop the bake, not erase a switchback or a contact.
        if not ((xy >= 23) & (xy <= np.array([w, h]) - 23)).all():
            raise ValueError("Crest observation outside the usable trail atlas")
        return xy

    # Use the distance to each projected segment, not the width of a
    # raster line. A turn should not become twice as wide as a straight.
    rust = np.zeros((h, w), "f")
    plan = np.ascontiguousarray(X[..., :2], np.float32)
    for points, wear in zip(src["soil"], src["wear"], strict=True):
        for a, b in pairwise(points):
            samples = 1 + round(np.linalg.norm(np.subtract(a, b)))
            xy = np.linspace(a, b, samples, dtype="f")
            uv = chart(cv2.remap(plan, xy[:, None], None, cv2.INTER_LINEAR)[:, 0])
            for q, r in pairwise(uv):
                dx, dy = r - q
                length2 = dx * dx + dy * dy
                if length2 < 1e-8 or length2 * step**2 > 1.19**2:
                    continue  # occlusion across a lip
                i, j = np.floor(np.minimum(q, r)).astype(int) - 6
                u, v = np.ceil(np.maximum(q, r)).astype(int) + 6
                y, x = np.ogrid[j:v, i:u]
                x, y = x + 0.5 - q[0], y + 0.5 - q[1]
                t = np.clip((x * dx + y * dy) / length2, 0, 1)
                d2 = ((x - t * dx) ** 2 + (y - t * dy) ** 2) * step**2
                scar = 0.63 * np.exp(-d2 / (2 * 0.145**2)) + 0.095 * np.exp(-d2 / (2 * 0.31**2))
                np.maximum(rust[j:v, i:u], wear * scar, out=rust[j:v, i:u])
    # Subtle contact shade stays after a stone falls below one pixel.
    for e, n, r in blocks:
        x, y = chart([e, n])
        radius = r / step
        j, i = round(y), round(x)
        span = round(radius * 3.0)
        if min(i, j, w - 1 - i, h - 1 - j) < span:
            raise ValueError("Crest stone shadow falls outside the atlas")
        dy, dx = np.ogrid[j - span : j + span + 1, i - span : i + span + 1]
        distance = ((dx + 0.5 - x) ** 2 + (dy + 0.5 - y) ** 2) / radius**2
        rust[j - span : j + span + 1, i - span : i + span + 1] -= 0.79 * np.exp(-distance * 0.618)
    return np.clip(rust, -1.0, 1.0)


def pack(atlas, grid=None):
    if grid is None:
        grid = Ground(True)
    P, D, X, blocks = model(grid)

    def store(bounds, val):
        x, y, w, h, e, n, pitch = bounds
        region = atlas[y : y + h, x : x + w, 3]
        if not (region == 255).all():
            raise ValueError("Atlas overlap")
        # Alpha values 64:160:255. Never zero, to preserve plate colours.
        region[:] = np.rint(160 + val * 95).astype("u1")
        return [x, atlas.shape[0] - y, e, n, pitch, w, h]

    import ascent
    import north_cover

    return {
        "rock": store(CONTACT, faces(grid, P, D)),
        "path": store(TRAIL, path(X, blocks)),
        "approach": store(ascent.LATTICE, ascent.track_field()),
        "seaward": store(north_cover.BOX, north_cover.recover(grid)),
        "blocks": blocks,
    }


if __name__ == "__main__":
    print(pack(np.full((4096, 4096, 4), 255, "u1"))["rock"])
