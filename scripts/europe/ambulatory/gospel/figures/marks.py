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
left = [
    [
        ("top", 92, 156, 326, 141, 544, 146, 750, 143),
        ("eyes", 95, 181, 324, 179, 549, 178, 746, 181),
        ("elbow", 65, 246, 270, 246, 502, 255, 701, 271),
        ("clasp", 123, 237, 339, 235, 560, 254, 769, 256),
        ("fall", 161, 348, 401, 349, 614, 353, 827, 347),
        ("hand", 170, 381, 405, 385, 616, 383, 830, 381),
        ("fold", 142, 465, 373, 466, 577, 467, 785, 485),
        ("slab", 117, 492, 321, 488, 537, 498, 756, 508),
        ("finial", 129, 578, 317, 569, 537, 583, 752, 588),
    ],
    [
        ("top", 109, 167, 336, 164, 536, 169, 763, 156),
        ("eyes", 118, 205, 334, 203, 536, 205, 766, 207),
        ("shoulder", 79, 227, 290, 233, 504, 244, 720, 245),
        ("elbow", 86, 284, 300, 290, 511, 312, 720, 314),
        ("fingers", 146, 305, 353, 312, 558, 324, 782, 338),
        ("knee", 79, 366, 298, 370, 506, 381, 718, 378),
        ("slab", 109, 489, 313, 490, 540, 508, 748, 514),
        ("finial", 112, 555, 315, 561, 536, 575, 741, 576),
    ],
    [
        ("top", 103, 176, 333, 184, 552, 193, 757, 184),
        ("eyes", 109, 212, 333, 214, 555, 235, 757, 222),
        ("clasp", 92, 232, 306, 243, 528, 266, 733, 280),
        ("shoulder", 141, 245, 362, 260, 583, 264, 801, 266),
        ("elbow", 54, 275, 264, 283, 480, 298, 689, 318),
        ("hem", 146, 441, 371, 442, 581, 444, 794, 453),
        ("slab", 105, 503, 321, 504, 537, 519, 753, 529),
        ("finial", 105, 546, 318, 561, 534, 568, 746, 579),
    ],
    [
        ("top", 95, 175, 312, 181, 531, 195, 740, 176),
        ("clasp", 105, 212, 289, 236, 526, 309, 751, 314),
        ("elbow", 65, 230, 268, 246, 497, 316, 700, 310),
        ("arm", 137, 344, 361, 353, 575, 368, 802, 380),
        ("hem", 142, 445, 376, 445, 588, 447, 803, 469),
        ("slab", 108, 514, 326, 515, 542, 530, 758, 531),
        ("finial", 91, 678, 298, 681, 522, 695, 735, 697),
    ],
    [
        ("fold", 84, 338, 293, 368, 514, 391),
        ("slab", 102, 499, 316, 505, 530, 527),
    ],
]
right = [
    [
        ("top", 91, 155, 284, 131, 512, 138),
        ("eyes", 101, 176, 285, 155, 515, 163),
        ("held", 87, 224, 314, 201, 539, 193),
        ("sleeve", 152, 258, 352, 234, 563, 227),
        ("hand", 53, 311, 267, 284, 467, 256),
        ("fold", 82, 412, 298, 400, 500, 396),
        ("slab", 90, 495, 315, 477, 530, 482),
        ("finial", 78, 570, 315, 559, 524, 564),
    ],
    [
        ("top", 92, 157, 292, 140, None, None, 736, 148),
        ("eyes", 100, 190, 294, 164, None, None, 742, 191),
        ("held", 118, 255, 317, 215, None, None, 768, 260),
        ("elbow", 54, 315, 268, 254, None, None, 708, 319),
        ("knee", 119, 386, 318, 354),
        ("slab", 105, 494, 312, 479),
        ("base", 83, 564, 302, 547),
        ("finial", 106, 706, 316, 698),
    ],
    [
        ("crown", 120, 99, 296, 56),
        ("face", 116, 164, 299, 137),
        ("shoulder", 147, 218, 337, 187),
        ("wrist", 132, 250, 310, 207),
        ("fold", 97, 427, 285, 396),
        ("slab", 112, 489, 311, 469),
        ("finial", 122, 562, 315, 557),
    ],
    [
        ("top", 103, 173, 279, 111),
        ("shoulder", 150, 225, 331, 182),
        ("collar", 101, 234, 278, 207),
        ("hand", 114, 277, 297, 246),
        ("fold", 141, 389, 352, 349),
        ("hem", 118, 461, 315, 418),
        ("slab", 111, 492, 317, 467),
    ],
    [
        ("fold", 114, 375, 312, 319),
        ("slab", 106, 498, 320, 470),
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
