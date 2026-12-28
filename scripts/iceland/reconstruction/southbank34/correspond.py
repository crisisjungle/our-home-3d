"""Static features only, in small crops of four source images.
The grass at the foreground edge, foam and long exposures of water are
explicitly excluded. No colour contributions from the monochrome lens.
"""

from functools import lru_cache

import cv2
import numpy as np
from alcove_views import sam
from basin_views import dims, radial
from elbow_views import cross
from geometry34 import RIG, available, centre, full, image
from rig34 import matrices
from ties import CHECK, W

# C = cliff, B = brow, R = continuation at the water's edge, G = foreground
POLYGON = {
    83: (
        (0, 300),
        [
            [
                (90, 230),
                (97, 185),
                (210, 209),
                (274, 230),
                (309, 263),
                (344, 279),
                (350, 300),
                (412, 315),
                (414, 341),
                (461, 355),
                (477, 403),
                (473, 526),
                (407, 540),
                (272, 534),
                (273, 437),
                (250, 408),
                (194, 410),
                (208, 348),
                (191, 335),
                (95, 319),
                (76, 275),
                (88, 260),
                (67, 240),
            ],
            [
                (0, 91),
                (69, 91),
                (147, 114),
                (164, 159),
                (152, 176),
                (120, 187),
                (97, 185),
                (88, 217),
                (58, 209),
                (0, 204),
            ],
            [
                (0, 140),
                (42, 161),
                (73, 165),
                (98, 176),
                (92, 218),
                (76, 246),
                (44, 265),
                (0, 246),
            ],
            [
                (0, 260),
                (44, 271),
                (60, 309),
                (91, 323),
                (172, 333),
                (199, 346),
                (201, 383),
                (189, 420),
                (244, 424),
                (265, 442),
                (252, 507),
                (236, 594),
                (210, 607),
                (72, 560),
                (0, 557),
            ],
        ],
    ),
    84: (
        (0, 370),
        [
            [
                (89, 266),
                (189, 249),
                (220, 224),
                (238, 209),
                (340, 229),
                (399, 257),
                (416, 280),
                (427, 302),
                (481, 326),
                (485, 367),
                (530, 392),
                (532, 550),
                (262, 574),
                (222, 540),
                (126, 481),
                (98, 453),
            ],
            [
                (46, 45),
                (84, 45),
                (134, 70),
                (193, 100),
                (281, 134),
                (319, 167),
                (370, 177),
                (412, 182),
                (444, 208),
                (457, 236),
                (415, 248),
                (392, 257),
                (347, 242),
                (292, 226),
                (248, 209),
                (226, 203),
                (192, 171),
                (0, 97),
            ],
            [
                (0, 99),
                (91, 123),
                (202, 182),
                (233, 228),
                (177, 252),
                (132, 275),
                (80, 270),
                (0, 196),
            ],
            [(0, 206), (58, 255), (87, 260), (98, 350), (95, 433), (0, 391)],
        ],
    ),
    35: (
        (0, 300),
        [
            [
                (116, 243),
                (230, 240),
                (296, 263),
                (342, 300),
                (380, 314),
                (384, 335),
                (444, 347),
                (450, 384),
                (514, 406),
                (520, 480),
                (491, 508),
                (474, 497),
                (411, 475),
                (392, 473),
                (347, 502),
                (311, 502),
                (295, 447),
                (258, 406),
                (172, 425),
                (135, 406),
                (127, 304),
            ],
            [
                (13, 169),
                (124, 164),
                (214, 183),
                (228, 212),
                (228, 234),
                (91, 225),
                (0, 212),
            ],
            [(0, 142), (89, 179), (108, 221), (92, 264), (70, 282), (0, 256)],
            [(0, 257), (96, 280), (123, 296), (114, 376), (75, 394), (0, 383)],
        ],
    ),
    68: (
        (140, 90),
        [
            [
                (188, 305),
                (212, 248),
                (263, 225),
                (281, 204),
                (349, 209),
                (405, 229),
                (436, 268),
                (467, 286),
                (521, 310),
                (526, 340),
                (584, 360),
                (599, 440),
                (589, 536),
                (499, 547),
                (440, 501),
                (415, 445),
                (303, 393),
                (232, 354),
            ],
            [
                (12, 55),
                (115, 71),
                (197, 86),
                (296, 145),
                (377, 165),
                (420, 182),
                (431, 214),
                (399, 223),
                (279, 204),
                (229, 179),
                (196, 154),
                (145, 148),
                (47, 119),
            ],
            [
                (1, 93),
                (105, 137),
                (184, 166),
                (282, 198),
                (241, 233),
                (180, 227),
                (163, 213),
                (56, 192),
            ],
            [
                (55, 194),
                (113, 191),
                (177, 222),
                (202, 242),
                (194, 323),
                (143, 325),
                (30, 293),
            ],
        ],
    ),
}


@lru_cache(4)
def annotation(k):
    origin, regions = POLYGON[k]
    f = np.zeros(dims(k)[::-1], np.uint8)
    for i, shape in enumerate(regions):
        p = full(k, np.asarray(shape) + origin)
        cv2.fillPoly(f, [np.rint(p - 0.5).astype("i")], i + 1)
    return f


def select(k, q):
    xy = radial(k, RIG[k], q)
    x, y = np.clip(xy.astype(int), 0, dims(k) - 1).T
    colour = image(k)[y, x, ::-1]
    return annotation(k)[y, x], colour


def solve():
    poses = matrices()
    groups = []
    for name, i, j, q in available():
        if i in CHECK or j in CHECK:
            continue
        a, b = poses[i], poses[j]
        s1, c1 = select(i, q[:, :2])
        s2, c2 = select(j, q[:, 2:4])
        qmask = (s1 > 0) & (s2 > 0) & (q[:, 4] > 0.195) & (q[:, 5] < 1.13)
        z = cross(q[:, :4], a, b)
        r = sam(q[:, :4], a, b)
        e, n, h = z.T
        near = z - centre(a)
        far = z - centre(b)
        d = np.linalg.norm(np.cross(near, far), axis=1) / (
            np.linalg.norm(near, axis=1) * np.linalg.norm(far, axis=1)
        )
        keep = (
            qmask
            & (d > 0.098)
            & (abs(r) < 2.03)
            & (e > 53)
            & (e < 79)
            & (n > -12)
            & (n < 0.0)
            & (h > 1.46)
            & (h < 11.75)
        )
        support = (
            np.sqrt(q[:, 4])
            * np.clip(d / 0.32, 0.23, 1.0)
            * np.exp(-0.87 * np.square(r) - 0.59 * np.square(q[:, 5]))
        )
        support *= np.where(s1 == s2, 1.0, 0.62)
        keep &= support > 0.071
        if keep.sum() < 2:
            continue
        # Keep pixel coordinates for photometric rejection and angular splits.
        groups.append(
            np.column_stack(
                (
                    z,
                    support,
                    np.full(len(z), i),
                    np.full(len(z), j),
                    s1,
                    s2,
                    c1,
                    c2,
                    r,
                    d,
                    q[:, :4],
                )
            )[keep].astype("f")
        )
        print(name, keep.sum(), np.round(np.percentile(d[keep], [10, 90]), 2))
    return np.concatenate(groups)


if __name__ == "__main__":
    cv2.setNumThreads(3)
    data = solve()
    print("raw", len(data))
    np.save(W / "cloud.npy", data)
