"""Reference chart coordinates, measured from the nave. Only the 1911 plate and
drawings provide contours. The modern museum thumbnail supplies swatch means.
"""

import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
FRONT = HERE.parents[2] / "web/europe/inside/borromeo"
ARTICLE = "https://emporium.sns.it/galleria/pagine.php?volume=XXXIII&pagina=XXXIII_193_{:03}.jpg"
EXHIBIT = "https://artsandculture.google.com/story/vita-di-san-carlo-borromeo/wQWxHhJrYhhtLA?hl=it"
OBJECT = "https://artsandculture.google.com/asset/storie-della-vita-di-san-carlo-borromeo-giovanni-beltrami-giovanni-buffa-guido-zuccaro-and-innocente-cantinotti/pQGG9Yg7-1wZUw"
MOVIE = "https://www.youtube.com/watch?v=pMrYYY6iv-U&t=711s"

# Corners clockwise from top left in the upright drawing. Captions are
# studied separately. Where two drawings share one page, refer to the mounted
# window for their positions (p. 73), especially the two halves on p. 71.
ART = {
    0: [
        (63, 192, 72, 373, 73, 369, 650, 188, 648),
        (63, 426, 74, 608, 75, 605, 652, 422, 649),
        (63, 659, 76, 843, 77, 836, 653, 653, 651),
        (63, 892, 78, 1076, 79, 1067, 656, 884, 653),
    ],
    1: [
        None,
        None,
        (65, 180, 257, 363, 259, 356, 836, 173, 834),
        (65, 453, 264, 637, 266, 629, 841, 447, 839),
    ],
    2: [
        (67, 84, 454, 218, 456, 213, 814, 79, 813),
        (67, 261, 236, 396, 237, 388, 815, 254, 814),
        (67, 431, 246, 565, 247, 556, 820, 424, 819),
        (67, 596, 448, 728, 449, 725, 823, 591, 821),
    ],
    4: [
        (69, 186, 85, 368, 84, 365, 649, 185, 649),
        (69, 420, 114, 606, 115, 598, 678, 415, 676),
        (69, 658, 114, 839, 114, 833, 681, 651, 679),
        (69, 892, 84, 1072, 85, 1064, 659, 883, 657),
    ],
    5: [
        (71, 689, 95, 873, 96, 866, 658, 681, 654),
        (71, 906, 96, 1091, 97, 1085, 659, 899, 657),
        (71, 194, 91, 378, 91, 372, 651, 188, 649),
        (71, 414, 92, 600, 93, 595, 652, 407, 651),
    ],
    6: [
        (75, 192, 52, 368, 53, 365, 620, 188, 618),
        (75, 421, 55, 599, 56, 591, 624, 416, 622),
        (75, 656, 63, 833, 64, 825, 628, 645, 625),
        (75, 893, 64, 1075, 64, 1067, 631, 881, 628),
    ],
    7: [
        (77, 223, 209, 373, 210, 371, 644, 222, 641),
        (77, 449, 210, 601, 211, 596, 647, 444, 644),
        (77, 670, 212, 820, 212, 818, 650, 666, 648),
        (77, 894, 214, 1045, 214, 1042, 649, 892, 647),
    ],
}
# On page 73 the left and right halves overlap briefly above the pinnacles.
# For each half the inner edges of all four lights have a small lean.
BASE = {
    0: (1051, 867),
    1: (862, 678),
    2: (674, 486),
    3: (482, 293),
    4: (289, 102),
    5: (1005, 818),
    6: (811, 622),
    7: (617, 437),
}
PLATES = [63, 65, 67, 69, 71, 73, 75, 77]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(cache):
    meta = json.loads((HERE / "sources.json").read_text())
    result = {}
    for tag, entry in meta.items():
        path = cache / entry["path"]
        if not path.is_file() or sha(path) != entry["sha256"]:
            raise ValueError(f"Expected {entry['sha256']} for {path}")
        image = cv.imread(str(path), cv.IMREAD_GRAYSCALE if tag.isnumeric() else cv.IMREAD_COLOR)
        if entry.get("rotate"):
            image = cv.rotate(image, cv.ROTATE_90_CLOCKWISE)
        result[int(tag) if tag.isnumeric() else tag] = image
    return result


def project(img, points, w, h):
    box = np.float32(points).reshape(-1, 2)
    H = cv.getPerspectiveTransform(box, np.float32([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]]))
    return cv.warpPerspective(img, H, (w, h), flags=cv.INTER_CUBIC)


def glass(src, section, column, w, h):
    bottom, top = BASE[section]

    def ends(y):
        if section <= 4:
            a, b = [(107, 164), (179, 237), (251, 307), (324, 381)][column]
            dx = (1051 - y) * 0.0042
            return a + dx + 0.5, b + dx - 0.5
        a, b = [(456, 513), (530, 587), (603, 660), (677, 734)][column]
        return a + 0.4, b - 0.4

    # The split crosses the seated bishops. This is the only two-part plate.
    if section == 4:
        at = 163
        k = round((at - top) * h / (bottom - top))
        actual = np.vstack(
            [
                glass_top_of_council(src, column, w, k),
                project(
                    src[73],
                    [ends(at)[0], at, ends(at)[1], at, ends(bottom)[1], bottom, ends(bottom)[0], bottom],
                    w,
                    h - k,
                ),
            ]
        )
    else:
        par = column * 0.49 if section <= 4 else -0.55 * column
        top += par
        bottom += par
        actual = project(
            src[73],
            [ends(top)[0], top, ends(top)[1], top, ends(bottom)[1], bottom, ends(bottom)[0], bottom],
            w,
            h,
        )
    return actual


def glass_top_of_council(src, col, w, h):
    a, b = [(456, 513), (530, 587), (603, 660), (677, 734)][col]
    return project(src[73], [a, 1011, b, 1011, b, 1066, a, 1066], w, h)


def cartoon(src, section, column, w, h):
    art = ART.get(section, [None] * 4)[column]
    if art is None:
        return None
    n, *pts = art
    return project(src[n], pts, w, h)


if __name__ == "__main__":
    import sys

    folder = Path(sys.argv[1])
    book = {}
    for n in PLATES:
        photo = folder / f"surveyLights/q{n}.jpg"
        book[n] = {
            "path": str(photo.relative_to(folder)),
            "page": ARTICLE.format(n),
            "sha256": sha(photo),
            "rotate": n in [63, 69, 71, 75, 77],
        }
    for label, fn, url in [
        ("current", "aisle/of26.jpg", EXHIBIT),
        ("himetop", "tecla/hime-1.jpg", "https://himetop.wikidot.com/six-physicians-portraits"),
    ]:
        book[label] = {"path": fn, "page": url, "sha256": sha(folder / fn)}
    (HERE / "sources.json").write_text(json.dumps(book, indent=2) + "\n")
