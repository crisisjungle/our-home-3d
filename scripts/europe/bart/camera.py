"""Calibrated cameras for the Duomo's San Bartolomeo. Units are metres."""

import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np

here = Path(__file__).resolve().parent
source = json.loads((here / "sources.json").read_text())
orbit = {int(q): v for q, v in json.loads((here / "orbit.json").read_text()).items()}
outline = {}
for row in (here / "silhouettes.txt").read_text().splitlines():
    q, *x = map(int, row.split())
    outline.setdefault(abs(q), []).append(np.array(x, dtype=np.float32).reshape(-1, 2))
with np.load(here / "ties.npz", allow_pickle=False) as ties:
    xyz = ties["p"].astype(np.float32) / 1000
    seen = ties["views"]


def read(base, q, width=0):
    spec = source[str(q)]
    payload = (base / spec["file"]).read_bytes()
    if hashlib.sha256(payload).hexdigest() != spec["sha256"]:
        raise ValueError("Wrong image revision: " + spec["file"])
    data = cv.imdecode(np.frombuffer(payload, np.uint8), cv.IMREAD_COLOR)
    if width:
        h, w = data.shape[:2]
        k = width / max(w, h)
        data = cv.resize(
            data, (round(w * k), round(h * k)), interpolation=cv.INTER_AREA if k < 1 else cv.INTER_CUBIC
        )
    return data


class Camera:
    def __init__(self, q, calibration=None):
        v = np.array(calibration if calibration is not None else orbit[q], dtype=np.float32)
        self.q = q
        self.eye = v[:3]
        self.rotation = v[3:12].reshape(3, 3)
        self.focal = v[12]
        self.pp = v[13:15]
        self.k = v[15]
        self.w, self.h = np.rint(2 * self.pp).astype(int)
        self.scale = max(self.w / 240, self.h / 400)
        self.seen = (
            xyz[(seen >> list(orbit).index(q)) & 1 > 0]
            if q in orbit
            else np.empty((0, 3), dtype=np.float32)
        )

    def project(self, x):
        a, b, d = ((x - self.eye) @ self.rotation.T).T
        a, b = a / d, b / d
        corr = self.focal * (1 + self.k * (a * a + b * b))
        return a * corr + self.pp[0], b * corr + self.pp[1], d

    def uv(self, x):
        a, b, d = self.project(x)
        return np.column_stack((a / self.w, b / self.h))

    def trace_uv(self, x):
        a, b, d = self.project(x)
        return (np.column_stack((a, b)) - self.pp) / self.scale + [120, 200]

    def label(self, pt):
        return np.rint((pt - [120, 200]) * self.scale + self.pp).astype(np.int32)

    def raw_mask(self):
        result = np.zeros((self.h, self.w), np.uint8)
        for i, m in enumerate(outline[self.q]):
            cv.fillPoly(result, [self.label(m)], 255 if i == 0 else 0)
        return result


def mask(base, cam):
    path = base / "cut" / f"{cam.q}.png"
    if path.exists():
        value = cv.imread(str(path), cv.IMREAD_GRAYSCALE)
        if value is not None and value.shape == (cam.h, cam.w):
            return value
    return cam.raw_mask()
