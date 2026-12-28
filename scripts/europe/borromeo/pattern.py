"""The carving projected in the restored V26 object's 40% frame.

Upper section x=302 centre, top around y=-57 and base y=454;
middle pinnacles have their own local frame, x=0 at each axis.
A light opening is a *void* in the stone. Data here feed both a
finite-thickness moulding and the fitted glass underneath.
"""

import json
import math

import numpy as np
from shapely import Point, Polygon, affinity, box, unary_union

from sources import FRONT

LAYOUT = json.loads((FRONT / "layout.json").read_text())
SCALE = 3.53 / 523
PITCH = LAYOUT["pitch"]
LIGHT = 3.53
STEP = LAYOUT["step"]
CLEAR = LIGHT - 3 * STEP
WIDTH = CLEAR / SCALE
APEX = 22.49
LIP = PITCH * 16
RISE = 2.409
TOP = 454 - (APEX - LIP) / SCALE
CENTER = (302, 155)
# Frame 2 is fitted to three measured saddle bars, not the pixels of
# frame 1. In frame 2 y=418 is the boundary between lights 8 and 9.
MIDS = 418
MIDP = 177.50


def soften(points, amount=0.179):
    p = np.array(points, float)
    a = p * (1 - amount) + np.roll(p, 1, axis=0) * amount
    b = p * (1 - amount) + np.roll(p, -1, axis=0) * amount
    return np.stack((a, b), axis=1).reshape(-1, 2)


def mirrored(points):
    return list(points) + [(-x, y) for x, y in reversed(points) if x != 0]


def path(points, ease=0):
    if ease:
        points = soften(points, ease)
    p = Polygon(points)
    if not p.is_valid:
        p = p.buffer(0)
    return p


def disc(x, y, r, n=7):
    return Point(x, y).buffer(r, quad_segs=n)


def rotate(local, j):
    return affinity.translate(affinity.rotate(local, 72 * j, (0, 0)), *CENTER)


def upperArch():
    h = LIGHT / 2
    r = (RISE**2 + h**2) / (2 * h)
    arc = []
    for i in range(-36, 37):
        x = h * math.sin(i * math.pi / 72)
        y = APEX - RISE + math.sqrt(max(0, r * r - (abs(x) + r - h) ** 2))
        arc.append((302 + x / SCALE, 454 - (y - LIP) / SCALE))
    return path([*arc, (302 + 261.5, 454), (302 - 261.5, 454)])


def topPatterns():
    # Top radial unit. The seven little star motifs are in the GLASS;
    # the major cusps, the cinquefoil hub, and the five interstices
    # are open through the stone. Do not add rosettes to each pinnacle.
    petal = path(
        mirrored(
            [
                (0, -147),
                (18, -133),
                (34, -112),
                (43, -88),
                (42, -76),
                (32, -61),
                (31, -51),
                (25, -39),
                (13, -39),
                (0, -46),
            ]
        ),
        0.151,
    )
    fan = path(
        mirrored([(0, -101), (12, -111), (26, -126), (39, -137), (39, -147), (23, -153), (0, -157)]), 0.193
    )
    core = path(
        [
            (r * math.sin(t), -r * math.cos(t))
            for t in np.arange(60) * math.pi / 30
            for r in [31 - 5.77 * math.cos(5 * t)]
        ]
    )
    slots = [affinity.translate(core, *CENTER)]
    for i in range(5):
        slots.extend([rotate(petal, i), rotate(fan, i + 0.5)])
        for d in [-1, 1]:
            flame = path(
                [
                    (d * x, y)
                    for x, y in [
                        (12, -155),
                        (24, -141),
                        (41, -119),
                        (48, -99),
                        (50, -83),
                        (54, -92),
                        (55, -105),
                        (53, -131),
                        (47, -149),
                        (39, -154),
                    ]
                ],
                0.168,
            )
            f = rotate(flame, i).difference(rotate(fan, i + 0.5 * d).buffer(5))
            slots.append(f.simplify(0.48))
    return slots


def middlePoint():
    return path(
        mirrored(
            [
                (0, 352),
                (19, 365),
                (32, 386),
                (30, 401),
                (15, 419),
                (31, 414),
                (45, 418),
                (54, 431),
                (55, 456),
                (0, 456),
            ]
        ),
        0.071,
    )


def outerPoint():
    return path(
        mirrored(
            [
                (0, 237),
                (25, 254),
                (33, 277),
                (30, 293),
                (21, 303),
                (35, 310),
                (48, 319),
                (54, 334),
                (54, 456),
                (0, 456),
            ]
        ),
        0.074,
    )


def crown():
    voids = topPatterns()
    voids.extend(
        [
            path([(302, TOP - 2), (278, TOP + 16), (302, TOP + 9), (326, TOP + 16)]),
            path([(302, 380), (290, 359), (314, 359)]),
        ]
    )
    C = 302
    for side in [1, -1]:

        def reflect(p, side=side):
            return path([(C + side * x, y) for x, y in p], 0.132)

        voids.extend(
            [
                reflect(
                    [(204, 124), (219, 148), (230, 175), (237, 200), (220, 189), (217, 184), (214, 165)]
                ),
                reflect([(102, 317), (122, 304), (148, 284), (138, 322), (127, 350), (114, 336)]),
                reflect(
                    [(164, 269), (158, 245), (190, 195), (202, 153), (213, 184), (210, 195), (182, 225)]
                ),
            ]
        )
        voids.extend(
            [
                affinity.translate(middlePoint(), C + side * 0.5 * STEP / SCALE),
                affinity.translate(outerPoint(), C + side * 1.5 * STEP / SCALE),
            ]
        )
    return upperArch().difference(unary_union(voids))


def lobes(x, y, a, b, r):
    # Four foils and a taper at the foot. The two centre fields in
    # Emporium p. 73 read HVMILITAS and CARITAS.
    return unary_union(
        [
            disc(x - a, y, r),
            disc(x + a, y, r),
            disc(x, y - b, r * 0.904),
            disc(x, y + b, r * 0.833),
            disc(x, y, r * 1.3),
            path([(x - 12, y + 19), (x, y + 35), (x + 12, y + 19)]),
        ]
    )


def pinnacle(outer):
    shift = 176.9 if outer else 0
    # Two lower pairs of cusps end under each of the four spires.
    # On the outer lights the twin cusps *interrupt* the Entry scene.
    top = path(
        mirrored(
            [
                (0, 243),
                (9, 248),
                (13, 260),
                (9, 269),
                (8, 272),
                (15, 287),
                (15, 307),
                (10, 321),
                (15, 344),
                (16, 364),
                (17, 373),
                (27, 379),
                (13, 386),
                (16, 419),
                (20, 450),
                (26, 486),
                (32, 521),
                (40, 549),
                (55, 590),
                (55, 696),
                (45, 692),
                (42, 676),
                (33, 667),
                (27, 667),
                (18, 672),
                (15, 684),
                (13, 696),
                (0, 701),
            ]
        ),
        0.066,
    )
    opening = path(
        mirrored([(0, 470), (8, 488), (13, 512), (19, 529), (20, 541), (14, 550), (7, 549), (0, 559)]), 0.2
    )
    # Deeply-set triangular openings above both trefoils.
    wings = []
    for s in [-1, 1]:
        wings.append(
            path(
                [(s * x, y) for x, y in [(8, 555), (15, 558), (25, 548), (39, 599), (29, 586), (14, 576)]],
                0.115,
            )
        )
    window = lobes(0, 628 if not outer else 619, 14.4, 17.7, 13.91)
    shape = top.difference(unary_union([opening, window, *wings]))
    return affinity.translate(shape, 0, shift)


def world(shape, idx=None):
    if idx is None:
        return affinity.affine_transform(shape, [SCALE, 0, 0, -SCALE, -302 * SCALE, LIP + 454 * SCALE])
    sx = CLEAR / 107
    sy = PITCH / MIDP
    return affinity.affine_transform(shape, [sx, 0, 0, -sy, (idx - 1.5) * STEP, 8 * PITCH + MIDS * sy])


def all_stone():
    mullions = STEP - CLEAR
    # No seam between the upper stone and the mouldings below it.
    ribs = [
        box(j * STEP - 0.5 * mullions, -0.111, j * STEP + 0.5 * mullions, LIP + 0.001) for j in [-1, 0, 1]
    ]
    return unary_union([world(crown()), *(world(pinnacle(j in [0, 3]), j) for j in range(4)), *ribs])
