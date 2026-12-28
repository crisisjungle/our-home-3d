"""Ten distinct lofts for the two window reveals. Section heights and
the hand, hem and shoulder guides are in centimetres above the slab.
The reverse, undercut returns and fine fingers have no full view.
"""

import sys

import numpy as np

from common import SOURCE, WORK, frame

sys.path.insert(1, str(SOURCE.parents[1]))
if (WORK / "bart/deps").is_dir():
    sys.path.insert(1, str(WORK / "bart/deps"))
# The neighbouring measurement programs use the parent work folder.
# Reuse only constructive solids and the UV rasterizer, never their poses.
original = sys.argv[:]
try:
    sys.argv[1:] = [str(WORK.parent)]
    from viscontiFigures import Model, normals, rasterUV, spread
finally:
    sys.argv[:] = original

__all__ = ["Model", "carvers", "height", "local", "make", "normals", "rasterUV", "spread", "targets"]

# Provisional ledges in marks.py are adjusted to the crossed sight lines.
height = {-1: [1.202, 4.714, 8.253, 11.774, 15.35], 1: [1.289, 4.78, 8.344, 11.92, 15.538]}
targets = [13560, 12100, 9500, 8260, 5240]


class Chisel(Model):
    """Lightly incised stone folds. The planes facing away from the
    ambulatory are smooth where no exposure shows the reverse."""

    def __init__(self, spacing):
        super().__init__(spacing)
        self.cuts = []
        self.face = None

    def pleat(self, *guides, m=1.35):
        a = np.asarray(guides, dtype="f")
        # The physical line is the pointed lip of an undercut. A broad
        # foundation blends it into the gown without joining nearby arms.
        for j, (delta, wide) in enumerate([(6.0, 3.4), (3.7, 1.83), (1.9, 0.34)]):
            q = a.copy()
            q[:, 2] -= delta
            q[:, 3] += wide
            self.bar(*q, m=1.33 - 0.33 * j)
        q = a.copy()
        q[:, 3] = np.clip(q[:, 3] * 0.39, 0.83, 1.32)
        self.bar(*q, m=0.71)
        edge = np.gradient(a[:, :2], axis=0)[:, ::-1] * [-1, 1]
        edge /= np.maximum(np.linalg.norm(edge, axis=1)[:, None], 0.01)
        q[:, :2] += edge * np.clip(a[:, 3, None], 2.4, 3.5)
        q[:, 2] -= 1.38
        q[:, 3] = np.linspace(0.82, 1.21, len(q))
        self.cuts.append(q)

    def hand(self, x, y, d, delta):
        # Keep the palm flatter than the wrist. The final bend turns
        # into the garment, as in the long views of the first pair.
        root = np.array([x, y, d])
        t = np.array(delta, dtype=float)
        t /= np.linalg.norm(t)
        f = np.cross([0.0, 0.0, 1.0], t)
        f /= max(np.linalg.norm(f), 0.1)
        self.bar((*root, 3.96), (*(root + 4.3 * t), 3.16), m=0.85)
        for i, L in enumerate([0.84, 1.02, 1.05, 0.96]):
            a = root + (i - 1.5) * 1.69 * f
            self.bar(
                (*(a + 2.2 * t), 1.84),
                (*(a + 5.1 * t), 1.51),
                (*(a + t * 8.9 * L + 0.24 * f * (i - 1)), 1.02),
                (*(a + t * 11.86 * L + [0.0, 0.0, -0.44]), 0.87),
                m=0.36,
            )
        self.bar(
            (*(root + 2.8 * t + 2.1 * f), 1.85),
            (*(root + 5 * t + 4.5 * f), 1.63),
            (*(root + 8 * t + 3.9 * f), 1.21),
            m=0.34,
        )

    def head(self, x, y, d, turn=0.0, hat=0.0, b=0.0, scale=1.0):
        self.face = (x, y, d)
        co, si = np.cos(turn), np.sin(turn)

        def point(u, h, z):
            return x + (u * co + z * si) * scale, y + h * scale, d + (z * co - u * si) * scale

        def plane(u, h, z, w, v, a, m=0.99, minus=False):
            self.orb(*point(u, h, z), w * scale, v * scale, a * scale, m, minus)

        self.bar((*point(0, -10, -2), 6.7), (*point(0, -21, -4), 8.92), m=1.22)
        plane(0, 1.0, -1.8, 9.45, 12.7, 10.55)
        plane(0, -4.1, 4.8, 7.8, 8.95, 5.8)
        plane(0, -10.7, 7.15, 5.57, 3.0, 3.42)
        for side in [-1, 1]:
            plane(side * 8.69, -1.9, -0.32, 1.66, 3.25, 2.04)
            plane(side * 4.18, -2.5, 7.3, 3.42, 3.04, 3.14)
            plane(side * 3.38, 2.05, 8.8, 3.86, 1.24, 2.24, 0.65)
            # Recess and brow, fitted at image scale. Personal identity
            # cannot be recovered from these low-angle images.
            plane(side * 3.47, 0.12, 9.7, 3.08, 1.61, 2.14, 0.41, True)
            plane(side * 3.53, -0.09, 8.51, 2.31, 0.66, 1.38, 0.26)
            plane(side * 1.38, -3.9, 10.82, 1.21, 0.94, 1.36, 0.46)
        self.bar(
            (*point(0, 2.2, 9.1), 1.04),
            (*point(0, -2.98, 12.13), 1.44),
            (*point(0, -3.5, 12.64), 1.29),
            m=0.46,
        )
        plane(0, -6.58, 10.43, 3.04, 0.78, 1.24, 0.45)
        plane(0, -7.76, 10.11, 2.76, 0.71, 1.22, 0.35)
        plane(0, -7.19, 11.47, 3.23, 0.49, 0.88, 0.18, True)
        if b > 0:
            plane(0, -11.6, 7.9, 5.7, 2.55 + b, 3.38)
            for i in range(-3, 4):
                t = i / 3
                self.bar(
                    (*point(2.05 * i, -8.89, 9.61 - 2.0 * t * t), 1.36),
                    (*point(2.05 * i - 0.5, -12.71, 10.4 - 2.0 * t * t), 1.27),
                    (*point(1.62 * i, -14.17 - b * 0.76 + abs(t) * 2, 8.3), 0.72),
                    m=0.51,
                )
        if hat:
            self.garment(
                [
                    [y + 4.6, x, 9.6, d, 10],
                    [y + 11, x, 11, d + 0.8, 10.6],
                    [y + hat * 0.8, x - 0.4, 8.6, d + 1.0, 7.6],
                    [y + hat, x - 1.5, 1.4, d + 0.5, 1.6],
                ],
                0.23,
                (4, 0, 0),
                1.0,
            )
            return
        plane(0, 6.79, -2.16, 9.97, 8.13, 10.2, 0.84)
        for sign in [-1, 1]:
            plane(8.5 * sign, 3.0, -4.28, 2.1, 6.63, 5.4, 0.84)
            plane(8.84 * sign, -4.0, -5.23, 2.24, 5.58, 5.2, 0.7)
            for j in range(3):
                z = 3.9 - 3.9 * j
                self.bar(
                    (*point(5.9 * sign, 11.1, z - 0.8), 1.61),
                    (*point(8.61 * sign, 7.26, z), 1.24),
                    (*point(9.31 * sign, 3.45, z - 1.54), 1.13),
                    m=0.53,
                )


def drape(m, x, y, z, r, w, d, fold=1.36, fall=0.016, turn=1.42):
    # Tailored cross sections. No rotation of a complete body or garment.
    m.garment(np.c_[y, x, w, z, d], fold * 1.34, (r, fall, turn))


def leftFirst(m):
    # Raised right arm across the chest, left hand descending outside the cloak.
    m.base(2.0)
    drape(
        m,
        [1, 2, 1, 2, 1, 0, -1, -3, -4, -4],
        [4, 9, 24, 45, 71, 91, 110, 128, 140, 144],
        [-1, 1, 0, -1, 0, 1, 1, 1, 1, 2],
        10,
        [17, 19, 21, 22, 21, 20, 20, 21, 14, 7],
        [14, 16, 16, 15, 14, 14, 15, 14, 12, 9],
        1.7,
        -0.016,
        1.13,
    )
    m.orb(-6, 7, 11, 5, 4, 9)
    m.orb(12, 7, 11, 5.7, 4, 9.4)
    m.head(-5.1, 163, 2, -0.23, 0, 3.4, 1.045)
    m.garment([[167, -5.4, 10, 2, 10], [174, -6.0, 9, 2, 9], [181, -6.5, 3.2, 1, 4]], 0.43, (9, 0, 0))
    m.bar(
        (-17, 134, 1, 9.7), (-23, 129, 9, 9.6), (-21, 120, 17, 8.6), (-12, 123, 20, 7.9), (-2, 125, 19, 5.1)
    )
    m.hand(-1, 126, 19, (10.8, 2, -1.3))
    m.pleat((-24, 135, 11, 2), (-25, 129, 17, 3), (-15, 126, 25, 2.7), (-10, 128, 24, 2.3))
    m.pleat((-23, 122, 24, 2.3), (-18, 117, 25, 2), (-11, 115, 23, 2.8))
    m.bar((12, 131, 2, 8.5), (21, 119, 3, 8.4), (27, 100, 1, 7.6), (29, 81, 2, 5.4))
    m.hand(29, 80, 2, (3, -11, 1))
    m.pleat((-20, 142, 6, 3), (-9, 138, 13, 4), (5, 134, 14, 4.9), (18, 116, 13, 4), (29, 90, 7, 2.6))
    m.pleat((-21, 126, 16, 2.6), (-12, 133, 14, 2.3), (-7, 134, 13, 2))
    m.pleat((8, 124, 16, 3), (14, 93, 15, 4.3), (14, 72, 18, 3.4), (7, 45, 19, 2.4), (-8, 10, 13, 3.9))
    m.pleat((15, 104, 12, 2.7), (21, 82, 13, 3.8), (21, 46, 12, 2.4), (13, 16, 13, 2.4))
    m.pleat((-1, 111, 15, 2.4), (-12, 79, 16, 3.2), (-17, 50, 13, 3.7), (-15, 27, 13, 2))


def leftSecond(m):
    # Inclined head, downward open fingers, longer fold at the far ankle.
    m.base(-0.4)
    drape(
        m,
        [0.5, 0, 0, 2, 2, 2, 2, 1, -2, 0],
        [5, 11, 26, 44, 67, 92, 114, 128, 139, 142],
        [0, 0, -1, 0, 0, -1, -1, 1, 2, 0],
        12,
        [17, 19, 22, 23, 22, 19, 19, 20, 17, 9],
        [13, 15, 16, 16, 17, 14, 14, 15, 13, 10],
        1.42,
        0.024,
        1.37,
    )
    m.orb(-4, 6, 11, 5.2, 4, 8)
    m.orb(14, 7, 11, 5.4, 4, 8.6)
    m.head(4, 155, 6, 0.35, 0, 5, 1.02)
    m.orb(1, 166, 2, 10, 9.5, 10)
    m.bar((-13, 133, 6, 9.8), (-20, 118, 11, 8.9), (-11, 104, 22, 7.2), (3, 97, 30, 4.8))
    m.hand(5, 96, 30, (13.6, -6.0, 0.5))
    m.pleat((-20, 126, 16, 3.2), (-15, 120, 21, 3.1), (-11, 115, 25, 2.2))
    m.pleat((-14, 110, 24, 2.3), (-9, 105, 28, 2.4), (-5, 103, 29, 2.1))
    m.bar((16, 130, 1, 8.2), (21, 114, 2, 7.4), (19, 102, 8, 6.9), (13, 99, 13, 4.5))
    m.hand(10, 99, 16, (-7, 4, 0.9))
    m.pleat((-18, 140, 9, 3.5), (-10, 136, 14, 5), (5, 123, 17, 4.1), (14, 111, 14, 3), (23, 90, 14, 3.2))
    m.pleat((-20, 128, 10, 4), (-17, 123, 16, 3), (-12, 120, 18, 2.5), (-5, 114, 19, 2))
    m.pleat((3, 93, 17, 3.5), (-6, 77, 17, 3.2), (-12, 63, 18, 3.5), (-18, 37, 13, 3.3), (-20, 19, 11, 2))
    m.pleat((15, 88, 13, 4), (15, 71, 16, 3), (10, 45, 17, 4), (-2, 14, 15, 2))
    m.pleat((20, 96, 9, 2.9), (23, 73, 9, 3.1), (25, 56, 6, 3.6), (23, 21, 10, 3))
    m.pleat((-20, 119, 0, 2.4), (-23, 79, 3, 2.7), (-26, 60, 5, 2.2))


def leftThird(m):
    # Joined palms high in front of the chest. The bright hem in 29 and
    # 18 continues vertically below the left elbow on the viewer's right.
    m.base(-0.75)
    drape(
        m,
        [0, -1, -1, -2, 0, 1, 0, 1, 1, 2],
        [4, 12, 26, 45, 71, 92, 110, 128, 140, 143],
        [0, 0, 1, 1, 0.5, -1, -1, 0, 1, 1],
        9,
        [19, 21, 23, 22, 20, 19, 20, 22, 13, 7],
        [13, 15, 16, 16, 16, 15, 15, 15, 12, 9],
        1.66,
        0.005,
        0.56,
    )
    m.orb(-11, 6, 10, 4.7, 3.8, 8)
    m.orb(8, 6, 12, 5.1, 4, 7.6)
    m.head(2.4, 154, 6.4, -0.27, 0, 3.1, 1.034)
    m.bar((-16, 129, 5, 9.6), (-23, 112, 15, 10), (-22, 105, 18, 9), (-12, 117, 24, 5.7))
    m.bar((15, 131, 6, 10), (19, 112, 15, 8.6), (14, 106, 19, 7.9), (-2, 116, 24, 5.1))
    m.hand(-9.1, 117, 24, (-1.7, 13, 0.8))
    m.hand(-4.9, 117, 24, (-3.3, 13, 0.6))
    m.pleat((-17, 133, 6, 3), (-24, 117, 16, 3.4), (-26, 110, 17, 2.1))
    m.pleat((16, 135, 8, 3.9), (23, 114, 10, 2.6), (24, 91, 9, 4), (23, 61, 14, 3.5), (26, 23, 10, 2.4))
    m.pleat((12, 100, 18, 2.5), (18, 77, 17, 3), (15, 45, 18, 4.1), (21, 16, 11, 3.6))
    m.pleat((-4, 96, 16, 2.4), (-3, 74, 18, 3.1), (-7, 36, 18, 3.4), (-8, 14, 15, 2.1))
    m.pleat((-14, 105, 12, 3), (-17, 72, 13, 3.7), (-18, 29, 11, 2.8))


def leftFourth(m):
    # The 2018 long view separates an extended rectangular object,
    # a bent knee and the exposed lower legs from the mantle behind.
    m.base(0.15)
    drape(
        m,
        [-10, -9, -5, 0, 1, 0, 0, -1, -4, -4],
        [11, 26, 38, 54, 74, 93, 108, 128, 140, 145],
        [-4, -4, -4, 1, 4, 1, 0, 1, 1, 1],
        9,
        [8, 10, 17, 22, 22, 21, 18, 21, 16, 6],
        [10, 11, 13, 15, 15, 15, 15, 14, 13, 9],
        1.14,
        0.012,
        1.6,
    )
    m.bar((-11, 61, 5, 10), (-9, 32, 10, 7), (-7, 11, 9, 5.5))
    m.bar((11, 69, 7, 11), (15, 45, 10, 8), (11, 12, 8, 6))
    m.orb(-8, 6, 12, 5, 4, 10)
    m.orb(15, 7, 11, 6, 4.4, 10)
    m.head(-5.2, 156, 5, -0.07, 24, 2.3, 0.98)
    m.bar((-19, 134, 6, 10), (-23, 116, 12, 8.5), (-18, 107, 21, 7.5), (-6, 108, 26, 4.8))
    m.hand(-6, 108, 26, (9, 1, 1))

    def tablet(A, H, D):
        a = A + 10
        h = H - 111
        d = D - 29
        u = 0.976 * a - 0.208 * h
        v = 0.208 * a + 0.976 * h
        return np.maximum.reduce(
            np.broadcast_arrays(np.abs(u) - 12.0, np.abs(v) - 6.0, np.abs(d - 0.18 * v) - 4.9)
        )

    m.join(([-28, 98, 16], [8, 124, 41]), tablet, 0.98)
    m.bar((12, 132, 3, 9), (19, 113, 7, 9), (18, 95, 8, 6), (23, 82, 8, 5))
    m.hand(23, 82, 8, (4, -10, 1))
    m.pleat((14, 127, 7, 3.5), (18, 107, 12, 3), (17, 87, 13, 3.1), (22, 58, 11, 3.1), (21, 44, 7, 2.8))
    m.pleat((-16, 101, 12, 2.6), (-14, 70, 17, 3), (-9, 47, 14, 3.7))
    m.pleat((-18, 121, 4, 3), (-24, 93, 3, 4), (-23, 42, 0, 4), (-11, 14, -3, 3))


def rightFirst(m):
    # The tablet has a raised outer corner. Its lower edge rests on the
    # low hand and the raised sleeve wraps over the top.
    m.base(-2.0)
    drape(
        m,
        [-2, -3, -3, -2, 1, 2, 1, -1, -5, -6],
        [4, 11, 23, 44, 67, 92, 109, 125, 137, 141],
        [-3, -2, -1, -1, 1, 1, 1, 0, 0, 3],
        11,
        [15, 20, 21, 22, 21, 19, 21, 23, 13, 7],
        [13, 15, 16, 15, 15, 14, 15, 14, 11, 9],
        1.5,
        0.014,
        0.88,
    )
    m.orb(-13, 7, 12, 5.1, 4.3, 9.2)
    m.orb(6, 7, 11, 5.1, 4, 7.4)
    m.head(-7, 151, 8, -0.39, 0, 2, 1.0)
    m.bar((15, 129, 6, 8), (20, 117, 9, 8.3), (19, 108, 15, 7), (-1, 124, 24, 5.8))
    m.hand(-2, 124, 24, (-10.2, 2, 1))
    m.bar((-20, 123, 2, 9), (-24, 97, 10, 7.2), (-19, 89, 18, 5.2))
    m.hand(-19, 89, 18, (7, -2, 3.5))

    # Slant is visible in 2016 and in the 25 mm 2013 exposure.
    def tablet(A, H, D):
        a = A + 5
        h = H - 106
        d = D - 18.0
        u = 0.96 * a - 0.277 * h
        v = 0.277 * a + 0.96 * h
        return np.maximum.reduce(
            np.broadcast_arrays(np.abs(u) - 17.0, np.abs(v) - 16.0, np.abs(d - 0.13 * v) - 4.1)
        )

    m.join(([-31, 79, 6], [22, 132, 29]), tablet, 0.9)
    m.pleat(
        (-20, 117, 13, 2), (-23, 94, 13, 2.4), (-20, 69, 11, 2.6), (-15, 51, 14, 2.1), (-8, 30, 16, 1.9)
    )
    m.pleat((13, 117, 18, 3.6), (21, 109, 12, 4.3), (23, 90, 9, 3.1), (19, 56, 14, 3.4), (12, 22, 13, 3.4))
    m.pleat((-9, 90, 14, 2.3), (-13, 61, 17, 3.8), (-2, 37, 17, 2.6), (4, 18, 14, 3))
    m.pleat((4, 89, 16, 2.4), (8, 66, 19, 2.8), (11, 47, 14, 2.8), (15, 31, 13, 3.2))


def rightSecond(m):
    m.base(-0.6)
    drape(
        m,
        [-1, 0, 1, 1, 0, -2, -3, -4, -6],
        [5, 13, 29, 49, 76, 99, 118, 132, 137],
        [1, 2, 3, 2, 2, 0, 2, 3, 3],
        12,
        [18, 19, 22, 23, 22, 19, 20, 19, 8],
        [13, 14, 16, 16, 14, 14, 13, 11, 7],
        1.49,
        0.029,
        1.45,
    )
    m.orb(-10, 8, 12, 5.2, 3.6, 9)
    m.orb(8, 8, 11, 5, 3.8, 9.1)
    m.head(-6.4, 148.6, 9, -0.29, 0, 1.2, 1.04)
    m.orb(-8.8, 159, 6, 10.2, 8.3, 10.2)
    m.bar((-17, 121, 6, 9.4), (-24, 106, 9, 9), (-23, 91, 15, 8.2), (-13, 98, 17, 6.1))
    m.hand(-13, 98, 17, (10, 7, 2))
    m.bar((12, 121, 2, 8.5), (20, 109, 7, 8.2), (19, 100, 16, 6.7), (11, 109, 22, 4.8))
    m.hand(10, 108, 22, (-9.4, 2, 1))
    m.pleat((-17, 129, 6, 3), (-11, 121, 12, 4.5), (6, 117, 17, 4.3), (21, 113, 14, 3.7))
    m.pleat(
        (-19, 116, 13, 3), (-17, 103, 16, 3.6), (-23, 76, 9, 3.4), (-16, 52, 14, 3.2), (-9, 19, 15, 3.2)
    )
    m.pleat((-7, 87, 14, 2.1), (1, 72, 18, 3.0), (4, 54, 19, 2.9), (1, 21, 15, 3.1))
    m.pleat((15, 103, 18, 3.1), (12, 87, 18, 3.2), (18, 69, 13, 3), (18, 48, 14, 4.2), (10, 15, 13, 3.6))
    m.pleat((21, 102, 9, 3.1), (24, 77, 8, 3.1), (19, 57, 9, 3.7), (23, 32, 5, 3.5))


def rightThird(m):
    # Tallest head in the lower four tiers. Exposure 32 shows the
    # shoulder and a long sweep of cloth returning under the wrist.
    m.base(1.6)
    drape(
        m,
        [1, 3, 2, 0, -1, -2, 0, 2, 2],
        [4, 12, 28, 47, 70, 99, 115, 135, 143],
        [0, 0, 0, -1, -2, -2, 0, 4, 5],
        10,
        [18, 20, 21, 21, 21, 19, 21, 22, 11],
        [13, 15, 16, 15, 16, 15, 15, 14, 12],
        1.32,
        -0.018,
        1.6,
    )
    m.orb(-6, 7, 11, 6, 4, 8)
    m.orb(12, 6, 11, 4.8, 4.1, 9)
    m.head(0.8, 154, 10, -0.23, 0, 4.9, 1.04)
    m.garment(
        [[160, 0, 9, 10, 9], [166, 2, 10, 10, 11], [173, 3, 9, 9, 10], [176, 4, 5, 9, 6]], 0.43, (7, 0, 0)
    )
    m.bar((-17, 128, 2, 9.1), (-21, 103, 11, 8.2), (-18, 81, 14, 6.3), (-17, 71, 15, 5.1))
    m.hand(-17, 70, 14, (2, -11, 0.7))
    m.bar((16, 126, 8, 10), (20, 119, 14, 9.3), (16, 109, 20, 7.2), (7, 108, 23, 6.5))
    m.hand(7, 108, 23, (-10, -3, 1))
    m.pleat(
        (17, 131, 12, 3.6),
        (22, 114, 14, 3),
        (17, 107, 21, 3),
        (3, 100, 20, 4.1),
        (-11, 82, 17, 3.2),
        (-20, 52, 14, 3.8),
    )
    m.pleat((13, 95, 16, 2), (10, 79, 18, 4.2), (6, 54, 17, 4.4), (-4, 25, 15, 3.7))
    m.pleat((18, 91, 11, 2.5), (20, 65, 12, 3), (17, 49, 13, 4.4), (18, 20, 8, 2.8))
    m.pleat((-8, 83, 16, 3), (-14, 60, 17, 4.0), (-14, 26, 14, 3.1))


def rightFourth(m):
    # In both exposures the top returns toward the glass, the forearm
    # is held high, and the viewer's right edge is brighter than the left.
    m.base(2.0)
    drape(
        m,
        [3, 3, 2, 0, -2, -2, -3, -3, -5],
        [5, 16, 31, 49, 68, 86, 102, 118, 124],
        [-1, 0, -1, 0, 1, 2, 3, 3, 1],
        11,
        [16, 19, 20, 21, 22, 20, 21, 19, 10],
        [13, 14, 15, 15, 13, 14, 13, 12, 8],
        1.5,
        0.025,
        1.83,
    )
    m.orb(14, 6, 10, 5, 4.1, 7)
    m.orb(-7, 7, 10, 5.6, 4.3, 9)
    m.head(-4.5, 132, 8.5, -0.18, 0, 1.3, 0.96)
    m.bar((-16, 109, 8, 8.1), (-21, 91, 14, 7.6), (-16, 83, 16, 6), (-5, 91, 21, 4.2))
    m.hand(-5, 91, 21, (3, 12, 3))
    m.bar((15, 111, 3, 8.5), (20, 96, 7, 9.3), (13, 82, 11, 8), (4, 87, 17, 5.2))
    m.hand(4, 87, 17, (-7, 3, 3))
    m.pleat((-14, 119, 12, 3.2), (-7, 116, 15, 3.6), (4, 115, 17, 4.2), (17, 108, 11, 3.3))
    m.pleat((-13, 78, 12, 3.6), (-14, 62, 13, 3.2), (-19, 42, 12, 4.0), (-16, 18, 10, 2.8))
    m.pleat((1, 78, 18, 2.3), (13, 64, 17, 3.9), (18, 49, 13, 3.7), (10, 24, 13, 3.5))
    m.pleat((19, 97, 9, 3.2), (20, 81, 9, 3.4), (22, 63, 8, 3.7), (23, 31, 7, 3.8))


def leftFifth(m):
    # The unlit higher niche in Ryazanov 06 reads mainly in outline.
    m.base(-2)
    drape(
        m,
        [-2, -3, -2, 0, 0, 3, 4, 5],
        [4, 14, 46, 81, 105, 128, 142, 148],
        [0, 0, -1, -1, 0, 1, 1, 1],
        9,
        [17, 19, 20, 21, 19, 20, 16, 9],
        [13, 14, 15, 15, 13, 14, 12, 8],
        1.2,
        0.018,
        1.3,
    )
    m.orb(5, 151, 2, 10, 13, 10)
    m.orb(6, 159, 1, 10, 10, 10)
    m.bar((18, 132, 3, 9), (24, 111, 6, 8), (24, 87, 7, 6.5), (20, 75, 9, 5))
    m.bar((-13, 131, 2, 8.4), (-20, 110, 4, 8), (-16, 96, 12, 6.7), (-10, 91, 15, 4.1))
    m.pleat(
        (11, 123, 11, 3.2), (4, 109, 15, 3.1), (-10, 88, 14, 3.6), (-15, 52, 14, 3.1), (-16, 19, 9, 2.9)
    )


def rightFifth(m):
    m.base(1)
    drape(
        m,
        [1, 1, 2, 0, -1, -1, -2, -4],
        [4, 21, 48, 74, 95, 113, 129, 136],
        [0, 0, 1, 0, 0, 1, 2, 3],
        10,
        [15, 18, 20, 22, 20, 19, 17, 7],
        [12, 15, 16, 15, 15, 13, 12, 8],
        1.17,
        -0.026,
        0.84,
    )
    m.orb(-4, 142, 3, 10, 14, 10)
    m.orb(-6, 150, 1, 9, 10, 10)
    m.bar((-17, 117, 4, 8), (-21, 101, 7, 8.9), (-20, 87, 11, 7), (-16, 70, 13, 5))
    m.bar((12, 117, 4, 8), (17, 105, 8, 7.5), (14, 94, 12, 6), (4, 93, 16, 5.2))
    m.pleat((12, 108, 11, 3.8), (15, 85, 14, 3.3), (8, 61, 17, 3), (6, 28, 14, 2.9), (11, 14, 13, 2.9))


carvers = {
    -1: [leftFirst, leftSecond, leftThird, leftFourth, leftFifth],
    1: [rightFirst, rightSecond, rightThird, rightFourth, rightFifth],
}


def local(s, j, V):
    return frame(s, V + [0.0, height[s][j], 0.0])


def posture(v, s, j):
    # Depth offsets from the separate shoulder and hand intersections.
    # Apply a smooth change along H so the feet stay on their own console.
    y = v[:, 1]
    flex = np.clip((y - 0.055) / 1.52, 0.0, 1.0)
    q = v.copy()
    front, left, stretch = {
        -1: [
            (-0.018, 0.008, 0.99),
            (-0.007, 0.012, 1.0),
            (0.008, -0.003, 1.0),
            (0.012, -0.008, 1.0),
            (0.07, 0.006, 1.0),
        ],
        1: [
            (0.018, -0.014, 0.981),
            (0.065, 0.006, 1.0),
            (0.151, 0.038, 1.0),
            (0.078, -0.019, 0.99),
            (0.055, -0.006, 1.0),
        ],
    }[s][j]
    q[:, 0] += left * flex
    q[:, 1] *= stretch
    q[:, 2] += front * (flex + np.sin(np.pi * flex) * 0.125)
    if j < 4:
        # Lean the head about the neck. The downward angle of the chin
        # is particularly clear in the side view and in the second tier.
        _, h, z = {
            -1: [(-5, 163, 2), (4, 155, 6), (2, 154, 6), (-5, 156, 5)],
            1: [(-7, 151, 8), (-6, 148, 9), (1, 154, 10), (-4, 132, 8)],
        }[s][j]
        pitch = np.deg2rad({-1: [18, 21, 15, 21], 1: [18, 14, 19, 15]}[s][j])
        roll = np.deg2rad({-1: [-4, -20, 1, 4], 1: [-12, 4, 7, 2]}[s][j])
        t = np.clip((y - 0.01 * h + 0.187) / 0.156, 0.0, 1.0)
        a = t * t * (3 - 2 * t)
        u, z0 = v[:, 0], v[:, 2] - 0.01 * z
        v0 = y - 0.01 * h
        q[:, 1] += a * (np.cos(pitch) * v0 - np.sin(pitch) * z0 - v0 + u * np.sin(roll))
        q[:, 2] += a * (np.cos(pitch) * z0 + np.sin(pitch) * v0 - z0 + 0.013)
        q[:, 0] -= a * v0 * np.sin(roll)
    return q


def make(s, j):
    import trimesh
    from scipy.ndimage import binary_fill_holes, gaussian_filter

    m = Chisel(0.59 if j < 2 else 0.68 if j < 4 else 0.89)
    carvers[s][j](m)
    for path in m.cuts:
        # An incision touches the outside of a fold only. A buried
        # negative bead would leave an artificial slot in the robe.
        a = path.copy()
        a[:, 2] += 3.12
        a[:, 3] = np.sin(np.linspace(0.034, np.pi - 0.034, len(a))) * 1.39
        m.bar(*a, m=0.52, minus=True)
    enclosed = binary_fill_holes(m.F < 0)
    m.F[enclosed] = -np.abs(m.F[enclosed])
    for extra, sigma in [(0, 0.45), (160, 0.71), (340, 0.9), (528, 1.1)]:
        m.F = gaussian_filter(m.F, sigma)
        v, t = m.mesh(targets[j] + extra)
        # Remove microscopic internal patches before allocating UVs.
        obj = trimesh.Trimesh(v, t, process=False)
        shell = max(obj.split(only_watertight=False), key=lambda a: len(a.faces))
        if shell.is_watertight and shell.is_winding_consistent and shell.volume > 0:
            points = np.asarray(shell.vertices)
            return m, points, local(s, j, posture(points, s, j)), np.asarray(shell.faces, dtype=np.int32)
    raise ValueError(f"Non-manifold sculpture {s} / {j}")
