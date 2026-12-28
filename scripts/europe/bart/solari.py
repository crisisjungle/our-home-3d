"""Reconstruct the carved figure of Solari. Dimensions here are millimetres.

Three calibrated views give the outer bounds. The surface between the
bounds is a manually modelled interpretation, not a photogrammetric scan.
No colour or image from the studio photographs goes into the asset.
"""

import sys
from pathlib import Path

import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, label
from skimage.measure import marching_cubes
from solari_detail import engrave, face, refine
from solari_stone import bake
from wrap import reduce_mesh


def union(a, b, k):
    if k == 0:
        return np.maximum(a, b)
    return np.maximum(a, b) + np.square(np.maximum(0, k - np.abs(a - b))) * (0.25 / k)


class Clay:
    def __init__(self, pitch):
        self.pitch = pitch
        self.lo = np.array([-400.0, 43.0, -240.0])
        hi = np.array([403.0, 1810.0, 490.0])
        self.field = np.full(np.ceil((hi - self.lo) / pitch).astype(int), -60.0, "f")

    def edit(self, lower, upper, fn, blend):
        pad = abs(blend) + self.pitch * 2
        left = np.maximum(0, np.floor((lower - self.lo - pad) / self.pitch).astype(int))
        right = np.minimum(self.field.shape, np.ceil((upper - self.lo + pad) / self.pitch).astype(int))
        if np.any(left >= right):
            return
        idx = tuple(slice(a, b) for a, b in zip(left, right))
        x, y, z = [q.astype("f") * self.pitch + d for q, d in zip(np.ogrid[idx], self.lo)]
        v = self.field[idx]
        h = fn(x, y, z)
        v[:] = union(v, h, blend) if blend >= 0 else -union(-v, h, -blend)

    def oval(self, p, r, b=6, R=None):
        p = np.array(p)
        r = np.array(r)
        D = r if R is None else np.abs(R) @ r

        def sdf(x, y, z):
            xyz = [x - p[0], y - p[1], z - p[2]]
            if R is not None:
                xyz = [sum(x * a for x, a in zip(xyz, row)) for row in R.T]
            return (1 - np.sqrt(sum(np.square(a / k) for a, k in zip(xyz, r)))) * min(r)

        self.edit(p - D, p + D, sdf, b)

    def loft(self, points, b=12):
        # Rows are y, x and z of spine, then x/z radii and optional twist.
        data = np.array([list(p) + [0] * (6 - len(p)) for p in points], dtype="f")
        y, x, z, r, d, angle = data.T
        t = np.maximum(r, d)
        lower = np.array([(x - t).min(), y[0], (z - t).min()])
        upper = np.array([(x + t).max(), y[-1], (z + t).max()])
        curve = PchipInterpolator(y, data[:, 1:], axis=0)

        def sdf(X, Y, Z):
            u, v, rx, rz, a = curve(np.clip(Y, y[0], y[-1])).astype("f").transpose(3, 0, 1, 2)
            c, s = np.cos(a), np.sin(a)
            dist = (
                1
                - np.sqrt(
                    ((c * (X - u) - s * (Z - v)) / rx) ** 2 + ((s * (X - u) + c * (Z - v)) / rz) ** 2
                )
            ) * np.minimum(rx, rz)
            return np.minimum(dist, np.minimum(Y - y[0], y[-1] - Y))

        self.edit(lower, upper, sdf, b)

    def strand(self, rows, b=3, step=14):
        data = np.array(rows, dtype="f")
        if len(data) > 2:
            length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(data[:, :3], axis=0), axis=1))]
            data = CubicSpline(length, data, bc_type="natural")(
                np.linspace(0, length[-1], max(len(data), round(length[-1] / step) + 1))
            ).astype("f")
        for q, q1 in zip(data[:-1], data[1:]):
            p, r = q[:3], q[3]
            d = q1[:3] - p
            dr = q1[3] - r
            lo = np.minimum(p - r, q1[:3] - q1[3])
            hi = np.maximum(p + r, q1[:3] + q1[3])

            def sdf(x, y, z):
                a, c, e = x - p[0], y - p[1], z - p[2]
                t = np.clip((a * d[0] + c * d[1] + e * d[2]) / np.dot(d, d), 0, 1)
                return (
                    r + dr * t - np.sqrt((a - t * d[0]) ** 2 + (c - t * d[1]) ** 2 + (e - t * d[2]) ** 2)
                )

            self.edit(lo, hi, sdf, b)


def pose(k):
    # Raised heel is on the viewer's right. The opposite foot takes the
    # weight, turning out towards the front edge of the slab.
    k.loft(
        [
            (101, -175, 125, 41, 49),
            (148, -175, 125, 50, 52),
            (200, -184, 123, 46, 51),
            (267, -196, 136, 51, 58),
            (363, -221, 158, 63, 76),
            (418, -224, 180, 62, 73),
            (465, -240, 214, 60, 66),
            (520, -256, 249, 66, 69),
            (553, -261, 258, 66, 73),
            (587, -246, 250, 74, 83),
            (669, -207, 211, 86, 106),
            (772, -155, 162, 102, 112),
            (863, -121, 128, 103, 109),
            (960, -92, 104, 84, 82),
        ],
        8,
    )
    k.oval((-264, 555, 309), (44, 51, 35), 16)
    k.strand([(-280, 509, 284, 17), (-243, 410, 245, 9), (-214, 301, 206, 5), (-196, 184, 166, 3)], 9, 27)
    k.oval((-253, 398, 159), (42, 60, 42), 21)
    k.oval((-147, 152, 142), (26, 26, 31), 8)
    k.oval((-218, 170, 133), (19, 25, 25), 8)
    k.oval((-163, 110, 122), (54, 46, 51), 14)
    k.strand(
        [(-174, 143, 132, 44), (-211, 126, 163, 51), (-273, 107, 194, 42), (-307, 99, 207, 32)], 11, 23
    )
    for i in range(5):
        end = (-344 - 6 * np.sin(1.1 * i), 90 - i * 1.4, 252 - 18 * i)
        k.strand(
            [
                (-252 - i * 1.8, 102, 223 - i * 16, 26 - i),
                (-309 - i * 2, 96, 242 - 17 * i, 18 - i * 1.4),
                (*end, 16 - i * 1.55),
            ],
            2.1,
        )
    k.loft(
        [
            (159, 218, -88, 37, 41),
            (204, 212, -96, 39, 51),
            (260, 205, -81, 42, 50),
            (321, 189, -39, 55, 65),
            (377, 174, -1, 61, 77),
            (435, 155, 61, 64, 71),
            (493, 137, 112, 64, 74),
            (536, 135, 134, 63, 70),
            (607, 120, 124, 77, 91),
            (714, 109, 104, 89, 104),
            (849, 102, 91, 98, 115),
            (949, 89, 61, 86, 88),
        ],
        7,
    )
    k.oval((131, 520, 176), (47, 54, 38), 20)
    k.oval((186, 385, 0), (43, 66, 59), 19)
    k.strand([(166, 482, 159, 10), (181, 416, 104, 9), (210, 337, 20, 7), (222, 237, -38, 3)], 9, 22)
    k.oval((218, 191, -107), (46, 48, 50), 14)
    k.oval((198, 225, -75), (32, 27, 27), 13)
    k.strand([(211, 213, -87, 42), (247, 163, -67, 52), (289, 131, -47, 45), (312, 113, -37, 32)], 8, 23)
    for i in range(5):
        k.strand(
            [
                (243 + 10 * i, 153, -32 - 14 * i, 27 - i),
                (280 + 13 * i, 112, -27 - 12 * i, 19 - i * 1.3),
                (294 + 13 * i, 85 + i * 1.7, -10 - i * 15, 17 - 1.1 * i),
            ],
            2.5,
        )
    # Tilt and twist are independent. Sections include the iliac crests,
    # costal margin, clavicles, and the sloping scapulae.
    k.loft(
        [
            (803, -3, 67, 141, 107),
            (907, 5, 81, 185, 129, 0.03),
            (986, 3, 83, 193, 133, 0.11),
            (1074, -13, 97, 169, 139, 0.17),
            (1167, -30, 109, 165, 132, 0.18),
            (1248, -55, 128, 184, 138, 0.21),
            (1314, -81, 161, 204, 142, 0.26),
            (1380, -87, 172, 200, 124, 0.21),
            (1424, -65, 178, 169, 112, 0.2),
            (1472, -44, 183, 129, 85),
            (1522, -43, 186, 38, 38),
        ],
        24,
    )
    k.oval((-12, 1077, 202), (112, 89, 52), 17)
    k.oval((-65, 1161, 208), (60, 57, 58), 26)
    k.oval((11, 1173, 199), (78, 63, 58), 23)
    k.oval((100, 1080, 145), (53, 57, 51), 24)
    k.oval((-38, 1081, 256), (11, 8, 10), -3)
    k.oval((-159, 1315, 240), (85, 97, 76), 22)
    k.oval((8, 1338, 221), (100, 97, 75), 23)
    k.strand([(-213, 1384, 227, 11), (-158, 1405, 258, 13), (-94, 1405, 280, 9), (-83, 1384, 292, 4)], 8)
    k.strand([(-84, 1394, 285, 8), (-32, 1428, 266, 11), (43, 1453, 228, 9), (95, 1471, 177, 4)], 10)
    for p, r in [((-181, 1268, 303), (7, 5, 4)), ((54, 1301, 290), (8, 6, 4))]:
        k.oval(p, r, 4)
    k.oval((-189, 1322, 87), (91, 112, 72), 28)
    k.oval((7, 1363, 82), (92, 122, 74), 21)
    k.strand([(-99, 1447, 88, 6), (-72, 1326, 19, 8), (-42, 1224, -12, 8), (-21, 1054, -22, 4)], -6)
    # Arm at lower shoulder, and the arm reaching back to the near side of
    # the post. The hands and cuffs are separately outlined in the rear view.
    k.strand(
        [
            (-214, 1376, 178, 66),
            (-266, 1336, 150, 76),
            (-266, 1241, 92, 56),
            (-260, 1167, 31, 49),
            (-240, 1090, -17, 41),
        ],
        16,
        32,
    )
    k.oval((-277, 1306, 213), (55, 73, 43), 18)
    k.strand(
        [(-240, 1090, -17, 43), (-176, 1090, -35, 44), (-117, 1104, -63, 43), (-61, 1122, -91, 30)],
        11,
        24,
    )
    k.strand(
        [
            (43, 1471, 164, 73),
            (108, 1440, 133, 79),
            (164, 1361, 90, 64),
            (200, 1304, 41, 51),
            (232, 1252, -6, 41),
        ],
        19,
        30,
    )
    k.oval((117, 1451, 158), (65, 72, 70), 15)
    k.oval((168, 1362, 114), (55, 66, 50), 15)
    k.strand(
        [(232, 1254, -8, 41), (188, 1216, -42, 45), (118, 1180, -79, 46), (56, 1151, -111, 31)], 12, 23
    )
    k.oval((18, 1145, -102), (51, 36, 34), 10)
    k.oval((-50, 1118, -89), (42, 31, 34), 9)
    for i in range(4):
        k.strand(
            [(29, 1168 - i * 16, -99, 13), (-2, 1170 - i * 15, -126, 12), (-28, 1163 - i * 14, -126, 10)],
            3,
        )
        k.strand(
            [
                (-58, 1142 - i * 14, -98, 13),
                (-34, 1141 - i * 14, -124, 11),
                (-11, 1133 - i * 13, -121, 10),
            ],
            2,
        )
    k.strand([(36, 1152, -109, 16), (16, 1171, -128, 15), (-16, 1168, -139, 11)], 4)


def drapery(k):
    # Below the knot the cloth separates into two overlapping, undercut
    # sweeps. Their hem heights follow the individual oblique photographs.
    k.loft(
        [
            (677, -191, 203, 83, 89),
            (731, -178, 176, 94, 116),
            (821, -138, 121, 120, 159),
            (921, -107, 86, 118, 141),
            (976, -94, 72, 92, 112),
        ],
        10,
    )
    k.loft(
        [
            (685, 124, 119, 78, 80),
            (724, 112, 94, 111, 117),
            (810, 92, 84, 116, 134),
            (921, 75, 58, 139, 152),
            (980, 64, 61, 118, 132),
        ],
        9,
    )
    k.loft(
        [
            (705, -2, 83, 144, 102),
            (797, -9, 77, 198, 149),
            (895, 0, 66, 203, 156),
            (962, 10, 58, 199, 145),
            (989, 1, 69, 155, 132),
        ],
        12,
    )
    # Viewer left. Long edges on the façade and around the projecting leg.
    for pts in [
        [
            (-79, 959, 208, 13),
            (-147, 940, 201, 19),
            (-207, 913, 175, 18),
            (-228, 892, 124, 15),
            (-206, 879, 54, 7),
        ],
        [(-47, 963, 217, 12), (-119, 918, 222, 19), (-195, 891, 212, 16), (-231, 878, 166, 10)],
        [(-51, 950, 226, 12), (-130, 888, 238, 18), (-218, 842, 231, 14), (-254, 815, 177, 11)],
        [(-43, 934, 229, 14), (-147, 845, 259, 16), (-232, 788, 263, 17), (-266, 758, 191, 9)],
        [(-30, 900, 252, 18), (-128, 804, 274, 17), (-225, 756, 277, 16), (-270, 726, 202, 11)],
        [
            (-25, 888, 258, 12),
            (-122, 779, 296, 24),
            (-212, 716, 275, 20),
            (-268, 689, 237, 14),
            (-277, 686, 189, 10),
        ],
        [
            (-20, 861, 242, 16),
            (-135, 748, 290, 18),
            (-218, 707, 265, 18),
            (-271, 687, 180, 14),
            (-241, 692, 119, 12),
            (-191, 694, 82, 12),
        ],
        # Viewer right. A long band crossing under the knot at the waist.
        [
            (29, 975, 207, 14),
            (109, 984, 185, 22),
            (176, 963, 148, 21),
            (214, 938, 80, 17),
            (210, 927, 41, 8),
        ],
        [(92, 933, 207, 12), (156, 933, 184, 15), (204, 918, 137, 14), (220, 905, 86, 8)],
        [(83, 921, 211, 14), (142, 895, 203, 21), (203, 867, 154, 21), (218, 853, 102, 11)],
        [(86, 892, 224, 10), (156, 856, 202, 15), (207, 822, 164, 18), (218, 801, 112, 10)],
        [(96, 850, 221, 16), (164, 811, 202, 20), (212, 764, 164, 16), (226, 741, 91, 9)],
        [
            (-96, 971, 198, 15),
            (-47, 951, 239, 20),
            (8, 893, 255, 24),
            (80, 826, 227, 22),
            (173, 773, 207, 17),
            (222, 718, 148, 20),
            (200, 690, 94, 9),
        ],
        [
            (-79, 966, 206, 13),
            (-24, 899, 253, 19),
            (46, 823, 244, 20),
            (166, 757, 212, 15),
            (209, 712, 152, 17),
            (191, 677, 91, 10),
        ],
        # Rear portion of the sash and its descending crescent folds.
        [
            (-190, 904, -5, 14),
            (-113, 907, -66, 18),
            (6, 942, -82, 21),
            (143, 948, -44, 14),
            (200, 933, 15, 11),
        ],
        [
            (-213, 899, 75, 16),
            (-176, 881, -10, 23),
            (-44, 875, -74, 17),
            (117, 904, -66, 15),
            (205, 923, 23, 14),
        ],
        [
            (-211, 858, 48, 13),
            (-148, 874, -33, 14),
            (-36, 907, -90, 16),
            (128, 930, -50, 11),
            (213, 909, 21, 8),
        ],
        [(-7, 884, -73, 9), (-84, 807, -49, 21), (-188, 770, 6, 20), (-259, 753, 112, 13)],
        [
            (47, 862, -66, 15),
            (-66, 768, -36, 17),
            (-180, 719, 63, 23),
            (-253, 714, 134, 15),
            (-271, 740, 183, 10),
        ],
        [(47, 823, -52, 9), (-46, 746, -23, 14), (-144, 715, 35, 16), (-257, 691, 153, 11)],
        [(50, 866, -74, 11), (146, 815, -43, 17), (195, 760, 1, 12), (220, 724, 85, 12)],
    ]:
        k.strand(pts, 4.2, 12)
    # The folded tail hangs at the left edge of the inscribed panel.
    k.loft(
        [
            (623, 13, 195, 18, 21),
            (659, -32, 213, 71, 32),
            (740, -37, 214, 70, 50),
            (817, -28, 206, 78, 62),
            (912, -4, 191, 70, 48),
        ],
        6,
    )
    for i in range(6):
        x = -94 + i * 23
        y = [697, 666, 632, 657, 626, 610][i]
        z = [242, 262, 253, 253, 234, 217][i]
        k.strand(
            [
                (x * 0.42 + 8, 880, 236, 15),
                (x * 0.83, 794, 246 + (i % 2) * 8, 16),
                (x, (753 + y) / 2, z, 15),
                (x + 2, y + 8, z + 9, 13),
                (x + 8, y, z - 1, 7),
            ],
            3.2,
            10,
        )
        k.strand([(x + 11, y + 12, z, 7), (x + 13, y + 37, z + 6, 5), (x + 13, 788, z + 3, 2)], -2.2, 11)
    # Pocket at top right. The hanging knot has three sharp nested ridges.
    k.oval((83, 918, 224), (71, 93, 48), 9)
    for pts in [
        [(15, 961, 224, 13), (30, 967, 262, 16), (53, 878, 272, 12), (62, 839, 255, 8)],
        [(14, 954, 238, 9), (25, 910, 267, 10), (57, 871, 269, 14), (74, 849, 269, 9)],
        [(36, 967, 241, 13), (62, 949, 283, 14), (89, 891, 266, 12), (109, 860, 270, 7)],
        [
            (39, 963, 236, 10),
            (52, 996, 245, 13),
            (74, 997, 244, 12),
            (100, 932, 262, 16),
            (137, 892, 224, 9),
        ],
        [
            (64, 1005, 219, 12),
            (103, 980, 243, 17),
            (139, 922, 220, 13),
            (137, 877, 229, 12),
            (111, 840, 244, 15),
            (81, 848, 266, 12),
        ],
        [(43, 977, 265, 6), (41, 935, 272, 7), (53, 898, 277, 6)],
    ]:
        k.strand(pts, 3.6, 7)
    k.strand([(96, 943, 270, 5), (109, 895, 264, 8), (86, 873, 266, 6)], -3, 6)


def head(k):
    # Hair at the rear reaches two different heights at the shoulders.
    k.loft(
        [
            (1335, -94, 179, 92, 104),
            (1394, -107, 203, 85, 98),
            (1456, -111, 227, 83, 101),
            (1522, -127, 263, 80, 88),
            (1594, -136, 288, 71, 91),
        ],
        23,
    )
    k.strand([(-143, 1371, 278, 6), (-112, 1433, 315, 15), (-55, 1543, 315, 12)], 12)
    k.loft(
        [
            (1494, -128, 333, 22, 47, 0.27),
            (1534, -129, 321, 65, 88, 0.29),
            (1590, -135, 315, 84, 101, 0.29),
            (1646, -141, 307, 92, 103, 0.3),
            (1692, -147, 304, 90, 112, 0.3),
            (1731, -151, 298, 85, 104, 0.31),
            (1770, -153, 288, 62, 67, 0.31),
            (1783, -150, 298, 26, 28, 0.3),
        ],
        9,
    )
    a = 0.303
    r = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])

    def loc(x, y, z):
        return np.array([-141, y, 307]) + r @ np.array([x, 0, z])

    def oval(p, t, b=3):
        k.oval(loc(*p), t, b, r)

    def line(s, b=2):
        k.strand([(*loc(x, y, z), d) for x, y, z, d in s], b, 5)

    # A carved eyelid, brow, recessed iris and tear duct in each socket.
    for side in [-1, 1]:
        x = side * 39
        oval((side * 87, 1613, 15), (17, 30, 14), 4)
        oval((side * 96, 1618, 20), (9, 17, 10), -3)
        oval((side * 53, 1611, 75), (28, 27, 19), 8)
        oval((x, 1637, 101), (31, 22, 22), -5)
        oval((x, 1638, 91), (21, 14, 13), 2)
        line(
            [
                (side * 18, 1638, 97, 2.6),
                (side * 29, 1645, 99, 3.3),
                (x, 1647, 99, 3.4),
                (side * 50, 1644, 95, 3.4),
                (side * 61, 1637, 89, 2),
            ],
            1.6,
        )
        line(
            [
                (side * 17, 1636, 96, 2),
                (side * 36, 1629, 98, 3.5),
                (side * 51, 1631, 94, 3),
                (side * 61, 1636, 89, 1.3),
            ],
            2,
        )
        oval((x + 2, 1639, 104), (5, 5, 5), -1.9)
        line(
            [
                (side * 7, 1662, 102, 10),
                (side * 29, 1664, 103, 12),
                (side * 53, 1669, 93, 9),
                (side * 75, 1663, 70, 6),
            ],
            4,
        )
        line([(side * 9, 1671, 110, 2), (side * 25, 1661, 112, 3), (side * 42, 1668, 105, 2)], -2)
    # Crown, forehead lock, nostrils and mouth.
    line([(-22, 1696, 99, 2), (3, 1698, 107, 2), (22, 1695, 103, 2)], -2)
    line(
        [
            (9, 1731, 81, 8),
            (12, 1715, 102, 11),
            (-1, 1708, 110, 10),
            (-16, 1704, 109, 5),
            (-25, 1698, 101, 1),
        ]
    )
    line([(0, 1668, 99, 10), (0, 1642, 106, 11), (0, 1610, 124, 12), (1, 1603, 126, 10)], 4)
    for s in [-1, 1]:
        oval((s * 11, 1603, 115), (10, 9, 11), 2)
        oval((s * 10, 1597, 121), (4.5, 4.5, 6), -1.7)
        line([(s * 16, 1597, 111, 3), (s * 33, 1586, 103, 5), (s * 46, 1564, 97, 5)], 4)
    oval((0, 1570, 104), (39, 11, 14), 5)
    oval((0, 1557, 111), (30, 7, 10), 3)
    line(
        [
            (-35, 1564, 108, 3),
            (-18, 1567, 118, 5),
            (0, 1568, 118, 5),
            (18, 1567, 118, 4),
            (34, 1564, 108, 3),
        ],
        -1.6,
    )
    # Split beard, descending moustache and tight curls on the cheeks.
    oval((0, 1534, 94), (59, 32, 23), 6)
    for s in [-1, 1]:
        oval((s * 23, 1514, 95), (31, 31, 30), 5)
        line(
            [
                (s * 78, 1600, 54, 9),
                (s * 69, 1573, 75, 15),
                (s * 61, 1541, 83, 19),
                (s * 35, 1527, 93, 19),
            ],
            7,
        )
        line(
            [
                (s * 3, 1586, 110, 5),
                (s * 18, 1584, 116, 10),
                (s * 36, 1576, 112, 9),
                (s * 44, 1565, 107, 8),
                (s * 47, 1561, 106, 4),
            ]
        )
        for j in range(4):
            h = 1546 - j * 14
            line(
                [
                    (s * 5, h + 9, 114, 3),
                    (s * 14, h, 123, 5),
                    (s * 28, h - 2, 127 - abs(j - 2) * 4, 6),
                    (s * 40, h - 9, 121 - abs(j - 2) * 5, 6),
                    (s * 37, h - 16, 116 - abs(j - 2) * 4, 3),
                ]
            )
        for j in range(4):
            h = 1591 - j * 17
            line(
                [
                    (s * 78, h + 12, 58 + j * 4, 4),
                    (s * 77, h, 70 + j * 4, 6),
                    (s * 63, h - 10, 86 + j * 3, 6),
                    (s * 59, h - 4, 93 + j * 3, 4),
                ]
            )
        for j in range(4):
            line(
                [
                    (s * (8 + j * 7), 1589 - j * 3, 116, 3),
                    (s * (11 + j * 7), 1582 - j * 3, 125, 3.3),
                    (s * (8 + j * 8), 1578 - j * 3, 123, 1.7),
                ],
                1.3,
            )
    # Centre part and the two swept locks visible below the jaw.
    for s in [-1, 1]:
        for i in range(4):
            line(
                [
                    (s * 2, 1732 + i * 12, 97 - i * 13, 9),
                    (s * 44, 1724 + i * 11, 92 - i * 10, 10),
                    (s * (77 + i * 3), 1702 + i * 8, 66 - i * 5, 14),
                    (s * (91 + i * 4), 1662 + i * 4, 39 - i * 6, 13),
                    (s * (96 + i * 6), 1628, 8 - i * 4, 11),
                ],
                4,
            )
        line(
            [(s * 81, 1692, 72, 5), (s * 76, 1665, 74, 5), (s * 84, 1640, 59, 4), (s * 81, 1624, 53, 2)],
            3,
        )
    k.loft(
        [
            (1360, -174, 142, 57, 45),
            (1418, -110, 147, 126, 68),
            (1526, -125, 204, 134, 66),
            (1627, -146, 241, 121, 71),
            (1713, -151, 266, 106, 77),
            (1775, -156, 284, 45, 41),
        ],
        16,
    )
    for i in range(10):
        f = i / 9
        x = -269 + 239 * f
        d = 30 * (2 * f - 1) ** 2
        tip = 1346 + 74 * f
        k.strand(
            [
                (x * 0.51 - 69, 1756, 226 + d, 12),
                (x - 11, 1657, 187 + d, 19),
                (x + 6, 1607, 170 + d, 19),
                (x + 8, 1565, 127 + d, 15),
                (x + 28, 1527, 112 + d, 21),
                (x + 13, 1484, 91 + d, 19),
                (x + 52, 1440, 67 + d, 16),
                (x + 33, tip + 15, 66 + d, 14),
                (x + 53, tip, 76 + d, 8),
            ],
            5,
            10,
        )
    # Front tendrils turn onto the chest. They are not a mirrored pair.
    for s in range(3):
        k.strand(
            [
                (-61 + s * 5, 1657, 314 - s * 20, 13),
                (-37 + s * 9, 1610, 278 - s * 10, 14),
                (-45 + s * 7, 1565, 270 - s * 13, 17),
                (4 + s * 7, 1513, 284 - s * 14, 17),
                (-3 + s * 5, 1456, 288 - s * 12, 15),
                (21 + s * 9, 1431, 303 - s * 8, 12),
                (39 + s * 8, 1405, 309 - s * 8, 9),
                (22 + s * 5, 1394, 312 - s * 9, 3),
            ],
            4,
            8,
        )
        k.strand(
            [
                (-234 - s * 5, 1625, 302 - s * 15, 14),
                (-212 - s * 11, 1582, 291 - s * 15, 14),
                (-261 - s * 6, 1535, 272 - s * 14, 17),
                (-246 - s * 7, 1494, 256 - s * 11, 14),
                (-229 - s * 9, 1462, 267 - s * 11, 17),
                (-211 - s * 9, 1409, 282 - s * 9, 13),
                (-238 - s * 4, 1370, 283 - s * 9, 8),
                (-224 - s * 5, 1331, 296 - s * 8, 3),
            ],
            5,
            10,
        )


def build(pitch=3.3):
    k = Clay(pitch)
    pose(k)
    drapery(k)
    head(k)
    face(k)
    # Underside of the marble rests on the flat top of the signed slab.
    k.field[:] = np.minimum(
        k.field, np.arange(k.field.shape[1], dtype="f")[None, :, None] * pitch + k.lo[1] - 65.0
    )
    labels, n = label(k.field > 0)
    sizes = np.bincount(labels.ravel())[1:]
    print("components", n, "sizes", np.sort(sizes)[::-1][:7])
    k.field[(labels > 0) & (labels != sizes.argmax() + 1)] = -pitch
    del labels
    np.clip(k.field, -pitch * 2, pitch * 2, out=k.field)
    val = gaussian_filter(k.field, 0.69)
    v, f, _, _ = marching_cubes(val, 0, gradient_direction="ascent", allow_degenerate=False)
    return refine(engrave(((v * pitch + k.lo) * 0.001).astype("f"), f)), f


def make(root, pitch, count):
    raw, faces = build(pitch)
    print("surface", len(faces), raw.min(0), raw.max(0), flush=True)
    # Protect the small lid and lip curves in the simplifier by giving
    # them a larger metric. Undo the change before packing the vertices.
    from pix import normals

    def warp(y):
        return 1 + 1.08 * np.clip((y - 1.381) / 0.125, 0, 1)

    raw[:, 0] = (raw[:, 0] + 0.132) * warp(raw[:, 1])
    raw[:, 2] = (raw[:, 2] - 0.279) * warp(raw[:, 1])
    raw[:, 1] += 1.1 * np.maximum(0, raw[:, 1] - 1.453)
    v, f, _ = reduce_mesh(raw, faces, count)
    v[:, 1] -= (1.1 / 2.1) * np.maximum(0, v[:, 1] - 1.453)
    v[:, 0] = v[:, 0] / warp(v[:, 1]) - 0.132
    v[:, 2] = v[:, 2] / warp(v[:, 1]) + 0.279
    # Simplifying enclosed areas can collapse tiny voids down to two
    # coincident, opposite triangles. They cancel the vertex normals.
    # Drop only these isolated components before parameterizing the UVs.
    from scipy.sparse.csgraph import connected_components
    from wrap import topology
    n_components, labels = connected_components(topology(f, len(v)), directed=False)
    if n_components > 1:
        keep = np.bincount(labels)[labels] >= 5
        f = f[keep[f[:, 0]]]
        f = (np.cumsum(keep, dtype=np.int32)-1)[f]
        v = v[keep]
    n = normals(v, f)
    assert np.min(np.linalg.norm(n, axis=1)) > .99
    bake(root, v, f, n)


if __name__ == "__main__":
    make(
        Path(sys.argv[1]),
        float(sys.argv[2]) if len(sys.argv) > 2 else 2.55,
        int(sys.argv[3]) if len(sys.argv) > 3 else 41600,
    )
