"""Static ties on either side of the small northern step.

Crops are in full-resolution native pixels. The moving water in the
neck will subsequently be rejected. The repeated crops are not cameras.
"""

import argparse
import json
from itertools import combinations
from pathlib import Path

from alcove_match import check, model, save
from tooth_views import IMAGES

DIR = Path("work/throat17")
CROPS = json.loads(Path(__file__).with_name("throat-crops.json").read_text())
CAMS = [24, 76, 32, 36, 99, 106, 84, 83, 145]


def pairs():
    for label in ("wall", "fork", "arch", "tip", "elbow"):
        r = CROPS[label]
        for a, b in combinations([*CAMS, 68], 2):
            if b == 68 and (a == 145 or label not in ("wall", "elbow", "arch")):
                continue
            if b == 145 and (a not in [106, 84, 83, 32] or label in ("wall", "arch", "elbow")):
                continue
            if b == 83 and a in [36, 99] and label not in ("wall", "fork"):
                continue
            if b == 84 and a in [36, 99] and label not in ("wall", "fork"):
                continue
            yield label, a, b, r[str(a)], r[str(b)], DIR / f"{label}-{a}-{b}.npz"


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    p.add_argument(
        "--extra", action="store_true", help="only additional cliff window and external checks"
    )
    a = p.parse_args()
    DIR.mkdir(exist_ok=True, parents=True)
    net = model(a.device, size=(560, 560), up=(784, 784))
    photos = {k: check(*IMAGES[k]) for k in [*CAMS, 68]}
    for label, i, j, u, v, f in pairs():
        if a.extra and j != 68 and label != "elbow":
            continue
        if not f.exists():
            save(net, f, photos[i], photos[j], u, v)
