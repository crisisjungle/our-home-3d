"""Measure live 3DGS strength on the same visible surface in four photos."""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from depth import backproject, triangle_depth
from evaluate35 import scene
from geometry34 import RIG, dims, radial
from matches35 import W
from observers import CROPS
from pigment34 import mask
from relief34 import chart
from rig34 import matrices
from ties import W as BASE

cv2.setNumThreads(2)


def projection(k):
    x, y, size = CROPS[k]
    w, h = dims(k)
    origin = np.array([w * x / 1920, h * 0.5 + w * (y - 540) / 1920])
    pitch = w * size / (1536 * 1920)
    P = matrices()[k].copy()
    P[:2] -= origin[:, None] * P[2]
    P[:2] /= pitch
    j, i = np.mgrid[:864, :1536].astype("f")
    camera = radial(k, RIG[k], (np.dstack([i, j]) + 0.5) * pitch + origin).astype("f") - 0.5
    static = cv2.remap(mask(k), camera, None, cv2.INTER_NEAREST)
    return P, static > 0


def read(d, k):
    p = str(d / f"sod{k}.jpg")
    a = cv2.imread(p, cv2.IMREAD_GRAYSCALE)
    if a is None or a.shape != (864, 1536):
        raise ValueError(p)
    return np.float32(a)


def sites(k, geo):
    P, select = projection(k)
    faces = np.fromfile(geo / "rim.bin", "f").reshape(-1, 3, 4)[:, :, :3]
    z = triangle_depth(faces, P, 1536, 864)
    d = z.copy()
    for a in scene(geo):
        d = triangle_depth(a, P, 1536, 864, d)
    for item in ["sheet1", "river1"]:
        d = triangle_depth(
            np.fromfile(geo / (item + ".bin"), "f").reshape(-1, 3, 4)[:, :, :3], P, 1536, 864, d
        )
    X = backproject(P, z)
    s, v, _r = chart(X)
    select &= (z < 130) & (z < d + 0.004) & (s > -0.73) & (s < 5.42) & (v > 3.32) & (v < 8.12)
    return cv2.erode(np.uint8(select), np.ones((11, 11), "u1")) > 0


def values(a, b, ok):
    def band(g, scale):
        return (g - cv2.GaussianBlur(g, (0, 0), scale))[ok]

    def corr(x, y):
        return float(np.corrcoef(x, y)[0, 1])

    def score(s):
        return corr(band(a, s), band(b, s))

    diff = a[ok] - b[ok]
    return {
        "pixels": int(ok.sum()),
        "fine": score(2.0),
        "coarse": score(6.0),
        "psnr": float(20 * np.log10(255.0 / np.sqrt(np.mean(diff**2)))),
        "mae": float(np.mean(abs(diff))),
    }


def measure(tag, amplitudes):
    out = {}
    for k in (83, 84, 68, 137):
        ref = read(BASE / "real", k)
        visible = sites(k, W / tag)
        assert np.sum(visible) > 12000
        out[k] = {}
        for a in amplitudes:
            img = read(Path("qa") / f"{tag}-a{a}", k)
            row = values(ref, img, visible)
            print(k, a, *[round(v, 4) for v in row.values()])
            out[k][a] = row
    (W / tag / "fields.json").write_text(json.dumps(out, indent=2) + "\n")


if __name__ == "__main__":
    measure(sys.argv[1], sys.argv[2:])
