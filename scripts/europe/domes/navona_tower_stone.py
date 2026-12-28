"""Rectify details of the paired bell towers and Borromini's attic.

Run from the cache with d3_0-raw.jpg (Wilfredo Rodríguez, CC0) from
photographs.json. All crop coordinates below are in that 8369 x 7774 file
or relative to areas of it. Keep this atlas separate from the other churches.
"""

import argparse
import json
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[2] / "web/europe/domes/navona"


def source():
    row = next(r for r in json.loads((HERE / "photographs.json").read_text()) if r["id"] == "d3_0-raw")
    f = Path("d3_0-raw.jpg")
    if sha256(f.read_bytes()).hexdigest() != row["sha256"]:
        raise ValueError(f"Expected {row['url']}")
    image = cv2.imread(str(f))
    assert image.shape[:2] == (7774, 8369)
    return image


def strip(im, lines, width, height):
    """Follow cornice edges independently. Straight crops cut through the stones."""
    t = np.asarray(lines)
    x = np.linspace(t[0, 0], t[-1, 0], width)
    top, bottom = PchipInterpolator(t[:, 0], t[:, 1:])(x).T
    y = top + np.linspace(0, 1, height)[:, None] * (bottom - top)
    return cv2.remap(im, np.broadcast_to(x, y.shape).astype("f"), y.astype("f"), cv2.INTER_CUBIC)


def quad(im, corners, width, height):
    rect = ((0, 0), (width - 1, 0), (width - 1, height - 1), (0, height - 1))
    m = cv2.getPerspectiveTransform(np.float32(corners), np.float32(rect))
    return cv2.warpPerspective(im, m, (width, height), flags=cv2.INTER_CUBIC)


def stone(im, target=184, contrast=1.0):
    # The source is backlit. Retain small scale colour variation, while the
    # azimuth-dependent term comes from the lighting of the model.
    f = im.astype(float)
    a = np.median(f, axis=(0, 1), keepdims=True)
    return np.clip((f - a) * contrast + target * np.array([0.98, 0.998, 1.01]), 0, 255).astype("uint8")


def cuts(img):
    s = img[979:3989, 2390:3660]
    n = img[960:3980, 6148:7347]
    rail = img[3550:4564, 3350:4460]
    yield "shaft", stone(quad(s, [(268, 719), (322, 735), (339, 1327), (272, 1324)], 76, 610), 185, 0.82)
    yield "arrises", stone(s[2062:2864, 239:317], 175, 1.24)
    yield "capital", stone(quad(s, [(412, 650), (475, 625), (503, 753), (430, 740)], 101, 143), 148, 1.10)
    yield "leaf", stone(quad(n, [(311, 1871), (422, 1884), (410, 2004), (321, 2004)], 143, 134), 151, 1.04)
    yield "console", stone(quad(s, [(591, 131), (733, 180), (735, 283), (591, 257)], 191, 137), 176)
    # Each heraldic relief has a different pair of figures. Leave their
    # silhouettes in source coordinates to drive the three separate carvings.
    yield "armsS", stone(img[2660:3260, 2720:3208], 158, 1.04)
    yield "armsN", stone(img[2670:3268, 6495:7001], 154, 1.06)
    yield (
        "band",
        stone(
            strip(
                n,
                [(533, 1552, 1658), (609, 1540, 1657), (703, 1543, 1661), (774, 1552, 1674), (799, 1558, 1681)],
                370,
                132,
            ),
            166,
            1.09,
        ),
    )
    yield "eggs", stone(quad(s, [(217, 1620), (333, 1622), (335, 1657), (224, 1659)], 130, 42), 152, 1.18)
    yield (
        "attic",
        stone(
            strip(rail, [(312, 658, 796), (462, 704, 846), (682, 735, 877), (838, 758, 889)], 516, 137), 184, 1.19
        ),
    )
    yield (
        "lip",
        stone(
            strip(
                rail,
                [(245, 257, 299), (395, 314, 355), (552, 351, 390), (798, 390, 426), (920, 399, 434)],
                657,
                62,
            ),
            158,
        ),
    )
    yield (
        "foot",
        stone(
            strip(rail, [(305, 434, 472), (457, 486, 517), (623, 506, 554), (873, 542, 584)], 512, 47), 168, 0.93
        ),
    )
    yield "post", stone(rail[147:355, 92:172], 174)
    yield "baluster", stone(rail[379:464, 432:448], 167, 0.9)
    # The darker north opening has a visible hanging hand and ironwork.
    # The clock on the south side has a numbered inner band instead.
    yield "dialS", img[3890 + 136 : 3890 + 438, 2580 + 278 : 2580 + 500]
    yield "dialN", img[3890 + 142 : 3890 + 444, 6400 + 283 : 6400 + 505]
    yield "jamb", stone(rail[462:797, 100:155], 188, 1.04)
    yield "well", stone(s[1051:1346, 541:622], 124, 0.87)


def atlas(im, width=1170, pad=10):
    canvas = np.zeros((2400, width, 3), dtype=np.uint8)
    pos = {}
    x = y = previous = 0
    for key, cut in sorted(cuts(im), key=lambda item: -item[1].shape[0]):
        h, w = cut.shape[:2]
        if x + w + 2 * pad > width:
            y += previous
            x = previous = 0
        extra = np.pad(cut, ((pad, pad), (pad, pad), (0, 0)), mode="edge")
        canvas[y : y + h + pad * 2, x : x + w + pad * 2] = extra
        pos[key] = [x + pad, y + pad, w, h]
        x += w + pad * 2
        previous = max(previous, h + pad * 2)
    return canvas[: y + previous], pos


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--write", action="store_true")
    args = cli.parse_args()
    image, cuts = atlas(source())
    w, h = image.shape[1], image.shape[0]
    record = {"size": [w, h], "cuts": cuts}
    if args.write:
        if not cv2.imwrite(str(OUTPUT / "rainaldi.webp"), image, [cv2.IMWRITE_WEBP_QUALITY, 94]):
            raise OSError("rainaldi.webp")
        (OUTPUT / "rainaldi.json").write_text(json.dumps(record, indent=2) + "\n")
    seen = cv2.imread(str(OUTPUT / "rainaldi.webp"))
    assert seen.shape == image.shape
    assert record == json.loads((OUTPUT / "rainaldi.json").read_text())
    error = np.mean(np.abs(seen.astype(float) - image))
    print(len(cuts), "regions", image.shape, "decoded MAE", round(float(error), 3))
    assert error < 5


if __name__ == "__main__":
    main()
