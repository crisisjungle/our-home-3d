"""Coordinates shared by the two V19 reveals.
Local face axes are A increasing to the viewer's right, H up the jamb
and D towards the ambulatory. The curved section follows the intrados.
"""

import json
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

SOURCE = Path(__file__).resolve().parent
sys.path.insert(0, str(SOURCE.parent))
from baseline import (
    OUT,
    QA,
    SILL,
    WIDTH,
    WORK,
    flat,
    grid,
    image,
    local,
    pose,
    project,
    read,
    reports,
    room,
    source,
    stats,
)

__all__ = [
    "CHECK",
    "DST",
    "SILL",
    "SOURCE",
    "WIDTH",
    "WORK",
    "absolute",
    "camera",
    "capture",
    "flat",
    "frame",
    "grid",
    "gridPoints",
    "load",
    "loc",
    "local",
    "plate",
    "project",
    "read",
    "references",
    "reports",
    "save",
    "seat",
    "space",
    "stats",
    "world",
]

DST = OUT / "figures"
CHECK = QA / "figures"
CHECK.mkdir(parents=True, exist_ok=True)


def save(name, value):
    (SOURCE / (name + ".json")).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def load(name):
    return json.loads((SOURCE / (name + ".json")).read_text())


def loc(j):
    if j in (17, 18):
        return f"art{j}-full.jpg"
    return source(j)


@lru_cache(None)
def plate(j):
    return image(loc(j))


@lru_cache(None)
def camera(j):
    return np.array(load("cameras")[str(j)]["camera"]) if j in (17, 18) else pose(j)


seat = np.array([1.27, 4.83, 8.43, 11.98, 15.55, 19.18, 21.5])


def references(s, j):
    if s < 0:
        return [5, 29, 18, 65] if j == 0 else [32, 29, 18, 65]
    return [5, 29, 18, 32] if j < 2 else [32, 29, 18, 65]


def space(s, x, y, d, U=5.082):
    co = np.cos(np.deg2rad(26))
    si = -s * np.sin(np.deg2rad(26))
    u = s * U + x * co + si * d
    z = 0.44 + d * co - si * x
    half = WIDTH * 0.5
    radius = (half**2 + 7.12**2) / (2 * 7.12)
    t = np.maximum(0, y - 16.58) / (radius + U - half)
    return np.stack(
        (
            s * ((s * u + radius - half) * np.cos(t) + half - radius),
            np.minimum(y, 16.58) + (s * u + radius - half) * np.sin(t),
            z,
        ),
        -1,
    )


def frame(s, a):
    return space(s, *np.moveaxis(np.asarray(a), -1, 0))


def absolute(x):
    return room(x)


def world(s, a):
    return absolute(frame(s, a))


def capture(p, q):
    return project(p, q[..., :2], q[..., 2])


def gridPoints(q, j):
    return (np.asarray(q) + 0.5 - [108.0, 490.0]) * [0.005, -0.005] + [0.0, seat[j]]
