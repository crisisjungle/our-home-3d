"""Survey cameras from raw calibrated intrinsics plus free western approaches."""

import json
import os
import subprocess
from pathlib import Path

import numpy as np
from depth import centre
from geo import decompose

from field18 import CACHE, A, D, Ground, proj, west

path = A
src = west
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
    if key == "real3639":
        import cv2

        raw = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)[Y : Y + h, X : X + w]
        assert raw.std() > 15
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
for key, crop in {
    "real65": (480, 0, 6400, 3600),
    "bench65": (2920, 748, 1536, 864),
    "run65": (2576, 1232, 1792, 1008),
}.items():
    pose(key, src["P"], crop, CACHE / "west/65.jpg")
for sid in ("7654", "7655", "7717"):
    P = np.array(proj[sid]["crop_projection"])
    U = P @ np.array([-26, 1660, 207, 1])
    u, v = U[:2] / U[2]
    w, h = 1024, 576
    x, y = 2 * round((u - w / 2) / 2), 2 * round((v - h / 2) / 2)
    pose("real" + sid, P, (x, y, w, h), path / f"film/{sid}-chip.tif")
old = next(
    m
    for m in json.loads((D / "northern-cameras.json").read_bytes())
    if m["plate"] == 3639
)
P = np.asarray(old["M"])
U = P @ np.array([-19, 1655, 216, 1])
u, v = U[:2] / U[2]
w, h = 1024, 576
x, y = 2 * round((u - w / 2) / 2), 2 * round((v - h / 2) / 2)
pose("real3639", P, (x, y, w, h), Path(os.environ["W18_AIR10"]) / old["full_local"])
for key in ("run65", "bench65", "real65"):
    poses[key + "Sun"] = [*poses[key][:2], 1]
g = Ground(True)
for name, view, sky in [
    ("reach", [-412, 1745, 245, 76, 1588, 267, 52], 2),
    ("chute", [-170, 1734, 239, 12, 1744, 237, 48], 2),
    ("chuteHi", [-55, 1342, 321, -4, 1737, 217, 54], 2),
    ("lipW", [7, 1526, 373, 141, 1667, 366, 52], 2),
    ("wallW", [24, 1821, 339, 109, 1776, 322, 58], 2),
    ("lowW", [-257, 1554, 140, 17, 1670, 228, 50], 2),
    ("slantW", [-365, 2058, 169, 91, 1641, 220, 43], 2),
    ("westLate", [-318, 1496, 212, 38, 1652, 207, 48], 1),
    ("westSnow", [-217, 1753, 215, 65, 1704, 239, 56], 3),
    ("westGold", [-279, 1674, 250, 65, 1631, 232, 51], 4),
    ("westNight", [-294, 1554, 213, -1, 1650, 238, 51], 0),
    ("controlSouth", [220, 576, 151, 232, 1310, 264, 43], 2),
    ("controlEast", [877, 1730, 280, 314, 1643, 316, 46], 2),
    ("controlFalls", [10, 13, 25, 10, 6, 17, 49], 2),
]:
    print(name, round(view[2] - float(g.height(*view[:2])), 2))
    poses[name] = [view, view, sky]
poses["westTrack"] = [
    [-456, 1390, 175, 46, 1693, 202, 53],
    [-115, 1860, 251, 81, 1544, 288, 45],
    2,
    [
        [-456, 1390, 175, 46, 1693, 202, 53],
        [-314, 1464, 176, 36, 1690, 226, 51],
        [-220, 1542, 179, 5, 1694, 234, 48],
        [-158, 1620, 185, -17, 1717, 221, 51],
        [-119, 1681, 203, -12, 1736, 232, 55],
        [-105, 1732, 216, 25, 1735, 248, 54],
        [-109, 1795, 236, 77, 1667, 279, 49],
        [-115, 1860, 251, 81, 1544, 288, 45],
    ],
]
Path("views18.json").write_text(json.dumps(poses, indent=1))
