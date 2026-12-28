"""Independent close crops of the outer blocks, beyond the sod chart."""

import argparse

import numpy as np
from alcove_match import check, model, save
from matches35 import W, window
from ties import IMAGES

CROPS = {
    "joint": ((68.46, -6.06, 6.15), 4.41),
    "side": ((67.82, -5.84, 6.71), 2.47),
    "cap": ((68.48, -6.81, 7.35), 2.86),
    "stone": ((68.21, -5.55, 5.56), 1.64),
}
FITTED = ((83, 84), (83, 68), (84, 68), (84, 35), (35, 68))
CHECKS = ((83, 137), (84, 137), (68, 137))
CACHE = W / "outer"


def pairs():
    for key, (center, size) in CROPS.items():
        for i, j in FITTED + CHECKS:
            yield (
                CACHE / f"{key}_{i}_{j}.npz",
                i,
                j,
                window(i, center, size),
                window(j, center, size),
            )


def main(device):
    CACHE.mkdir(exist_ok=True, parents=True)
    imgs = {k: check(*IMAGES[k]) for k in (83, 84, 35, 68, 137)}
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
