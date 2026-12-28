"""Independent check on BIVI positions in the complete upper and lower VFD guide.

The catalogue images are local alignment references. Compare all 33 slots
with near-uniform course spacing rather than assuming the figure locations
are correct. This test is independent of the drawing and actual UV bake.
"""

import sys
from pathlib import Path

import cv2 as cv
import numpy as np

from readings import original


def normalize(a):
    x = a.astype(np.float32)
    return (x - x.mean(axis=(-3, -2), keepdims=True)) / (x.std(axis=(-3, -2), keepdims=True) + 1e-6)


def score(sample, slots):
    results = []
    for w in (13, 15, 17, 19, 21):
        for h in (26, 29, 32, 36, 40):
            t = cv.resize(sample, (w, h), interpolation=cv.INTER_AREA)
            for j in range(-2, 3):
                for i in range(-3, 4):
                    ax, bx = max(j, 0), max(-j, 0)
                    ay, by = max(i, 0), max(-i, 0)
                    W, H = min(15 - ax, w - bx), min(32 - ay, h - by)
                    fragment = normalize(t[by : by + H, bx : bx + W])
                    obs = normalize(slots[:, ay : ay + H, ax : ax + W])
                    results.append(np.mean(fragment * obs, axis=(1, 2, 3)))
    return np.max(results, axis=0)


def check(folder):
    guide = original(folder, "../aisle/ofo38.jpg")
    chips = {}
    for j, x in enumerate([4, 32, 60]):
        for i in range(11):
            y = 511 - i * 39
            patch = guide[y - 37 : y - 2, x + 2 : x + 20]
            chips[str(i + 1) + "abc"[j]] = cv.resize(patch, (15, 32), interpolation=cv.INTER_AREA)
    for k, code in [(92, "2c"), (98, "7a"), (112, "10b")]:
        rankings = score(original(folder, "g" + str(k) + ".jpg"), np.array(list(chips.values())))
        order = np.argsort(-rankings)
        a, b = order[:2]
        winner = list(chips)[a]
        print(
            k, winner, round(float(rankings[a]), 3), "second", list(chips)[b], round(float(rankings[b]), 3)
        )
        assert winner == code and rankings[a] - rankings[b] > 0.20


if __name__ == "__main__":
    check(Path(sys.argv[1]))
