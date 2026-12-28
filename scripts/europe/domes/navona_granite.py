"""Trace all four Agonale faces. Read unedited Wikimedia originals.

Run with --photos DIR [--write]. See navona_sources.json (riv3-raw,
obp13-raw, glyph2-raw) and photographs.json (d3_2-raw). The north side
is backlit and indistinct, particularly the text. Never composite the
letters of another face into a damaged or unreadable panel.
"""

import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[2] / "web/europe/domes/navona"
sources = json.loads((HERE / "navona_sources.json").read_text())
sources["d3_2-raw"] = next(
    r for r in json.loads((HERE / "photographs.json").read_text()) if r["id"] == "d3_2-raw"
)

# Left-to-right as seen from the street, west, north, east, south
# on the texture sheet. TL/TR/BR/BL. Raw coordinates after EXIF orientation.
# Wide empty margins at the very bottom of the east inscription are
# omitted to exclude palm fronds. Brick, sky and adjacent carvings stay out.
FACES = {
    # West, daryl_mitchell, photographed with the serpent below the text.
    "riv3-raw": (
        ((1412, 251), (1522, 240), (1604, 1580), (1315, 1605)),
        ((1131, 1970), (1746, 1920), (1766, 2265), (1100, 2308)),
        0.92,
    ),
    # North, MumblerJamie, the church is at the right.
    "obp13-raw": (
        ((1542, 545), (1612, 545), (1629, 1737), (1515, 1737)),
        ((1472, 1939), (1673, 1939), (1673, 2069), (1473, 2069)),
        3.1,
    ),
    # East, Jean-Pol GRANDMONT, the church is directly behind the column.
    "d3_2-raw": (
        ((2937, 263), (3007, 263), (3267, 1549), (3121, 1553)),
        ((3119, 1814), (3393, 1805), (3422, 1980), (3146, 1985)),
        1.03,
    ),
    # South, Krzysztof Golik. The palm is to the right of the tiara.
    "glyph2-raw": (
        ((1039, 818), (1162, 823), (1194, 2925), (1006, 2923)),
        ((942, 3261), (1267, 3262), (1265, 3484), (941, 3484)),
        1.43,
    ),
}


def source(key, folder):
    path = folder / (key + ".jpg")
    meta = sources[key]
    if hashlib.sha256(path.read_bytes()).hexdigest() != meta["sha256"]:
        raise ValueError(f"Expected {meta['url']}")
    image = cv2.imread(str(path))
    if tuple(meta.get("size", meta.get("frame"))) != image.shape[1::-1]:
        raise ValueError(f"Check EXIF orientation of {path}")
    return image


def rect(image, points, w, h, taper):
    # Homography to a physical trapezoid, then sample rays across the true
    # width at each station. A map to a rectangle would stretch the upper
    # cartouches, even for a nearly orthogonal camera.
    target = [(-taper, 0), (taper, 0), (1, 1), (-1, 1)]
    transform = cv2.getPerspectiveTransform(np.float32(target), np.float32(points))
    v, u = np.mgrid[0 : 1 : complex(0, h), -1 : 1 : complex(0, w)]
    xy = cv2.perspectiveTransform(np.float32(np.dstack([u * (taper + (1 - taper) * v), v])), transform)
    return cv2.remap(image, xy, None, cv2.INTER_CUBIC)


def level(im, gain, target):
    # Preserve raw marks and repairs; remove the four plates' different
    # colour casts and the lowest frequency shading before city lighting.
    image = im.astype(np.float32)
    med = np.median(image, axis=(0, 1))
    low = cv2.GaussianBlur(image, (0, 0), 25)
    delta = (image - med) - 0.76 * (low - med)
    rgb = np.array(target)[::-1] + gain * (0.67 * delta + 0.33 * delta.mean(2, keepdims=True))
    return np.uint8(np.clip(np.rint(rgb), 0, 255))


def render(folder):
    img = np.empty((2304, 768, 3), np.uint8)
    for index, (key, (shaft, tablet, gain)) in enumerate(FACES.items()):
        p = source(key, folder)
        a = level(rect(p, shaft, 168, 1640, 0.844 / 1.3462), gain, (167, 151, 146))
        b = level(rect(p, tablet, 360, 296, 1), gain, (145, 128, 119))
        x = index * 192
        img[:1664, x : x + 192] = np.pad(a, ((12, 12), (12, 12), (0, 0)), mode="edge")
        x = 384 * (index % 2)
        y = 1664 + 320 * (index // 2)
        img[y : y + 320, x : x + 384] = np.pad(b, ((12, 12), (12, 12), (0, 0)), mode="edge")
    return img


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos", type=Path, required=True)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    path = SITE / "obelisco.webp"
    decoded = render(args.photos)
    ok, data = cv2.imencode(".webp", decoded, [cv2.IMWRITE_WEBP_QUALITY, 92])
    assert ok
    if args.write:
        path.write_bytes(data.tobytes())
    saved = cv2.imread(str(path))
    assert saved.shape == decoded.shape and cv2.PSNR(saved, decoded) > 31
    print(
        path.name, saved.shape[1::-1], path.stat().st_size, "bytes", round(cv2.PSNR(saved, decoded), 2), "dB"
    )
