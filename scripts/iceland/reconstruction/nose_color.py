"""Static colour observations for the island directly below the bridge.

Run after nose.py and node overlook-mesh.cjs. Bake a texture in the
piecewise triangle parameterisation used for the live rock surface.
Do not include the two held views or bake water into the basalt.
"""

import json

import cv2
import numpy as np
from banks import smooth
from basin_match import IMAGES, check
from depth import triangle_depth, visibility
from elbow_color import TOWN, albedo, surface, write
from nose import borders
from nose_views import ACTIVE, correct, matrices
from scipy.ndimage import gaussian_filter


def geometry():
    shape = json.loads((TOWN / "nose.json").read_text())
    rock = np.fromfile(TOWN / "nose.bin", dtype="<f4").reshape(shape["height"], shape["width"], 3)
    triangles = np.fromfile(TOWN / "divider.bin", dtype="<f4").reshape(-1, 3, 3)
    return rock, triangles


def source(k):
    image = cv2.imread(str(check(*IMAGES[k])))
    mask = np.zeros(image.shape[:2], np.uint8)
    for ring in borders(k):
        cv2.fillPoly(mask, [np.rint(ring).astype("i4")], 1)
    border = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    return image[:, :, ::-1], border


def mineral(k, raw):
    if k in (76, 84):
        return albedo(k, raw)
    # Match radiometry on the overlapping bands of rock only.
    exposure, black = {
        83: ([1.04, 1.05, 1.11], 0.017),
        24: ([1.06, 1.065, 1.093], 0.027),
        106: ([1.15, 1.127, 1.19], 0.052),
    }[k]
    return np.clip(np.array(exposure, "f") * (raw.astype("f") / 255) + black, 0.028, 0.91)


def project(p, n, triangles, camera=None, views=ACTIVE):
    camera = matrices() if camera is None else camera
    rgb = np.zeros_like(p)
    total = np.zeros(p.shape[:2], "f")
    support = total.copy()
    for k in views:
        image, mask = source(k)
        h, w = mask.shape
        A = camera[k].astype("f")
        z = triangle_depth(triangles, A, w, h)
        occ, x, y = visibility(p, n, A, z, epsilon=0.071)
        coord = correct(k, np.dstack([x, y])).astype("f")

        def grab(a, uv=coord):
            return cv2.remap(a, uv - 0.5, None, cv2.INTER_LINEAR)

        margin = smooth(1.75, 11.4, grab(mask))
        raw = grab(image)
        r, g, b = raw.astype("f").transpose(2, 0, 1)
        white = smooth(151.0, 212.0, np.minimum.reduce([r, g, b]))
        spray = smooth(71.0, 151.0, b) * smooth(-6.0, 26.0, b - r)
        valid = margin * smooth(0.035, 0.8, occ) * (1 - white) * (1 - spray)
        if k == 76:
            valid *= smooth(1.0, 0.27, spray)
        gain = {24: 2.16, 76: 1.38, 83: 0.64, 84: 0.72, 106: 1.49}[k]
        mass = valid**2 * gain
        color = mineral(k, raw)
        rgb += color * mass[:, :, None]
        total += mass
        support = np.maximum(support, valid)
        print(
            k,
            np.count_nonzero(valid > 0.25),
            np.median(color[valid > 0.35], axis=0).round(3),
        )
    return rgb / np.maximum(total[:, :, None], 1.0e-7), support


def paint(scale=7):
    cv2.setNumThreads(4)
    grid, triangles = geometry()
    p, n, border = surface(grid, (grid.shape[0] - 1) * scale, (grid.shape[1] - 1) * scale)
    rgb, support = project(p, n, triangles)
    mask = (
        smooth(0.018, 0.51, gaussian_filter(support, 1.38))
        * border
        * smooth(0.008, 0.036, support)
    )
    # Fill tiny holes before downsampling. Broader gaps retain the
    # procedural wet basalt and moss on the current 3D relief.
    # The mossy southern rib shares the sampler. Its own surface chart
    # occupies the final two ninths of the atlas. Its camera controls
    # are downstream of this reconstruction, so import here.
    from tooth_color import pigments

    moss, valid = pigments(mask.shape[0], mask.shape[1] * 2 // 7)
    from throat_color import material

    # Share the sampler with the new wall across the northern outlet.
    # The first two pieces retain their existing texel density.
    lower = np.hstack([rgb, moss])
    cliff, margin = material(*lower.shape[:2])
    write("nose", np.vstack([lower, cliff]), np.vstack([np.hstack([mask, valid]), margin]))


if __name__ == "__main__":
    paint()
