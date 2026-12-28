"""Reference grid in a common rectified pinhole frame. Keep a second
audit at the unmodified original cameras using cloud31/check31.py."""

import json
import sys

import cv2
import numpy as np
from bundle32 import W
from check31 import KEYS, filename, stats
from depth import backproject, depth
from flight32 import optics
from rays31 import source
from ridge import distort
from slanted import base


def read(key, tag, w):
    M, _c, K, d = optics(key, tag)
    h = w * 9 // 16
    v, u = np.indices((h, w), dtype="f") + 0.5
    xy = distort(np.stack((u, v), -1) * (2400.0 / w), K.astype("f"), d.astype("f"))
    ref = cv2.remap(
        source(key, 3840),
        xy.astype("f") * (3840.0 / 2400.0) - 0.5,
        None,
        cv2.INTER_AREA,
    )
    M = np.diag([w / 2400, w / 2400, 1]) @ M
    z = depth(base(), M, w, h)
    ok = z < 2200
    z[~ok] = 1
    e, n, hgt = backproject(M, z).transpose(2, 0, 1)
    ok &= (
        (e > -91.0)
        & (e < 606.0)
        & (n > 596.0)
        & (n < 1680.0)
        & (hgt >= 36)
        & (hgt <= 465)
    )
    focus = (e > -10.0) & (e < 395.0) & (n > 639.0) & (n < 1548.0)
    ok = cv2.erode(ok.astype("u1"), np.ones((25, 25), "u1")) > 0
    masks = {"all": ok, "central": ok & focus}
    for low, high in ((36, 119), (119, 173), (173, 270), (270, 347), (347, 464)):
        masks[str(low)] = ok & (hgt >= low) & (hgt < high)
    return ref, masks


def compare(tag, versions, keys=KEYS, w=1920):
    rows = {k: {} for k in versions}
    for key in keys:
        ref, mask = read(key, tag, w)
        for version in versions:
            path = W / (tag + "-" + version) / filename(key)
            im = cv2.imread(str(path))
            if im is None:
                raise FileNotFoundError(path)
            assert ref.shape == im.shape
            rows[version][key] = stats(ref, im[:, :, ::-1], mask)
    for version, measurements in rows.items():
        (W / (tag + "-" + version + ".json")).write_text(
            json.dumps(measurements, indent=1) + "\n"
        )
    return rows


def report(rows):
    for group in ["AB", "CD"]:
        for label in ["all", "central", "36", "119", "173", "270", "347"]:
            out = []
            for dataset in rows.values():
                x = np.mean(
                    [v[label] for k, v in dataset.items() if k[0] in group], axis=0
                )
                out.append([round(float(v), 3) for v in x[[16, 18, 13]]])
            print(group, label, *out)


if __name__ == "__main__":
    report(compare(sys.argv[1], sys.argv[2:]))
