"""Pack sections, their true footprint and conservative flight envelope."""

import json

import numpy as np

from chips import stones
from color import atlas
from plants import coverage
from scarp import DEST, encode, surveys


def flight(banks, blocks):
    e, n, dx = 5.0, -5.5, 0.2
    nx, ny = 140, 158
    h = np.zeros((ny, nx), "<u2")
    for a in [b.faces for b in banks] + [blocks]:
        top = np.ceil(100 * (a[:, :, 2].max(1) + 0.189)).astype("<u2")
        i, j = np.floor((a[:, :, :2].min(1) - [e + 0.105, n + 0.105]) / dx).astype("i").T
        k, l = np.floor((a[:, :, :2].max(1) - [e - 0.105, n - 0.105]) / dx).astype("i").T
        assert i.min() >= 0 and k.max() < nx and j.min() >= 0 and l.max() < ny
        for x in range((k - i).max() + 1):
            for y in range((l - j).max() + 1):
                sel = (i + x <= k) & (j + y <= l)
                np.maximum.at(h, (j[sel] + y, i[sel] + x), top[sel])
    return {"e": e, "n": n, "pitch": dx, "nx": nx, "ny": ny, "tops": encode(h)}


if __name__ == "__main__":
    DEST.mkdir(exist_ok=True, parents=True)
    banks = surveys()
    for b in banks:
        b.load()
    tile, scree, blocks = stones(banks)
    tex = atlas(banks, tile, blocks)
    payload = {
        "atlas": tex,
        "banks": [{**b.pack(), "tile": b.sheet, "clumps": coverage(b)} for b in banks],
        "scree": scree,
        "flight": flight(banks, blocks),
    }
    (DEST / "scarp.json").write_text(json.dumps(payload, separators=(",", ":")) + "\n")
