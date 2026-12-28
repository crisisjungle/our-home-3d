"""Calibrated orthophotos for the five street elevations at the SE corner.

The two metre levels on each photograph are the underside of the eaves
and the top of the shop band. The facade planes account for the overhang.
All intermediate coordinates use a 45.1 px/m orthographic reference grid.
No markings or typography were generated. The dated night pictures are
for checking the illumination, not for texturing the daytime street.
"""

import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[3] / "web/europe/prague/college"
MEDIA = json.loads((HERE / "media.json").read_text())
# image, native scale, facade width (m), top, bottom, four image marks
WALLS = {
    "E": ("g0", 4, 24.855, 22.61, 14.79, [[103, 307], [845, 305], [849, 538], [101, 535]]),
    "S": ("g1", 4, 15.237, 22.58, 14.80, [[184, 322], [471, 209], [475, 493], [195, 515]]),
    "N": ("s52", 1, 23.110, 22.58, 14.80, [[57, 409], [714, 411], [751, 640], [9, 644]]),
    "W": ("s16", 1280 / 620, 8.783, 23.13, 15.59, [[54, 232], [569, 232], [569, 646], [52, 646]]),
    "L": ("s18", 2, 11.374, 23.13, 15.59, [[523, 416], [870, 638], [874, 1004], [535, 952]]),
}
# Sheet offset, texels per grid unit and dimensions. Preserve margins at
# all four edges. The two separate maps keep the largest GPU side at 2048.
PACK = {
    "E": (0, 0, 1.75, 2048, 1472),
    "S": (0, 0, 1.1, 818, 944),
    "N": (818, 0, 1.1, 1230, 944),
    "W": (0, 944, 1.55, 774, 1104),
    "L": (774, 944, 1.55, 956, 1104),
}


# W and L begin 110 rows higher in the sheet. The spare strip on L's
# right holds the unobstructed front and face of the southern doorway.
def load(folder, k):
    file = folder / (k + ".jpg")
    data = MEDIA[k]
    assert hashlib.sha256(file.read_bytes()).hexdigest() == data["sha256"], data["url"]
    im = cv2.imread(str(file))
    assert im.shape[:2][::-1] == tuple(data["size"])
    return im


def plane(k):
    _, scale, w, hi, lo, corners = WALLS[k]
    base = np.float32([[0, hi], [w, hi], [w, lo], [0, lo]])
    return cv2.getPerspectiveTransform(base, np.float32(corners) * scale)


def photo(folder, k):
    name = WALLS[k][0]
    im = load(folder, name)
    _, _, p, w, h = PACK[k]
    y, x = np.mgrid[:h, :w].astype("f")
    x = (x + 0.5) / p
    y = (y + 0.5) / p + (110 if k in "WL" else 0)
    uv = np.dstack([x / 45.1 - 0.5, 29 - y / 45.1]).astype("f")
    q = cv2.perspectiveTransform(uv, plane(k))
    raw = cv2.remap(im, q, None, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    return raw


def strip(im, name):
    _, _, p, _, _ = PACK[name]

    def box(vals):
        x, y, a, b = vals
        dy = 110 if name in "WL" else 0
        return np.rint(np.array([x, y - dy, a, b - dy]) * p).astype(int)

    def duplicate(target, source, mirror=False):
        x, y, x2, y2 = box(target)
        a, b, c, d = box(source)
        im[y:y2, x:x2] = cv2.resize(
            im[b:d, a:c] if not mirror else im[b:d, a:c][:, ::-1],
            (x2 - x, y2 - y),
            interpolation=cv2.INTER_CUBIC,
        )

    # Preserve the photographed sign panels and the shutter line.
    # Fill only obstructions using the same door type or the adjacent
    # masonry. No pedestrians, street-car wires or umbrellas on the walls.
    if name == "E":
        duplicate([339, 728, 429, 806], [762, 729, 840, 804])
        duplicate([400, 690, 413, 727], [388, 690, 398, 727])
        duplicate([405, 684, 411, 717], [399, 684, 405, 717])
        duplicate([151, 719, 206, 805], [1002, 716, 1039, 804])
        duplicate([340, 718, 430, 805], [960, 716, 1041, 803])
        duplicate([340, 806, 430, 831], [138, 806, 219, 831])
        duplicate([851, 731, 951, 823], [653, 732, 752, 824])
        duplicate([513, 663, 552, 818], [693, 658, 750, 812])
        duplicate([1124, 732, 1148, 824], [1090, 732, 1113, 824])
        duplicate([107, 768, 124, 814], [105, 728, 122, 749])
        duplicate([27, 532, 44, 642], [47, 529, 57, 637])
        duplicate([1128, 492, 1146, 640], [1090, 492, 1108, 640])
    if name == "S":
        duplicate([48, 502, 276, 621], [413, 498, 646, 616], True)
        duplicate([28, 622, 294, 818], [610, 622, 696, 820])
        duplicate([23, 641, 291, 672], [628, 708, 665, 739])
        duplicate([295, 743, 323, 817], [326, 740, 339, 813])
        duplicate([267, 727, 303, 807], [367, 723, 397, 807])
        duplicate([533, 712, 569, 806], [499, 711, 531, 806])
    if name == "N":
        duplicate([24, 739, 1086, 837], [851, 626, 909, 641])
    if name == "W":
        duplicate([21, 695, 48, 817], [108, 695, 126, 816])
        duplicate([279, 712, 362, 800], [66, 708, 134, 797])
        duplicate([393, 703, 432, 811], [166, 702, 194, 805])
        duplicate([131, 624, 149, 794], [71, 625, 89, 794], True)
        duplicate([21, 314, 39, 590], [46, 315, 63, 592])
        duplicate([397, 628, 425, 792], [356, 620, 391, 786])
        # Right hand entrance, unobstructed in the oblique view.
        duplicate([285, 680, 340, 764], [77, 682, 127, 766])
    if name == "L":
        duplicate([188, 390, 314, 621], [39, 392, 168, 621])
        duplicate([237, 361, 259, 409], [82, 358, 104, 406])
        duplicate([300, 414, 336, 443], [101, 414, 137, 443])
        duplicate([22, 679, 543, 819], [163, 673, 181, 699])
    # The thin overhead conductors are separate objects in the city.
    lines = {
        "E": [
            (671, 0, 637, 422),
            (666, 97, 640, 429),
            (26, 451, 1145, 449),
            (25, 496, 1145, 450),
            (26, 467, 1145, 462),
        ],
        "N": [(25, 506, 503, 593), (497, 593, 804, 605), (804, 605, 1066, 592)],
        "S": [(22, 236, 710, 426), (21, 336, 703, 499)],
        "L": [
            (22, 338, 541, 237),
            (27, 250, 534, 240),
            (144, 477, 537, 278),
            (281, 404, 529, 282),
            (19, 513, 169, 520),
        ],
    }.get(name, [])
    if lines:
        mask = np.zeros(im.shape[:2], np.uint8)
        for line in lines:
            a, b, c, d = box(line)
            cv2.line(mask, (a, b), (c, d), 255, round(p * 2.35))
        im = cv2.inpaint(im, mask, 3, cv2.INPAINT_TELEA)
    # Fixed gains by photograph. Preserve the photographed dark wood,
    # temper direct sunshine and lift the east wall facing away from it.
    gains = {
        "E": (1.162, 1.181, 1.223),
        "N": (0.814, 0.87, 0.926),
        "S": (0.926, 0.948, 0.936),
        "W": (0.897, 0.918, 0.946),
        "L": (0.857, 0.89, 0.938),
    }
    src = im.astype("f")
    low = cv2.GaussianBlur(src, (9, 9), 1.5)
    src = src + 0.38 * (src - low)
    result = np.clip(src * np.array(gains[name], dtype="f"), 0, 255)
    return result.round().astype("u1")


def sheets(folder):
    a = np.zeros((1472, 2048, 3), np.uint8)
    b = np.zeros((2048, 2048, 3), np.uint8)
    for k, (x, y, _p, w, h) in PACK.items():
        page = a if k == "E" else b
        page[y : y + h, x : x + w] = strip(photo(folder, k), k)
    # Freestanding signs and the south exchange office. Preserve original
    # crop aspect except for the perspective correction of the shop.
    g7 = load(folder, "g7")
    b[955:1395, 1740:2030] = cv2.resize(g7[962:1270, 532:803], (290, 440), interpolation=cv2.INTER_AREA)
    b[1400:1540, 1740:2030] = cv2.resize(g7[1085:1160, 369:507], (290, 140), interpolation=cv2.INTER_CUBIC)
    # Upper dark timber-framed dormer. Perspective crop of the upper
    # storey over the two light dormers, at 3840 px in S20.
    s20 = load(folder, "s20")
    b[1550:1803, 1740:2030] = cv2.resize(
        s20[2698:2780, 1620:1712], (290, 253), interpolation=cv2.INTER_CUBIC
    )
    # Clean open Café 22 entrance in S18. S16 shows two pedestrians here.
    s18 = load(folder, "s18")
    b[1808:2044, 1740:2030] = cv2.resize(s18[2042:2393, 684:885], (290, 236), interpolation=cv2.INTER_AREA)
    # Preserve the photographed ornamental ironwork, plaques and wood
    # in the isolated south entrance. Its front is only 2.2 m across.
    door = cv2.resize(load(folder, "s51"), (1280, 1424), interpolation=cv2.INTER_AREA)
    return {"gromling": a, "returns": b, "portal": door}


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--photos", type=Path, required=True)
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    for name, im in sheets(args.photos).items():
        dest = WEB / (name + ".webp")
        if args.write:
            assert cv2.imwrite(str(dest), im, [cv2.IMWRITE_WEBP_QUALITY, 92])
        q = cv2.PSNR(cv2.imread(str(dest)), im)
        assert q > 30
        print(name, dest.stat().st_size, round(q, 2))
