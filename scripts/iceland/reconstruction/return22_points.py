"""Independent local correspondences in the same unscaled ENU system."""

import os
from pathlib import Path
import numpy as np
from basin_samples import cameras, P, land, radial, rays, read
from return22_match import PAIRS


def triangulate(i, j, raw):
    f, g = cameras()[i], cameras()[j]
    A, B = P(i, f), P(j, g)
    q = raw["xy"].astype("d")
    a = radial(i, f, q[:, :2], True)
    b = radial(j, g, q[:, 2:4], True)
    x = rays(np.c_[a, b], A, B)

    def direction(c):
        r = x - c[:3]
        return r / np.linalg.norm(r, axis=1, keepdims=True)

    def residual(uv, m):
        p = x @ m[:, :3].T + m[:, 3]
        return np.linalg.norm(uv - p[:, :2] / p[:, 2:], axis=1)

    angle = np.linalg.norm(np.cross(direction(f), direction(g)), axis=1)
    err = np.hypot(residual(a, A), residual(b, B))
    conf = (
        raw["confidence"] ** 1.26
        * np.exp(-0.62 * err**2 - 0.74 * raw["fb"] ** 2)
        * np.clip(angle / 0.31, 0.19, 1)
    )
    e, n, z = x.T
    active = (
        (conf > 0.09)
        & (err < 1.93)
        & (angle > 0.094)
        & (e > 52.0)
        & (e < 65.0)
        & (n > 13.1)
        & (n < 20.7)
        & (z > 3)
        & (z < 10.5)
    )
    ids = np.flatnonzero(active)
    score = conf[ids]
    order = np.argsort(-score)
    q = q[ids]
    first, other = read(i, q[:, :2]), read(j, q[:, 2:4])
    fixed = land(i, first) & land(j, other)
    order = order[fixed[order]]
    coord = np.floor(q[order, :2] / 2).astype(int)
    _, use = np.unique(coord[:, 0] * 8192 + coord[:, 1], return_index=True)
    ix = order[use]
    return np.c_[x[ids[ix]], score[ix], q[ix], err[ids[ix]], first[ix], other[ix]].astype("f")


def points():
    d = Path(os.getenv("RETURN_DIR", "work/return22"))
    for i, j in PAIRS:
        dest = d / f"s-{i}-{j}.npy"
        src = d / f"north-{i}-{j}.npz"
        if dest.exists():
            continue
        if not src.exists():
            raise FileNotFoundError(src)
        x = triangulate(i, j, np.load(src))
        print(i, j, len(x), int((x[:, 1] > 16.4).sum()), flush=True)
        np.save(dest, x)


if __name__ == "__main__":
    points()
