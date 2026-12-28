"""Recover dry basalt and grass on the north wall.

Do not project water, sky, foreground turf or the distant bridge. Masks
below are observations in rectified 650-wide check frames. The game uses
a single UV atlas on the relief mesh with no view-dependent photographs.
"""

import json

import cv2
import numpy as np
from alcove_match import check
from banks import smooth
from depth import triangle_depth, visibility
from elbow_color import TOWN, surface
from nose_check import crop_camera
from scipy.ndimage import gaussian_filter
from throat_views import calibrated_wall
from tooth_views import IMAGES, lens

CENTER = [5.3, 12.5, 16.36]
HEIGHT = 10.29
POLYGONS = {
    32: [
        (122, 64),
        (169, 61),
        (232, 65),
        (251, 34),
        (263, 23),
        (335, 34),
        (389, 33),
        (432, 29),
        (480, 61),
        (497, 82),
        (483, 119),
        (458, 131),
        (418, 131),
        (408, 151),
        (417, 185),
        (401, 198),
        (390, 207),
        (391, 230),
        (372, 233),
        (337, 254),
        (303, 254),
        (280, 228),
        (265, 191),
        (255, 167),
        (232, 146),
        (215, 134),
        (178, 113),
        (157, 111),
        (128, 101),
    ],
    99: [
        (153, 56),
        (242, 49),
        (257, 29),
        (322, 36),
        (354, 32),
        (412, 33),
        (445, 57),
        (460, 85),
        (468, 159),
        (449, 191),
        (409, 193),
        (391, 226),
        (387, 262),
        (368, 239),
        (312, 176),
        (280, 142),
        (248, 116),
        (208, 91),
        (175, 77),
    ],
    76: [
        (152, 62),
        (229, 54),
        (249, 33),
        (271, 32),
        (368, 36),
        (431, 43),
        (451, 76),
        (448, 163),
        (434, 180),
        (404, 184),
        (391, 212),
        (377, 228),
        (346, 194),
        (322, 151),
        (281, 136),
        (226, 110),
        (178, 91),
    ],
    106: [
        (69, 78),
        (126, 59),
        (187, 57),
        (240, 58),
        (321, 33),
        (381, 34),
        (422, 43),
        (489, 32),
        (561, 64),
        (613, 103),
        (531, 120),
        (450, 133),
        (425, 143),
        (383, 159),
        (332, 179),
        (268, 194),
        (211, 207),
        (171, 218),
        (156, 223),
        (152, 131),
        (137, 112),
        (117, 107),
        (92, 81),
    ],
    83: [
        (80, 77),
        (123, 62),
        (203, 60),
        (245, 51),
        (304, 59),
        (329, 46),
        (401, 41),
        (435, 50),
        (496, 47),
        (533, 64),
        (532, 138),
        (503, 183),
        (439, 203),
        (403, 221),
        (365, 222),
        (318, 197),
        (257, 169),
        (207, 166),
        (169, 168),
        (159, 141),
        (135, 100),
    ],
}
# Exposure and colour are normalised over overlapping dry stone. The
# photographic vegetation is tinted by the same season as the pasture.
GAINS = {
    32: ([0.94, 0.95, 0.99], 0.012, 1.7),
    76: ([1.017, 1.064, 1.16], 0.021, 0.64),
    99: ([1.012, 1.033, 1.13], 0.017, 1.27),
    106: ([1.137, 1.109, 1.14], 0.025, 1.43),
    83: ([1.16, 1.18, 1.21], 0.024, 0.91),
}


def geometry():
    dims = json.loads((TOWN / "outer.json").read_text())
    rock = np.fromfile(TOWN / "outer.bin", dtype="<f4").reshape(dims["height"], dims["width"], 3)
    tri = np.fromfile(TOWN / "outer-faces.bin", dtype="<f4").reshape(-1, 3, 3)
    return rock, tri


def source(k, m):
    photo = cv2.imread(str(check(*IMAGES[k])))
    _, origin, step = crop_camera(m[k], CENTER, HEIGHT)
    coords = origin + step * 1440 / 650 * np.array(POLYGONS[k])
    border = lens(k, coords)
    mask = np.zeros(photo.shape[:2], "u1")
    cv2.fillPoly(mask, [np.rint(border).astype("i4")], 1)
    return photo[:, :, ::-1], cv2.distanceTransform(mask, cv2.DIST_L2, 5)


def albedo(k, raw):
    gains, b, _ = GAINS[k]
    return np.clip(raw.astype("f") / 255.0 * np.array(gains, "f") + b, 0.022, 0.92)


def material(h, w):
    grid, tri = geometry()
    m = calibrated_wall()
    p, n, edge = surface(grid, h, w)
    color = np.zeros_like(p)
    total = np.zeros((h, w), "f")
    best = total.copy()
    for k in POLYGONS:
        image, mask = source(k, m)
        a = m[k].astype("f")
        depth = triangle_depth(tri, a, image.shape[1], image.shape[0])
        occ, x, y = visibility(p, n, a, depth, epsilon=0.084)
        uv = lens(k, np.dstack([x, y])).astype("f")

        def sample(tex, uv=uv):
            return cv2.remap(tex, uv - 0.5, None, cv2.INTER_LINEAR)

        margin = smooth(1.5, 10.1, sample(mask))
        raw = sample(image)
        r, g, b = raw.astype("f").transpose(2, 0, 1)
        reserve = smooth(207.0, 153.0, np.minimum.reduce([r, g, b])) * (
            1.0 - smooth(83.0, 164.0, b) * smooth(-7.0, 24.0, b - r)
        )
        valid = margin * reserve * smooth(0.028, 0.69, occ)
        rgb = albedo(k, raw)
        weight = GAINS[k][-1] * valid**2
        color += rgb * weight[:, :, None]
        total += weight
        best = np.maximum(valid, best)
        print(
            "north wall", k, (valid > 0.32).sum(), np.median(rgb[valid > 0.32], axis=0).round(3)
        )
    mask = smooth(0.025, 0.53, gaussian_filter(best, 1.47)) * edge * smooth(0.012, 0.067, best)
    return color / np.maximum(1.0e-7, total[:, :, None]), mask
