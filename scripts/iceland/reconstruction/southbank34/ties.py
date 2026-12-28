"""Match the lower fall's broken turf using original pixels.
Do not mix the original rectangular crops with centre-fit thumbnails.
"""

import argparse
from itertools import combinations
from pathlib import Path

import numpy as np
from alcove_match import check, model, save
from basin_match import IMAGES
from PIL import Image

W = Path("work/tides34")
LOC = W / "ties"
# Screenspace in a 1920 by 1080 view; only compute exact image boxes
# at this point. Do not crop or resize any actual source beforehand.
RECTANGLES = {
    "face": {
        83: (0, 323, 615, 938),
        84: (0, 425, 635, 1060),
        35: (0, 356, 652, 1008),
        68: (175, 51, 800, 676),
        137: (0, 315, 600, 915),
        23: (0, 139, 543, 682),
        106: (0, 343, 546, 889),
        114: (0, 436, 637, 1073),
    },
    "crag": {
        83: (133, 532, 518, 917),
        84: (202, 566, 617, 981),
        35: (119, 548, 553, 982),
        68: (435, 308, 752, 625),
        137: (159, 485, 595, 921),
        23: (0, 289, 397, 686),
        106: (0, 568, 419, 987),
        114: (68, 640, 502, 1074),
    },
    "brow": {
        83: (0, 378, 357, 735),
        84: (0, 430, 379, 809),
        35: (0, 389, 387, 776),
        68: (141, 128, 556, 543),
        137: (0, 322, 387, 709),
        23: (0, 173, 279, 452),
    },
    "lip": {
        83: (85, 452, 339, 706),
        84: (150, 546, 433, 829),
        35: (87, 477, 378, 768),
        68: (391, 244, 636, 489),
    },
}
FIT = (83, 84, 35, 68)
CHECK = (137, 23, 106, 114)


def native(k, rect):
    with Image.open(IMAGES[k][0]) as photo:
        w, h = photo.size
    xy = np.array(rect).reshape(2, 2)
    box = np.rint((xy - [960, 540]) * (w / 1920.0) + [0.5 * w, 0.5 * h]).astype(int)
    assert np.all((box >= 0) & (box <= [w, h]))
    return tuple(box.flatten().tolist())


def pairs():
    for name, boxes in RECTANGLES.items():
        for i, j in combinations(boxes, 2):
            if i in CHECK or (j in CHECK and i not in (83, 84)) or (name == "brow" and j == 23):
                continue
            yield (
                LOC / f"{name}_{i}_{j}.npz",
                i,
                j,
                native(i, boxes[i]),
                native(j, boxes[j]),
            )


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    args = args.parse_args()
    LOC.mkdir(exist_ok=True, parents=True)
    images = {k: check(*IMAGES[k]) for k in FIT + CHECK}
    net = None
    for path, i, j, a, b in pairs():
        if path.exists():
            with np.load(path) as d:
                assert np.all(d["a"] == a) and np.all(d["b"] == b)
            continue
        if net is None:
            net = model(args.device, (560, 560), (784, 784))
        save(net, path, images[i], images[j], a, b)


if __name__ == "__main__":
    main()
