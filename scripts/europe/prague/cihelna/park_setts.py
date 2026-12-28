"""Measured paving outlines at the Cihelná benches and park entrance.

park_cells.json contains only polygon coordinates on a 4 mm inspection
grid. No site photography is copied. Three bands run from large setts
to small setts and fans. Fit TaK 14 and 23 via promenade.py. On the
rectified surface of the park_field height grid, pixel (i,j) maps to

(x,z) = centre + u(sin(a), -cos(a)) + v(cos(a), sin(a)).
14: centre (-21.22,-299.91), a=.135, u=.004i-2.5, v=.004j-2.
23: centre (-44.33,-291.32), a=0,    u=.004i-3.1, v=.004j-2.

Isolate dark joints, split touching cells at local distance maxima and
simplify separated convex outlines. First use closed contours, then
separated cells with short/long ratio >1/1.76. Outside contours and below
the seat, infill is synthetic. The entire field is periodic.
"""

import sys, json
from pathlib import Path
import cv2 as cv
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, maximum_filter

W, H = 1280, 384


def layer(name, rec):
    o, u, v, size, shapes = [rec[key] for key in ("o", "u", "v", "size", "blocks")]
    axes = np.array([u, v]).T
    inv = np.linalg.inv(axes)
    pitch = np.linalg.norm(axes, axis=0) / [W, H]
    step = np.array([W, H])
    pad = 144
    region = np.s_[pad:-pad, pad:-pad]
    fields = np.zeros((H + 2 * pad, W + 2 * pad), np.int32)
    interior = np.zeros_like(fields)
    for i, pts in enumerate(shapes, 1):
        hull = (np.asarray(pts) - o) @ inv.T * step
        for j in [-1, 0, 1]:
            for k in [-1, 0, 1]:
                xy = hull + [j * W + pad, k * H + pad]
                if np.any(xy.max(0) < 0) or np.any(xy.min(0) > fields.shape[::-1]):
                    continue
                cv.fillConvexPoly(interior, np.rint(xy).astype("i4"), i)
                xy = xy.mean(0) + 0.959 * (xy - xy.mean(0))
                cv.fillConvexPoly(fields, np.rint(xy).astype("i4"), i)
    # Identify occluded or poorly separated gaps. Each new cell has its own
    # label, including the part continuing across a repeat boundary.
    n = len(shapes)
    radii = (size / pitch).round().astype(int)
    for k in range(3):
        d = distance_transform_edt(fields == 0, sampling=pitch[::-1])
        pick = (maximum_filter(d, size=tuple((radii[::-1] * 0.79).astype(int))) == d) & (d > size * 0.428)
        yy, xx = np.where(pick[region])
        for px, py in zip(xx + pad, yy + pad):
            if fields[py, px]:
                continue
            n += 1
            for dx in [-W, 0, W]:
                for dy in [-H, 0, H]:
                    cv.ellipse(
                        fields, (px + dx, py + dy), tuple(np.int32(radii * 0.225)), 0, 0, 360, n, -1
                    )
    # Grow the cells out to one another while favouring the measured edges.
    _, idx = distance_transform_edt(fields == 0, sampling=pitch[::-1], return_indices=True)
    labels = fields[tuple(idx)]
    labels = np.where(interior > 0, interior, labels).astype("u2")
    kernel = np.ones((3, 3), "u1")
    edges = cv.dilate(labels, kernel) != cv.erode(labels, kernel)
    d = distance_transform_edt(~edges, sampling=pitch[::-1]) * 0.004
    level = cv.GaussianBlur(np.clip((d - 0.0011) / 0.0097, 0.0, 1.0).astype("f"), (0, 0), 1.073)
    # Bevels of the actual traced polygons take precedence over the
    # approximated extent of the joints, particularly on the curved rows.
    depth = distance_transform_edt(interior > 0, sampling=pitch[::-1]) * 0.004
    out = distance_transform_edt(interior == 0, sampling=pitch[::-1]) * 0.004
    edge = np.clip(0.411 + depth / 0.012 - out / 0.013, 0.0, 1.0)
    edge = cv.GaussianBlur(edge, (0, 0), 1.69)
    level = np.where(labels <= len(shapes), level * (0.397 + 0.603 * edge), level)
    direction = np.clip(
        0.5 + np.gradient(level, axis=1) * 0.876 - np.gradient(level, axis=0) * 0.79, 0, 1
    )
    palette = np.random.default_rng(381).uniform(0, 1, n + 1)
    print(
        name,
        len(shapes),
        "outlines,",
        n - len(shapes),
        "infill, coverage",
        round(float(np.mean(interior[region] != 0)), 3),
    )
    return np.uint8(np.stack([palette[labels], level, direction], 2)[region] * 255 + 0.5)


def make(path):
    d = json.loads(Path(__file__).with_name("park_cells.json").read_text())
    rgb = np.vstack([layer(k, d[k]) for k in ["seats", "border", "bend"]])
    Image.fromarray(rgb).save(path / "promenade.webp", lossless=True, method=5)


if __name__ == "__main__":
    make(Path(sys.argv[1]))
