"""Sanity-check the packed visibility against dense rays through game triangles."""

import base64
import json
import os
import zlib
from pathlib import Path

import cv2
import numpy as np
from geo import Ground


def cast(n=6000):
    raw = Path(os.environ["R"], "web/iceland")
    doc = json.loads(
        (
            Path("summer.json") if Path("summer.json").exists() else raw / "summer.json"
        ).read_bytes()
    )
    bits = (
        np.frombuffer(zlib.decompress(base64.b64decode(doc["mask"])), np.uint8)
        .reshape(256, 256, 2)
        .astype(np.int32)
    )
    code = bits[:, :, 0] + bits[:, :, 1] * 256
    expanded = (
        ((code[:, :, None] >> np.arange(12)) & 1)
        .reshape(256, 256, 4, 3)
        .transpose(0, 2, 1, 3)
        .reshape(1024, 768)
        .astype("f")
    )
    sx, sy, sz = doc["sun"]
    plan = np.hypot(sx, sz)
    G = Ground(True)
    rng = np.random.default_rng(250724)
    east = rng.uniform(-82.0, 622.0, n * 4).astype("f")
    north = rng.uniform(764.0, 2027.0, n * 4).astype("f")
    z = G.height(east, north)
    keep = np.where(z > 31.0)[0][:n]
    assert len(keep) == n
    e, n_, z = east[keep], north[keep], z[keep]
    # Denser per-point rays, queried on the triangles rather than the regular bitmap.
    d = np.r_[np.linspace(1.25, 34.0, 67), np.geomspace(34.8, 1040.0, 117)].astype("f")

    def query(dx, dy):
        return G.height(
            dx[:, None] - d * np.float32(sx / plan),
            dy[:, None] + d * np.float32(sz / plan),
        )

    profiles = np.vstack(
        [query(e[i : i + 384], n_[i : i + 384]) for i in range(0, n, 384)]
    )
    clear = profiles - z[:, None] - np.float32(sy / plan) * d
    real = clear.max(1) < 0.355

    def read(texture, x, y):
        return cv2.remap(texture, x[:, None], y[:, None], cv2.INTER_LINEAR).ravel()

    old = cv2.imread(str(raw / "exposure.webp"), -1)[..., 2]
    previous = read(old, e + 319.5, 2271.5 - n_) >= 128
    local = read(expanded, (e + 160.0) / 1.125 - 0.5, (n_ - 624.0) / 1.5 - 0.5) >= 0.5

    def confusion(k):
        return [
            [int(np.count_nonzero((real == i) & (k == j))) for j in (0, 1)]
            for i in (0, 1)
        ]

    return {
        "samples": n,
        "distances": len(d),
        "visible": int(real.sum()),
        "order": "true blocked/lit (rows), predicted blocked/lit (columns)",
        "new": confusion(local),
        "other_sun": confusion(previous),
        "new_match": round(float((local == real).mean()), 5),
        "other_sun_match": round(float((previous == real).mean()), 5),
    }


if __name__ == "__main__":
    answer = cast()
    print(answer)
    Path("mask-check.json").write_text(json.dumps(answer, indent=1) + "\n")
