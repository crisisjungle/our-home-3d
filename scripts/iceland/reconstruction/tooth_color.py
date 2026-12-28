"""Material for the south rib from the dry cores of three exposures.

External silhouette checks are not colour sources. The low oozing
trickles and changes of sunshine are resolved in the game.
"""

import json

import cv2
import numpy as np
from alcove_match import check
from banks import smooth
from depth import triangle_depth, visibility
from elbow_color import TOWN, surface
from scipy.ndimage import gaussian_filter
from tooth import boundary, local
from tooth_registration import calibrated
from tooth_views import IMAGES, lens


def geometry():
    dims = json.loads((TOWN / "shoulder.json").read_text())
    grid = np.fromfile(TOWN / "shoulder.bin", dtype="<f4").reshape(
        dims["height"], dims["width"], 3
    )
    rock = np.fromfile(TOWN / "shoulder-faces.bin", dtype="<f4").reshape(-1, 3, 3)
    return grid, rock


def pigments(height, width):
    g, tri = geometry()
    pts, normal, border = surface(g, height, width)
    m = calibrated()
    color = np.zeros_like(pts)
    total = np.zeros_like(border)
    best = total.copy()
    for k in (32, 106, 36):
        photo = cv2.imread(str(check(*IMAGES[k])))
        h, w = photo.shape[:2]
        A = m[k].astype("f")
        z = triangle_depth(tri, A, w, h)
        occ, x, y = visibility(pts, normal, A, z, epsilon=0.071)
        uv = lens(k, np.dstack([x, y])).astype("f")
        margin = boundary(k, local(k, uv.reshape(-1, 2))).reshape(x.shape)
        raw = (
            cv2.remap(photo, uv - 0.5, None, cv2.INTER_LINEAR)[:, :, ::-1].astype("f")
            / 255.0
        )
        r, green, b = raw.transpose(2, 0, 1)
        dry = smooth(0.43, 0.19, b) * smooth(-0.018, 0.128, green - b)
        if k == 36:
            dry *= smooth(0.20, 0.04, b)
        mass = smooth(1.0, 8.0, margin) * smooth(0.015, 0.58, occ) * dry
        # Match the open shade from the east. The sunny source shows
        # a stronger green-yellow cast and much lighter tuft tips.
        if k == 32:
            pigment = raw * [0.72, 0.685, 0.86] + 0.024
        elif k == 36:
            pigment = raw * [0.66, 0.98, 1.23] + 0.026
        else:
            pigment = raw * [1.07, 0.94, 1.08] + 0.044
        gain = mass**2 * {32: 1.45, 106: 1.28, 36: 0.28}[k]
        color += pigment * gain[:, :, None]
        total += gain
        best = np.maximum(mass, best)
        print(
            k,
            int(np.count_nonzero(mass > 0.38)),
            np.median(pigment[mass > 0.38], axis=0).round(3),
        )
    rgb = color / np.maximum(1e-8, total[:, :, None])
    support = (
        smooth(0.03, 0.42, gaussian_filter(best, 1.91))
        * smooth(0.0, 0.11, best)
        * border
    )
    return rgb, support
