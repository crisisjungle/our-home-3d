"""Measure the dry part of the island below the footbridge.

All crops are native horizontal/vertical pixel bounds. Include two
side-on views, two downstream anchors, other stream levels and two
additional downstream cameras for checks. Do not count multiple crops
of one photo as new stations, or estimate stone range from falling water.
"""

import json
from itertools import combinations
from pathlib import Path

from alcove_match import check, model, save
from basin_match import IMAGES

DIR = Path("work/brink16")
CROPS = json.loads(Path(__file__).with_name("nose-crops.json").read_text())
CAMERAS = [24, 76, 83, 84, 106, 35, 23, 68]


def pairs():
    for label in ("spur", "bench", "face"):
        layout = CROPS[label]
        for a, b in combinations(CAMERAS, 2):
            if a in (35, 23, 68):
                continue
            if b in (23, 68) and label == "face":
                continue
            if label == "face" and not (a <= 76 or b == 106):
                continue
            yield label, a, b, layout[str(a)], layout[str(b)]


if __name__ == "__main__":
    from argparse import ArgumentParser

    p = ArgumentParser(description=__doc__)
    p.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    a = p.parse_args()
    DIR.mkdir(exist_ok=True, parents=True)
    net = model(a.device)
    paths = {k: check(*IMAGES[k]) for k in CAMERAS}
    for label, i, j, b1, b2 in pairs():
        path = DIR / f"{label}-{i}-{j}.npz"
        if not path.exists():
            save(net, path, paths[i], paths[j], b1, b2)
