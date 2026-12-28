"""Match the north return beyond the edge of the central lower sheet."""

import os
from pathlib import Path
from basin_match import IMAGES, check, bounds, model
from alcove_match import measurements
import numpy as np

CUTS = {
    83: (251, 82, 371, 171),
    84: (304, 108, 436, 207),
    106: (311, 57, 448, 209),
    114: (285, 110, 448, 243),
    35: (266, 80, 398, 177),
    68: (329, 19, 446, 132),
    23: (308, 22, 448, 163),
}
PAIRS = [(83, 84), (83, 114), (84, 114), (83, 106), (106, 114), (35, 68), (83, 68), (35, 23)]
if __name__ == "__main__":
    d = Path(os.getenv("RETURN_DIR", "work/return22"))
    d.mkdir(exist_ok=True, parents=True)
    if all((d / f"north-{i}-{j}.npz").exists() for i, j in PAIRS):
        raise SystemExit(0)
    net = model("cpu")
    import torch

    torch.set_num_threads(4)
    for i, j in PAIRS:
        dest = d / f"north-{i}-{j}.npz"
        if dest.exists():
            continue
        xy, c, fb = measurements(
            net, check(*IMAGES[i]), check(*IMAGES[j]), bounds(i, CUTS[i]), bounds(j, CUTS[j])
        )
        admit = (c > 0.31) & (fb < 0.91)
        print(i, j, int(admit.sum()), flush=True)
        np.savez_compressed(dest, xy=xy[admit], confidence=c[admit], fb=fb[admit])
