"""Fit 3D anisotropic Gaussians to the upper basalt divider.

Train five exposures. Leave colour station 23 aside for scoring.
The camera stations are local to this rock, not survey-grade control.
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
from nose import CREDIT, WEB, borders
from nose_color import geometry, mineral, source
from nose_views import ACTIVE, DIR, correct, matrices
from scipy.ndimage import binary_erosion


def frames(model):
    out = []
    cameras = matrices()
    for k in [*ACTIVE, 23]:
        raw, margin = source(k)
        pts = np.concatenate(borders(k))
        left, top = np.maximum(0, np.floor(pts.min(axis=0) - 32)).astype(int)
        right, bottom = np.minimum(
            raw.shape[1::-1], np.ceil(pts.max(axis=0) + 32)
        ).astype(int)
        a = cameras[k].copy()
        a[:2] -= np.array([[left], [top]]) * a[2]
        a = a.astype("f")
        j, i = np.mgrid[top:bottom, left:right].astype("f")
        xy = correct(k, np.dstack([i + 0.5, j + 0.5])).astype("f") - 0.5
        image = cv2.remap(raw, xy, None, cv2.INTER_LINEAR)
        colors = mineral(k, image) if k != 23 else image.astype("f") / 255.0
        dist = cv2.remap(margin, xy, None, cv2.INTER_LINEAR)
        roi = smooth(2.1, 10.0, dist) * smooth(
            212.0, 153.0, image.min(axis=2).astype("f")
        )
        d = triangle_depth(model, a, right - left, bottom - top)
        _, n, z = backproject(a, d).transpose(2, 0, 1)
        good = (d < 180) & (n > -3.13) & (n < 5.32) & (z > 12.1) & (z < 19.91)
        mask = roi * binary_erosion(good, iterations=2)
        ref = np.dstack([colors, mask]).astype("f")
        out.append({"key": k, "M": a, "ref": ref, "depth": d})
    return out


def init(density):
    cv2.setNumThreads(4)
    grid, model = geometry()
    views = frames(model)
    refine = density < 0
    density = abs(density)
    G, n, edge = surface(
        grid, (grid.shape[0] - 1) * density, (grid.shape[1] - 1) * density
    )
    dv, du = np.gradient(G, axis=(0, 1))
    normal = normalize(0.36 * normalize(np.cross(du, dv)) + 0.64 * n)
    rgb, support = fuse(
        G, normal, views, {24: 2.49, 76: 1.53, 83: 0.67, 84: 0.59, 106: 1.48}
    )
    _, y, h = G.transpose(2, 0, 1)
    keep = (
        (support > 0.82)
        & (edge > 0.24)
        & (y > -3.02)
        & (y < 5.29)
        & (h > 12.29)
        & (h < 19.95)
    )
    # The side view has 384k inliers against 41k in a frontal view.
    # Weight the loss by covered area rather than giving the long lens
    # complete control over colours on the shared part of the surface.
    return samples(
        G,
        normal,
        du,
        dv,
        support,
        rgb,
        keep,
        0.037 / density,
        refine,
        views,
        {24: 0.22, 76: 0.93, 83: 1.54, 84: 1.63, 106: 1.44},
        DIR,
        balance,
    )


def pack():
    data = np.load(Path("models/nose/layer.npz"))
    s = data["splats"]
    field = np.load(DIR / "sample.npz")
    norm = field["n"]
    conf = field["visibility"]
    if len(s) != len(norm):
        raise ValueError("Mixed training runs")
    _, n, h = s[:, :3].T
    live = np.isfinite(s).all(axis=1) & (conf > 0.94)
    alpha = s[:, 6] * smooth(-3.07, -2.41, n) * smooth(5.23, 4.59, n)
    alpha *= (
        smooth(12.33, 13.68, h) * smooth(19.98, 19.67, h) * smooth(0.83, 1.72, conf)
    )
    write_field(
        s, norm, alpha, live, [-2.0, -5.0, 9.0], CREDIT, WEB / "nose-field.json"
    )


if __name__ == "__main__":
    if "pack" not in sys.argv:
        fit("nose", int(sys.argv[2]), init(int(sys.argv[1])))
    pack()
