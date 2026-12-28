"""Evaluate the southern tooth in rectified near views.

The dry mask is image-dependent and held fixed across versions. Neither
the mask nor any other input is applied to the game capture. Film and
spray can be in front of the same landmarks in some versions.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from alcove_match import check
from elbow_check import compare
from nose_check import H, W, crop_camera
from tooth import boundary, local
from tooth_registration import calibrated
from tooth_views import DIR, IMAGES, lens

STATIONS = [32, 36, 99, 24, 76, 145, 106, 68]


def fields():
    m = calibrated()
    data = {}
    angles = {}
    for k in STATIONS:
        args, origin, step = crop_camera(m[k], [2.51, -8.41, 16.96], 6.42)
        data[f"rib{k}"] = [args, args, 2]
        angles[k] = (origin, step)
    (DIR / "lenses.json").write_text(json.dumps(data, indent=2) + "\n")
    return angles


def region(k, origin, step):
    raw = cv2.imread(str(check(*IMAGES[k])))
    y, x = np.mgrid[:H, :W].astype("f")
    uv = lens(k, origin + step * (np.dstack([x, y]) + 0.5)).astype("f")
    ref = cv2.remap(raw, uv - 0.5, None, cv2.INTER_CUBIC)
    mask = boundary(k, local(k, uv.reshape(-1, 2))).reshape(H, W) > 8.0
    return ref, mask


if __name__ == "__main__":
    poses = fields()
    folder = DIR / "ref"
    folder.mkdir(exist_ok=True)
    stats = {}
    for k, a in poses.items():
        ref, mask = region(k, *a)
        cv2.imwrite(str(folder / f"rib{k}.jpg"), ref, [cv2.IMWRITE_JPEG_QUALITY, 96])
        stats[k] = {}
        for d in sys.argv[1:]:
            data = compare(k, Path(d) / f"rib{k}.jpg", ref, mask)
            stats[k][d] = data
            print(k, d, *data)
    if sys.argv[1:]:
        (DIR / "validation.json").write_text(json.dumps(stats, indent=2) + "\n")
