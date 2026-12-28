"""Extract masonry, glass and relief panels from five licensed street views.

Run in an external study directory with v7.jpg, v24.jpg, v25.jpg, v31.jpg, v72.jpg and v72original.jpg.
This preserves the full 960 × 1440 close-up in the upper left and samples
corresponding stone courses in the paired oblique views. No sky, vendors,
moving cars, or pedestrians are projected onto the church.
"""

import argparse
import hashlib
import itertools
import json
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
CREDITS = json.loads((HERE / "media.json").read_text())
WEB = HERE.parents[3] / "web/europe/prague/svSouth"


def read(folder, n):
    p = folder / f"v{n}.jpg"
    info = CREDITS[str(n)]
    assert hashlib.sha256(p.read_bytes()).hexdigest() == info["sha256"]
    im = cv2.imread(str(p))
    assert im.shape[:2][::-1] == tuple(info["size"])
    return im


def surface(folder):
    out = np.zeros((1536, 1536, 3), np.uint8)
    out[:1440, :960] = read(folder, 25)
    west = read(folder, 7)
    east = read(folder, 72)
    high = read(folder, "72original")
    portal = read(folder, 24)
    side = read(folder, 31)
    # A tram wire crosses the two carved supports. A 3-pixel strip is
    # reconstructed from the adjacent texture of the same relief in v72.
    for q in range(181, 287):
        wire = round(714.1 + 0.164 * (q - 198))
        for k in [-1, 0, 1]:
            east[wire + k, q] = cv2.addWeighted(
                east[wire - 2 : wire - 1, q : q + 1],
                (2 - k) / 4,
                east[wire + 2 : wire + 3, q : q + 1],
                (2 + k) / 4,
                0,
            )[0, 0]

    def put(im, x, y, w, h, q, gain=1):
        H = cv2.getPerspectiveTransform(np.float32(q), np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
        pix = cv2.warpPerspective(im, H, (w, h), flags=cv2.INTER_LANCZOS4)
        pix = cv2.addWeighted(pix, 1.19, cv2.GaussianBlur(pix, (7, 7), 1.3), -0.19, 0)
        out[y : y + h, x : x + w] = np.clip(pix.astype("f") * gain, 0, 255).round().astype("u1")

    # Ionic and Corinthian capitals of the actual southwestern pier.
    put(side, 970, 8, 272, 182, [[82, 286], [120, 299], [117, 320], [81, 307]], [1.191, 1.086, 1.023])
    put(west, 1250, 8, 277, 182, [[175, 290], [214, 314], [203, 343], [173, 330]], [1.19, 1.16, 1.126])
    # Tall glass, upper caryatid, lower grille.
    put(west, 970, 200, 173, 431, [[9, 441], [53, 429], [41, 584], [2, 593]], [0.771, 1.021, 1.147])
    put(east, 1152, 200, 84, 431, [[215, 710], [229, 711], [224, 748], [212, 749]], 1.19)
    put(east, 1242, 200, 84, 431, [[260, 690], [274, 693], [267, 732], [256, 731]], 1.12)
    put(west, 1334, 200, 192, 431, [[11, 458], [51, 449], [43, 577], [3, 587]], [0.654, 0.814, 1.043])
    # Jointed plinth, dark blue basement window and wrought iron.
    # Tower and church share this plinth. Extract each of the eight
    # individual courses between the doorway and the nave, including
    # tooled and smooth finishes and the shadow under the drip.
    seams = [249, 344, 436, 531, 629, 728, 825, 923, 1024]
    for idx, (y, Y) in enumerate(itertools.pairwise(seams)):
        x = [197, 235, 181, 189, 231, 235, 240, 246][idx]
        put(
            portal,
            970 + 280 * (idx // 4),
            642 + 79 * (idx % 4),
            276,
            79,
            [[3, y], [x, y], [x, Y], [3, Y]],
            [0.797, 0.902, 1.029],
        )
    put(east, 970, 968, 202, 425, [[87, 1130], [103, 1125], [94, 1197], [76, 1199]], 1.19)
    # Pilaster capital and the carved cartouche above a standard opening.
    put(side, 1182, 968, 344, 243, [[148, 317], [197, 336], [194, 390], [146, 373]], [1.197, 1.117, 1.057])
    put(east, 1182, 1220, 344, 300, [[128, 716], [183, 690], [183, 742], [128, 768]], 1.048)
    # Patinated folded sheet on the transept, plus the actual statue
    # from the full-resolution 2015 file, with no sky on the silhouette.
    put(high, 4, 1448, 948, 81, [[563, 1137], [570, 1140], [578, 1156], [568, 1152]], [1.078, 1.135, 1.015])
    put(high, 970, 1400, 199, 128, [[530, 1009], [580, 1009], [580, 1101], [530, 1101]], 1.031)
    # Edge bleed keeps small mouldings clear at mip transitions.
    gap = (out.max(axis=2) == 0).astype("u1")
    halo = cv2.dilate(1 - gap, np.ones((7, 7), np.uint8)) * gap
    return cv2.inpaint(out, halo, 3, cv2.INPAINT_TELEA)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--photos", type=Path, required=True)
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    atlas = surface(args.photos)
    out = WEB / "ornament.webp"
    if args.write:
        assert cv2.imwrite(str(out), atlas, [cv2.IMWRITE_WEBP_QUALITY, 94])
    psnr = cv2.PSNR(atlas, cv2.imread(str(out)))
    assert psnr > 33
    print(out.stat().st_size, round(psnr, 2))
