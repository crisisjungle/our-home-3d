"""Recover the CC0 photographs used for the east-facing relief chart."""

import json
import os
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

import cv2
import numpy as np
from geo import axes
from PIL import Image
from scipy.ndimage import map_coordinates

HERE = Path(__file__).resolve().parent
sources = json.loads((HERE / "sources.json").read_text())
cache = Path(os.environ.get("EAST_CACHE", ".")).resolve()
cv2.setNumThreads(2)


def rectilinear(src, lens):
    # Same inverse radial model and pixel-centre convention as south.py.
    h, w = src.shape[:2]
    size = np.array([w, h], float) * 1920 / w
    image = np.empty_like(src)
    a, b = np.asarray(lens, np.float32)
    for i in range(0, h, 256):
        y, x = np.mgrid[i : min(i + 256, h), :w]
        uv = (np.stack([x, y], axis=-1).astype("f") + 0.5) * (1920.0 / w)
        d = (uv - 0.5 * size).astype("f") / 960.0
        t = d.copy()
        for _ in range(6):
            r = (t * t).sum(-1, keepdims=True)
            t = d / (1.0 + a * r + b * r * r)
        st = (t * 960.0 + (0.5 * size).astype("f")) * np.float32(w / 1920.0)
        image[i : i + 256] = cv2.remap(src, st - 0.5, None, cv2.INTER_LANCZOS4)
    return image


def panorama(src, params):
    # The original image is a cylindrical panorama with a small shear.
    # RGB from Pillow matches the decoder used for the control solve.
    raw = np.asarray(Image.open(BytesIO(src)).convert("RGB"))
    w, h = 4096, 1536
    _, _, _, yaw, fc, cx, cy, shear = params
    matrix = np.array(
        [[w / 0.828, 0, w / 2], [0, w / 0.828, h / 2], [0, 0, 1.0]]
    ) @ axes(yaw, 0.086, 0)
    rotate = axes(yaw, 0.0, 0.0) @ np.linalg.inv(matrix)
    sx = raw.shape[1] / 1280.0
    image = np.empty((h, w, 3), np.uint8)
    for start in range(0, h, 72):
        end = min(start + 72, h)
        yy, xx = np.indices((end - start, w), np.float64) + 0.5
        yy += start
        vx, vy, vz = [r[0] * xx + r[1] * yy + r[2] for r in rotate]
        u0 = fc * np.arctan2(vx, vz)
        v0 = fc * vy / np.hypot(vx, vz) - shear * u0
        u, v = (u0 + cx) * sx - 0.5, (v0 + cy) * sx - 0.5
        assert (
            min(u.min(), v.min()) >= 0
            and u.max() < raw.shape[1]
            and v.max() < raw.shape[0]
        )
        for j in range(3):
            image[start:end, :, j] = map_coordinates(raw[:, :, j], [v, u], order=1)
    buf = BytesIO()
    Image.fromarray(image).save(buf, format="JPEG", quality=98, subsampling=0)
    return cv2.imdecode(np.frombuffer(buf.getvalue(), np.uint8), cv2.IMREAD_COLOR)


def original(k):
    q = sources[k]
    original = q.get("original", q)
    ready = cache / q["file"]
    prepared = ready.is_file() and (
        os.environ.get("EAST_NATIVE") != "1" or "original" not in q
    )
    record = q if prepared else original
    disk = cache / record["file"]
    if (
        not disk.is_file()
        and os.environ.get("EAST_FETCH") == "1"
        and q["license"] in ("CC0", "CC BY 2.0")
        and "url" in q
    ):
        # Only fetch native images with explicit reuse rights and pinned checksums.
        disk = Path("downloads") / Path(record["file"]).name
        if not disk.is_file():
            req = Request(
                q["url"],
                headers={"User-Agent": "Home-Iceland-Survey/1.0 east alignment"},
            )
            with urlopen(req, timeout=145) as response:
                data = response.read(55_000_000)
            if sha256(data).hexdigest() != record["sha256"]:
                raise ValueError(k + " input checksum")
            disk.parent.mkdir(exist_ok=True)
            disk.write_bytes(data)
    raw = disk.read_bytes()
    if sha256(raw).hexdigest() != record["sha256"]:
        raise ValueError(k + " input checksum")
    if not prepared and "cylinder" in q:
        arr = panorama(raw, q["cylinder"])
    else:
        arr = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
        if not prepared and "lens" in q:
            arr = rectilinear(arr, q["lens"])
    rgb = arr[:, :, ::-1]
    if sha256(rgb.tobytes()).hexdigest() != q["rgb_sha256"]:
        raise ValueError(k + " rectified pixels")
    return rgb
