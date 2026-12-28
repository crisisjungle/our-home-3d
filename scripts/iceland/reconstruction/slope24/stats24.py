"""Compare ground bands, hold-out areas, grass cuts and seasonal guard views."""

import sys
from pathlib import Path

import cv2
import numpy as np
from views24 import read, save

from marks import marks
from surface24 import controls, groups, region

ids = sys.argv[1:]
tag = ids[-1]
data = read(Path(tag, "terrain.json"))
labels = ["reference", "hill0", *ids]
timed = "test" + tag[4:]
order = [
    "nearTurf",
    "farTurf",
    "apron",
    "base",
    "break",
    "lip",
    "lowerMoss",
    "upperMoss",
    "lowerRock",
    "upperRock",
]
groups24 = {
    "south": groups["south"],
    "baseline4": ["south98", "south82", "south99", "south100"],
    "south101": ["south101"],
    "falls": groups["falls"],
    "close141": ["close141"],
    "summer108": ["summer108"],
}


def score(keys):
    units = {}
    for f in order + [
        "frontFoot",
        "eastFoot",
        "westFoot",
        "frontFace",
        "eastFace",
        "westFace",
        "full",
        "peak",
        "crown",
    ]:
        values = [data[k][f] for k in keys if f in data[k]]
        if not values:
            continue
        units[f] = np.round(np.median(values, axis=0), 2)
    metrics = [units[q] for q in order if q in units]
    b = np.stack(metrics)
    err = np.mean(np.abs(b[:, :, 1:] - b[:, :, :1]), axis=0)
    return {
        "n": len(metrics),
        "mae": np.round(err, 2).tolist(),
        "regions": {k: v.tolist() for k, v in units.items()},
    }


def pair_metrics():
    accum = {}
    for t in (0, 1, 3, 4):
        for key in ("field", "knoll"):
            f = f"{key}{t}_at4.3.jpg"
            a, b = [cv2.imread(str(Path(d, f))) for d in ("test0", timed)]
            delta = cv2.absdiff(a, b)
            accum[f] = [
                round(float(delta.mean()), 5),
                int(np.quantile(delta, 0.999)),
                int(delta.max()),
            ]
    return accum


def wear(f):
    q = cv2.imread(f, 0).astype("f")

    def sample(xx, yy):
        return cv2.remap(q, np.float32(xx), np.float32(yy), cv2.INTER_LINEAR).mean(
            axis=0
        )

    metrics = {}
    for key, t in marks.items():
        pts = np.array(t[:7] if key == "west" else t[:9])

        def footprint(centres):
            xx, yy = centres.T
            a, b = np.mgrid[-3:4, -3:4]
            return sample(xx + a.reshape(-1, 1), yy + b.reshape(-1, 1))

        at = footprint(pts)
        direction = np.array([22, 0] if key == "west" else [0, 21])
        margin = 0.5 * (footprint(pts + direction) + footprint(pts - direction))
        metrics[key] = np.round(
            np.array(
                [np.median(at), np.median(margin), np.median(margin - at)], dtype=float
            ),
            2,
        ).tolist()
    return metrics


def expand():
    def gray(p):
        return cv2.imread(str(p), 0)

    out = {}
    for key in ["south101", "close141", "south82", "summer108"]:
        valid, xyz = region(controls[key])
        _e, _n, h = xyz.transpose(2, 0, 1)
        zones = {
            z: cv2.resize(
                ((h > u) & (h < v) & valid).astype("u1"),
                (896, 504),
                interpolation=cv2.INTER_AREA,
            )
            > 0.99
            for z, u, v in [
                ("foot", 44.0, 155.0),
                ("mid", 161.0, 280.0),
                ("cap", 323.0, 451.0),
            ]
        }
        result = {}
        for z, m in zones.items():
            v = []
            for sec in (4.3, 25, 60, 131, 203, 376, 584, 929):
                f = f"{key}_at{sec}.jpg"
                r = [gray(Path(d, f))[m].mean() for d in ("test0", timed)]
                v.append([sec, *r])
            result[z] = np.round(v, 2).tolist()
        out[key] = result
    return out


if __name__ == "__main__":
    summary = {name: score(keys) for name, keys in groups24.items()}
    soles = {f: wear(f + "/close141.jpg") for f in labels}
    stability = pair_metrics()
    time = expand()
    out = {
        "labels": labels,
        "regions": order,
        "columns": ["Y", "G-R", "B-R", "Y10", "Y90", "Y90-Y10", "sigma"],
        "summary": summary,
        "marks": soles,
        "guards": stability,
        "time": time,
    }
    save(Path(tag, "results24.json"), out)
    for key, r in summary.items():
        print(key, r["n"], np.array(r["mae"]).T)
    print("marks", soles)
    print("guard patch", stability)
