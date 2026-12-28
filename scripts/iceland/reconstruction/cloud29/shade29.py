"""Projection of integrated cloud depth along the fixed July sun."""

import base64
import json
import zlib

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

from sight29 import ROOT


def projected(meta):
    s = np.array(meta["size"])
    lo, hi = np.array(meta["lower"]), np.array(meta["upper"])
    ds = (hi - lo) / s
    d = np.frombuffer(zlib.decompress(base64.b64decode(meta["data"])), "u1").reshape(
        s[::-1]
    )
    rho = (d & 15).astype("f") * (meta["density"] / 15.0)
    sun = np.array(json.loads((ROOT / "web/iceland/summer.json").read_bytes())["sun"])
    # An oblique beam can enter the cloud through an end wall, not only its floor.
    west, south, size = -8.4, -7.83, 11.52
    xs = west + size * (np.arange(512) + 0.5) / 512
    zs = south + size * (np.arange(256) + 0.5) / 256
    x, z = np.meshgrid(xs, zs)
    tau = np.zeros_like(x, "f")
    for j in range(s[1]):
        y = lo[1] + (j + 0.5) * ds[1]
        px = (x + sun[0] * y / sun[1] - lo[0]) / ds[0] - 0.5
        pz = (z + sun[2] * y / sun[1] - lo[2]) / ds[2] - 0.5
        tau += map_coordinates(rho[:, j], [pz, px], order=1) * ds[1] / sun[1]
    cloud = 1 - np.exp(-0.447 * tau)
    field = gaussian_filter(cloud, (2.63, 5.26))
    tile = cv2.resize(field, (64, 32), interpolation=cv2.INTER_AREA)
    tile[:, 0] = tile[:, -1] = tile[0] = tile[-1] = 0
    yy = np.clip((z - south) / size * 32 - 0.5, 0, 31)
    xx = np.clip((x - west) / size * 64 - 0.5, 0, 63)
    decoded = map_coordinates(np.uint8(255 * tile + 0.5), [yy, xx], order=1) / 255.0
    inside = (np.abs(x) < 4.5) & (np.abs(z) < 4.5)
    print(
        "shadow errors",
        np.percentile(abs(decoded - field)[inside], [50, 90, 95, 99, 100]),
    )
    return np.uint8(255 * tile + 0.5)
