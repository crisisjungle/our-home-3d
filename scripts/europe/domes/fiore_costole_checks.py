"""Compare actual offline renders against Dudva's Giotto plate at 630 x 900.

Run fiore_jebulon.py and generate exterior plates with check.cjs --plates
--terrace fiore. Run this script with --photos CACHE --renders DIRECTORY.
Accepts either the check.cjs or full compare.cjs output naming convention.
Read the same 18 horizontal sections and same 12 strips in every frame.
The visibility thresholds and lighting were judged with these photos, so
these are appearance checks, not independent survey residuals.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from fiore_costole import load
from PIL import Image
from vela_layers import EDGES
from vele import HOLES


def actual(folder):
    image = Image.fromarray(load(folder, "c3_9-raw"))
    return np.asarray(
        image.crop((0, 0, 2100, 3000)).resize((630, 900), Image.Resampling.LANCZOS), dtype="float32"
    )


def render(folder, name):
    candidates = [
        folder / f"view-{name}.jpg",
        folder / f"{name}-model.jpg",
        folder / "comparisons" / f"{name}-model.jpg",
    ]
    for filename in candidates:
        if filename.is_file():
            with Image.open(filename) as im:
                assert im.size == (630, 900)
                return np.asarray(im, dtype="float32")
    raise FileNotFoundError(candidates[0])


def rib(image):
    sections = []
    for y, _, l, r, _ in EDGES[1:19]:
        x = round((l + r) / 2)
        y = round(y)
        chips = image[y - 3 : y + 4, x - 23 : x + 24].mean(0)
        valid = (chips.mean(axis=1) > 155) & (np.abs(chips[:, 0] - chips[:, 2]) < 67)
        marble = np.flatnonzero(valid) - 23 + x
        assert len(marble) >= 12
        sections.append([marble.max() + 1 - marble.min(), marble.mean()])
    return np.array(sections)


def field(image, code):
    chips = []
    for y, a, b, c, _ in EDGES[7:19]:
        a, b, c = map(round, (a, b, c))
        left, right = {
            "northwest": (a - 53, a - 34),
            "contact": (b - 10, b - 3),
            "west": (b - 55, b - 23),
            "southwest": (c + 35, c + 63),
        }[code]
        p = image[round(y) - 6 : round(y) + 7, round(left) : round(right)]
        chips.append(p.reshape(-1, 3))
    return np.concatenate(chips)


def apertures(image, face):
    gray = image.mean(axis=-1)
    errors = []
    for x, y in HOLES[face]:
        i, j = np.meshgrid(np.arange(round(x) - 5, round(x) + 6), np.arange(round(y) - 5, round(y) + 6))
        weights = np.maximum(0, 65 - gray[j, i])
        assert weights.sum() > 1
        center = [np.average(u + 0.5, weights=weights) for u in (i, j)]
        errors.append(np.linalg.norm(np.array(center) - [x, y]))
    return float(np.mean(np.square(errors)) ** 0.5)


def score(plate, shot):
    sections = rib(shot) - rib(plate)
    w, c = np.sqrt(np.mean(sections**2, axis=0))
    regions = {}
    for name in ("northwest", "contact", "west", "southwest"):
        src = field(plate, name)
        delta = field(shot, name) - src
        regions[name] = {"samples": len(src), "meanAbsoluteRGB": round(float(np.mean(np.abs(delta))), 3)}
    return {
        "sections": len(sections),
        "apparentWidthRmsPx": round(float(w), 3),
        "luminousCenterRmsPx": round(float(c), 3),
        "westApertureRmsPx": round(apertures(shot, 4), 3),
        "southwestApertureRmsPx": round(apertures(shot, 3), 3),
        "regions": regions,
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--photos", type=Path, required=True)
    cli.add_argument("--renders", type=Path, required=True)
    cli.add_argument("--previous", type=Path)
    args = cli.parse_args()
    photo = actual(args.photos)
    result = score(photo, render(args.renders, "c3_9"))
    report = {"current": result}
    if args.previous:
        report["previous"] = score(photo, render(args.previous, "c3_9"))
    print(json.dumps(report, indent=2))
    assert result["apparentWidthRmsPx"] < 1.5
    assert result["luminousCenterRmsPx"] < 1.8
    assert result["westApertureRmsPx"] < 1.2 and result["southwestApertureRmsPx"] < 3
    assert result["regions"]["northwest"]["meanAbsoluteRGB"] < 30
    assert result["regions"]["contact"]["meanAbsoluteRGB"] < 20
