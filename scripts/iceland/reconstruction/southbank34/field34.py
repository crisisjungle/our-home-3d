"""Local anisotropic splats for the lower left wall. Images 83/84/68 train
and 137 scores only. Keep the baked surface as an opaque depth reference.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from bank_field import fuse, normalize, samples, write_field
from basin_splats import balance
from fit import fit
from pigment34 import WEIGHT, frames, surface
from relief34 import EDGE, W, chart, mesh, smooth

NAME = "sod35" if EDGE else "sod"

ORIGIN = [54.0, -12.0, 0.0]
CREDIT = "Kirkjufellsfoss · Joe deSousa (CC0), Simon Strehl & Thomas Heins (CC BY 4.0). Geometry, colour grading and anisotropic fit. Sources in THIRD-PARTY.txt."


def init(density):
    cv2.setNumThreads(3)
    grid, faces = mesh()
    views = frames(faces)
    size = (grid.shape[0] - 1) * density
    g, n, edge = surface(grid.astype("f"), size, size)
    dv, du = np.gradient(g, axis=(0, 1))
    normal = normalize(0.38 * normalize(np.cross(dv, du)) + 0.62 * n)
    rgb, support = fuse(g, normal, views, WEIGHT)
    s, v, _ = chart(g)
    keep = (
        (support > 0.81)
        & (edge > 0.16)
        & (s > -1.05)
        & (s < 5.67)
        & (v > 2.86)
        & (v < 8.63)
        & (g[:, :, 2] > 2.61)
    )
    return samples(
        g,
        normal,
        du,
        dv,
        support,
        rgb,
        keep,
        8.0 / size,
        True,
        views,
        {83: 0.94, 84: 0.94, 68: 1.26},
        W,
        balance,
    )


def pack():
    s = np.load(Path("models") / NAME / "layer.npz")["splats"]
    field = np.load(W / "sample.npz")
    norm = field["n"]
    conf = field["visibility"]
    if len(s) != len(norm):
        raise ValueError("mixed runs")
    station, v, _ = chart(s)
    allow = np.isfinite(s).all(axis=1) & (conf > 0.99)
    alpha = s[:, 6] * smooth(0.95, 1.69, conf)
    alpha *= smooth(-1.03, -0.74, station) * smooth(5.64, 5.09, station)
    alpha *= smooth(2.81, 3.61, v) * smooth(8.61, 8.04, v)
    write_field(s, norm, alpha, allow, ORIGIN, CREDIT, W / "sod-field.json")


if __name__ == "__main__":
    if "pack" not in sys.argv:
        fit(NAME, int(sys.argv[2]), init(int(sys.argv[1])))
    pack()
