"""Cross-season RoMa matches on the upper pool's northern cut bank.

All rectangles are in raw pixels of CC images. No video frames are
used by this reconstruction. Use the full calibration only to choose
the crops, not to force a measured position after matching.
"""

import argparse
import os
from itertools import combinations
from pathlib import Path

from alcove_match import check, model, save
from tooth_views import IMAGES

WORK = Path(os.environ.get("PEAT_WORK", "work/peat"))
WIDE = {
    32: (2350, 972, 4032, 1992),
    36: (1958, 1996, 3652, 2901),
    99: (2135, 1975, 4484, 3182),
    24: (1650, 1544, 4392, 2742),
    76: (1774, 1322, 3146, 2078),
}
WEST = {
    32: (2340, 1020, 3448, 1758),
    36: (1960, 2078, 2977, 2756),
    99: (2048, 1990, 3518, 2970),
    24: (1738, 1624, 3046, 2496),
    76: (1770, 1407, 2544, 1923),
}
BROW = {
    32: (2770, 1038, 3997, 1856),
    36: (2301, 2034, 3321, 2714),
    99: (2630, 2048, 4178, 3080),
    24: (2272, 1648, 3682, 2588),
    76: (2090, 1378, 2864, 1894),
}
FOOT = {
    32: (2901, 1274, 4032, 2028),
    36: (2448, 2225, 3453, 2895),
    99: (2788, 2240, 4270, 3228),
    24: (2420, 1730, 4139, 2752),
    76: (2112, 1490, 3033, 2104),
}


def pairs():
    for label, crop in [("west", WEST), ("foot", FOOT), ("brow", BROW), ("wide", WIDE)]:
        for i, j in combinations((99, 24, 32, 76, 36), 2):
            yield i, j, crop[i], crop[j], WORK / f"{label}-{i}-{j}.npz"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--device", default="cpu", choices=["mps", "cpu", "cuda"])
    args = parser.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    photos = {k: check(*IMAGES[k]) for k in WIDE}
    net = model(args.device, size=(448, 672), up=(616, 924))
    for i, j, u, v, f in pairs():
        if not f.exists():
            save(net, f, photos[i], photos[j], u, v)
