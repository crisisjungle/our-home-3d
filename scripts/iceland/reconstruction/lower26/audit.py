"""Reproject JPEG reference frames and scene renders through the same terrain gate."""

import json
import os
import subprocess
from pathlib import Path

import cv2
import numpy as np
from depth import depth, frontal, visibility
from peak23.check import control
from projection import G, blur, cams, frame, save, smooth, surfaces

W, H = 1280, 720
HERE = Path(__file__).resolve().parent
read = lambda p: json.loads(Path(p).read_bytes())
poses = read(HERE / "poses.json")


def grid26():
    p = G.points(172.0, 662.0, 676.0, 1951.0, 1.0).astype("f")
    normal = frontal(p)
    h = p[:, :, 2]
    dy, dx = np.gradient(blur(h, 12.0))
    den = np.maximum(0.001, np.hypot(dx, dy))
    return p, normal, dx / den, dy / den


def project(p, normal, k):
    M = np.array(poses[k]["P"])
    Z = None
    for surface in surfaces():
        Z = depth(surface, M, W, H, Z)
    wt, x, y = visibility(p, normal, M, Z, 5.5, 10.0)
    return wt, np.float32(x - 0.5), np.float32(y - 0.5)


def map_im(path, x, y):
    img = cv2.imread(str(path))
    if img is None:
        raise RuntimeError(path)
    return cv2.remap(np.float32(img), x, y, cv2.INTER_LINEAR)


def book(image, w, mask):
    B, G, R = image.transpose(2, 0, 1)
    Y = 0.2126 * R + 0.7152 * G + 0.0722 * B
    light = np.log(Y + 8)
    green = (G - B) / (Y + 12)
    hi = smooth(light, 1.19, w) - smooth(light, 3.36, w)
    mid = smooth(light, 3.36, w) - smooth(light, 13.87, w)
    grass = smooth(green, 2.19, w) - smooth(green, 15.2, w)
    return np.stack([a[mask] for a in (Y, hi, mid, grass)])


def audit(out, cases, dirs):
    p, norm, _dx, _dy = grid26()
    e, n, h = p.transpose(2, 0, 1)
    exposure = cv2.imread(os.environ["R"] + "/web/iceland/exposure.webp", -1)
    U = exposure.shape[1] * (e + 320) / 1152 - 0.5
    V = exposure.shape[0] * (2272 - n) / 1792 - 0.5
    runoff = (
        1.0 - np.float32(cv2.remap(exposure, U, V, cv2.INTER_LINEAR)[:, :, 3]) / 255.0
    )
    target = blur(runoff, 3) - blur(runoff, 14)
    east = (
        (e > 302)
        & (e < 623)
        & (n > 806)
        & (n < 1377)
        & (h > 79)
        & (h < 167)
        & (norm[:, :, 2] > 0.582)
    )
    data = {}
    for k in cases:
        w, x, y = project(p, norm, k)
        mask = east & (w > 0.27) & (blur(w, 5) > 0.32)
        if mask.sum() < 378:
            continue
        data[k] = {}
        ref = None
        for variant in ["reference"] + dirs:
            path = Path(variant, k + ".jpg")
            if not path.exists():
                continue
            B = book(map_im(path, x, y), w, mask)
            if variant == "reference":
                ref = B
            record = {
                "n": int(mask.sum()),
                "runoffR": float(np.corrcoef(B[2], target[mask])[0, 1]),
                "lum": float(np.mean(B[0])),
                "sd": np.std(B[1:, :], axis=1).tolist(),
            }
            if ref is not None:
                record.update(
                    {
                        "corr": [
                            float(np.corrcoef(u, v)[0, 1])
                            for u, v in zip(B[1:], ref[1:])
                        ],
                        "mad": np.mean(np.abs(B[1:] - ref[1:]), axis=1).tolist(),
                    }
                )
            data[k][variant] = record
        print(
            k,
            mask.sum(),
            [
                (
                    n,
                    round(d["runoffR"], 2),
                    round(d["sd"][1] * 100, 2),
                    np.round(d.get("corr", []), 2).tolist(),
                )
                for n, d in data[k].items()
            ],
            flush=True,
        )
    save(out, data)


def run(paths, motion=False):
    r = Path(os.environ["R"])
    data = read(HERE / "views.json")
    Path("reference").mkdir(exist_ok=True)
    for k in poses:
        if k.startswith("c") and k.endswith("south"):
            continue
        ref = control(frame(k), cams[k])
        img = cv2.imdecode(
            cv2.imencode(".jpg", ref, [cv2.IMWRITE_JPEG_QUALITY, 97])[1],
            cv2.IMREAD_COLOR,
        )
        ok = cv2.imwrite(
            "reference/" + k + ".jpg",
            cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA),
            [cv2.IMWRITE_JPEG_QUALITY, 97],
        )
        if not ok:
            raise OSError(k)
    for path, target in zip(paths, ("framesold", "framesf7")):

        def render(dst, mode, which, keys, width, path=path):
            env = dict(
                os.environ, EXTRA=str(HERE / which), WIDTH=str(width), SECONDS_PER="2.2"
            )
            subprocess.run(
                [
                    "node",
                    str(r / "scripts/iceland/survey.cjs"),
                    str(path),
                    dst,
                    mode,
                    ",".join(keys),
                ],
                check=True,
                env=env,
            )

        render(target, "still", "views.json", data.keys(), W)
        if motion:
            keys = [
                "south",
                "stripe",
                "lipA",
                "lipAlo",
                "skimRock",
                "lipB",
                "lipBlo",
                "groundEast",
                "eastCliff",
                "skimEast",
                "seaWest",
                "skimWest",
            ]
            render(target + "Motion", "motion", "eval26.json", keys, 960)
    audit("audit.json", list(poses.keys()), ["framesold", "framesf7"])
