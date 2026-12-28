"""Check photo correspondences in the actual rendered source-camera views.

Self-registration exercises the UVs and applied 3D camera, not object-space
survey precision. The pictures are the texture sources themselves.
"""

import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np

from alignment import HERE


def compare(folder, frames):
    sift = cv.SIFT_create(nfeatures=5500, contrastThreshold=0.025)
    pairs = json.loads((HERE / "pairs.json").read_text())
    for item in pairs:
        w, h = item["frame"]
        raw = cv.imread(str(folder / Path(item["photo"]).name), 0)
        photo = cv.resize(raw, (w, h), interpolation=cv.INTER_AREA)
        view = cv.imread(str(frames / (item["key"] + ".jpg")), 0)
        assert view.shape == photo.shape
        mask = np.zeros_like(photo)
        if item["key"] == "fonteSails":
            mask[69:-32, 102:-124] = 255
        else:
            mask[160 : h - 180, 174 : w - 190] = 255
        (a, p), (b, q) = [sift.detectAndCompute(im, mask) for im in [photo, view]]
        matches = cv.BFMatcher().knnMatch(p, q, k=2)
        samples = [
            [a[m.queryIdx].pt, b[m.trainIdx].pt] for m, n in matches if m.distance < 0.70 * n.distance
        ]
        distance = np.linalg.norm(np.diff(np.array(samples), axis=1), axis=2).ravel()
        high = np.percentile(distance, 90)
        med = np.median(distance)
        print(item["key"], len(samples), "median", round(med, 3), "p90", round(high, 3))
        assert len(samples) > 150 and med < 2.7 and high < 6


if __name__ == "__main__":
    compare(Path(sys.argv[1]), Path(sys.argv[2]))
