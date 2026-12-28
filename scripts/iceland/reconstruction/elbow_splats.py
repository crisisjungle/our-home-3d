"""Fit anisotropic RGB splats on the wet basalt shoulder at Kirkjufellsfoss.

The sensor of image 24 was resected but no shape or training colour was
taken from it. Its different illumination and 2017 spray are retained
for reporting. The comparison mask is fixed before the first iteration.
Fitting space is a daylight reflectance proxy, not calibrated radiance.
"""

from pathlib import Path

import cv2
import numpy as np
from alcove_match import IMAGES, check
from bank_field import fuse, normalize, samples, write_field
from banks import smooth
from depth import backproject, triangle_depth
from elbow import CREDIT, MODELS, OUT, WEB, P, mesh
from elbow_color import albedo, chart, source, surface
from fit import fit
from pool_views import warp
from scipy.ndimage import binary_erosion

BOX = {
    76: (328, 1383, 1180, 2326),
    135: (0, 1219, 1472, 2646),
    84: (1152, 1616, 2116, 2236),
    145: (3370, 840, 4040, 1710),
    24: (0, 0, 680, 1890),
}
# The near vertical flake, excluding the waterfall, sky and strongest
# foreground streaks. The rest is either air or outside stereo support.
MASK24 = np.array(
    [
        [7, 13],
        [163, 17],
        [258, 58],
        [301, 125],
        [324, 271],
        [353, 402],
        [341, 516],
        [310, 605],
        [292, 744],
        [304, 901],
        [347, 966],
        [405, 1176],
        [483, 1323],
        [474, 1411],
        [418, 1442],
        [437, 1611],
        [352, 1640],
        [10, 1537],
    ]
)
OUTPUT = Path("models/elbow")


def frames(model):
    out = []
    for k in (76, 135, 84, 145, 24):
        if k == 24:
            raw = cv2.imread(str(check(*IMAGES[k])))[:, :, ::-1]
            mask = np.zeros(raw.shape[:2], np.uint8)
            cv2.fillPoly(mask, [MASK24.astype("i4")], 1)
            margin = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
        else:
            raw, margin = source(k)
        left, top, right, bottom = BOX[k]
        w, h = right - left, bottom - top
        A = P[k].copy()
        A[:2] -= np.array([[left], [top]]) * A[2]
        A = A.astype("f")
        j, i = np.mgrid[top:bottom, left:right].astype("f")
        xy = warp(k, MODELS.get(k), np.dstack((i + 0.5, j + 0.5))).astype("f") - 0.5
        colors = albedo(k, cv2.remap(raw, xy, None, cv2.INTER_LINEAR))
        dist = cv2.remap(margin, xy, None, cv2.INTER_LINEAR)
        ref = np.dstack((colors, smooth(4.0, 19.0, dist))).astype("f")
        d = triangle_depth(model, A, w, h)
        e, n, z = backproject(A, d).transpose(2, 0, 1)
        good = (
            (d < 180)
            & (e > 1.65)
            & (e < 4.63)
            & (n > -18.31)
            & (n < -11.34)
            & (z > 13.67)
            & (z < 20.73)
        )
        ref[:, :, 3] *= binary_erosion(good, iterations=2)
        out.append(dict(key=k, M=A, ref=ref, depth=d))
    return out


def init(density=3):
    refine = density == 0
    if refine:
        density = 6
    cv2.setNumThreads(3)
    views = frames(mesh())
    g = chart()
    G, n, border = surface(g, (g.shape[0] - 1) * density, (g.shape[1] - 1) * density)
    dv, du = np.gradient(G, axis=(0, 1))
    # Blend the actual triangle normal and a wider neighbourhood to avoid
    # flipping the covariance ellipses on the shoulders of an undercut.
    normal = normalize(0.36 * normalize(np.cross(du, dv)) + 0.64 * n)

    def weight_mask(k, points):
        return smooth(-14.5, -12.94, points[:, :, 1]) if k == 145 else 1.0

    rgb, visibility = fuse(
        G, normal, views, {76: 2.7, 135: 1.13, 84: 0.4, 145: 1.46}, weight_mask
    )
    e, y, h = G.transpose(2, 0, 1)
    keep = (
        (visibility > 0.81)
        & (border > 0.15)
        & (y > -17.89)
        & (y < -11.75)
        & (h > 13.71)
        & (h < 20.51)
    )
    return samples(
        G,
        normal,
        du,
        dv,
        visibility,
        rgb,
        keep,
        0.05 / density,
        refine,
        views,
        {76: 1.15, 135: 0.68, 84: 0.78, 145: 0.87},
        OUT,
    )


def train(density, epochs):
    fit("elbow", epochs, init(density))


def pack():
    data = np.load(OUTPUT / "layer.npz")
    splats = data["splats"]
    field = np.load(OUT / "sample.npz")
    normal = field["n"]
    confidence = field["visibility"]
    s = splats
    if len(s) != len(normal):
        raise ValueError("mixed caches")
    keep = np.all(np.isfinite(s), axis=1) & (confidence > 0.875)
    # XYZ in millimetres with an offset. Octave log scale. The opacity
    # tapers at the perimeter and in single-source zones, independent of
    # the holdout data. Keep all directions, including downward normals.
    e, n, h = s[:, :3].T
    alpha = s[:, 6] * smooth(-17.9, -17.06, n) * smooth(-11.75, -12.41, n)
    alpha *= (
        smooth(13.71, 14.22, h)
        * smooth(20.54, 19.94, h)
        * smooth(0.71, 1.47, confidence)
    )
    write_field(
        s, normal, alpha, keep, [0.0, -22.0, 10.0], CREDIT, WEB / "elbow-field.json"
    )


if __name__ == "__main__":
    import sys

    if "pack" not in sys.argv:
        train(*map(int, sys.argv[1:3]))
    pack()
