"""Native views of the two rock steps beside the lowest rapid.

Compute the crop rectangle on the sensor from a metric working volume.
No photographs are resampled until the matcher requests them.
"""

import argparse
from itertools import combinations, product
from pathlib import Path

import numpy as np
from alcove_match import check, model, save
from geometry34 import dims, project
from ties import IMAGES

W = Path("work/shelves35")
LOC = W / "pairs"
TRAIN = (83, 84, 35, 68, 114)
VERIFY = (23, 106, 137)
# Centre E,N,H and width in metres at the image plane.
REGIONS = {
    "turn": ((57.9, -3.14, 7.63), 10.42),
    "spill": ((56.38, -0.79, 7.96), 5.98),
    "shelf": ((59.83, -1.62, 6.97), 5.68),
    "hill": ((58.03, -6.42, 8.46), 7.52),
    "rug": ((61.53, -6.12, 7.24), 6.14),
    "crest": ((54.74, -3.31, 9.0), 6.79),
    "nose": ((66.56, -5.98, 6.02), 5.3),
    "peat": ((49.16, -8.83, 9.86), 4.79),
    "flank": ((49.91, -7.99, 9.51), 3.29),
    "ridge": ((48.36, -10.74, 10.65), 6.58),
}


def window(k, c, m):
    p = project(k, np.array(c)[None, :])[0]
    d = project(k, np.r_[np.array(c)[None, :] + np.eye(3), np.array(c)[None, :] - np.eye(3)])
    span = np.linalg.norm((d[2] - d[5]) / 2)
    w, h = dims(k)
    a = round(min(w, h, span * m))
    left = max(0, min(w - a, round(p[0] - a / 2)))
    top = max(0, min(h - a, round(p[1] - a / 2)))
    return left, top, left + a, top + a


def pairs():
    for key, (point, span) in REGIONS.items():
        p = list(combinations(TRAIN, 2))
        if key in ("turn", "hill", "spill", "nose"):
            p += list(product((83, 84), VERIFY))
        if key in ("peat", "flank", "ridge"):
            p += list(product((83, 35, 68, 114), VERIFY))
        for i, j in p:
            if k_close(i, j):
                continue
            yield LOC / f"{key}_{i}_{j}.npz", i, j, window(i, point, span), window(j, point, span)


def k_close(i, j):
    return (i, j) == (83, 35)


def main(device):
    LOC.mkdir(exist_ok=True, parents=True)
    imgs = {k: check(*IMAGES[k]) for k in TRAIN + VERIFY}
    net = None
    for path, i, j, a, b in pairs():
        if path.exists():
            with np.load(path) as d:
                assert np.all(d["a"] == a) and np.all(d["b"] == b)
            continue
        print(path.name, i, j, a, b, flush=True)
        if net is None:
            net = model(device, (560, 560), (784, 784))
        save(net, path, imgs[i], imgs[j], a, b)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--device", choices=("cpu", "mps", "cuda"), default="cpu")
    main(parser.parse_args().device)
