"""Reproject the Loreto main chapel at its two original, fixed stations.

Use the materialized profiles from loreto_conch.cjs. Optional --frames takes
the directories of the upright references, old renders, and new renders.
Neither this script nor the extractor downloads anything or moves a camera.
"""
import argparse
import json
from pathlib import Path
import subprocess
import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
STATIONS = {r["key"]: r for r in json.loads((HERE / "roman_stations.json").read_text())}
KEYS = ["loretoin_0", "loretoin_5"]  # 960 x 720 and 818 x 684, respectively
# Outer and inner edges, then the approximate axes between the jambs.
# The last two points identify the sides rather than particular faces,
# since hanging lamps hide part of each statue in both photographs.
READINGS = {
    "mouth L": [370, 218, 258, 223],
    "mouth centre": [467, 117, 403, 81],
    "mouth R": [565, 218, 547, 223],
    "shell L": [397, 223, 304, 244],
    "shell centre": [467, 152, 403, 144],
    "shell R": [537, 223, 501, 244],
    "niche L": [377, 292, 269, 338],
    "niche R": [557, 292, 536, 338],
}
# Preserve the *earlier* reference strokes from surface_checks.py, which
# marked a different line in the moulding on 960-wide copies of both views.
LEGACY = [[[373, 224], [470, 115], [571, 224]],
          [[313, 264], [470, 103], [628, 264]]]
BEFORE = {
    "mouth": [[23.004, 5.101, -2.245], [23.004, 7.664, 0], [23.004, 5.101, 2.245]],
    "niches": [[24.804188, 4.89606, -1.763846], [24.804188, 4.89606, 1.763846]],
}
# Boxes in native pixels, exclusive right and bottom. These intentionally
# include partially occluded stonework and areas that darken with distance.
BOXES = {
    "loretoin_0": {"whole": (361, 116, 568, 361), "vault": (369, 107, 567, 239),
                   "left": (363, 232, 390, 339), "right": (534, 239, 565, 332)},
    "loretoin_5": {"whole": (253, 80, 557, 398), "vault": (252, 76, 555, 265),
                   "left": (252, 250, 325, 403), "right": (490, 250, 558, 403)},
}


def project(key, points):
    row = STATIONS[key]
    width, height = row["size"]
    camera = np.asarray(row["camera"])
    forward = camera[3:6] - camera[:3]
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 1, 0])
    right /= np.linalg.norm(right)
    up = np.cross(right, forward)
    focal = height * .5 / np.tan(np.radians(camera[6] * .5))
    q = (np.asarray(points) - camera[:3]) @ np.array([right, -up, forward]).T
    return focal * q[..., :2] / q[..., 2:] + [width / 2, height / 2]


def triangulate(name, pair):
    def point(x):
        return np.r_[x, 0.] if len(x) == 2 else x

    def error(x):
        return np.concatenate([project(key, point(x)) for key in KEYS]) - pair

    initial = [24., 7.] if "centre" in name else [24., 5., 0.]
    fit = least_squares(error, initial)
    print(name, point(fit.x).round(3), "per-coordinate RMS px", round(rms(fit.fun), 3))


def rms(x):
    return float(np.sqrt(np.mean(np.square(x))))


def positions(mesh):
    for i, key in enumerate(KEYS):
        scale = 960 / STATIONS[key]["size"][0]
        target = np.array([READINGS["niche " + s][2*i] for s in ("L", "R")])
        for label, data in (("old", BEFORE), ("now", mesh)):
            centre = project(key, data["niches"])[:, 0]
            rim = project(key, data["mouth"]) * scale
            print(key, label, "niche x", centre.round(2), "horizontal RMS px",
                  round(rms(centre - target), 3), "earlier rim RMS at width 960",
                  round(rms(np.linalg.norm(rim - LEGACY[i], axis=1)), 3))
        # One dot near the centre of the arms of the cross.
        print(key, "cross", project(key, mesh["cross"]).round(2))
    print("Occurrences on altarVaultL by UV sample",
          {name: len(mesh[name]) for name in ("cross", "base", "gable", "boss")})


def pictures(photos, before, after):
    from PIL import Image

    def read(file):
        with Image.open(file) as image:
            return np.asarray(image.convert("RGB"), dtype=np.int16)

    for k, boxes in BOXES.items():
        ref = read(photos / (k + ".webp"))
        frames = [read(d / (k + "-model.jpg")) for d in (before, after)]
        assert all(f.shape == ref.shape for f in frames)
        for name, (x, y, r, b) in boxes.items():
            region = np.s_[y:b, x:r]
            print(k, name, "RGB MAE / 255",
                  [round(float(np.abs(f[region] - ref[region]).mean()), 2) for f in frames])
    for k in ("d4_2", "loretoin_1", "loretoin_9"):
        a, b = [read(d / (k + "-model.jpg")) for d in (before, after)]
        print(k, "changed pixels", np.count_nonzero(np.any(a != b, axis=-1)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--frames", type=Path, nargs=3, metavar=("PRIOR", "BEFORE", "AFTER"))
    args = parser.parse_args()
    for name, mark in READINGS.items():
        triangulate(name, mark)
    positions(json.loads(subprocess.check_output(["node", HERE / "loreto_conch.cjs"])))
    if args.frames:
        pictures(*args.frames)
