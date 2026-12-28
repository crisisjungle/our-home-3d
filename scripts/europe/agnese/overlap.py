"""Test whether the two Dall’Orto images supply useful parallax.

Report matches under a single homography. Do not convert that fit to a
depth estimate for the sculpture. No SIFT arrays are shipped or stored.
"""

import argparse
from pathlib import Path

import cv2 as cv
import numpy as np
from common import source


def overlap(work):
    sift = cv.SIFT_create(contrastThreshold=0.016)

    def keypoints(name):
        image = source(work, name)
        points, desc = sift.detectAndCompute(cv.cvtColor(image, cv.COLOR_BGR2GRAY), None)
        coords = np.array([p.pt for p in points]) * 832 / max(image.shape[:2])
        return coords, desc

    a, da = keypoints("tr26")
    b, db = keypoints("tr27")
    good = [u for u, v in cv.BFMatcher().knnMatch(da, db, k=2) if u.distance < 0.711 * v.distance]
    x = np.array([a[m.queryIdx] for m in good])
    y = np.array([b[m.trainIdx] for m in good])
    matrix, mask = cv.findHomography(x, y, cv.RANSAC, 6.35)
    j = mask.ravel().astype(bool)
    uv = cv.perspectiveTransform(x[None, j], matrix)[0]
    rms = np.sqrt(np.mean(np.sum((uv - y[j]) ** 2, axis=1)))
    print(len(good), "matches,", int(j.sum()), "inliers,", round(float(rms), 4), "RMS px")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    overlap(parser.parse_args().work)
