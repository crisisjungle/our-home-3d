"""Read real WebGL frames at the original camera matrices. Compare only
the common visible field. The upper and lower masks are defined in angle.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from rays31 import W, angles, sky, unproject, visibility

KEYS = (
    "A001",
    "A007",
    "A013",
    "A018",
    "A023",
    "A027",
    "B001",
    "B009",
    "B018",
    "C001",
    "C005",
    "C009",
    "D001",
    "D007",
    "D012",
)


def filename(key):
    return (
        "caio"
        + {"A": "", "B": "2", "C": "20", "D": "24"}[key[0]]
        + "_"
        + key[1:]
        + "Fall.jpg"
    )


def read(tag, key, width):
    p = Path("qa") / tag / filename(key)
    im = cv2.imread(str(p))
    if im is None:
        raise FileNotFoundError(p)
    return cv2.resize(im, (width, 9 * width // 16), interpolation=cv2.INTER_AREA)[
        :, :, ::-1
    ]


def stats(source, pred, mask):
    def levels(image):
        y = image @ np.array([0.2126, 0.7152, 0.0722], "f")
        c = image[..., 2].astype("f") - image[..., 0]
        blur = [cv2.GaussianBlur(y, (0, 0), v) for v in [0.94, 3.6, 11.8]]
        return np.stack(
            [
                image[..., 0],
                image[..., 1],
                image[..., 2],
                y,
                c,
                blur[0] - blur[1],
                blur[1] - blur[2],
            ],
            axis=-1,
        )

    r, p = levels(source), levels(pred)
    out = {}
    for label, m in mask.items():
        if m.sum() < 1000:
            continue
        a, b = r[m], p[m]
        avg = np.array([q.mean(0, dtype="d")[:5] for q in (a, b)])
        dev = np.array([q.std(0, dtype="d")[[3, 5, 6]] for q in (a, b)])
        out[label] = np.round(
            np.r_[
                avg.ravel(),
                dev.ravel(),
                abs(a[:, :3] - b[:, :3]).mean(),
                abs(a[:, 3] - b[:, 3]).mean(),
                np.corrcoef(a[:, 3], b[:, 3])[0, 1],
            ],
            4,
        ).tolist()
    return out


def masks(key, width, mount):
    A, c, im, mask = sky(key, width)
    v, u = np.indices(mask.shape, dtype="f") + 0.5
    ray = unproject(A, np.stack((u, v), -1))
    az, alt = angles(ray)
    r = (mask > 0.5) & (alt > 0.65) & (alt < 21)
    out = {"sky": r}
    for label, m in [("W", az < 9.0), ("E", az > 18.0)]:
        for layer, a, b in [
            ("rim", 0.65, 3.95),
            ("low", 3.95, 11.0),
            ("high", 11.0, 22.0),
        ]:
            out[layer + label] = m & r & (alt >= a) & (alt < b)
    if mount:
        z = visibility(A, width)
        e, n, h = np.moveaxis(ray * z[..., None] + c, -1, 0)
        ok = (e > -165) & (e < 636) & (n > 568) & (n < 2070) & (h > 35) & (z < 2200)
        good = cv2.erode(np.uint8(ok), np.ones((13, 13), "u1")) > 0
        out["rock"] = good
        for label, a, b in [
            ("tip", 347, 485),
            ("cliff", 270, 347),
            ("high", 173, 270),
            ("ledge", 119, 173),
            ("base", 40, 119),
        ]:
            out[label] = good & (h >= a) & (h < b)
        out["field"] = (h > 3) & (h < 57) & (n > 180) & (n < 568) & (z < 1230)
    return im, out


def summary(path, verbose=False):
    data = json.loads(path.read_text())
    for group in ["AB", "CD"]:
        labels = []
        for k, v in data.items():
            if k[0] in group:
                labels.extend(l for l in v if l not in labels)
        print(path.stem, group)
        for label in labels:
            if not verbose and label not in ("sky", "rock", "lowW", "lowE"):
                continue
            arr = np.array(
                [v[label] for k, v in data.items() if k[0] in group and label in v]
            )
            if not len(arr):
                continue
            v = arr.mean(axis=0)
            print(
                label,
                len(arr),
                "MAE",
                v[16:].round(2),
                "L",
                v[[3, 8]].round(1),
                "B-R",
                v[[4, 9]].round(1),
                "SD",
                v[10:16].round(2),
            )


def audit(tags, width=960):
    all_data = {tag: {} for tag in tags}
    for key in KEYS:
        im, mask = masks(key, width, True)
        for tag in tags:
            all_data[tag][key] = stats(im, read(tag, key, width), mask)
    for tag, rows in all_data.items():
        p = W / (tag + ".json")
        p.write_text(json.dumps(rows, indent=1) + "\n")
        summary(p)


if __name__ == "__main__":
    audit(sys.argv[1:])
