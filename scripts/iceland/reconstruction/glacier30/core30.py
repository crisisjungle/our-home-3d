"""Reconstruct the exact native crops from the public, full-frame ground photographs."""

import hashlib
import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
B = Path(os.environ.get("GLACIER_RECONSTRUCTION", HERE.parent)).resolve()
R = B.parents[2]
sys.path[:0] = [str(B), str(B.parent)]
import depth as raster
import fetch
from geo import Ground

LOCAL, region = fetch.LOCAL, fetch.region
depth, backproject = raster.depth, raster.backproject

cv2.setNumThreads(2)
G = Ground(True)


def read(f):
    return json.loads(Path(f).read_bytes())


def save(f, v):
    Path(f).write_text(
        json.dumps(v, ensure_ascii=False, separators=(",", ":"), indent=1) + "\n"
    )


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def projection(i):
    k = np.array([[1 / 2.4, 0, -96 / 2.4], [0, 1 / 2.4, -268 / 2.4], [0.0, 0.0, 1.0]])
    return k @ np.array(read(B / "cloud29/native29.json")[str(i)])


def native(i):
    m = projection(i)
    rho = np.array(read(B / "shore28/stations.json")["radial"])
    center = np.array([1632, 1224])
    y, x = np.indices((720, 1280), dtype=float)
    sample = np.stack([96 + (x + 0.5) * 2.4, 268 + (y + 0.5) * 2.4], -1)
    uv = sample.copy()
    for _ in range(3):
        v = (uv - center) / 2810
        r = (v * v).sum(axis=-1, keepdims=True)
        uv += sample - (uv + v * r * (rho[0] + r * (rho[1] + r * rho[2])))
    src = cv2.imread(str(i) + ".jpg")
    if src is None or src.shape != (2448, 3264, 3):
        raise ValueError("Unexpected image shape")
    corrected = cv2.remap(src, np.float32(uv - 0.5), None, cv2.INTER_LANCZOS4)
    # Match the 97-quality comparison crop used during camera registration.
    ok, encoded = cv2.imencode(".jpg", corrected, [cv2.IMWRITE_JPEG_QUALITY, 97])
    if not ok:
        raise RuntimeError("Crop encoding failed")
    return m, cv2.imdecode(encoded, cv2.IMREAD_COLOR)


def project(p, xyz):
    q = xyz @ p[:, :3].T + p[:, 3]
    return q[..., :2] / q[..., 2:]
