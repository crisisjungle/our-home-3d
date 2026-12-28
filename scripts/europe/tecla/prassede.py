"""Construct Santa Prassede from Vallardi, plate XXX, n128 of the Getty scan.
Use the scan, not the compressed PDF foreground, for the fine engraved lines.
The 4 m scale spans 1014 pixels (x=310 ... 1324). The measured base line
is at y=2611. Use the centreline through the figures to allow for book skew.
"""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import cv2 as cv
import numpy as np
from plates import ROOT, atlas
from prestinari import PROFILES, relief

SCAN = "https://archive.org/download/gri_33125015575281/page/n128.jpg"
CHECKSUM = "b1cedd4301c1b960c7f7395e848e23fe9ea5be2bb71f2254f152c04e37641948"
PPM = 253.5


def source(work):
    file = work / "orig128.jpg"
    if not file.exists():
        subprocess.run(
            ["curl", "--fail", "--location", "--max-time", "90", SCAN, "-o", str(file)], check=True
        )
    if hashlib.sha256(file.read_bytes()).hexdigest() != CHECKSUM:
        raise ValueError("Plate XXX edition changed")
    image = cv.imread(str(file), cv.IMREAD_GRAYSCALE)
    assert image.shape == (3000, 1990)
    return np.float32(image)


def colour(luma, width, contrast=0.73, light=1.0, tone=(0.917, 0.965, 1.0), slab=None):
    # The paper is not part of the marble. Isolate the engraving and
    # derive the narrow return either side of a cut from the ink profile.
    paper = cv.GaussianBlur(luma, (0, 0), 10.0)
    line = np.clip((paper - luma) / 100, 0, 1)
    cut = cv.GaussianBlur(line, (0, 0), 1.02)
    grad = cv.GaussianBlur(line, (0, 0), 3.2)
    shade = 0.98 - contrast * (0.47 * line + 0.54 * cut + 0.67 * grad)
    if slab is not None:
        dz, dx = np.gradient(cv.GaussianBlur(slab, (0, 0), 5.82) * PPM)
        # Keep the geometry's live shading dominant. Only a fraction of
        # the local overhang occlusion is permanently incorporated.
        profile = slab - cv.GaussianBlur(slab, (0, 0), 13.0)
        shade *= np.clip(0.914 + profile * 1.3 - 0.071 * dz + 0.049 * dx, 0.58, 1.13)
    h, w = shade.shape
    out = cv.resize(shade, (width, round(width * h / w)), interpolation=cv.INTER_AREA)
    tint = np.float32(tone) * light * 222.0
    return np.uint8(np.clip(out[:, :, None] * tint, 10, 249))


def prep(work):
    work.mkdir(exist_ok=True, parents=True)
    src = source(work)
    regions = {}
    bins = bytearray()
    fields = {}

    def part(
        name, rect, width, contrast=0.78, light=1.0, tone=(0.917, 0.965, 1.0), depth=None, density=59
    ):
        a, b, c, d = rect
        cut = src[b:d, a:c]
        im = colour(cut, width, contrast, light, tone, depth)
        regions[name] = (im, [a, b, c, d])
        if depth is not None:
            shape = (round((c - a) / PPM * density), round((d - b) / PPM * density))
            paper = cv.GaussianBlur(cut, (0, 0), 8.0)
            ink = (cut - paper) / 100.0
            z = depth + np.clip(ink, -1, 1) * 0.017
            field = cv.resize(z, shape, interpolation=cv.INTER_AREA)
            origin = 0.304
            step = 0.0033
            arr = np.uint8(np.clip(np.rint((field - origin) / step), 0, 255))
            fields[name] = [*shape, len(bins), origin, step]
            bins.extend(arr.tobytes())

    rect, z = relief()
    part("cross", rect, 478, 0.647, 1.028, depth=z, density=54)
    part("front", (592, 2258, 1051, 2435), 403, 0.999)
    part("swagL", (352, 1080, 499, 1179), 145, 0.936, 0.914)
    part("swagR", (1145, 1083, 1279, 1179), 132, 0.936, 0.914)
    part("capL", (475, 1081, 597, 1177), 120, 0.85, 0.49, (0.728, 0.865, 0.902))
    part("capR", (1062, 1081, 1177, 1177), 114, 0.85, 0.49, (0.728, 0.865, 0.902))
    part("label", (354, 1800, 477, 1819), 123)
    part("frieze", (504, 959, 1148, 1023), 567, 1.2, 0.628, (0.733, 0.806, 0.918))
    part("pediment", (588, 811, 1095, 904), 352, 1.07, 0.74, (0.747, 0.842, 0.931))
    part("slab", (380, 1877, 454, 2004), 74, 1.38, 0.591, (0.666, 0.749, 0.918))
    part("oval", (363, 2083, 464, 2195), 102, 1.07, 0.579, (0.697, 0.796, 0.926))
    for name, rows in PROFILES.items():
        x1 = min(r[1] for r in rows) - 4
        x2 = max(r[2] for r in rows) + 4
        part(name, (x1, rows[0][0] - 5, x2, rows[-1][0] + 5), x2 - x1, 0.742)
    sheet, uv = atlas(regions, 1280, 1280, 8)
    dims = {n: [*plane, *uv[n]] for n, (_, plane) in regions.items()}
    description = {"plates": dims, "fields": fields, "sections": PROFILES, "ppm": PPM}
    (ROOT / "prassede.json").write_text(json.dumps(description, separators=(",", ":")) + "\n")
    (ROOT / "prestinari.bin").write_bytes(bytes(bins))
    cv.imwrite(str(ROOT / "prassede.webp"), sheet, [cv.IMWRITE_WEBP_QUALITY, 93])
    print("relief bytes", len(bins), "texture bytes", (ROOT / "prassede.webp").stat().st_size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    prep(parser.parse_args().work)
