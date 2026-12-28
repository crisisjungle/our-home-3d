"""Local cross-season matches on the mossy southern pier.

Boxes refer to native sensor pixels, before radial correction.
Use the low-flow frontal view and the three south-bank walks.
"""

import json
from itertools import combinations
from pathlib import Path

from alcove_match import check, model, save
from tooth_views import DIR, IMAGES

CROPS = json.loads(Path(__file__).with_name("tooth-crops.json").read_text())
PHOTOS = [32, 36, 99, 24, 76, 145, 106, 68, 83]


def pairs():
    for label, r in CROPS.items():
        for a, b in combinations(PHOTOS, 2):
            if b == 83 and a not in (68, 106):
                continue
            if label == "lean" and (a in (76, 145) or b in (145, 83)):
                continue
            if label == "ridge" and (b == 83 or (a == 145 and b != 106)):
                continue
            if b == 145 and a in (24, 76, 99):
                continue
            yield a, b, r[str(a)], r[str(b)], DIR / f"{label}-{a}-{b}.npz"


def control_pairs():
    groups = json.loads(Path(__file__).with_name("tooth-control.json").read_text())
    for label, r in groups.items():
        for a in (32, 36, 99):
            for b in (
                [76, 135, 84] if label in ("west", "heel") else [24, 76, 83, 84, 106]
            ):
                yield a, b, r[str(a)], r[str(b)], DIR / f"{label}-{a}-{b}.npz"


if __name__ == "__main__":
    from argparse import ArgumentParser

    p = ArgumentParser(description=__doc__)
    p.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    p.add_argument("--controls", action="store_true")
    arg = p.parse_args()
    DIR.mkdir(exist_ok=True, parents=True)
    net = model(arg.device, size=(560, 560), up=(784, 784))
    paths = {k: check(*IMAGES[k]) for k in [*PHOTOS, 135, 84]}
    for i, j, u, v, f in control_pairs() if arg.controls else pairs():
        if not f.exists():
            save(net, f, paths[i], paths[j], u, v)
