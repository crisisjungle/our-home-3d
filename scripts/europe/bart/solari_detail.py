"""Incisions redrawn from the frontal and rear reference views.

Paths are in pixels in the two drafting frames, displacements in mm.
They are projected into the sculptor's coordinate system and baked into
the solid. Only outward-facing and visible points are affected.
"""

from functools import lru_cache

import cv2 as cv
import numpy as np
from pairs import axes, project
from pix import normals, raster
from scipy.interpolate import CubicSpline

frontal = np.array(
    [
        0.49368375,
        1.14652796,
        5.77725477,
        3.22978398,
        -0.03677249,
        -0.00518742,
        1481.92625663,
        101.5,
        256.0,
    ]
)
back = np.array(
    [
        -4.32077666,
        1.04165515,
        -3.48126565,
        0.88116042,
        -0.0091634,
        -0.00250443,
        1389.05080836,
        194.5,
        290.0,
    ]
)


class Incisions:
    def __init__(self, w, h):
        self.scale = 3
        self.field = np.zeros((h * self.scale, w * self.scale), "f")

    def add(self, xys, radius, depth):
        pts = np.array(xys).reshape(-1, 2)
        dist = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
        n = max(5, int(dist[-1] * self.scale))
        points = CubicSpline(dist, pts, bc_type="natural")(np.linspace(0, dist[-1], n)) * self.scale
        s = radius * self.scale
        a, b = np.floor(points.min(0) - s * 3).astype(int)
        c, d = np.ceil(points.max(0) + s * 3).astype(int)
        a, b = max(a, 0), max(b, 0)
        local = self.field[b:d, a:c]
        if not local.size:
            return
        f = np.ones_like(local, "uint8")
        x, y = np.rint(points - [a, b]).astype(int).T
        valid = (x >= 0) & (y >= 0) & (x < f.shape[1]) & (y < f.shape[0])
        f[y[valid], x[valid]] = 0
        u = np.sqrt(cv.distanceTransform(f, cv.DIST_L2, 3) ** 2 + 0.15) / s
        band = (0.29 * np.exp(-0.5 * (u * 0.46) ** 2) - 1.25 * np.exp(-0.5 * u**2)) * depth
        # Keep the endpoints soft even where several engraved lines meet.
        e = f.copy()
        e.fill(1)
        for j in [0, -1]:
            if valid[j]:
                e[y[j], x[j]] = 0
        f = np.clip(cv.distanceTransform(e, cv.DIST_L2, 3) / (s * 2.1), 0, 1)
        local += f * band

    def rows(self, r, d, rows):
        for p in rows:
            self.add(p, r, d)


def vesture(m):
    # The pleats radiate from a single twist, then split where the vertical
    # ends fall down in front of the post. No repeating sine-wave skirt.
    m.rows(
        3.1,
        13,
        [
            [155, 504, 130, 521, 102, 529, 80, 540],
            [163, 515, 131, 536, 99, 550, 73, 555],
            [169, 524, 142, 549, 102, 569, 65, 580],
            [181, 532, 157, 565, 113, 594, 67, 612, 52, 622],
            [185, 541, 160, 581, 126, 614, 75, 637],
            [144, 619, 169, 596, 203, 571],
            [222, 573, 251, 603, 304, 619, 319, 641],
            [248, 563, 281, 589, 315, 604],
            [271, 548, 299, 564, 320, 589],
            [278, 524, 311, 537, 321, 548],
            [259, 512, 285, 513, 307, 509, 316, 504],
            [183, 504, 189, 535, 211, 566, 235, 590],
        ],
    )
    m.rows(
        1.75,
        9.8,
        [
            [54, 616, 99, 598, 138, 578, 166, 546],
            [83, 570, 120, 556, 158, 530],
            [97, 540, 140, 531, 156, 519],
            [99, 519, 133, 505, 152, 500],
            [155, 494, 172, 511, 196, 528],
            [169, 493, 200, 512, 221, 550],
            [259, 574, 288, 590, 307, 604],
            [285, 545, 311, 559, 321, 574],
            [261, 499, 282, 493, 308, 500],
            [202, 488, 211, 524, 223, 543],
            [216, 487, 220, 520, 230, 553, 249, 567],
            [224, 486, 236, 505, 242, 531, 260, 552],
            [239, 475, 253, 494, 264, 526, 268, 550],
            [255, 476, 271, 491, 281, 530],
            [250, 488, 268, 514, 274, 549, 255, 570, 242, 571],
            [249, 568, 237, 537, 231, 512],
            [158, 597, 157, 618, 155, 645, 160, 665],
            [175, 579, 170, 608, 173, 644],
            [186, 572, 184, 600, 187, 632, 184, 659],
            [202, 565, 201, 585, 207, 621, 211, 673],
            [213, 573, 217, 597, 218, 623, 228, 657],
            [140, 631, 154, 636, 168, 635, 180, 646],
            [182, 619, 192, 617, 203, 624, 214, 620],
            [152, 654, 165, 652, 179, 662],
            [204, 647, 217, 644, 226, 654],
        ],
    )
    m.rows(
        1.1,
        6.2,
        [
            [93, 618, 136, 591, 159, 564],
            [140, 557, 159, 540, 171, 516],
            [173, 498, 191, 508, 200, 529],
            [218, 497, 228, 514, 234, 549],
            [239, 487, 248, 512, 265, 540],
            [251, 555, 259, 558, 265, 554],
            [173, 635, 175, 668, 170, 670],
            [192, 612, 197, 628, 199, 649, 197, 668],
            [269, 538, 296, 548, 316, 561],
            [291, 579, 301, 585, 318, 600],
        ],
    )


def torso(m):
    m.rows(
        4.3,
        5.2,
        [
            [38, 333, 51, 361, 82, 378, 100, 400],
            [76, 331, 96, 357, 128, 361, 149, 344, 152, 324],
            [137, 269, 144, 308, 153, 333, 163, 348, 194, 349, 230, 340],
            [223, 266, 240, 282, 254, 314, 270, 325],
            [234, 199, 247, 224, 264, 255, 298, 268],
            [298, 270, 293, 277, 291, 287, 300, 304],
            [323, 314, 335, 343, 330, 353],
            [253, 422, 242, 444, 209, 457],
            [139, 448, 130, 455, 126, 463],
            [166, 370, 169, 393, 177, 421],
            [114, 411, 147, 420, 173, 415, 209, 418, 244, 412],
            [203, 197, 185, 226, 164, 238, 149, 261],
            [92, 208, 107, 237, 126, 247],
            [64, 677, 71, 704, 64, 735, 56, 759],
            [90, 681, 84, 716, 96, 740, 109, 781],
            [240, 683, 257, 717, 269, 742, 289, 749, 303, 761],
            [282, 741, 310, 748, 323, 778],
            [271, 763, 293, 803, 309, 843],
            [43, 746, 56, 754, 75, 757, 89, 748],
            [52, 760, 74, 813, 90, 851, 100, 894],
            [96, 930, 80, 942, 63, 947],
            [318, 853, 324, 880, 339, 904, 355, 926],
        ],
    )
    m.rows(
        1.8,
        3.7,
        [
            [88, 429, 99, 435, 109, 450],
            [178, 435, 175, 438, 181, 442, 184, 436],
            [174, 440, 179, 443, 181, 449],
            [109, 341, 115, 346, 121, 344],
            [218, 307, 223, 313, 230, 311],
            [154, 487, 165, 479, 179, 481],
            [99, 909, 108, 922, 124, 923, 134, 916],
            [25, 959, 39, 958, 57, 959],
            [29, 955, 40, 950, 49, 947],
            [23, 966, 38, 965, 53, 968],
            [351, 929, 364, 940, 372, 950],
            [359, 923, 371, 933, 379, 947],
            [367, 917, 381, 929, 386, 939],
            [371, 905, 386, 920, 392, 930],
            [324, 882, 347, 903, 367, 917],
        ],
    )


def curls(m):
    # Centre part, brow ridge, angled eyelids and nose.
    m.rows(
        1.7,
        4.4,
        [
            [83, 98, 97, 86, 118, 84, 133, 78, 133, 61],
            [72, 107, 86, 101, 105, 89, 130, 86, 136, 73, 126, 56],
            [138, 65, 148, 78, 172, 85, 186, 105],
            [138, 82, 153, 91, 171, 97, 187, 117],
            [135, 83, 144, 91, 143, 98, 134, 103, 123, 100, 115, 105],
            [90, 93, 82, 109, 67, 118, 59, 138],
            [87, 109, 73, 127, 80, 145],
            [174, 102, 186, 118, 193, 143, 207, 157],
            [95, 114, 112, 108, 124, 115, 133, 113],
            [139, 114, 155, 110, 169, 117],
            [103, 129, 114, 124, 123, 125, 129, 130],
            [144, 129, 153, 125, 163, 128, 168, 134],
            [103, 130, 111, 134, 121, 134, 128, 131],
            [145, 132, 154, 136, 163, 137, 168, 134],
            [128, 125, 124, 143, 122, 148, 127, 154],
            [141, 125, 143, 140, 147, 151, 141, 156],
            [129, 155, 123, 159, 108, 164, 103, 172],
            [142, 156, 157, 165, 164, 176],
            [112, 172, 126, 168, 140, 169, 154, 172],
            [117, 174, 132, 177, 148, 175],
            [114, 182, 129, 185, 147, 180],
        ],
    )
    m.rows(
        0.95,
        3.8,
        [
            [115, 126, 114, 131, 119, 133, 120, 127, 116, 126],
            [156, 129, 153, 133, 157, 136, 160, 131, 156, 129],
            [126, 153, 130, 151, 132, 154],
            [141, 153, 144, 153, 146, 156],
            [113, 172, 127, 171, 138, 171, 155, 173],
        ],
    )
    for i in range(5):
        m.add([80 - i * 3, 93 - i, 96, 79 - i * 2, 116, 73 - i * 2, 130, 65 - i], 0.8, 2.5)
        m.add(
            [137, 62 + i * 2, 153, 69 + i * 3, 173 + i * 2, 78 + i * 4, 187 + i * 1.5, 92 + i * 5],
            0.9,
            2.7,
        )
    for s in [-1, 1]:
        for i in range(5):
            x = 134 + s * (6 + i * 5)
            y = 157 + 1.8 * i
            m.add([x, y, x + s * 4, y + 3, x + s * 3, y + 7], 1, 3)
        for j in range(3):
            for i in range(4):
                x = 131 + s * (25 + 9 * j + (i % 2) * 3)
                y = 179 + 8 * i - 10 * j
                m.add([x, y, x + s * 3, y + 6, x + s * 9, y + 3, x + s * 10, y - 3], 1.2, 3.7)
        for j in range(4):
            x = 134 + s * 3
            y = 183 + 7 * j
            m.add(
                [x, y - 3, x + s * 4, y + 1, x + s * 13, y, x + s * 18, y + 6, x + s * 15, y + 8],
                1.6,
                4.2,
            )
    m.rows(
        2.7,
        6.3,
        [
            [79, 146, 73, 171, 54, 184, 50, 194],
            [79, 159, 66, 176, 61, 188, 58, 211, 46, 223],
            [74, 184, 78, 207, 65, 230, 73, 257, 66, 284, 60, 300],
            [69, 240, 85, 255, 81, 276, 67, 290, 61, 307],
            [182, 148, 196, 170, 211, 179],
            [184, 175, 203, 191, 209, 210, 202, 236, 215, 246, 222, 261],
            [168, 176, 194, 190, 198, 208, 190, 227, 197, 243, 213, 254, 216, 266, 208, 273],
            [183, 182, 206, 199, 201, 229, 220, 251],
        ],
    )


def rear(m):
    for i in range(7):
        x = 391 + i * 24
        h = 377 - (i - 3) ** 2 * 4
        m.add(
            [
                x + 62,
                214 + i * 3,
                x + 45,
                266,
                x + 11,
                292,
                x + 15,
                316,
                x - 4,
                327,
                x + 2,
                346,
                x - 11,
                h - 14,
                x,
                h,
            ],
            3.2,
            9.6,
        )
        m.add(
            [x + 54, 239, x + 49, 266, x + 21, 296, x + 19, 318, x + 1, 333, x + 7, 347, x + 1, h], 1.8, 6
        )
    m.rows(
        4,
        11,
        [
            [342, 581, 396, 598, 448, 613, 486, 617],
            [378, 633, 420, 649, 466, 635, 491, 622],
            [390, 612, 445, 614, 477, 629],
            [397, 651, 446, 688, 505, 698, 518, 688],
            [362, 638, 405, 703, 469, 730, 522, 716, 538, 700],
            [348, 656, 388, 717, 432, 748, 500, 752, 539, 729],
            [392, 395, 384, 454, 372, 487],
            [433, 407, 449, 423, 477, 416],
            [399, 538, 410, 554, 425, 567],
            [481, 451, 464, 510, 429, 550],
        ],
    )


@lru_cache
def draft(name):
    if name == "front":
        m = Incisions(405, 1024)
        vesture(m)
        torso(m)
        curls(m)
    else:
        m = Incisions(777, 1159)
        rear(m)
    return cv.GaussianBlur(m.field, (5, 5), 0.8)


def engrave(v, f):
    n = normals(v, f)
    offset = np.zeros(len(v), "f")
    for name, cam in [("front", frontal), ("back", back)]:
        tex = draft(name)
        h, w = tex.shape
        p = project(v, cam) * 6
        z = (v - cam[:3]) @ axes(cam[3:6])[0]
        dep, _, _ = raster(np.c_[p, z], f, w, h)
        x, y = np.rint(p).astype(int).T
        x = np.clip(x, 0, w - 1)
        y = np.clip(y, 0, h - 1)
        a = np.clip((dep[y, x] + 0.016 - z) / 0.008, 0, 1)
        a *= np.clip((-n @ axes(cam[3:6])[0] - 0.07) * 1.2, 0, 1)
        if name == "front":
            a *= 1.0 - 0.83 * np.clip((v[:, 1] - 1.535) / 0.028, 0, 1) * np.clip(
                (1.702 - v[:, 1]) / 0.028, 0, 1
            )
        if name == "back":
            a *= np.clip((0.273 - v[:, 2]) * 11, 0, 1)
        offset += a * tex[y, x]
    offset = np.clip(offset, -12, 6) * 0.001
    return v + offset[:, None] * n


def tooling(v):
    # The upper and lower lids, lip undercut and spirals in the split beard
    # are finer than the global lattice. Work in the tilted face frame so
    # they remain in place from above and below as the visitor moves.
    x, y, z = (v * 1000).T
    c, s = np.cos(0.303), np.sin(0.303)
    u = c * (x + 135) - s * (z - 307)
    d = s * (x + 135) + c * (z - 307)
    sel = (np.abs(u) < 93) & (d > 50) & (y > 1488) & (y < 1763)
    u, y, d = u[sel], y[sel], d[sel]
    a = np.abs(u)

    def bump(x, r):
        return np.exp(-np.square(x / r))

    def fade(x):
        return np.clip(x, 0, 1)

    val = np.zeros_like(u)
    # Profile of the socket is not spherical. Upper eyelid is a pair of
    # arcs, with the outer corner of the eyebrow rising above it.
    e = a - 39
    h = y - 1640 + u * 0.019
    q = np.maximum(0.0, 1.0 - np.square(e / 22))
    reach = fade((25 - np.abs(e)) / 7)
    top = h - 9 * q
    bottom = h + 9 * q + 0.6
    val += reach * (
        4.7 * bump(top, 3.5)
        - 4.4 * bump(top - 5.4, 2.8)
        + 3.7 * bump(bottom, 3.2)
        - 2.8 * bump(bottom + 4, 2.8)
    )
    rr = np.sqrt((u - np.sign(u) * 39 - 1.9) ** 2 + (h - 0.6) ** 2)
    val += -6.8 * bump(rr, 3.5) - 2.5 * bump(rr - 7.1, 1.6) + 1.8 * bump(rr - 5, 2.2)
    val += 1.1 * bump(e, 20) * bump(h, 8)
    val += -5.1 * bump(h + 11 + e * 0.12, 4) * bump(e + 5, 22)
    val += -2.8 * bump(a - 19, 5) * bump(h, 12)
    val += -3.8 * bump(h - 27 + 2 * np.sin(0.21 * e), 2.4) * bump(e, 22)
    val += -3.2 * bump(np.abs(u) - 7, 3.3) * bump(y - 1677, 12)
    # Open mouth, centre of the lip and two nostrils. The centre lies
    # below the moustache and above the first pair of carved curls.
    val += -8.3 * bump(y - 1567 + 0.004 * u**2, 3.2) * fade((32 - a) / 8)
    val += 4.2 * bump(y - 1561 + 0.003 * u**2, 3.7) * fade((26 - a) / 7)
    val += -6.2 * bump(y - 1553, 2.8) * fade((28 - a) / 9)
    val += -7.3 * bump(y - 1599 + 0.17 * (a - 10), 3.4) * bump(a - 12, 5.8)
    val += -3.2 * bump(a - 17, 4) * bump(y - 1614, 9)
    val += 3.2 * bump(u, 7) * bump(y - 1603, 7)
    moustache = bump(y - 1586 + 0.007 * a**2, 10) * fade((54 - a) / 10)
    val += moustache * (2.9 * np.sin(0.72 * a + 0.21 * y) + 1.6 * np.cos(0.39 * a - 0.26 * y))
    # Hooked, asymmetric fluting. Extend the grooves over the cheek and
    # down to the two separate locks below the jaw.
    for i in range(5):
        A = a - (23 - 2 * i)
        H = y - 1498 - 11 * i + 0.18 * A
        val += (
            -5.8 * bump(H - 3.4 * np.sin(0.18 * A + 0.1 * i), 2.4)
            + 3.2 * bump(H + 3 - 3.4 * np.sin(0.18 * A + 0.1 * i), 3.1)
        ) * bump(A, 22)
    for j in range(3):
        for i in range(4):
            A = a - (37 + 12 * j + (i % 2) * 4)
            H = y - (1542 + 15 * i - 8 * (2 - j))
            radius = np.sqrt((A + 0.1 * H) ** 2 + (H - 0.3 * A) ** 2)
            val += -4.8 * bump(radius - 6.6, 2.8) * fade((6 - H) / 7) + 2.1 * bump(radius, 3.9)
    # The two distinct crown locks bend in opposite directions at the part.
    q = y - 1726 + 0.0081 * a * a
    k = fade((94 - a) / 20) * fade((31 - abs(q)) / 9) * fade((y - 1663) / 21)
    val += k * (3.7 * np.sin(0.52 * q - 0.04 * a) + 1.8 * np.sin(0.26 * q) + 0.9 * np.sin(0.89 * q))
    val += -5.2 * bump(u - 2, 3.1) * bump(y - 1741, 16)
    val *= fade((d - 61) / 21)
    return sel, np.clip(val, -12, 9)


def refine(v):
    sel, d = tooling(v)
    v[sel] += np.array([np.sin(0.303), 0, np.cos(0.303)]) * d[:, None] * 0.001
    return v


def face(k):
    # Replace the coarse spherical intersections at the front of the eye
    # sockets with smooth profiles before meshing. All depths are local.
    idx = tuple(
        slice(int((a - l) / k.pitch), int((b - l) / k.pitch))
        for a, b, l in zip([-220, 1538, 324], [-1, 1700, 482], k.lo)
    )
    x, y, z = [q.astype("f") * k.pitch + d for q, d in zip(np.ogrid[idx], k.lo)]
    c, s = np.cos(0.303), np.sin(0.303)
    u = c * (x + 135) - s * (z - 307)
    d = s * (x + 135) + c * (z - 307)
    a = abs(u)
    v = y + 0.021 * u

    def g(t, h):
        return np.exp(-np.square(t / h))

    def mask(t):
        q = np.clip(t, 0, 1)
        return q * q * (3 - 2 * q)

    e = a - 39
    h = v - 1640
    base = 106 - 0.0064 * a * a
    cheek = g(e - 7, 22) * g(h + 27, 21)
    glabella = g(u, 15) * g(h - 24, 17)
    brow = g(e, 29) * g(h - 23 - 0.084 * e, 9)
    socket = g(e, 24) * g(h - 4, 19)
    orbit = g(e, 21) * g(h + 1, 10)
    bridge = g(u, 10) * g(h + 14, 31)
    tip = g(u, 12) * g(h + 34, 9)
    wing = g(a - 12, 8) * g(h + 38, 9)
    philtrum = g(u, 12) * g(h + 47, 8)
    lips = g(u, 29) * g(h + 74, 14)
    cheekfold = g(a - 36 + 0.84 * (v - 1577), 6) * g(h + 54, 11)
    surface = base + cheek * 4.4 + glabella * 2.5 + brow * 12.0 - socket * 13.8 + orbit * 11.3
    surface += bridge * 18.0 + tip * 17.1 + wing * 15 + philtrum * 5 + lips * 11.0 - cheekfold * 7.0
    reach = mask((a - 72) * -0.087) * mask((d - 49) * 0.052)
    transition = mask((v - 1578 + 12 * g(u, 23)) / 17) * mask((1694 - v) / 13)
    weight = reach * transition
    k.field[idx] = k.field[idx] * (1 - weight) + (surface - d) * weight
