"""Match the humid margin below the overhang in six registered views.

Use the same two-way correspondence model as facet_match.py with a
tighter crop below the slab. The crop is not an additional sensor.
All coordinates are in the native sensor images.
"""

import argparse
from itertools import combinations
from pathlib import Path

from alcove_match import check, model, save
from tooth_views import IMAGES

D = Path("work/edge27")
SITES = {
    32: (842, 1157, 1318, 1854),
    36: (165, 2359, 774, 3262),
    99: (11, 2300, 803, 3478),
    76: (852, 1656, 1298, 2321),
    135: (908, 1663, 1606, 2701),
    84: (1708, 1897, 2019, 2352),
}


def pairs():
    for a, b in combinations(SITES, 2):
        yield a, b, SITES[a], SITES[b], D / f"edge-{a}-{b}.npz"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    args = parser.parse_args()
    D.mkdir(parents=True, exist_ok=True)
    images = {k: check(*IMAGES[k]) for k in SITES}
    net = model(args.device, (672, 448), (1008, 672))
    for a, b, x, y, dest in pairs():
        if not dest.exists():
            save(net, dest, images[a], images[b], x, y)
