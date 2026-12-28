"""Matched off-axis lenses for the game. Compare only dry static areas.

The crops on the high- and low-water days are different photographs.
The contemporary platform did not exist in 2016. Never use its pixels
to score the earlier image. No colour matching or tone mapping is
performed on the browser frames.
"""

import json
from pathlib import Path

import cv2
import numpy as np
from alcove_match import IMAGES, check
from elbow import DIMS, MODELS, OUT, P
from elbow_color import BORDERS
from elbow_splats import MASK24
from geo import decompose
from pool_views import warp

# Native square-pixel cameras. Each rectified field subtends a 3:4 frame.
CROPS = {
    24: (-56.0, 13.0, 1290.0),
    76: (357.0, 1251.0, 1192.0),
    84: (1370.0, 1482.0, 888.0),
    135: (-10.0, 925.0, 1920.0),
    145: (3248.0, 730.0, 1240.0),
}
W, H = 960, 1280
BORDERS = {**BORDERS, 24: MASK24}


def lens(k):
    left, top, height = CROPS[k]
    width = height * 0.75
    A = P[k]
    C = -np.linalg.solve(A[:, :3], A[:, 3])
    ax, ay = DIMS[k]
    dx, dy = ax / 2.0, ay / 2.0
    Y = A[1, :3] - dy * A[2, :3]
    X = A[0, :3] - dx * A[2, :3]
    scale = np.linalg.norm(Y)
    orient = np.array([X / np.linalg.norm(X), Y / scale, A[2, :3]])
    roll = decompose(orient)[2]
    half = np.arctan((height * 0.5) / scale)
    params = np.r_[
        C,
        C + A[2, :3] * 65,
        np.degrees(2 * half),
        -roll,
        (dx - left) / width - 0.5,
        (dy - top) / height - 0.5,
    ]
    return np.round(params, 9).tolist()


def map_crop(k):
    left, top, height = CROPS[k]
    j, i = np.mgrid[:H, :W].astype("f")
    scale = height / H
    uv = np.dstack([left + (i + 0.5) * scale, top + (j + 0.5) * scale])
    return warp(k, MODELS.get(k), uv).astype("f") - 0.5


def fields():
    data = {}
    for k in CROPS:
        a = lens(k)
        data[f"flake{k}"] = [a, a, 2]
    (OUT / "close.json").write_text(json.dumps(data, indent=2) + "\n")
    return data


def region(k):
    raw = cv2.imread(str(check(*IMAGES[k])))
    uv = map_crop(k)
    ref = cv2.remap(raw, uv, None, cv2.INTER_CUBIC)
    clip = np.zeros(raw.shape[:2], np.uint8)
    cv2.fillPoly(clip, [BORDERS[k].astype("i4")], 1)
    mask = cv2.remap(clip, uv, None, cv2.INTER_NEAREST) > 0
    # Separate dry face. A smaller high band above the modern rail in 76.
    if k == 76:
        mask[412:] = False
    mask = cv2.erode(mask.astype("u1"), np.ones((15, 15), np.uint8)) > 0
    return ref, mask


def channel(src):
    return cv2.cvtColor(src, cv2.COLOR_BGR2GRAY).astype("f") / 255.0


def compare(k, file, ref, mask):
    x = cv2.imread(str(file))
    if x is None or x.shape != ref.shape:
        raise ValueError(file)
    a, b = channel(ref), channel(x)
    am, bm = a[mask], b[mask]
    diff = am - bm

    def corr(a, b):
        return round(float(np.corrcoef(a, b)[0, 1]), 5)

    def contrast(s, sz):
        return (s - cv2.GaussianBlur(s, (0, 0), sz))[mask]

    def contrast_score(r):
        return corr(contrast(a, r), contrast(b, r))

    return [
        round(float(np.mean(am)), 4),
        round(float(np.mean(bm)), 4),
        round(float(np.mean(abs(diff))), 5),
        corr(am, bm),
        contrast_score(24.0),
        contrast_score(10.0),
        contrast_score(4.0),
    ]


if __name__ == "__main__":
    import sys

    fields()
    if not sys.argv[1:]:
        raise SystemExit(0)
    stats = {}
    for k in CROPS:
        ref, mask = region(k)
        stats[k] = {}
        for folder in sys.argv[1:]:
            filename = Path(folder) / f"flake{k}.jpg"
            data = compare(k, filename, ref, mask)
            stats[k][folder] = data
            print(k, folder, *data)
    (OUT / "validation.json").write_text(json.dumps(stats, indent=1) + "\n")
