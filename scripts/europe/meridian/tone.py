"""Compare rendered colour and motion against the registered shots.
Give the study-cache root, followed by the output directory of review.cjs.
Only the foreground marble is checked in the long Kamaras view.
"""

import argparse
from pathlib import Path

import cv2 as cv
import numpy as np

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("cache", type=Path)
p.add_argument("rendered", type=Path)
args = p.parse_args()


def read(path):
    img = cv.imread(str(path))
    if img is None:
        raise ValueError("Missing comparison " + str(path))
    return cv.cvtColor(img, cv.COLOR_BGR2RGB)


def check(a, b, key, limit):
    first = np.median(a.reshape(-1, 3), axis=0)
    second = np.median(b.reshape(-1, 3), axis=0)
    err = np.abs(a.astype(float) - b)
    print(key, "median", first, "model", second, "mean absolute error", err.mean(axis=(0, 1)).round(2))
    assert np.max(np.abs(first - second)) < limit, key


for src, name, roi, tol in [
    ("milan/aisle/floor17-1920.jpg", "dialSun", np.s_[:, :], 16),
    ("reference/floor3L.jpg", "dialKamaras", np.s_[385:, :], 21),
    ("milan/aisle/da302-1920.jpg", "dialCapricorn", np.s_[145:712, 222:762], 12),
]:
    b = read(args.rendered / (name + ".jpg"))
    a = cv.resize(read(args.cache / src), b.shape[:2][::-1], interpolation=cv.INTER_AREA)
    check(a[roi], b[roi], name, tol)


def centre(key):
    img = read(args.rendered / (key + ".jpg"))
    white = np.uint8(np.min(img, axis=2) > 246)
    loops, _ = cv.findContours(white, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_NONE)
    return None if not loops else max(loops, key=cv.contourArea)


for key in ["dialSun", "dialZenith", "dialPast", "nightAla"]:
    bright = centre(key)
    area = 0 if bright is None else cv.contourArea(bright)
    if key == "nightAla":
        print(key, "largest saturated area", area)
        assert area < 450
        continue
    M = cv.moments(bright)
    p = np.array([M["m10"], M["m01"]]) / M["m00"]
    print(key, "moving disc centre", p.round(2), "pixels, area", round(area))
    assert area > 10000
