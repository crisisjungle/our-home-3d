"""Train the reassessed south-bank 3D Gaussian layer on six cameras.

Use the actual newly displaced mesh, same sensor masks as the texture
build, and #24 solely in the evaluation slot. Only DC colour is fitted.
Use facet_check.py for the final combined result under game lighting.
"""

from pathlib import Path

import cv2
import numpy as np
from bank_field import fuse, normalize, samples, write_field
from banks import smooth
from elbow import CREDIT, mesh
from elbow_color import chart, surface
from facet_color import GAIN, limit, load_model
from facet_views import DIR
from fit import fit

MODEL = Path("models/gable26")
LOSS = {32: 1.12, 99: 1.08, 76: 0.92, 84: 0.69, 145: 0.84, 135: 0.78}


def init(density=6):
    cv2.setNumThreads(3)
    views = load_model(mesh())
    grid = chart()
    p, n, border = surface(
        grid, (grid.shape[0] - 1) * density, (grid.shape[1] - 1) * density
    )
    dv, du = np.gradient(p, axis=(0, 1))
    normal = normalize(0.37 * normalize(np.cross(du, dv)) + 0.63 * n)
    rgb, support = fuse(p, normal, views, GAIN, limit)
    _e, y, z = p.transpose(2, 0, 1)
    live = (
        (support > 0.89)
        & (border > 0.17)
        & (y > -17.89)
        & (y < -11.75)
        & (z > 13.71)
        & (z < 20.51)
    )
    return samples(
        p, normal, du, dv, support, rgb, live, 0.05 / density, True, views, LOSS, DIR
    )


def publish():
    s = np.load(MODEL / "layer.npz")["splats"]
    field = np.load(DIR / "sample.npz")
    normals = field["n"]
    weight = field["visibility"]
    if len(normals) != len(s):
        raise ValueError("mismatched model dimensions")
    _, n, h = s[:, :3].T
    keep = np.isfinite(s).all(1) & (weight > 1.038)
    alpha = s[:, 6] * smooth(-17.9, -17.06, n) * smooth(-11.75, -12.41, n)
    alpha *= (
        smooth(13.71, 14.22, h) * smooth(20.54, 19.94, h) * smooth(0.86, 1.81, weight)
    )
    credit = CREDIT + (
        " New radiometric observations from Lee Vilenski's Grundarfjörður waterfall,"
        " Iceland (CC BY-SA 4.0) and Joe deSousa's Mt. Kirkjufell, Grundarfjörður,"
        " Iceland (45524177525) (CC0)."
    )
    write_field(
        s, normals, alpha, keep, [0.0, -22.0, 10.0], credit, DIR / "elbow-field.json"
    )


if __name__ == "__main__":
    import sys

    if sys.argv[1] != "pack":
        fit("gable26", int(sys.argv[2]), init(int(sys.argv[1])))
    publish()
