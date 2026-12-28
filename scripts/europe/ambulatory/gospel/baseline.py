"""Reference frame for the southern apse window, V19.

Coordinates are rightward in the *interior* elevation, up from sill and
out of the glass towards the ambulatory. Share only mathematical routines,
the opening from the measured plan, and the nominal 12-light pitch with
the north diagonal. All the control points and image data below use V19.
"""

import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[3] / "web/europe/inside/ambulatory/gospel"
sys.path.insert(1, str(HERE.parent / "testament"))
from calibrate import pairs, reports
from glass import grid, sample, step
from glass import room as hide_rims
from measure import (
    PITCH,
    SILL,
    STEP,
    WIDTH,
    WORK,
    Z,
    flat,
    homogeneous,
    image,
    project,
    stats,
    unproject,
)

__all__ = [
    "HERE",
    "OUT",
    "PITCH",
    "QA",
    "ROT",
    "SILL",
    "STEP",
    "WIDTH",
    "WORK",
    "flat",
    "grid",
    "hide_rims",
    "homogeneous",
    "image",
    "local",
    "pairs",
    "pose",
    "project",
    "read",
    "reports",
    "room",
    "sample",
    "source",
    "stats",
    "step",
    "unproject",
    "write",
]


QA = WORK / "evangelists"
QA.mkdir(parents=True, exist_ok=True)
A = 0.739896981
SN, CS = np.sin(A), np.cos(A)
ROT = np.array([[-CS, 0.0, -SN], [0.0, 1.0, 0.0], [SN, 0.0, -CS]])
ORIGIN = np.array([144.724 - Z * SN, SILL, 13.6825 - Z * CS])


def room(u):
    return ORIGIN + np.asarray(u) @ ROT.T


def local(xyz):
    return (np.asarray(xyz) - ORIGIN) @ ROT


def write(filename, data):
    (HERE / (filename + ".json")).write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def read(filename):
    return json.loads((HERE / (filename + ".json")).read_text())


def source(code):
    if code in (29, 32, 33, 17, 19):
        prefix = "art"
    elif code < 10:
        prefix = "east"
    else:
        prefix = "choir"
    return f"{prefix}{code}-full.jpg"


def pose(code):
    return np.asarray(read("survey")["cameras"][str(code)])
