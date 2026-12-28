"""Check corresponding marks in multiple views of each jamb.
Each row lists pixels relative to the four-strip registration sheet.
The names describe parts visible in a photograph, not iconography.
"""

from functools import lru_cache

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from common import (
    CHECK,
    camera,
    capture,
    frame,
    grid,
    gridPoints,
    plate,
    references,
    save,
    seat,
    space,
    stats,
)

# Left jamb, from the ambulatory looking at the glass. Each nonempty
# mark is a pick in one exposure of this sculpture, never its neighbour.
# The left-hand stone has a hanging wrist and a long close-set skirt.
# The oblique image clips the wrist. A single reliable view is retained
# for that point instead of imputing it to the other camera.
left = [
    [
        ("top", 104, 134, 321, 133),
        ("face", 104, 164, 325, 161),
        ("left-shoulder", 83, 197, 300, 196),
        ("right-shoulder", 147, 209, 354, 205),
        ("breast", 107, 220, 324, 220),
        ("wrist", 53, 278, None, None),
        ("skirt", 100, 300, 317, 301),
        ("knee", 139, 378, 361, 380),
        ("foot", 133, 471, 358, 472),
        ("slab", 117, 495, 349, 498),
    ],
    [
        ("top", 107, 144, 331, 137, 546, 136),
        ("brow", 112, 175, 338, 169, 552, 168),
        ("lift", 52, 222, 270, 205, 486, 204),
        ("shoulder", 68, 229, 292, 228, 508, 224),
        ("sash", 110, 253, 318, 250, 535, 249),
        ("elbow", 169, 276, 383, 278, 600, 279),
        ("hem", 79, 403, 300, 402, 516, 403),
        ("fold", 122, 309, 338, 309, 554, 309),
        ("hand", 145, 336, 357, 334, 572, 335),
        ("near-foot", 121, 487, 333, 486, 546, 487),
        ("slab", 113, 498, 330, 499, 547, 499),
    ],
    [
        ("peak", 95, 104, 315, 95, 529, 93),
        ("right-tip", 130, 132, 344, 124, 560, 123),
        ("chin", 112, 190, 324, 191, 540, 190),
        ("drape", 76, 215, 293, 212, 506, 211),
        ("held", 25, 238, 263, 226, 480, 227),
        ("seam", 77, 261, 310, 255, 526, 254),
        ("bend", 149, 261, 357, 251, 569, 252),
        ("elbow", 174, 307, 387, 310, 600, 310),
        ("foot", 123, 486, 341, 481, 557, 483),
        ("slab", 108, 496, 320, 495, 536, 497),
    ],
    [
        ("top", 105, 125, 316, 128, 532, 127),
        ("brow", 107, 155, 327, 157, 542, 157),
        ("shoulder", 69, 207, 282, 205, 495, 204),
        ("gesture", 74, 202, 302, 193, 516, 191),
        ("chest", 125, 239, 332, 240, 547, 238),
        ("wrist", 49, 325, 269, 320, 486, 319),
        ("strap", 128, 278, 342, 277, 558, 275),
        ("leg", 128, 408, 347, 407, 565, 407),
        ("foot", 89, 472, 303, 473, 518, 473),
        ("slab", 93, 489, 306, 489, 523, 489),
    ],
    [
        ("ledge", 94, 520, 312, 524, 538, 517),
        ("eaves", 100, 130, 320, 128, 533, 128),
    ],
    [
        ("rim", 140, 492, 357, 496, 591, 482),
    ],
]
right = [
    [
        ("top", 89, 96, None, None, 508, 96),
        ("brow", 91, 127, None, None, 501, 125),
        ("back", 130, 165, None, None, 547, 162),
        ("sleeve", 104, 183, None, None, 514, 177),
        ("hand", 43, 205, None, None, 442, 184),
        ("thigh", 126, 248, None, None, 535, 240),
        ("hem", 86, 310, None, None, 500, 306),
        ("toe", 83, 455, None, None, 496, 452),
        ("slab", 113, 470, None, None, 520, 472),
    ],
    [
        ("top", 86, 148, 306, 147, 524, 144),
        ("face", 80, 176, 301, 171, 511, 181),
        ("high", 106, 52, 309, 55, 529, 47),
        ("elbow", 127, 171, 332, 164, 550, 174),
        ("upper-fold", 94, 200, 309, 203, 521, 190),
        ("cuff", 107, 224, 324, 224, 515, 216),
        ("thigh", 91, 298, 307, 299, 506, 305),
        ("leg", 129, 385, 346, 386, 536, 386),
        ("slab", 120, 499, 335, 493, 531, 496),
    ],
    [
        ("top", 82, 154, 303, 153, 506, 148),
        ("brow", 87, 179, 304, 177, 511, 183),
        ("shoulder", 122, 246, 338, 242, 539, 241),
        ("arm", 83, 231, 304, 227, 492, 226),
        ("elbow", 131, 287, 345, 281, 544, 275),
        ("hand", 89, 334, 301, 337, 511, 322),
        ("skirt", 106, 360, 322, 359, 520, 358),
        ("foot", 129, 474, 342, 473, 531, 478),
        ("slab", 123, 495, 337, 494, 531, 489),
    ],
    [
        ("top", 75, 136, 289, 135, 491, 135),
        ("brow", 81, 172, 296, 173, 498, 172),
        ("shoulder", 118, 228, 333, 225, 537, 220),
        ("elbow", 133, 259, 351, 259, 550, 259),
        ("wrist", 83, 259, 297, 255, 506, 252),
        ("fold", 111, 333, 323, 334, 512, 334),
        ("skirt", 131, 369, 344, 371, 542, 371),
        ("foot", 131, 482, 345, 483, 534, 475),
        ("slab", 126, 496, 343, 500, 539, 491),
    ],
]


@lru_cache(None)
def photo(j):
    a = plate(j)
    return cv.cvtColor(a, cv.COLOR_BGR2GRAY)


def get(j, s, k, d=0.12):
    # Scale fixed at 2 px/cm. The top samples +2.45 and bottom -1.15 m from a provisional seat.
    w, h = 216, 720
    height = seat[k]
    q = grid(-0.54, 0.54, height - 1.15, height + 2.45, w, h)
    q = space(s, q[..., 0], q[..., 1], d)
    uv = capture(camera(j), q)
    src = photo(j)
    v = cv.remap(src, np.float32(uv), None, cv.INTER_CUBIC)
    v = cv.bilateralFilter(v, 9, 13.0, 4.0)
    low = cv.GaussianBlur(v.astype("f"), (0, 0), 16)
    v = np.clip(v.astype("f") - 0.08 * low, 0, 255)
    level = np.percentile((v + 0.8) ** 0.36, [5.0, 99.25])
    u = np.uint8(np.clip(((v + 0.8) ** 0.36 - level[0]) * (210 / (level[1] - level[0] + 0.1)) + 15, 0, 255))
    v = cv.addWeighted(u, 0.52, cv.createCLAHE(3.2, (4, 11)).apply(u), 0.48, 0)
    v = cv.cvtColor(v, cv.COLOR_GRAY2BGR)
    for r in range(0, 720, 50):
        cv.line(v, (0, r), (215, r), (44, 142, 212), 1)
        if r:
            cv.putText(v, str(r), (0, r - 2), cv.FONT_HERSHEY_PLAIN, 0.7, (156, 245, 246), 1)
    for c in [8, 58, 108, 158, 208]:
        v[::4, c] = [97, 197, 200]
    cv.putText(v, str(j), (10, 26), cv.FONT_HERSHEY_PLAIN, 1.55, (248, 176, 85), 2)
    return v


def sheet(s, j):
    a = np.hstack([get(i, s, j) for i in references(s, j)])
    path = ("left" if s < 0 else "right") + f"Grid{j + 1}.jpg"
    assert cv.imwrite(str(CHECK / path), a, [1, 98])


def measure(s, j, row):
    p = []
    uv = []
    start = []
    for n, xy in enumerate(np.asarray(row[1:]).reshape(-1, 2)):
        if xy[0] is None:
            continue
        code = references(s, j)[n]
        a = gridPoints(np.array(xy, dtype=float) - [216 * n, 0], j)
        start.append(a)
        q = space(s, *a, 0.12)
        pix = capture(camera(code), q)
        p.append((code, camera(code), 1000.0 / plate(code).shape[1]))
        uv.append(pix)
    first = np.r_[np.median(start, 0), 0.12]

    def err(q):
        pos = frame(s, q)
        return np.array([(capture(c, pos) - pt) * scale for (_, c, scale), pt in zip(p, uv)])

    def loss(q):
        return np.r_[err(q).ravel() / 2.4, (q - first) / [0.13, 0.21, 0.123]]

    r = least_squares(loss, first, loss="soft_l1", x_scale="jac")
    errors = np.linalg.norm(err(r.x), axis=1)
    return {
        "part": row[0],
        "local": r.x.round(4).tolist(),
        "photos": [code for code, _, _ in p],
        "offset_per1000": errors.round(2).tolist(),
    }


def survey():
    figures = {}
    overall = []
    for s, sets in [(-1, left), (1, right)]:
        for j, rows in enumerate(sets):
            sheet(s, j)
            label = ("L" if s < 0 else "R") + str(j + 1)
            figures[label] = [measure(s, j, row) for row in rows]
            print(label)
            for r in figures[label]:
                a, h, d = np.round(np.asarray(r["local"]) * 100).astype(int)
                overall.extend(r["offset_per1000"])
                print(
                    f"{r['part']:>10} {a:4d} {h - round(seat[j] * 100):4d} {d:4d} {max(r['offset_per1000']):.2f}"
                )
    print("residual", stats(np.asarray(overall)))
    save("marks", figures)


if __name__ == "__main__":
    survey()
