"""Shared conventions for the two adjacent altars in the south transept."""

import hashlib
import json
import subprocess
import sys
from pathlib import Path

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2] / "web/europe/inside/agnese"
# Avoid shadowing this directory's pairs.py with the namesake northern
# album module after importing the two shared numerical helpers.
sys.path.insert(0, str(HERE.parent / "tecla"))
try:
    from calibrate import proj
    from plates import atlas
finally:
    sys.path.pop(0)


def read(name):
    return json.loads((HERE / name).read_text())


def source(work, key):
    row = read("sources.json")[key]
    work.mkdir(parents=True, exist_ok=True)
    f = work / row["file"]
    if not f.exists():
        subprocess.run(
            ["curl", "-sfL", "--connect-timeout", "15", "--max-time", "120", row["image"], "-o", str(f)],
            check=True,
        )
    if hashlib.sha256(f.read_bytes()).hexdigest() != row["sha256"]:
        raise ValueError(f"{f} differs from the registered edition")
    img = cv.imread(str(f))
    assert list(img.shape[1::-1]) == row["size"]
    return img


def snap(x, n=8):
    return np.round(x, n).tolist()


__all__ = ["HERE", "ROOT", "atlas", "proj", "read", "snap", "source"]
