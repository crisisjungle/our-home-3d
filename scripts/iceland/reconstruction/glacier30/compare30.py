"""Compare the three calibrated ground views with two browser captures."""

import argparse
import os
from contextlib import chdir
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2
import numpy as np

from core30 import HERE, G, R, backproject, depth, native, read, save
from rebuild import original


def visible(i, p):
    z = np.full((720, 1280), 1.0e6, "f")
    # Same depth-only reference mask for both versions. Exclude the
    # sub-metre waterfall mesh and patches behind the source camera.
    for step, e, n, r, b, a in G.layers[::-1]:
        if step < 1.0 or i == 174 and (b > 0 or e > 1318):
            continue
        y, x = np.indices(a.shape, "f")
        xyz = np.stack([e + step * x, n - step * y, a], -1)
        z = np.minimum(z, depth(xyz, p, 1280, 720))
    return backproject(p, z), z


def compare(i, dirs):
    p, observed = native(i)
    world, z = visible(i, p)
    e, n, h = world.transpose(2, 0, 1)
    roi = (e < 70) & (n < 30) & (h > 240) & (z < 7100)
    valid = np.uint8((z < 8500) & (h > 60))
    roi &= cv2.erode(valid, np.ones((19, 19), "u1")) > 0
    marks = {
        "hill": roi,
        "moraine": (h > 3)
        & (h < 170)
        & (e > 250)
        & (e < 1270)
        & (n > -1200)
        & (n < -473),
        "wall": (e < -400) & (e > -2230) & (n < 360) & (h > 96) & (h < 520),
    }
    if i == 174:
        region = np.zeros_like(roi)
        region[493:527, 517:662] = True
        marks["houses"] = region

    def snow(im):
        y = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
        return (y > 140) & (im.max(2) - im.min(2) < 64) & (im[:, :, 2] > 103) & roi

    truth = snow(observed)
    ref = cv2.GaussianBlur(observed, (0, 0), 3.5).astype("f")
    out = []
    for folder in dirs:
        image = cv2.imread(str(folder / f"native{i}.jpg"))
        if image is None or image.shape != observed.shape:
            raise ValueError("Need 1280 × 720 native stills")
        mask = snow(image)
        row = {
            "snow_intersection_over_union": round(
                float((mask & truth).sum() / max(1, (mask | truth).sum())), 3
            )
        }
        blur = cv2.GaussianBlur(image, (0, 0), 3.5).astype("f")
        for name, m in marks.items():
            if m.sum() >= 150:
                row[name] = round(float(np.mean(abs(blur[m] - ref[m]))), 3)
        out.append(row)
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for k in ["before", "after", "out"]:
        p.add_argument(k, type=Path)
    p.add_argument("--cache", type=Path, default=Path("."))
    p.add_argument("--download", action="store_true")
    args = p.parse_args()
    dirs = [args.before.resolve(), args.after.resolve()]
    cache = args.cache.resolve()
    out = args.out.resolve()
    if out == R or R in out.parents:
        raise ValueError("Use a scratch directory outside the project")
    out.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=out) as folder, chdir(folder):
        os.environ["DEPTH_SO"] = str(Path(folder) / "depth.so")
        original(read(HERE / "sources.json"), cache, args.download, include_check=True)
        results = {str(i): compare(i, dirs) for i in [173, 174, 175]}
        print(results)
        save(out / "difference.json", results)


if __name__ == "__main__":
    main()
