import json
import sys
from pathlib import Path

import numpy as np


def read(p):
    return json.loads(Path(p).read_bytes())


groups = {
    "south": ["south98", "south82", "south99", "south100", "south101", "south81"],
    "falls": ["fallA", "fallK", "fallD"],
    "east": ["bay97", "bay166", "bay168", "bay170", "bay172"],
    "north": ["ship78", "ship93", "ship94", "west65"],
    "high": ["Bei", "Vac", "pub6"],
}


def vector(q):
    return np.array(
        [q[f] for f in ["y", "range", "blue", "gr", "fine", "band", "xy", "xyFine"]]
    )


def report(j, z, keys, tags):
    vs = [
        np.stack([vector(j[k][r][z]) for r in tags])
        for k in keys
        if k in j and all(r in j[k] and z in j[k][r] for r in tags)
    ]
    if not vs:
        return []
    mid = np.median(vs, axis=0)
    return [
        str(len(vs)),
        *[
            "/".join(f"{v:.{0 if idx < 4 else 2}f}" for v in x)
            for idx, x in enumerate(mid.T)
        ],
    ]


if __name__ == "__main__":
    z = sys.argv[1]
    tags = ["reference", *sys.argv[2:]]
    j = read(Path(tags[-1], "stats.json"))
    print("zone,n,Y,range,B-R,G-R,fine,band,xy,xyFine")
    for name, keys in groups.items():
        print(name, *report(j, z, keys, tags))
    for k in groups["south"] + ["Bei", "Vac", "pub6", "fallA", "bay97", "ship78"]:
        print(k, *report(j, z, [k], tags))
