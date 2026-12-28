"""Reproject the credited V30 photographs. All input files are local."""

import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np

from archinto import here
from projection import Field, bake, web
from inscription import marble
from lights import texture


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path, help="local root (parent of milan/)")
    root = cli.parse_args().source
    sources = json.loads((here / "sources.json").read_text())
    for name, src in sources.items():
        path = root / src["photo"]
        assert path.is_file(), path
        assert hashlib.sha256(path.read_bytes()).hexdigest() == src["sha256"], (
            name + " changed. Recheck the frame."
        )
    survey = json.loads((here / "survey.json").read_text())
    folder = root / "milan/nord"
    field = Field(folder, np.array(survey["solution"]))
    bake(field)
    fit = texture(root / "milan/aisle", web)
    assert np.max(np.abs(fit - survey["lightFit"])) < 1.0e-4
    assert cv.imwrite(str(web / "archinto.webp"), marble(folder), [cv.IMWRITE_WEBP_QUALITY, 91])
    for p in sorted(web.iterdir()):
        if p.suffix in (".bin", ".webp"):
            print(p.name, p.stat().st_size)


if __name__ == "__main__":
    run()
