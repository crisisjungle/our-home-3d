"""Unwrap the southwest drum from Jebulon's CC0 street photograph.

Run with --photos PATH containing m5_4-raw.jpg. All coordinates refer to
the unscaled original. The twelve corbels, rails and recesses are separate
geometry. Reuse adjacent unoccupied courses behind their footprints, never
a second copy of the projected object and its original shadow.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
DEST = HERE.parents[2] / "web/europe/domes/fiore"


def extract(folder, dest):
    source = next(p for p in json.loads((HERE / "photographs.json").read_text()) if p["id"] == "m5_4-raw")
    filename = folder / (source["id"] + ".jpg")
    assert hashlib.sha256(filename.read_bytes()).hexdigest() == source["sha256"]
    with Image.open(filename) as image:
        assert list(image.size) == source["frame"]
        raw = np.asarray(image.convert("RGB"))

    page = np.zeros((768, 1024, 3), np.uint8)
    layout = {}

    def patch(name, target, corners):
        x, y, w, h = target
        quad = np.array(corners, np.float32).reshape(4, 2)
        rect = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
        matrix = cv2.getPerspectiveTransform(quad, rect)
        sample = cv2.warpPerspective(raw, matrix, (w, h), flags=cv2.INTER_CUBIC)
        layout[name] = target
        data = page[y:y+h, x:x+w]
        data[:] = sample
        return data, matrix

    # The finishing strip below the gutter and the row of projecting
    # stones are at different heights. Derive the course boundaries on
    # the wall rather than stretching the short brick crop to the lip.
    face, matrix = patch("blocks", [8, 8, 1008, 285],
                         [1413,2389, 2368,2498, 2366,2739, 1412,2635])
    # Project the actual bounding boxes of casts and their sun shadows.
    # Backfill from strips of the same wall above this row. Keep the two
    # level offsets below and the concentration of unrepaired sockets.
    def fill(corners, dx, dy):
        q = np.float32(corners).reshape(1, -1, 2)
        xy = cv2.perspectiveTransform(q, matrix)[0].round().astype(int)
        mask = np.zeros(face.shape[:2], np.uint8)
        cv2.fillConvexPoly(mask, xy, 255)
        alpha = (cv2.GaussianBlur(mask, (7, 7), 1.3).astype(float) / 255)[..., None]
        replica = cv2.warpAffine(face, np.float32([[1,0,dx],[0,1,dy]]),
                                (face.shape[1], face.shape[0]), borderMode=cv2.BORDER_REFLECT)
        face[:] = (face * (1 - alpha) + replica * alpha).round()

    # The upper slit and the openings in the brickwork remain empty in
    # the render. The support row does not have a uniform pitch.
    fill([2174,2526, 2227,2531, 2222,2598, 2175,2592], 124, 0)
    centers = [(258,257),(340,267),(422,277),(505,289),(584,302),(665,310),
               (742,320),(821,331),(897,341),(974,347),(1035,356),(1118,364)]
    for j, (u, v) in enumerate(centers):
        a, b = u + 1200, v + 2240
        fill([a-31,b-8, a+26,b-3, a+57,b+64, a-25,b+45], (22,-11,37,-24)[j%4], 77)
    gutter, _ = patch("gutter", [8,309,1008,77], [1400,2299, 2375,2416, 2373,2470, 1399,2355])
    # Six projecting stones and the small opening below the lowest
    # course have relief too. Keep the continuous render beneath them.
    source_strip = gutter.copy()
    for left, right, sample in [(109,143,165), (365,394,417), (540,600,445),
                                (702,736,655), (795,825,840), (874,908,922)]:
        n = right - left
        dx = np.arange(n)
        mix = np.minimum(1, np.minimum(dx, n-1-dx)/5)[None, :, None]
        gutter[:,left:right] = np.rint(gutter[:,left:right]*(1-mix) +
                                        source_strip[:,sample:sample+n]*mix)
    patch("westPier", [8,402,66,356], [1293,2614, 1371,2621, 1371,3064, 1293,3058])
    patch("southPier", [90,402,66,356], [2425,2739, 2499,2744, 2499,3159, 2425,3152])
    # Fields down the two exposed sides of the corner pilaster.
    patch("turn", [172,402,66,356], [1227,2634, 1290,2614, 1290,3058, 1227,3079])
    patch("mouldings", [254,402,468,118], [1481,3124, 1817,3156, 1818,3254, 1483,3224])
    patch("cornerBase", [739,402,120,122], [1297,3065, 1378,3073, 1378,3164, 1296,3157])
    patch("head", [875,402,140,118], [1449,2504, 1470,2506, 1472,2523, 1448,2520])
    patch("pierFoot", [254,536,292,214], [1229,2315, 1305,2296, 1302,2609, 1222,2628])
    patch("slate", [562,536,344,80], [1743,2324, 1967,2355, 1967,2398, 1742,2372])
    patch("cotto", [562,632,344,118], [1553,2132, 1750,2157, 1749,2260, 1550,2237])
    patch("sill", [922,536,92,214], [1508,2665, 1523,2667, 1524,2782, 1508,2782])
    for x, y, w, h in layout.values():
        sample = page[y:y+h, x:x+w]
        page[y-7:y+h+7, x-7:x+w+7] = np.pad(sample, ((7,7),(7,7),(0,0)), mode="edge")
    dest.mkdir(parents=True, exist_ok=True)
    Image.fromarray(page).save(dest / "tamburo.webp", quality=92, method=6)
    (dest / "tamburo.json").write_text(json.dumps(layout, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=DEST)
    args = parser.parse_args()
    extract(args.photos, args.output)
