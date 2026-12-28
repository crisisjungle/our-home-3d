"""Rectify stone ribs and the northwest covering of Brunelleschi's dome.

Read the four originals named in fiore_costole.json and photographs.json.
Run with --photos /path/to/cache [--write]. No camera plate or passing
visitor is included in a surface texture. All dimensions are in pixels
on the original, unless a local working frame is specified.
"""

import argparse
import json
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator as curve
from vele import BASE, radius

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / "web/europe/domes/fiore"


def load(folder, key):
    data = json.loads((HERE / "fiore_costole.json").read_text()) + json.loads(
        (HERE / "photographs.json").read_text()
    )
    source = next(s for s in data if s["id"] == key)
    f = folder / (key + ".jpg")
    if sha256(f.read_bytes()).hexdigest() != source["sha256"]:
        raise ValueError(f"Expected {source['url']}")
    with Image.open(f) as im:
        assert list(im.size) == source["frame"]
        return np.asarray(im.convert("RGB"))


def sample(raw, x, y):
    u, v = np.broadcast_arrays(x, y)
    return cv2.remap(raw, (u - 0.5).astype("float32"), (v - 0.5).astype("float32"), cv2.INTER_CUBIC).astype(
        "float32"
    )


# North-west view. The frame (761,1010) .. (2135,2424) on Zairon's
# 4431 x 3738 plate is reduced to 912 x 940. Centre seams measured
# independently between the vents. The last visible seam is at 82.5.
NORTHWEST = [
    107.5,
    112.5,
    117.5,
    122.5,
    127,
    131,
    136.5,
    141.5,
    146.5,
    152,
    157.5,
    164,
    170,
    175.5,
    182,
    188.5,
    195,
    201.5,
    208,
    215.5,
    222.5,
    229.5,
    237,
    244.5,
    252,
    259.5,
    267,
    275.5,
    283.5,
    292.5,
    302,
    311.5,
    321,
    331.5,
    342,
    353,
    363.5,
    374.5,
    385.5,
    396.5,
    407.5,
    419.5,
    431,
    443.5,
    455.5,
    468,
    480.5,
    493.5,
    506,
    519.5,
    533,
    547,
    560,
    574,
    588,
    603,
    617.5,
    632.5,
    646.5,
    661.5,
    677.5,
    693.5,
    709.5,
    725.5,
    741.5,
    758,
    775,
    792,
    809,
]


def northwest(zairon, dudva):
    # A straight line on a tile course stays straight in the photograph.
    # Intersect each with both curving white edges, then constrain the
    # intermediate positions using the nine physical vent centres.
    xs = curve([86, 132, 200, 337, 455, 560, 641, 819], [776, 705, 631, 552, 504, 474, 462, 443])
    sl = curve(
        [86, 132, 181, 209, 248, 301, 337, 464, 561, 641, 720, 819],
        [-0.313, -0.318, -0.317, -0.313, -0.305, -0.305, -0.299, -0.289, -0.289, -0.281, -0.273, -0.269],
    )
    n = (np.arange(1411) + 0.5) / 17
    u = (np.arange(768) + 0.5) / 768
    y = np.interp(n, np.r_[np.arange(69) + 14.5, 83], NORTHWEST + [817.6])
    c = xs(y)
    slope = sl(y)
    # Abscissae where individual courses meet the two white ribs.
    # Keep a smooth envelope across the concealed run behind the plinth,
    # otherwise a step in the contour bends the whole row.
    l = curve(
        [14.5, 17, 20, 25, 30, 35, 40, 45, 48, 54, 63, 72, 76, 78, 81, 83],
        [624, 596, 552, 480, 422, 374, 331, 285, 261, 216, 156, 107, 86, 79, 72, 67],
    )(np.maximum(n, 14.5))
    r = curve(
        [14.5, 17, 20, 25, 30, 35, 40, 45, 48, 54, 63, 72, 76, 78, 81, 83],
        [876, 875, 873, 870, 866, 862, 858, 855, 853, 850, 848, 844, 842, 841, 839, 837],
    )(np.maximum(n, 14.5))
    x = l[:, None] + u * (r - l)[:, None]
    marks = [[604.8, 705, 799.1], [389.9, 552.3, 721.9], [254, 462.1, 680.3]]
    q = (
        np.array([2.763, 4.263, 5.306])
        / (np.array([14.854, 22.653, 26.535]) * np.sin(np.pi / 8) - 0.8)
        * 0.5
    )
    bands = [20, 48, 72]
    for i, (band, mark) in enumerate(zip(bands, marks)):
        j = np.argmin(abs(n - band))
        anchor = np.array([0.5 - q[i], 0.5, 0.5 + q[i]])
        delta = np.array(mark) - l[j] - (r[j] - l[j]) * anchor
        dx = np.interp(u, np.r_[0, anchor, 1], np.r_[0, delta, 0])
        strength = np.interp(n, [14, *bands, 83], np.r_[float(i == 0), np.eye(3)[i], float(i == 2)])
        x += strength[:, None] * dx
    v = y[:, None] + slope[:, None] * (x - c[:, None])
    # The two lower angled faces of the plinth occlude the strip.
    occluded = (v > 562) & (x > 822)
    x[occluded] -= 29
    v = y[:, None] + slope[:, None] * (x - c[:, None])
    north = sample(zairon, 761 + 1374 * x / 912, 1010 + 1414 * v / 940)
    # The parapet hides the first rows from the pavement. Use the narrow
    # shaded strip on the LEFT of the western rib in Dudva's tower view.
    edge = np.array(
        [
            [0, 115, 422, 430],
            [2, 131, 393, 412],
            [5, 154, 357, 393],
            [7, 171, 328, 376],
            [10, 201, 289, 350],
            [12, 221, 264, 332],
            [14, 244, 236, 315],
            [16, 265, 214, 300],
            [18, 288, 191, 281],
            [20, 312, 167, 264],
        ]
    )
    top = n < 18
    yt, a, b = curve(edge[:, 0], edge[:, 1:], axis=0)(n[top]).T
    x1 = a[:, None] + u * (b - a)[:, None]
    cap = sample(dudva, 397 + x1, 902 + yt[:, None] + 0.023 * (x1 - a[:, None]))
    # Correct the side-lit upper courses for the difference in exposure.
    # Do not equalise individual terracotta tiles or suppress water streaks.
    alpha = np.clip((n[top] - 16) / 2, 0, 1)[:, None, None]
    north[top] = north[top] * alpha + (cap * [1.41, 1.23, 1.15] + [10, 5, 1]) * (1 - alpha)
    # At the very top the oblique view is only 8–80 px across. Keep its
    # colour and joint bands, but take individual tile relief from an
    # unobstructed strip of this same NW sail. Adjust the number of visible
    # tiles to the taper of the survey. Never stretch a vent or borrow the
    # face of another side of the dome. The upper joints are estimates.
    text = (BASE / "vele.js").read_text().split("const courses=")[1].split("\n]")[0]
    levels = np.array(json.loads(text.strip()[:-1] + "]"))

    def exposed(row):
        return np.sin(np.pi / 8) * radius(np.interp(row, np.arange(len(levels)), levels)) - 0.8

    top = n < 24
    donor = 49.0 + n[top] * 0.79
    width = exposed(n[top]) / exposed(donor)
    rx = (0.51 + (u[None, :] - 0.5) * width[:, None]) * 768
    ry = donor[:, None] * 17
    relief = sample(north, rx, ry)
    # Correct exposure on the seams disappearing below the parapet. The
    # physical vent surrounds and holes mask the centre of each aperture.
    original = cv2.GaussianBlur(north[top], (0, 0), 20, 14)
    shadow = np.clip((u - 0.809) * 5.4, 0.0, 1.0)
    scale = np.clip(original.mean(axis=-1) / 83, 0.68, 1.26)
    blend = np.clip((24 - n[top]) * 0.33, 0, 1)[:, None, None]
    topcolor = relief * scale[:, :, None] * (1 - 0.42 * shadow[None, :, None])
    north[top] = north[top] * (1 - blend) + topcolor * blend
    north = north * [1.04, 1.09, 1.23] + [4, 4, 5]
    return np.pad(north, ((8, 8), (8, 8), (0, 0)), mode="edge")


def atlas(folder):
    # Keep texture coordinates local to pieces of masonry. The centre
    # arris on each curved strip is preserved independently of both sides.
    plate = np.zeros((1280, 1280, 3), np.float32)
    rects = {}

    def add(key, x, y, a):
        h, w = a.shape[:2]
        plate[y - 6 : y + h + 6, x - 6 : x + w + 6] = np.pad(a, ((6, 6), (6, 6), (0, 0)), mode="edge")
        rects[key] = [x, y, w, h]

    def strip(raw, rows, at, w, h, x0, y0, sx=1, sy=1):
        data = np.array(rows)
        y = np.interp(np.linspace(0, 1, h), at[0], at[1])
        left, centre, right = curve(data[:, 0], data[:, 1:], axis=0)(y).T
        u = np.linspace(-1, 1, w)[None, :]
        x = centre[:, None] + u * np.where(u < 0, (centre - left)[:, None], (right - centre)[:, None])
        return sample(raw, x0 + sx * x, y0 + sy * y[:, None])

    def fold(src, start, top, bottom, w, h, left, right):
        # Two quadrilaterals meeting at the centre. Offsetting the central
        # crease is particularly visible looking straight up from the street.
        u = np.linspace(-1, 1, w)[None, :]
        t = np.linspace(0, 1, h)[:, None]

        def row(points, j):
            values = np.array(points)
            return np.interp(u, [-1, 0, 1], values[:, j])

        a, b = [(1 - t) * row(top, j) + t * row(bottom, j) for j in (0, 1)]
        return sample(src, a + start[0], b + start[1]) * np.where(u[:, :, None] < 0, left, right)

    south = load(folder, "flankF_110-raw")
    rows = [
        [131, 78, 94, 115],
        [161, 114, 124, 144],
        [200, 132, 151, 172],
        [250, 156, 173, 201],
        [318, 175, 196, 226],
        [395, 194, 214, 247],
        [485, 206, 231, 264],
        [584, 219, 246, 281],
        [682, 229, 259, 296],
        [767, 238, 269, 306],
        [820, 241, 272, 311],
    ]
    west = strip(
        south,
        rows,
        ([0, 0.214, 0.564, 0.921, 1], [131, 248, 467, 797, 820]),
        126,
        1196,
        1610,
        1440,
        630 / 379,
        1400 / 842,
    )
    add("central", 8, 8, west * [0.978, 1.045, 1.13])
    start = (1878, 2684)
    add(
        "collar",
        315,
        8,
        fold(
            south,
            start,
            [(122, 144), (209, 137), (272, 155)],
            [(122, 208), (207, 204), (272, 219)],
            213,
            89,
            1.026,
            1.017,
        )
        * [1, 1.074, 1.19],
    )
    add(
        "foot",
        315,
        116,
        fold(
            south,
            start,
            [(142, 234), (204, 215), (260, 241)],
            [(141, 365), (205, 370), (259, 382)],
            213,
            262,
            1.054,
            1.076,
        )
        * [0.99, 1.078, 1.22],
    )
    add(
        "brick",
        315,
        401,
        fold(
            south,
            start,
            [(158, 390), (208, 386), (263, 404)],
            [(160, 670), (219, 671), (262, 671)],
            213,
            442,
            1.035,
            1.113,
        )
        * [1.0, 1.061, 1.156],
    )
    del south
    north = load(folder, "zairon-nw")
    rows = [
        [17, 305, 313, 332],
        [35, 258, 280, 312],
        [60, 242, 268, 328],
        [87, 232, 253, 328],
        [145, 217, 244, 316],
        [225, 206, 237, 310],
        [355, 201, 233, 308],
        [435, 197, 233, 306],
        [561, 189, 232, 304],
        [628, 185, 233, 303],
        [685, 183, 233, 301],
        [774, 179, 230, 301],
        [844, 178, 230, 303],
    ]
    panel = strip(
        north, rows, ([0, 0.214, 0.564, 0.921, 1], [17, 116, 362, 780, 844]), 132, 1196, 1867, 1000
    )
    add("north", 163, 8, panel * [1.08, 1.098, 1.107])
    start = (1800, 1830)
    add(
        "shoulder",
        545,
        8,
        fold(
            north,
            start,
            [(227, 71), (308, 28), (386, 62)],
            [(225, 90), (307, 74), (386, 94)],
            219,
            79,
            1.18,
            1.053,
        ),
    )
    add(
        "nBase",
        545,
        110,
        fold(
            north,
            start,
            [(219, 111), (304, 91), (387, 112)],
            [(222, 231), (294, 212), (382, 229)],
            219,
            276,
            1.46,
            1.093,
        ),
    )
    add(
        "nBrick",
        545,
        401,
        fold(
            north,
            start,
            [(224, 253), (289, 241), (363, 257)],
            [(218, 416), (288, 418), (361, 428)],
            219,
            442,
            1.31,
            1.126,
        ),
    )
    del north
    # Sokolov's photograph resolves the lightning conductor above the
    # cross, the square joints of the copper ball and two different faces
    # of the lantern spire. No part of the sky or the spectators is used.
    peak = load(folder, "sokolov")
    u, v = np.meshgrid(np.linspace(-1, 1, 240), np.linspace(-1, 1, 240))
    r = np.maximum(1.0, np.hypot(u, v))
    add("ball", 785, 8, sample(peak, 1968.2 + 112 * u / r, 506.3 + 110 * v / r))
    add("cross", 1040, 8, sample(peak, np.linspace(1957, 1973, 92), np.linspace(203, 360, 195)[:, None]))
    # Follow the left and right spire edges separately. Avoid the tips of
    # the carved balusters at the foot. Two full stone courses are visible
    # below the verdigris at the top of the eight-sided cap.
    v = np.linspace(18, 293, 560)
    u = np.linspace(0, 1, 166)
    cross = np.array(
        [
            [18, 256, 265, 269, 280],
            [57, 247, 264, 269, 288],
            [110, 233, 265, 269, 303],
            [183, 214, 263, 269, 324],
            [234, 201, 261, 276, 338],
            [265, 199, 257, 298, 346],
            [293, 192, 255, 305, 354],
        ]
    )
    gaps = curve(cross[:, 0], cross[:, 1:], axis=0)(v)
    for i, k in enumerate(("leftSpire", "rightSpire")):
        l, r = gaps[:, i * 2 : i * 2 + 2].T
        x = l[:, None] + (r - l)[:, None] * u
        add(k, 785 + i * 184, 270, sample(peak, 1390 + x * 1140 / 532, 641 + v[:, None] * 1309 / 611))

    def rectangle(x1, y1, x2, y2, w, h):
        x = 1390 + np.linspace(x1, x2, w) * 1140 / 532
        y = 641 + np.linspace(y1, y2, h) * 1309 / 611
        return sample(peak, x, y[:, None])

    add("blind", 1156, 11, rectangle(205, 324, 240, 373, 103, 146))
    add("beads", 1156, 176, rectangle(200, 429, 236, 441, 96, 32))
    add("blindPost", 1156, 225, rectangle(277, 352, 302, 371, 97, 85))
    return plate, rects


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=Path, required=True)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()

    def raw(key):
        return load(args.photos, key)

    def check(name, pixels):
        path = OUT / (name + ".webp")
        values = np.clip(np.rint(pixels), 0, 255).astype("uint8")
        if args.write:
            OUT.mkdir(exist_ok=True, parents=True)
            Image.fromarray(values).save(path, method=6, quality=95)
        with Image.open(path) as decoded:
            delta = np.abs(values.astype("float32") - np.asarray(decoded))
            assert delta.mean() < 2.1
            print(name, decoded.size, "mean absolute RGB difference", round(float(delta.mean()), 3))

    check("northwest", northwest(raw("zairon-nw"), raw("c3_9-raw")))
    plate, rects = atlas(args.photos)
    check("costole", plate)
    path = OUT / "costole.json"
    if args.write:
        path.write_text(json.dumps(rects, indent=2) + "\n")
    assert json.loads(path.read_text()) == rects


if __name__ == "__main__":
    main()
