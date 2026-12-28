"""Compare IPR eave lines with the level-16 wall points in the 2023 mesh.

Use a disposable directory. To reuse an existing cache, pass that directory
via --workspace and omit --fetch. Outputs only the aggregate measurements.
"""

import argparse
import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from cupola import sections
from photos import decompress
from sources import MeshData

EAVES = {
    "W": [[-558.25, -141.7], [-547.85, -141.1], -0.83],
    "L": [[-547.85, -141.1], [-544.35, -151.5], -0.889],
    "S": [[-544.35, -151.5], [-531.2, -144.6], -0.865],
    "E": [[-531.2, -144.6], [-518.35, -167.55], -0.676],
    "N": [[-518.35, -167.55], [-538.95, -179.45], -0.61],
}
CROPS = {
    "east": [396, 638, 900, 877],
    "attic": [457, 583, 784, 636],
    "eagle": [220, 722, 344, 878],
    "shops": [412, 816, 895, 881],
}


def sample():
    nodes = json.loads(Path("crown.json").read_text())["16"]
    c = MeshData()
    try:
        pts = []
        for _, xyz, *_ in decompress(c.read, nodes):
            x, y, z = xyz.T
            q = (x > -562) & (x < -514) & (y > 6) & (y < 36) & (z > -190) & (z < -135)
            pts.append(xyz[q])
    finally:
        c.close()
    return np.unique(np.vstack(pts), axis=0)


def check(pts):
    for name, (l, r, d) in EAVES.items():
        axis = np.subtract(r, l)
        dist = np.linalg.norm(axis)
        u, v = axis / dist
        local = pts - [l[0], 0, l[1]]
        t = local @ np.array([u, 0, v])
        outward = local @ np.array([-v, 0, u])
        use = (t > 0.1) & (t < dist - 0.1) & (pts[:, 1] > 15) & (pts[:, 1] < 21) & (abs(outward) < 1.75)
        depths = outward[use]
        print(name, len(depths), np.round(np.percentile(depths, [5, 50, 95]), 3), "wall", d)
        assert len(depths) > 68
        assert abs(np.median(depths) - d) < 0.023


def reference(photo, models):
    ref = cv2.imread(str(photo))
    assert ref.shape == (968, 960, 3)
    for path in models:
        img = cv2.imread(str(path))
        assert img.shape == ref.shape
        print(
            path.name,
            {
                k: round(float(np.abs(ref[y:Y, x:X].astype("f") - img[y:Y, x:X]).mean()), 2)
                for k, (x, y, X, Y) in CROPS.items()
            },
        )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--workspace", type=Path, required=True)
    p.add_argument("--fetch", action="store_true")
    p.add_argument("--night", nargs="+", type=Path)
    args = p.parse_args()
    cache = args.workspace.resolve()
    assert not cache.is_relative_to(HERE.parents[3])
    if args.night:
        reference(cache / "k17.jpg", args.night)
    cache.mkdir(parents=True, exist_ok=True)
    os.chdir(cache)
    if args.fetch:
        sections.bounds = (-562, -185, -514, -138)
        sections.fetch()
    check(sample())
