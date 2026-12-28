"""Orthogonal terrestrial sampling for the first 300 m of the southern walk."""

import json
import os
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
import rasterio as rio
from depth import depth
from geo import ROOT, Ground

W = Path("work/rill30")
KEYS = {"A": "caio", "B": "caio2", "C": "caio20", "D": "caio24"}
G = Ground(True)
ROUTE = json.loads((ROOT / "web/iceland/ascent.json").read_text())
cv2.setNumThreads(2)


def ground_grid(w=-98, e=137, s=312, n=654, d=0.25):
    return G.points(w + d * 0.5, e, s + d * 0.5, n, d)[::-1].copy().astype("f")


@lru_cache(None)
def rig():
    records = json.loads(Path("work/sfm/hd.json").read_text())
    shots = {v["name"]: (np.array(v["M"]), v["file"]) for v in records}
    for k in [20, 24]:
        for a in json.loads(Path(f"refs/air14/data/c{k}.json").read_text()):
            key = Path(a["name"]).stem
            shots[key] = (
                np.diag([1.6, 1.6, 1.0]) @ a["M"],
                f"work/sfm/check/{key}.png",
            )
    return shots


def camera(key):
    return rig()[f"{KEYS[key[0]]}_{int(key[1:]):03d}"]


def film(k):
    source = (
        Path(f"work/air/{k}/scan.npz")
        if k in (2991, 2992, 2990, 2983, 2984)
        else W / f"scans/{k}.npz"
    )
    with np.load(source) as a:
        return a["M"].astype("f"), a["image"]


def image(key):
    if type(key) is int:
        return film(key)
    if key == "map":
        with rio.open(Path(os.environ["I"]) / "geo/19910722_centre_1m.tif") as src:
            return np.array(
                [[1, 0, 0, 700], [0, -1, 0, 2400], [0, 0, 0, 1]], "f"
            ), src.read(1)
    M, file = camera(key)
    return M.astype("f"), cv2.imread(file)


def project(M, xyz):
    q = xyz @ M[:, :3].T + M[:, 3]
    return q[..., :2] / q[..., 2:]


def lookup(im, xy):
    return cv2.remap(im, xy.astype("f") - 0.5, None, cv2.INTER_LINEAR)


def ortho(k, xyz, visible=True):
    M, a = image(k)
    q = xyz @ M[:, :3].T + M[:, 3]
    uv = q[..., :2] / q[..., 2:]
    r = lookup(a, uv)
    if visible and isinstance(k, str) and k != "map":
        h, w = a.shape[:2]
        d = depth(xyz, M, w, h)
        r[(lookup(d, uv) < q[:, :, 2] - 1.8) | (q[:, :, 2] < 0.0)] = 0
    return r
