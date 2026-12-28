"""Bidirectional image measurements of two foreground stacks.
Boxes are in native pixels, order (left, top, right, bottom)."""

import os
from itertools import combinations
from pathlib import Path

import numpy as np
from alcove_match import check, model, save
from basin_match import IMAGES

BASE = Path(os.environ.get("TRAIL34", "work/trail34"))
RECT = {
    "corner": {
        84: (0, 2030, 890, 2920),
        68: (459, 1010, 1279, 1830),
        83: (0, 1660, 1540, 3200),
        35: (0, 2035, 1050, 3085),
    },
    "face": {
        84: (0, 2215, 565, 2780),
        68: (574, 1135, 1102, 1663),
        35: (40, 2140, 710, 2810),
    },
    "side": {
        84: (0, 2060, 1300, 3360),
        68: (50, 940, 1360, 2250),
        83: (0, 1480, 2250, 3730),
    },
}


def pairs():
    for name, rect in RECT.items():
        for i, j in combinations(rect, 2):
            yield BASE / f"{name}_{i}_{j}.npz", i, j, rect[i], rect[j]


def run():
    images = {k: check(*IMAGES[k]) for k in [68, 83, 84, 35]}
    net = None
    BASE.mkdir(parents=True, exist_ok=True)
    for path, i, j, a, b in pairs():
        if path.is_file():
            with np.load(path) as d:
                assert np.all(d["a"] == a) and np.all(d["b"] == b)
            continue
        if net is None:
            net = model("cpu", (560, 560), (784, 784))
        save(net, path, images[i], images[j], a, b)


if __name__ == "__main__":
    run()
