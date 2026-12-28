import json
import sys
from pathlib import Path

import cv2
import numpy as np

# The upper-left crop corner is in the original 1056 x 594 calibration frame.
windows = {
    "B009": {
        "reed": [5, 235, 392, 244],
        "row": [0, 245, 144, 261],
        "field": [150, 245, 400, 262],
        "front": [2, 264, 412, 281],
        "shed": [398, 247, 525, 271],
        "back": [510, 212, 699, 231],
    },
    "B018": {
        "reed": [5, 234, 388, 245],
        "row": [0, 246, 212, 262],
        "field": [215, 246, 456, 262],
        "front": [5, 267, 421, 282],
        "shed": [468, 247, 591, 271],
        "back": [548, 218, 731, 235],
    },
    "D012": {
        "reed": [2, 233, 340, 242],
        "row": [0, 243, 214, 258],
        "field": [220, 246, 466, 263],
        "front": [3, 267, 358, 278],
        "shed": [488, 245, 571, 263],
    },
    "D007": {
        "row": [0, 245, 87, 260],
        "field": [2, 268, 145, 278],
        "shed": [114, 247, 243, 271],
    },
    "B001": {
        "field": [2, 240, 127, 256],
        "front": [3, 266, 190, 279],
        "shed": [95, 244, 215, 270],
    },
}


def photo(tag, key):
    p = "reference/lens" + key + ".jpg" if tag == "real" else tag + "/" + key + ".jpg"
    return np.float32(cv2.imread(p)[..., ::-1])


def region(a):
    grey = a @ np.array([0.2126, 0.7152, 0.0722], "f")
    return np.r_[
        np.mean(a, (0, 1)), grey.std(), np.percentile(grey, 90), np.percentile(grey, 10)
    ]


def report(tags, cases=windows):
    results = {}
    for view in cases:
        imgs = [photo(tag, view) for tag in tags]
        print(view)
        results[view] = {}
        for key, (x, y, z, t) in cases[view].items():
            data = [u[y:t, x:z] for u in imgs]
            stats = np.stack([region(i) for i in data])
            out = stats[:, :4].round().astype(int)
            errors = np.array([np.abs(x - data[0]).mean() for x in data[1:]])
            results[view][key] = {
                "roi": [x, y, z, t],
                "statistics": stats.round(2).tolist(),
                "mae": errors.round(3).tolist(),
            }
            print(
                key, "  ".join(" ".join(map(str, row)) for row in out), errors.round(2)
            )
    for subset in [
        ["row", "field", "front", "reed"],
        ["shed", "back"],
        ["row", "field", "front", "reed", "shed", "back"],
    ]:
        rows = [
            v["mae"]
            for i, rec in results.items()
            for k, v in rec.items()
            if k in subset
        ]
        print("ave", subset, np.mean(rows, 0).round(3))
    Path(tags[-1] + "-metrics.json").write_text(
        json.dumps({"tags": tags, "measure": results}, indent=1)
    )


if __name__ == "__main__":
    report(["real", "old", *sys.argv[1:]])
