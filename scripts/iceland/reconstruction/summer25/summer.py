"""Build a compact July solar visibility mask from the existing surface mesh."""

import base64
import datetime as dt
import json
import zlib
from pathlib import Path

import cv2
import numpy as np
from geo import Ground

cv2.setNumThreads(2)


def position():
    """Approximate solar vector at the GPS fix of the Paolova97 July frame."""
    t = dt.datetime(2024, 7, 25, 19, 38, 26, tzinfo=dt.UTC)
    lon = -(23 + 18 / 60 + 42.96 / 3600)
    lat = np.deg2rad(64 + 55 / 60 + 50.58 / 3600)
    hours = t.hour + t.minute / 60 + t.second / 3600
    year = (dt.datetime(t.year + 1, 1, 1) - dt.datetime(t.year, 1, 1)).days
    k = (t.timetuple().tm_yday - 1 + (hours - 12) / 24) * 2 * np.pi / year
    c = np.cos(k * np.arange(4))
    s = np.sin(k * np.arange(4))
    minutes = 229.18 * (
        0.000075 + 0.001868 * c[1] - 0.032077 * s[1] - 0.014615 * c[2] - 0.040849 * s[2]
    )
    d = (
        0.006918
        - 0.399912 * c[1]
        + 0.070257 * s[1]
        - 0.006758 * c[2]
        + 0.000907 * s[2]
        - 0.002697 * c[3]
        + 0.00148 * s[3]
    )
    h = np.deg2rad(15 * (hours - 12) + lon + minutes / 4)
    w = np.cos(d) * np.sin(h)
    u = np.sin(lat) * np.sin(d) + np.cos(lat) * np.cos(d) * np.cos(h)
    n = np.cos(lat) * np.sin(d) - np.sin(lat) * np.cos(d) * np.cos(h)
    print(t, np.rad2deg(np.arcsin(u)), np.rad2deg(np.arctan2(-w, n)) % 360)
    return np.array([w, u, n]).round(7)


def direct(light):
    # One sample per 1.125 by 1.5 metres in the game. Index northwards.
    width = 768
    height = 1024
    x, y = np.meshgrid(
        -160.0 + (np.arange(width) + 0.5) * 1.125,
        624.0 + (np.arange(height) + 0.5) * 1.5,
    )
    ground = Ground(True)
    z = ground.height(x, y)

    def shifted(dx, dy):
        return cv2.warpAffine(
            z,
            np.array([[1, 0, dx / 1.125], [0, 1, dy / 1.5]], np.float32),
            (width, height),
            flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
            borderMode=cv2.BORDER_REPLICATE,
        )

    w, u, n = light / np.hypot(light[0], light[2])
    shadow = np.full_like(z, -100.0)
    for d in np.geomspace(1.3, 870.0, 128):
        q = shifted(-d * w, d * n) - z - np.float32(d * u + 0.21)
        np.maximum(shadow, q / (0.43 + 0.006 * d), out=shadow)
    # A sunlit bit at each sample, plus the local average as a low pass.
    vis = np.clip(0.66 - 0.72 * shadow, 0.0, 1.0)
    vis[shadow < 0] = np.maximum(vis[shadow < 0], 0.856)
    vis[z < 2] = 1
    weights = cv2.resize(
        cv2.GaussianBlur(vis, (0, 0), 1.18), (256, 256), interpolation=cv2.INTER_AREA
    )
    print("lit", np.mean(vis), "height > 200m", np.mean(vis[z > 200]))
    bits = (
        (vis >= 0.5).reshape(256, 4, 256, 3).transpose(0, 2, 1, 3).reshape(256, 256, 12)
    )
    fine = (bits << np.arange(12)).sum(-1)
    coarse = np.rint(15 * weights).astype(np.int32)
    values = np.stack([fine & 255, (fine >> 8) + (coarse << 4)], axis=-1).astype(
        np.uint8
    )
    recovered = (
        (values[..., 0].astype("i") + (values[..., 1].astype("i") << 8))[..., None]
        >> np.arange(12)
    ) & 1
    assert np.all(recovered == bits)
    assert (values[..., 1] >> 4 == coarse).all()
    return base64.b64encode(zlib.compress(values.tobytes(), level=9)).decode("ascii")


if __name__ == "__main__":
    sun = position()
    mask = direct(sun)
    print(sun, len(mask))
    Path("summer.json").write_text(
        json.dumps({"sun": sun.tolist(), "mask": mask}, separators=(",", ":")) + "\n"
    )
