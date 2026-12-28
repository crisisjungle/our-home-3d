"""Photographic material on the Sant’Agnese architecture, separate from
Dall’Orto's central relief. Sources are the 2022-09-03 photos by Chabe01,
11:16:19 (12) and 11:16:24 (13). The later view shows the full altar."""

import argparse
from pathlib import Path

import cv2 as cv
import numpy as np
from common import read, source
from figures import attica, pilasters
from panel import Book, depth, patch, white_balance


def strazza(book):
    """Visible fragments of Giovanni Strazza's 1863 altar frontal.
    Mark the iron uprights on the 680 x 357 crop of the complete altar.
    On the parts they hide retain only the local mean marble tone and a
    low depth. Those areas cannot be recovered from either exposure."""
    img = book.photos["chabe13"]
    # Top, bottom x and radius in the crop. A second constant colour
    # bleed masks the front rail and the very dense upper band.
    bars = [
        (62, 52, 5.7),
        (122, 109, 14.5),
        (176, 171, 6.5),
        (230, 223, 5.9),
        (279, 275, 5.9),
        (329, 326, 6.0),
        (379, 378, 5.6),
        (426, 430, 6.2),
        (476, 482, 6.0),
        (532, 540, 14.6),
        (589, 599, 6.1),
    ]
    # Keep the physical frame as geometry. Crop just inside the carving.
    x0, x1, y0, y1 = 61, 598, 72, 313
    X = lambda t: (1014 + t * 856 / 680) * 832 / 4032
    Y = lambda t: (2823 + t * 449 / 357) * 832 / 4032
    w, h = 670, 303
    pix = patch(img, [(X(x0), Y(y0)), (X(x1), Y(y0)), (X(x1), Y(y1)), (X(x0), Y(y1))], w, h)
    x, y = np.meshgrid(np.linspace(x0, x1, w), np.linspace(y0, y1, h))
    valid = np.ones(x.shape, dtype=np.float32)
    for a, b, r in bars:
        dist = np.abs(x - a - (b - a) * y / 357)
        valid *= np.float32(np.clip(dist - r - 1.25, 0, 1))
    gray = cv.cvtColor(pix, cv.COLOR_BGR2GRAY)
    # Edges of leaves on the iron crest extend down below the horizontal.
    valid[y < 144] = 0
    valid[(y < 168) & (gray < 66)] = 0
    valid[(y < 186) & (gray < 28)] = 0
    band = np.minimum(1.0, np.maximum(0.0, (y - 140) / 19))
    valid *= np.float32(band)

    def blur(b):
        return cv.GaussianBlur(np.float32(b), (0, 0), 21.0)

    env = blur(pix * valid[:, :, None])
    coverage = blur(valid)[:, :, None]
    local = (env + np.float32([180, 185, 192]) * 0.065) / (coverage + 0.065)
    image = pix * valid[:, :, None] + local * (1 - valid[:, :, None])
    stone = white_balance(image, 0.94, 0.089, 0.415)
    book.plate("strazza", stone)
    shape = (103, 47)
    norm = cv.resize(valid, shape, interpolation=cv.INTER_AREA)
    base = cv.GaussianBlur(depth(stone, shape, 0.018) * norm, (0, 0), 0.74)
    book.field("strazza", base + 0.51 * depth(stone, shape, 0.021) * norm)
    print("Strazza", round(float(valid.mean() * 100), 1), "percent visible at the screened front")


def architecture(book):
    def add(tag, pts, w, h, g=1.12, n=0.075, shade=0.326):
        return book.crop(tag, "chabe13", pts, w, h, g, n, shade)

    # Four separate shafts and capitals, sampled from top to base.
    for i, (a, b, c, d) in enumerate(
        [(112, 125, 118, 96), (181, 194, 191, 170), (405, 417, 429, 407), (473, 485, 502, 480)]
    ):
        add("shaft" + str(i), [(a, 291), (b, 291), (c, 477), (d, 477)], 79, 667, 1.373, 0.08, 0.349)
    for i, (u, x) in enumerate([(120, 119), (187, 187), (412, 412), (480, 479)]):
        add(
            "acanthus" + str(i),
            [(u - 18, 262), (u + 17, 262), (x + 9, 286), (x - 10, 286)],
            132,
            109,
            1.99,
            0.134,
            0.402,
        )
    # The two plaques below Ambrose and Satyrus are their own registers.
    add("ambrose", [(125, 473), (161, 473), (161, 479.1), (125, 479.2)], 192, 34, 1.138)
    add("satyrus", [(440, 473), (473, 473), (473, 479.1), (440, 479.2)], 191, 35, 1.235)
    add("tabletL", [(148, 313), (173, 313), (173, 344), (147, 344)], 107, 218, 1.565, 0.05, 0.398)
    add("tabletR", [(426, 313), (453, 313), (453, 344), (427, 344)], 107, 218, 1.553, 0.05, 0.398)
    add("flute", [(212, 355), (233, 355), (229, 474), (209, 474)], 93, 527, 1.021)
    add("bracket", [(215, 231), (233, 231), (233, 243), (215, 243)], 85, 55, 1.611)
    # Upper plinths. No mirror copy of a different statue or plaque.
    for i, (x, y, X, Y) in enumerate(
        [
            (118, 164, 132, 183),
            (184, 164, 196, 178),
            (228, 140, 235, 144),
            (376, 140, 382, 152),
            (407, 164, 417, 179),
            (468, 164, 484, 185),
        ]
    ):
        add("pedestal" + str(i), [(x, y), (X, y), (X, Y), (x, Y)], 66, 112, 1.202)
    # Inlaid lower panels. On panels occluded by iron the unobstructed
    # border is modelled directly in relief, not sampled from a railing.
    for tag, x, X, y, Y in [
        ("sideL", 84, 112, 509, 555),
        ("sideR", 485, 512, 509, 555),
        ("left slab", 161, 188, 508, 555),
        ("right slab", 408, 434, 508, 555),
        ("insideL", 205, 231, 507, 554),
        ("insideR", 366, 390, 507, 554),
    ]:
        add(tag, [(x + 1, y), (X, y), (X - 1, Y), (x, Y)], 127, 204, 1.032)
    add("central slab", [(253, 516), (344, 516), (344, 547), (253, 547)], 423, 149, 1.012)
    # Three uninterrupted spans on the marble sill, behind the iron bases.
    for i, (l, r) in enumerate([(132, 227), (244, 339), (358, 448)]):
        add("riser" + str(i), [(l, 730), (r, 730), (r, 741), (l, 741)], 293, 37, 1.51, 0.16, 0.331)
        add("tread" + str(i), [(l, 716), (r, 716), (r, 729), (l, 729)], 284, 49, 1.481, 0.13, 0.29)

    # Frieze and underside. The much closer second exposure resolves the
    # outer and inner dentils and central foliage at the break in the arch.
    def detail(tag, corners, w, h, g=1.241):
        return book.crop(tag, "chabe12", corners, w, h, g, 0.1, 0.409)

    detail("frieze", [(145, 319), (472, 314), (472, 359), (145, 363)], 670, 84, 1.459)
    detail("dentils", [(146, 294), (474, 288), (474, 303), (146, 308)], 492, 29, 1.337)
    detail("fascia", [(2, 194), (602, 186), (592, 227), (12, 236)], 890, 74, 1.432)
    soffit = detail("soffit", [(155, 198), (445, 195), (432, 246), (165, 254)], 821, 167, 1.468)
    book.field("soffit", depth(soffit, (111, 29), 0.041))
    detail("left pediment", [(6, 176), (188, 82), (172, 143), (6, 183)], 233, 73, 1.411)
    detail("right pediment", [(420, 81), (589, 162), (593, 168), (436, 141)], 230, 73, 1.405)
    detail("marbleL", [(66, 270), (119, 269), (120, 311), (73, 311)], 129, 101, 1.48)
    detail("marbleR", [(497, 259), (544, 258), (541, 301), (491, 306)], 132, 107, 1.49)


def bake(work):
    book = Book(work, "marmi")
    book.record["measures"] = read("agnese.json")["measures"]
    book.photos = {key: source(work, key) for key in ("chabe12", "chabe13")}
    attica(book)
    pilasters(book, book.record["measures"])
    architecture(book)
    strazza(book)
    book.save(2048, 1440)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    bake(parser.parse_args().work)
