"""Check the reconstruction with a third, earlier view by Darafsh.
The 250 x 377 source is enlarged 3x only to place the manual control
points below. reg is used for the camera, test is reserved for checking.
The third image is never used as a surface texture.
"""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from bake import load, references
from comparison import camera, survey
from scipy.optimize import least_squares
from survey import here, render, rms

marks = {p["feature"]: p["world"] for p in json.loads((here / "bishop.json").read_text())["points"]}
reg = {
    "mitre": (354, 155),
    "chin": (388, 282),
    "thumb": (271, 353),
    "book2": (562, 340),
    "cloak": (552, 706),
    "cap": (482, 607),
    "rose": (412, 856),
    "seam": (388, 499),
}
test = {
    "nose": (390, 241),
    "clasp": (393, 310),
    "finger": (293, 399),
    "cuff": (318, 406),
    "book": (510, 379),
    "fringe": (477, 503),
    "fold": (510, 597),
    "bevel": (457, 648),
}


def compare(c, pts):
    p = np.array([marks[k] for k in pts])
    x = np.array(list(pts.values())) / 3
    return render(p, c) - x


def solve():
    c0 = np.array([103.52, 1.607, 31.7, 0.019, 0.711, -0.023, 859, 125, 188.5, 0])

    def quality(c):
        return np.r_[
            compare(c, reg).ravel() / 1.86,
            (c - c0) / [2.4, 0.177, 1.545, 0.296, 0.153, 0.08, 25.9, 3.8, 3.8, 0.032],
        ]

    return least_squares(quality, c0, x_scale="jac", loss="soft_l1", f_scale=1.39)


def verify(root):
    for key in references:
        load(root, key[:-4])
    photo = root / "milan" / "agnese" / "alt210.jpg"
    assert (
        hashlib.sha256(photo.read_bytes()).hexdigest()
        == "d9c09e6c3bdbbe89273ed18c8ee6f6aa0525c14bfac59ab01dd5408c3f36f8bd"
    )
    q = solve().x
    registration = rms(compare(q, reg))
    held = rms(compare(q, test))
    maximum = float(np.linalg.norm(compare(q, test), axis=1).max())
    print(
        "Darafsh 210 at 250 x 377. Fit RMS, reserved RMS and reserved maximum (px)",
        registration,
        held,
        maximum,
    )
    assert registration < 1.6 and held < 2.7 and maximum < 5.6
    survey["views"]["alt210.jpg"] = dict(camera=q.tolist(), frame=[250, 377])
    result = dict(
        key="independent",
        frame=[500, 754],
        options=camera("alt210.jpg", 500, 754),
        reference="milan/agnese/alt210.jpg",
        fitRMS=round(registration, 4),
        checkRMS=round(held, 4),
        checkMax=round(maximum, 4),
    )
    (here / "registration.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    verify(Path(sys.argv[1]))
