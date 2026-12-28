"""Check which constrained solutions transfer across height and distance."""

import sys

import cottages
import numpy as np
from check31 import KEYS
from control import assess
from ridge import check, sensor, uv


def houses(tags):
    xyz = cottages.game()[0]
    for tag in tags:
        pe = []
        for name, marks in cottages.FIT.items():
            key = ("B" if name.startswith("caio2") else "A") + name[-3:]
            pe.append(uv(sensor(tag, key), xyz) - np.array(marks).reshape(8, 2) / 4.8)
        d = np.linalg.norm(pe, axis=2)
        print(
            tag,
            "cottage",
            np.round(
                [np.median(d[[3, 6]]), np.percentile(d[[3, 6]], 90), np.median(d)], 2
            ),
        )


if __name__ == "__main__":
    tags = sys.argv[1:]
    assess(tags)
    houses(tags)
    check(tags, KEYS[1:9:2])
