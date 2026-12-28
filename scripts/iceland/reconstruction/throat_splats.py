"""Photometric splats for the dry north wall across the upper pool.

Fit poses first. Hold image 68 out of the initialization and optimisation.
Use 5 views with a mask for grass, the water column and spray. Export only
well-supported, near-surface splats in local ENU, ordered by patch cell.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from bank_field import fuse, normalize, samples, write_field
from banks import smooth
from basin_splats import balance
from depth import backproject, triangle_depth
from elbow_color import surface
from fit import fit
from nose_check import crop_camera
from scipy.ndimage import binary_erosion
from throat import CREDIT, DIR, WEB, section
from throat_color import CENTER, GAINS, HEIGHT, POLYGONS, albedo, geometry, source
from throat_views import calibrated_wall
from tooth_views import lens

CHECK = [
    (110, 74),
    (160, 57),
    (219, 57),
    (255, 45),
    (362, 33),
    (462, 43),
    (530, 33),
    (601, 53),
    (575, 94),
    (495, 112),
    (416, 144),
    (369, 173),
    (292, 197),
    (201, 204),
    (177, 210),
    (158, 191),
    (149, 136),
    (134, 107),
    (112, 93),
]


def frames(model):
    cameras = calibrated_wall()
    result = []
    for k in [*POLYGONS, 68]:
        a = cameras[k].copy()
        if k == 68:
            from alcove_match import check
            from tooth_views import IMAGES

            raw = cv2.imread(str(check(*IMAGES[68])))[:, :, ::-1]
            _, org, step = crop_camera(a, CENTER, HEIGHT)
            pts = lens(68, org + step * (1440.0 / 650.0) * np.array(CHECK))
            region = np.zeros(raw.shape[:2], "u1")
            cv2.fillPoly(region, [np.rint(pts).astype("i4")], 1)
            margin = cv2.distanceTransform(region, cv2.DIST_L2, 5)
        else:
            raw, margin = source(k, cameras)
        y, x = np.nonzero(margin)
        left, top = max(0, x.min() - 44), max(0, y.min() - 44)
        w, h = min(raw.shape[1], x.max() + 44) - left, min(raw.shape[0], y.max() + 44) - top
        j, i = np.mgrid[top : top + h, left : left + w].astype("f")
        xy = lens(k, np.dstack([i, j]) + 0.5).astype("f") - 0.5
        image = cv2.remap(raw, xy, None, cv2.INTER_LINEAR)
        colors = albedo(k, image) if k != 68 else image.astype("f") / 255.0
        dist = cv2.remap(margin, xy, None, cv2.INTER_LINEAR)
        roi = smooth(2.0, 10.0, dist) * smooth(204.0, 149.0, image.min(axis=2).astype("f"))
        a[:2] -= np.array([left, top])[:, None] * a[2]
        a = a.astype("f")
        z = triangle_depth(model, a, w, h)
        _, n, y = backproject(a, z).transpose(2, 0, 1)
        keep = (z < 180) & (n > 6.74) & (n < 18.66) & (y > 12.07) & (y < section(n, 2) - 0.08)
        ref = np.dstack([colors, roi * binary_erosion(keep, iterations=2)]).astype("f")
        result.append({"key": k, "M": a, "ref": ref, "depth": z})
    return result


def init(density):
    cv2.setNumThreads(4)
    grid, model = geometry()
    views = frames(model)
    g, n, edge = surface(grid, (grid.shape[0] - 1) * density, (grid.shape[1] - 1) * density)
    dv, du = np.gradient(g, axis=(0, 1))
    normal = normalize(0.42 * normalize(np.cross(du, dv)) + 0.58 * n)
    rgb, support = fuse(g, normal, views, {k: gain[-1] for k, gain in GAINS.items()})
    _, y, h = g.transpose(2, 0, 1)
    keep = (
        (support > 1.03)
        & (edge > 0.13)
        & (y > 6.74)
        & (y < 18.5)
        & (h > 12.38)
        & (h < section(y, 2) - 0.091)
    )
    return samples(
        g,
        normal,
        du,
        dv,
        support,
        rgb,
        keep,
        0.039 / density,
        True,
        views,
        {32: 0.97, 76: 0.71, 99: 0.54, 106: 1.23, 83: 1.02},
        DIR,
        balance,
    )


def pack(threshold=1.67):
    data = np.load(Path("models/throat/layer.npz"))["splats"]
    field = np.load(DIR / "sample.npz")
    normal, confidence = field["n"], field["visibility"]
    if len(data) != len(normal):
        raise ValueError("Mismatched records")
    _, n, h = data[:, :3].T
    alpha = data[:, 6] * smooth(6.83, 7.57, n) * smooth(18.42, 17.71, n)
    alpha *= (
        smooth(12.45, 14.25, h)
        * smooth(0.11, 0.39, section(n, 2) - h)
        * smooth(0.94, 2.72, confidence)
    )
    keep = np.all(np.isfinite(data), axis=1) & (confidence > threshold)
    write_field(data, normal, alpha, keep, [0.0, 5.0, 9.0], CREDIT, WEB / "throat-field.json")


if __name__ == "__main__":
    if sys.argv[1] == "pack":
        pack(*map(float, sys.argv[2:]))
    else:
        fit("throat", int(sys.argv[2]), init(int(sys.argv[1])))
        pack()
