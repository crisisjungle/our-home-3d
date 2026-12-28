"""Image comparison on the oblique stream as seen from downstream.

There is no correspondence of individual foam patches between days.
Inspect the distribution of light and the shape of dark islands on the
same fixed patch of sensor, ignoring invalid sites near the crop edge.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from geometry34 import screen, small
from matches35 import W
from observers import CROPS
from rig34 import matrices
from ties import W as D

cv2.setNumThreads(2)
QA = Path("qa")
STAGES = {68: 1, 137: 2, 83: 1, 84: 2, 114: 0, 106: 1, 23: 1}


def pixels(k):
    c = matrices()[k]
    X, Y, S = CROPS[k]
    data = json.loads((W / "steps.json").read_text())
    q = np.array(data["curve"])
    uv = small(k, screen(c, q[:, :, :3].reshape(-1, 3)))
    xy = ((uv - [X, Y]) * (1536 / S) - 0.5).reshape(q.shape[:2] + (2,))
    return np.float32(xy.transpose(1, 0, 2))


def pictures(d, k):
    if d == "real":
        return [D / "real" / f"sod{k}.jpg"]
    folder = QA / d
    if d.startswith("@"):
        folder = QA / (d[1:] + "-r" + str(STAGES[k]))
    meta = json.loads((folder / "survey.json").read_text())
    assert (folder / f"sod{k}.jpg").exists()
    n = meta["info"][f"sod{k}"].get("count", 1)
    return [folder / (f"sod{k}" + ("-" + str(i) if i else "") + ".jpg") for i in range(n)]


def readings(d, k, xy):
    sites = []
    for path in pictures(d, k):
        frame = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
        assert frame.shape == (864, 1536)
        frame = cv2.GaussianBlur(frame, (9, 9), 1.69)
        sites.append(cv2.remap(frame, xy, None, cv2.INTER_LINEAR))
    return np.float32(sites)


def measure(frames, ref):
    image = frames.mean(axis=0)
    mask = np.s_[2:78, 3:80]
    right = np.s_[3:65, 50:79]
    diff = np.abs(image - ref)
    output = {
        "error": diff[mask].mean(),
        "inside": diff[right].mean(),
        "light": (frames[:, 3:65, 50:79] > 158).mean(),
        "across": (frames[:, 3:65, 10:49] > 158).mean(),
        "std": frames[:, 3:65, 50:79].std(),
        "n": len(frames),
    }
    return {k: round(float(v), 4) for k, v in output.items()}


def review(cameras, sets):
    table = {}
    for k in cameras:
        xy = pixels(k)
        ref = readings("real", k, xy)[0]
        table[k] = {}
        for i, d in enumerate(["real"] + sets):
            frames = readings(d, k, xy)
            m = measure(frames, ref)
            print(k, d, *[round(f, 3) for f in m.values()])
            if "--matrix" in sys.argv:
                out = cv2.resize(frames.mean(axis=0), (10, 9), interpolation=cv2.INTER_AREA)
                print(np.int32(out))
            table[k][d] = m
    (W / "steps-results.json").write_text(json.dumps(table, indent=1) + "\n")


if __name__ == "__main__":
    review(
        list(map(int, sys.argv[1].split(","))), [s for s in sys.argv[2:] if not s.startswith("--")]
    )
