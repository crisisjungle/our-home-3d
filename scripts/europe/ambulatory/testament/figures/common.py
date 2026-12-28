"""V21. Survey axes are right of the window, above the sill, into the aisle.
Everything here is in the original local frame. Any revision of the east
walls must transform the complete window, camera and stone assembly.
"""

import json
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

SOURCE = Path(__file__).resolve().parent
sys.path.insert(0, str(SOURCE.parent))
sys.path.append(str(SOURCE.parents[1] / "gospel" / "figures"))
from frames import BASIS, ORIGIN, credit, vantage
from glass import grid
from measure import OUT, QA, SILL, WIDTH, WORK, image, project, source, stats

__all__ = [
    "BASIS",
    "CHECK",
    "DST",
    "SILL",
    "SOURCE",
    "WIDTH",
    "WORK",
    "absolute",
    "camera",
    "capture",
    "credit",
    "frame",
    "grid",
    "gridPoints",
    "load",
    "loc",
    "plate",
    "references",
    "save",
    "seat",
    "space",
    "stats",
]

if (WORK / "bart/deps").is_dir():
    sys.path.insert(1, str(WORK / "bart/deps"))

DST = OUT / "figures"
CHECK = QA / "figures"
CHECK.mkdir(exist_ok=True)


def save(name, value):
    (SOURCE / (name + ".json")).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def load(name):
    return json.loads((SOURCE / (name + ".json")).read_text())


def loc(i):
    if i == 21:
        return f"art{i}-full.jpg"
    return source(i)


@lru_cache(None)
def plate(i):
    return image(loc(i))


@lru_cache(None)
def camera(i):
    if i == 21:
        return np.array(load("cameras")[str(i)]["camera"])
    return vantage(i)


def absolute(q):
    return ORIGIN + np.asarray(q) @ BASIS.T


def capture(p, q):
    return project(p, q[..., :2], q[..., 2])


seat = np.array([1.24, 4.80, 8.35, 11.89, 15.49, 19.12])


def references(s, j):
    if s < 0:
        return [64, 39, 40, 21] if j < 4 else [64, 66, 40, 21]
    return [39, 40, 64, 21] if j < 4 else [39, 40, 66, 21]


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


def frame(s, v):
    return space(s, *np.moveaxis(np.asarray(v), -1, 0))


def gridPoints(q, j):
    return (np.asarray(q) + 0.5 - [108.0, 490.0]) * [0.005, -0.005] + [0.0, seat[j]]
