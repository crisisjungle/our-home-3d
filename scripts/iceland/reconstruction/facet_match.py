"""Two-way registration for the lichen-covered south wall of the upper fall.

The three close, portrait-oriented cuts resolve individual fracture
intersections. Use broad cuts for the relative pose, then remeasure the
overhang separately. Never count a crop as a new camera. Photos #24,
#83, #106 and #108 are not matched or optimized in this pass.
"""

import argparse
from itertools import combinations
from pathlib import Path

from alcove_match import check, model, save
from tooth_views import IMAGES

DIR = Path("work/gable26")
CLOSE = (32, 36, 99, 76)
FIXED = (135, 84, 145)
ORIGINS = {
    32: (450, 850),
    36: (0, 2050),
    99: (0, 1800),
    76: (500, 1450),
    135: (300, 1250),
    84: (1500, 1700),
    145: (3550, 850),
}
# (top left, bottom right), relative to the recorded sensor origins.
PORTRAIT = {
    32: (65, 54, 762, 985),
    36: (0, 95, 665, 1148),
    99: (0, 237, 600, 1675),
    76: (58, 6, 662, 904),
    135: (210, 83, 1098, 1262),
    84: (20, 18, 481, 435),
    145: (0, 55, 451, 753),
}
PIECE = {
    32: (219, 98, 743, 742),
    36: (0, 100, 624, 902),
    99: (0, 268, 532, 1255),
    76: (152, 62, 648, 599),
    135: (398, 176, 1116, 991),
    84: (108, 108, 524, 369),
    145: (-45, 134, 417, 713),
}


def crop(k, atlas):
    x, y = ORIGINS[k]
    l, t, r, b = atlas[k]
    return [l + x, t + y, r + x, b + y]


def pairs():
    for tag, atlas in [("bank", PORTRAIT), ("lip", PIECE)]:
        for a, b in combinations(CLOSE + FIXED, 2):
            if tag == "lip" and a in FIXED:
                continue
            yield a, b, crop(a, atlas), crop(b, atlas), DIR / f"{tag}-{a}-{b}.npz"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    args = parser.parse_args()
    DIR.mkdir(parents=True, exist_ok=True)
    net = model(args.device, (672, 490), (1008, 728))
    images = {k: check(*IMAGES[k]) for k in CLOSE + FIXED}
    for a, b, x, y, dest in pairs():
        if not dest.exists():
            save(net, dest, images[a], images[b], x, y)
