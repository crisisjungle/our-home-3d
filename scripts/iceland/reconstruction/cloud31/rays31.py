"""Autumn observations for angular cloud cover and relief. ENU in metres.

Use the original projection matrices, including small roll angles. A/B are
fitted. C/D check the fit from two different approach paths and altitudes.
Data files are in the external survey directory, not part of the client.
"""

import json
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from depth import depth
from geo import Ground

W = Path("work/cloud31")
W.mkdir(exist_ok=True, parents=True)
cv2.setNumThreads(2)


@lru_cache(None)
def views():
    folder = Path("work/sfm")
    native = {r["name"]: r for r in json.loads((folder / "hd.json").read_text())}
    shots = {}
    for r in json.loads((folder / "metric.json").read_text())["views"]:
        stem = Path(r["name"]).stem
        tag, num = stem.split("_")
        key = ("A" if tag == "caio" else "B") + num
        shots[key] = (
            np.asarray(r["M"]),
            native.get(stem, r)["file"],
            1.6 if stem in native else 1.0,
        )
    for tag, id in [("C", 20), ("D", 24)]:
        for r in json.loads(Path(f"refs/air14/data/c{id}.json").read_text()):
            stem = Path(r["name"]).stem
            key = tag + stem.split("_")[1]
            shots[key] = (np.asarray(r["M"]), str(folder / f"check/{stem}.png"), 1.6)
    return dict(sorted(shots.items()))


def camera(key, width=960):
    M, _, _ = views()[key]
    A = np.diag([width / 2400, width / 2400, 1.0]) @ M
    return A, -np.linalg.solve(A[:, :3], A[:, 3])


def source(key, width=960):
    _m, f, scale = views()[key]
    a = cv2.imread(f)
    assert a.shape == (int(1350 * scale), int(2400 * scale), 3), f
    return cv2.resize(a, (width, width * 9 // 16), interpolation=cv2.INTER_AREA)[
        :, :, ::-1
    ]


@lru_cache(None)
def shells():
    terrain = Ground(True)
    return [
        terrain.points(-5600, 18600, 1200, 19300, 43),
        terrain.points(-2380, 4670, 398, 3800, 8),
        terrain.points(-480, 1590, 190, 2360, 2),
    ]


def visibility(M, width):
    z = None
    for grid in shells():
        z = depth(grid, M, width, width * 9 // 16, z)
    return z


def unproject(A, uv):
    inv = np.linalg.inv(A[:, :3]).astype("f")
    return uv @ inv[:, :2].T + inv[:, 2]


def angles(direction):
    e, n, z = np.moveaxis(direction, -1, 0)
    return np.degrees(np.arctan2(e, n)), np.degrees(np.arctan2(z, np.hypot(e, n)))


def direction(bearing, altitude):
    h = np.radians(altitude)
    x = np.radians(bearing)
    return np.stack((np.cos(h) * np.sin(x), np.cos(h) * np.cos(x), np.sin(h)), axis=-1)


def projection(A, d):
    q = d @ A[:, :3].T.astype(d.dtype)
    return q[..., :2] / q[..., 2:]


def remap(a, uv):
    return cv2.remap(a, uv.astype("f") - 0.5, None, cv2.INTER_LINEAR)


def sky(key, width=960):
    M, c = camera(key, width)
    pix = source(key, width)
    z = visibility(M, width)
    # Dilate the silhouette mask past the surveyed summit; check the
    # first dark transition independently so missing rocks stay out.
    rgb = cv2.GaussianBlur(pix, (5, 5), 1.2)
    ground = (z < 19000) | (np.max(rgb, axis=2) < 88)
    sky = (np.cumsum(ground, axis=0) == 0).astype("u1")
    mask = cv2.erode(sky, np.ones((11, 11), "u1"))
    return M, c, pix, mask


def cylinder(key, directions, width=960):
    a, eye, pix, vis = sky(key, width)
    uv = projection(a, directions)
    data = remap(pix, uv)
    good = remap(cv2.erode(vis, np.ones((3, 3), "u1")).astype("f"), uv) > 0.999
    return np.where(good[..., None], data, 0), eye


def atlas(res=10):
    xx, yy = np.meshgrid(
        (np.arange(92 * res) + 0.5) / res - 32, 23 - (np.arange(23 * res) + 0.5) / res
    )
    return xx.astype("f"), yy.astype("f")


def collect():
    a, h = atlas()
    dirs = direction(a, h)
    folder = W / "sky"
    folder.mkdir(exist_ok=True)
    for k in views():
        out = folder / f"{k}.png"
        if out.exists():
            continue
        q, eye = cylinder(k, dirs)
        cv2.imwrite(str(out), q[:, :, ::-1])
        if k[1:] in ("001", "018", "027"):
            print(k, eye.round(2), q.max(axis=2).astype(bool).sum(), flush=True)


if __name__ == "__main__":
    collect()
