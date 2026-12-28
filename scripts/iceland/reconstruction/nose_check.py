"""Use the live renderer at eight off-axis lenses, including the two
short-baseline check stations and a third view with no useful depth.
Give each image its own dry polygon, held fixed across revisions.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from elbow_check import compare
from geo import decompose
from nose_color import source
from nose_match import CAMERAS
from nose_views import DIR, correct, matrices

W, H = 1440, 810


def lens(k):
    return crop_camera(matrices()[k], [2.55, 1.0, 16.46], 8.0)


def crop_camera(A, center, height):
    fwd = A[2, :3]
    C = np.linalg.solve(A[:, :3], -A[:, 3])
    xy = A[:2, :3] @ fwd
    rot = A[:2, :3] - xy[:, None] * fwd
    f = np.linalg.norm(rot[1])
    roll = decompose(np.vstack([rot / f, fwd]))[2]
    q = A @ np.r_[center, 1.0]
    half = np.arctan(0.5 * height / q[2])
    step = 2.0 * np.tan(half) * f / H
    origin = q[:2] / q[2] - step * np.array([W, H]) * 0.5
    args = np.r_[
        C,
        C + 65 * fwd,
        np.degrees(2 * half),
        -roll,
        (xy - origin) / (step * np.array([W, H])) - 0.5,
    ]
    return args.round(9).tolist(), origin, step


def region(k):
    img, border = source(k)
    _, origin, step = lens(k)
    y, x = np.mgrid[:H, :W].astype("f")
    uv = correct(k, origin + step * (np.dstack([x, y]) + 0.5)).astype("f") - 0.5
    ref = cv2.remap(img, uv, None, cv2.INTER_CUBIC)[:, :, ::-1]
    mask = cv2.remap(border, uv, None, cv2.INTER_LINEAR) > 8.0
    return ref, mask


def fields():
    data = {}
    for k in CAMERAS:
        a = lens(k)[0]
        data[f"nose{k}"] = [a, a, 2]
    (DIR / "lenses.json").write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    fields()
    if len(sys.argv) < 2:
        raise SystemExit()
    stats = {}
    folder = DIR / "ref"
    folder.mkdir(exist_ok=True)
    for k in CAMERAS:
        ref, mask = region(k)
        cv2.imwrite(str(folder / f"nose{k}.jpg"), ref, [cv2.IMWRITE_JPEG_QUALITY, 97])
        stats[k] = {}
        for d in sys.argv[1:]:
            data = compare(k, Path(d) / f"nose{k}.jpg", ref, mask)
            stats[k][d] = data
            print(k, d, *data)
    (DIR / "validation.json").write_text(json.dumps(stats, indent=2) + "\n")
