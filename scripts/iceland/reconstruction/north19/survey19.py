"""Survey cameras from raw calibrated intrinsics and repeatable north-coast routes."""

import json
import os
import subprocess
from pathlib import Path

import numpy as np
from depth import centre
from geo import decompose
from PIL import Image

from field19 import HERE, Ground

Image.MAX_IMAGE_PIXELS = 320000000
path = Path(os.environ["A"])
cache = Path(os.environ["N19_CACHE"])
K = Path(os.environ["K"])
D = Path(os.environ["B"])
poses = {}


def pose(key, P, crop, path, sky=2):
    P = np.asarray(P)
    X, Y, w, h = crop
    D = P[2, :3]
    c = np.dot(P[:2, :3], D)
    F = P[:2, :3] - np.outer(c, D)
    f = np.linalg.norm(F, axis=1)
    rot = np.vstack((F / f[:, None], D))
    assert np.abs(np.eye(3) - rot @ rot.T).max() < 0.0001
    assert abs(w / h - 16 / 9) < 0.001
    _y, _p, r = decompose(rot)
    eye = centre(P)
    dest = eye + 790 * D
    v = [
        *eye,
        *dest,
        2 * np.rad2deg(np.arctan(0.5 * h / f[1])),
        -r,
        (c[0] - X) / w - 0.5,
        (c[1] - Y) / h - 0.5,
    ]
    f0 = np.array(v).round(9).tolist()
    poses[key] = [f0, f0, sky]
    if key.startswith("air"):
        import cv2

        raw = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)[Y : Y + h, X : X + w]
        print(key, "stdev", raw.std())
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-f",
                "rawvideo",
                "-pix_fmt",
                "gray",
                "-s",
                f"{w}x{h}",
                "-i",
                "pipe:0",
                "-vf",
                "scale=1600:900:flags=lanczos",
                "-frames:v",
                "1",
                "-q:v",
                "1",
                f"ref/{key}.jpg",
            ],
            check=True,
            input=raw.tobytes(),
        )
    else:
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(path),
                "-vf",
                f"crop={w}:{h}:{X}:{Y},scale=1600:900:flags=lanczos",
                "-frames:v",
                "1",
                "-q:v",
                "1",
                f"ref/{key}.jpg",
            ],
            check=True,
        )
    print(key, np.round(v, 4))


Path("ref").mkdir(exist_ok=True)
g = Ground(True)
proj = json.loads((HERE / "native.json").read_bytes())
for key, k, crop in [
    ("ship78", 78, (1500, 1590, 3600, 2025)),
    ("spur78", 78, (2650, 1930, 2496, 1404)),
    ("edge78", 78, (3670, 2720, 1600, 900)),
    ("ship94", 94, (1336, 1690, 3648, 2052)),
    ("spur94", 94, (2532, 1820, 2400, 1350)),
    ("edge94", 94, (4152, 2920, 1664, 936)),
    ("ship93", 93, (602, 1300, 2560, 1440)),
    ("spur93", 93, (1342, 1362, 1888, 1062)),
    ("edge93", 93, (2150, 1960, 1504, 846)),
    ("edge65", 65, (18, 1580, 2080, 1170)),
]:
    raw = cache / "west/65.jpg" if k == 65 else K / f"refs/native/{k}.jpg"
    P = np.array(proj[str(k)])
    x, y, a, b = crop
    if b % 2 == 1:
        crop = (x, y, a - 16, b - 9)
    pose(key, P, crop, raw, 1 if k == 65 else 2)
for sid, new, E, N in [
    (7655, True, 85, 2350),
    (7654, True, -260, 2220),
    (7717, True, 150, 2200),
    (3639, False, 190, 2310),
]:
    if new:
        raw = path / f"film/{sid}-chip.tif"
        P = np.array(
            json.loads((D / "north17/cameras.json").read_bytes())[str(sid)][
                "crop_projection"
            ]
        )
    else:
        m = next(
            x
            for x in json.loads((D / "northern-cameras.json").read_bytes())
            if x["plate"] == sid
        )
        raw = K / "refs/air10" / m["full_local"]
        P = np.array(m["M"])
    U = P @ np.array([E, N, float(g.height(E, N)), 1])
    u, v = U[:2] / U[2]
    W, H = Image.open(raw).size
    w, h = 1536, 864
    x, y = 2 * round((u - w / 2) / 2), 2 * round((v - h / 2) / 2)
    y = max(0, min(y, H - h))
    x = max(0, min(x, W - w))
    if 0 <= x <= W - w and 0 <= y <= H - h:
        pose("air" + str(sid), P, (x, y, w, h), raw)
    else:
        print("omitted", sid, x, y, (W, H))
Path("native.json").write_text(json.dumps(proj, indent=2))
for key, view in {
    "west": [-477, 1891, 183, 14, 1924, 220, 46],
    "west2": [-289, 2027, 196, 52, 1820, 206, 54],
    "west3": [-104, 2158, 174, 75, 1951, 219, 49],
    "west4": [-42, 2009, 269, 123, 1904, 328, 54],
    "nwSide": [-360, 2414, 127, 58, 1950, 180, 46],
    "nwWide": [-433, 2696, 96, 171, 2007, 149, 43],
    "nwInlet": [-555, 2212, 28, -389, 2190, 11, 55],
    "nwBreak": [-619, 1914, 27, -476, 2072, 20, 52],
    "westArm": [-442, 2527, 27, -225, 2415, 25, 45],
    "outer": [-79, 2780, 19, 225, 2624, 7, 42],
    "tip": [280, 2809, 21, 244, 2630, 12, 41],
    "sea": [259, 3120, 52, 178, 2131, 126, 52],
    "head": [232, 2630, 220, 223, 1848, 249, 41],
    "headHigh": [200, 2266, 358, 190, 1920, 286, 42],
    "headClose": [182, 2140, 282, 198, 2007, 275, 48],
    "fan": [135, 2317, 145, 152, 2122, 134, 51],
    "eastFan": [495, 2255, 209, 186, 2120, 161, 53],
    "eastHead": [663, 2406, 225, 248, 1893, 286, 46],
    "neSurf": [577, 2594, 17, 470, 2430, 19, 48],
    "neWide": [805, 2791, 73, 224, 2083, 171, 54],
    "east": [946, 2181, 81, 303, 1981, 158, 53],
    "controlSouth": [220, 576, 151, 232, 1310, 264, 43],
    "controlEast": [877, 1730, 280, 314, 1643, 316, 46],
    "controlFalls": [10, 13, 25, 10, 6, 17, 49],
    "controlWest": [-170, 1734, 239, 12, 1744, 237, 48],
}.items():
    print(key, round(float(view[2] - g.height(*view[:2])), 2))
    poses[key] = [view, view, 2]
for key, sky in (("northLate", 1), ("northFall", 3), ("northNight", 0)):
    poses[key] = [*poses["head"][:2], sky]
Path("views19.json").write_text(json.dumps(poses, indent=1))
