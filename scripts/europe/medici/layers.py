"""Map the altar stones from the archival photographs.
The atlas names identify distinct materials and positions, never an
entire flat facade. Points run TL, TR, BL, BR on the source plates."""

import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np

from patches import read, web


def corner(img, points, W, H):
    if len(points) == 4:
        x, y, X, Y = points
        points = [x, y, X, y, x, Y, X, Y]
    ref = np.float32(points).reshape(4, 2)
    out = np.float32([[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]])
    return cv.warpPerspective(
        img,
        cv.getPerspectiveTransform(ref, out),
        (W, H),
        flags=cv.INTER_LANCZOS4,
        borderMode=cv.BORDER_REPLICATE,
    ).astype("f")


def collect(folder):
    imgs = {s: read(folder, "tr" + str(s)) for s in [22, 24, 31]}
    tiles = {}

    def tile(tag, n, q, W, H, g=1):
        a = corner(imgs[n], q, W, H)
        white, k = {
            22: ([156, 187, 207], 0.818),
            24: ([148, 191, 218], 0.791),
            31: ([168, 203, 231], 0.735),
        }[n]
        z = 7 + np.clip((a - 1) / white, 0, 1.123) ** k * (209 * g)
        # A warm balance on the stone, retaining the veining and slight
        # variation in exposure across the original field.
        z *= np.array([0.823, 0.972, 1.123])
        tiles[tag] = z + 0.174 * (z - cv.GaussianBlur(z, (0, 0), 1.22))

    # Dall'Orto, March 2007. The central emblem and the triple ring
    # below it stay on this slab. Neither side of the crest is mirrored.
    tile("borromeo", 31, [321, 337, 679, 338, 298, 892, 708, 892], 384, 555, 1.067)
    tile("crownL", 31, [111, 782, 263, 782, 107, 936, 256, 936], 132, 135)
    tile("crownR", 31, [773, 781, 912, 782, 783, 939, 922, 939], 130, 135)
    tile("stemL", 31, [181, 305, 239, 305, 162, 716, 237, 716], 63, 415, 1.09)
    tile("stemR", 31, [752, 303, 803, 303, 773, 715, 850, 715], 63, 415, 1.13)
    tile("beam", 31, [306, 204, 677, 250], 362, 39)
    tile("jasper", 31, [337, 961, 694, 961, 338, 1040, 690, 1040], 268, 60)
    # The original drawing lacks both of these strips. On the installed
    # altar they flank the side niches. Read each from its own photograph.
    tile("brecciaE", 22, [124, 307, 140, 309, 120, 397, 137, 401], 30, 160)
    tile("brecciaW", 24, [379, 315, 399, 313, 378, 416, 398, 416], 30, 164)
    tile("dome", 22, [228, 324, 269, 344], 78, 40, 0.94)
    tile("wPanel", 24, [322, 324, 346, 345], 48, 40)
    tile("sideL", 22, [171, 369, 190, 403], 40, 78)
    tile("sideR", 24, [326, 383, 344, 419], 40, 78)
    tile("tier", 22, [162, 268, 204, 278], 91, 24)
    tile("lintel", 22, [218, 254, 276, 266], 108, 25)
    tile("yellow", 24, [164, 318, 176, 318, 157, 413, 170, 413], 27, 177, 1.065)
    tile("rouge", 24, [294, 311, 303, 311, 289, 414, 298, 414], 23, 184, 1.036)
    tile("ochre", 24, [355, 310, 365, 310, 354, 411, 365, 411], 26, 188, 1.064)
    # The front has distinct blocks of green and red marble underneath
    # the columns. Their abrupt changes of orientation mark the joints.
    tile("high", 22, [181, 230, 270, 236], 135, 16)
    tile("low", 24, [239, 433, 278, 433, 239, 457, 277, 457], 77, 49)
    tile("greenW", 24, [301, 474, 339, 475, 301, 502, 339, 502], 77, 54)
    tile("greenC", 24, [220, 473, 274, 474, 219, 500, 274, 501], 128, 61)
    tile("base", 24, [162, 506, 337, 511, 162, 529, 338, 533], 298, 46)
    tile("curl", 24, [284, 476, 296, 476, 274, 503, 300, 503], 43, 70)
    tile("bead", 24, [346, 468, 363, 468, 347, 504, 366, 504], 36, 64)
    tile("skirting", 22, [106, 622, 212, 639], 190, 27)
    tile("bronze", 24, [102, 534, 330, 542, 102, 538, 329, 547], 248, 11)
    # Oblique photograph is the only flash-free source for the red
    # slash across the entire pink face. The lower angle is not squared.
    tile("frontal", 24, [102, 542, 351, 552, 99, 611, 351, 626], 400, 122, 1.184)
    tile("plate", 24, [2, 426, 91, 426, 1, 500, 86, 502], 165, 132)
    tile("crest", 22, [63, 665, 84, 686], 48, 48)
    tile("crownLipL", 31, [100, 742, 287, 742, 113, 780, 275, 780], 176, 38, 1.23)
    tile("crownLipR", 31, [744, 741, 930, 741, 751, 781, 920, 781], 176, 38, 1.21)
    tile("crestFoot", 31, [278, 895, 752, 895, 270, 937, 769, 937], 442, 36, 1.13)
    tile("crestFrieze", 31, [292, 256, 692, 258, 293, 283, 688, 283], 382, 32, 1.07)
    tile("pedimentL", 31, [127, 31, 315, 31, 141, 87, 308, 87], 165, 59, 1.39)
    tile("pedimentR", 31, [664, 27, 849, 27, 672, 88, 847, 88], 165, 59, 1.42)
    tile("pink", 24, [287, 432, 299, 432, 284, 454, 299, 455], 52, 72)
    tile("golden", 24, [355, 432, 365, 432, 354, 457, 366, 457], 52, 72, 1.16)
    tile("lowL", 24, [177, 433, 199, 433, 177, 457, 199, 457], 73, 54)
    tile("lowR", 24, [307, 433, 340, 433, 307, 456, 340, 456], 73, 54)
    tile("lipL", 24, [146, 262, 183, 262, 149, 271, 179, 271], 73, 23)
    tile("lipR", 24, [343, 247, 379, 247, 349, 259, 374, 259], 72, 24)
    tile("cornice", 22, [223, 266, 275, 275], 77, 20)
    tile("porphyry", 31, [277, 856, 306, 856, 273, 889, 303, 889], 57, 57)
    tile("redStone", 31, [302, 885, 676, 885, 302, 919, 693, 919], 309, 32)
    tile("capitalL", 31, [144, 206, 265, 202, 178, 270, 261, 270], 122, 67, 1.41)
    tile("capitalR", 31, [706, 201, 829, 199, 713, 267, 822, 271], 122, 67, 1.41)
    return tiles


def zairon(folder):
    # Keep the BY-SA 4.0 fragments on a separate plate from the 3.0
    # and Attribution sources. Pale stone and the blue cast are balanced
    # against the unlit edges of the shafts in the 2007 and 2013 images.
    img = read(folder, "tr36L")
    tiles = {}

    def tile(tag, q, W, H, gain=1, col=(0.781, 0.964, 1.194)):
        a = corner(img, q, W, H)
        z = np.clip((a - 1) / 252, 0, 1.19) ** 0.797 * np.array(col) * (212 * gain)
        tiles[tag] = z + 0.174 * (z - cv.GaussianBlur(z, (0, 0), 1.22))

    tile("red", [1645, 1384, 1678, 1383, 1656, 1839, 1698, 1838], 51, 433, 1.11)
    tile("leftBase", [1353, 1923, 1448, 1922, 1355, 2040, 1450, 2037], 93, 108, 1.06)
    tile("redBase", [1654, 1916, 1741, 1916, 1655, 2041, 1748, 2039], 91, 115, 1.16)
    tile("lowE", [1462, 1942, 1531, 1941, 1469, 2055, 1538, 2054], 70, 116, 1.124)
    tile("lowMid", [1768, 1937, 1918, 1934, 1766, 2058, 1918, 2057], 131, 105, 1.172)
    tile("leftCorbel", [1361, 2169, 1468, 2169, 1364, 2231, 1471, 2230], 107, 67, 0.96)
    tile("redCorbel", [1669, 2159, 1772, 2159, 1674, 2237, 1784, 2237], 109, 79, 1.06)
    tile("ePanel", [1432, 1445, 1509, 1442, 1440, 1542, 1516, 1541], 77, 100, 1.044)
    tile("greenE", [1483, 2139, 1636, 2139, 1494, 2253, 1638, 2251], 134, 107, 1.48, (1.03, 1.17, 1.10))
    tile("key", [1769, 1358, 1828, 1357, 1784, 1427, 1823, 1427], 66, 70, 1.01)
    tile("green", [1716, 1613, 1843, 1613, 1734, 1859, 1854, 1857], 109, 248, 0.92, (0.839, 0.997, 1.193))
    tile("starLip", [1307, 1135, 1452, 1135, 1321, 1158, 1442, 1158], 141, 23, 1.0)
    tile("stemLip", [1589, 1134, 1734, 1133, 1606, 1157, 1717, 1157], 143, 23, 0.94)
    tile("course", [1691, 1321, 1866, 1321, 1694, 1336, 1864, 1336], 149, 22, 0.94)
    return tiles


def isolated_glass(folder):
    # The near-frontal plate shows the first bishop uninterrupted. Its
    # neighbour, the Virgin, is partially hidden in all measured views.
    img = read(folder, "tr36L")
    a = corner(img, [1198, 270, 1457, 273, 1212, 639, 1480, 637], 216, 356)
    z = (np.clip((a - 5) / 246, 0, 1) ** 1.326) * np.array([145, 162, 188]) + 5
    assert cv.imwrite(str(web / "bishop.webp"), np.uint8(z), [cv.IMWRITE_WEBP_QUALITY, 95])


def pack(tiles, tagname="medici"):
    w = 1024 if tagname == "medici" else 512
    # Greedy shelves, preserving 5-pixel borders around UV islands.
    boxes = []
    place = {}
    for tag, a in sorted(tiles.items(), key=lambda item: -item[1].shape[0]):
        H, W = a.shape[:2]
        for row in boxes:
            if w - row[0] > W + 11:
                break
        else:
            row = [6, sum(b[2] + 11 for b in boxes) + 6, H]
            boxes.append(row)
        place[tag] = (row[0], row[1], W, H)
        row[0] += W + 11
    h = ((sum(b[2] + 11 for b in boxes) + 19) // 16) * 16
    atlas = np.zeros((h, w, 3), "u1")
    info = {}
    for tag, a in tiles.items():
        x, y, W, H = place[tag]
        src = np.uint8(np.clip(a, 0, 255))
        atlas[y - 5 : y + H + 5, x - 5 : x + W + 5] = np.pad(src, ((5, 5), (5, 5), (0, 0)), mode="edge")
        info[tag] = [round(j, 9) for j in [x / w, 1 - (y + H) / h, W / w, H / h]]
    if tagname == "medici":
        # Gold rises above the field. Use the crown, actual word and the
        # three linked rings in the panel, never a rendered replacement font.
        im = tiles["borromeo"]
        y, x = np.indices(im.shape[:2])
        gold = np.minimum(im[:, :, 1] - im[:, :, 0], im[:, :, 1] * 0.79)
        m = np.minimum.reduce([(x - 61) / 25, (318 - x) / 25, (y - 180) / 27, (435 - y) / 21])
        col = np.clip((gold - 17) / 49, 0, 1) * np.clip(m, 0, 1)
        tiny = cv.resize(col, (65, 84), interpolation=cv.INTER_AREA)
        (web / "humilitas.bin").write_bytes(np.uint8(tiny * 255).tobytes())
    (web / ("marble.json" if tagname == "medici" else tagname + ".json")).write_text(
        json.dumps(info, indent=2) + "\n"
    )
    assert cv.imwrite(str(web / (tagname + ".webp")), atlas, [cv.IMWRITE_WEBP_QUALITY, 93])


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    pack(collect(folder))
    pack(zairon(folder), "zairon")
    isolated_glass(folder)
