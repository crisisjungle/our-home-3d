"""Sample the street side of the roof windows and the back pitches.

The IPR 2023 height field is a local orthographic section of the scene.
Run in the same scratch folder as ipr.py fetch. Only existing level 16
records are read from cache.sqlite. The overhead UV uses pixel coordinates
(2028,912) on the original 34 mm grid.
"""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from photos import Bake
from PIL import Image
from sources import MeshData, visible

from ipr import RES


def elevations():
    scene = Bake()
    cache = MeshData()
    try:
        nodes = json.loads(Path("ipr.json").read_text())["16"]
        use = [n for n in nodes if visible(n, [-397, -123, -361, -91])]
        scene.add(cache.read, use, 0.0)

        def project(a, b, lo, hi, d, reach, w, h):
            f = np.subtract(b, a)
            length = np.linalg.norm(f)
            f /= length
            n = f[::-1] * [-1, 1]
            p = a + n * d
            wall = (
                [p[0], hi, p[1]],
                [f[0], 0, f[1]],
                [0, -1, 0],
                [n[0], 0, n[1]],
                length / w,
                (hi - lo) / h,
                reach,
                0,
                0,
                w,
                h,
            )
            return scene.sample(w, h, [wall])[0]

        return scene, project
    finally:
        cache.close()


def bake(out):
    data = json.loads((out / "hearth.json").read_text())
    tex = np.full((1024, 1536, 3), 66, np.uint8)
    top = cv2.imread("ipr.png")
    tex[:814] = top[912:1726, 2028:3564]
    assert RES == 0.034
    scene, strip = elevations()
    try:
        for i, (x, z, y, w, h, a) in enumerate(data["dormers"]):
            c = np.array([x, z])
            t = np.array([np.cos(a), np.sin(a)])
            raw = strip(
                c - 1.2 * t, c + 1.2 * t, y - 1.814, y + 0.316, -0.152, 0.635, 192, 170
            )
            assert raw[64:109, 73:122].max(2).min() > 0
            tex[838:1008, 16 + i * 208 : 208 + i * 208] = raw
        # Two separate, low, recessed lights on the west wing.
        origin = np.array([-394.0, -109.9])
        t = np.array([7.85, 1.3])
        t /= np.linalg.norm(t)
        d = t[::-1] * [-1, 1]
        for i, (u, v) in enumerate([(2.506, 2.238), (5.481, 2.137)]):
            c = origin + u * t + v * d
            tex[833:1013, 656 + i * 263 : 896 + i * 263] = strip(
                c - 1.51 * t, c + 1.51 * t, 24.21, 26.61, -0.046, 0.448, 240, 180
            )
        # The courtyard behind 50/10 is dark in July 2016 and light in
        # the 2023 survey. Keep both materials and their source years.
        origin = np.array([-364.60, -93.05])
        t = np.array([1.45, -22.05])
        t /= np.linalg.norm(t)
        for y, a, c in [(836, 7.78, 14.622), (931, 0.15, 7.78)]:
            raw = strip(
                origin + t * a, origin + t * c, 18.125, 19.925, -0.483, 1.1, 344, 84
            )
            assert raw[9:43, 15:-15].max(2).min() > 0
            tex[y : y + 84, 1180:1524] = raw
    finally:
        scene.close()
    Image.fromarray(tex[:, :, ::-1]).save(
        out / "shed.webp", format="WEBP", quality=95, method=6
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    bake(parser.parse_args().out)
