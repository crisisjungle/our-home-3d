"""Reproduce the true angular framing of each shoreline crop."""

import json
import os
import subprocess
from pathlib import Path

import numpy as np
from geo import decompose

K = Path(os.environ["K"])
B = Path(os.environ["B"])


def read(p):
    return json.loads(p.read_text())


out = {}


def add(name, p, s=2):
    out[name] = [p, p, s]


for name, data in {
    "dry": [557, 408, 7, 583, 513, 2, 46],
    "cove": [691, 599, 7.1, 648, 621, 3, 44],
    "upper": [819, 801, 21, 747, 830, 4.1, 44],
    "bluff": [732, 758, 4.6, 708, 751, 2.7, 43],
    "south": [512, 392, 26, 433, 420, 2.4, 49],
    "over": [737, 719, 74, 701, 733, 2.4, 52],
    "lipDay": [708, 699, 4.1, 682, 698, 1.7, 45],
    "lipJune": [708, 699, 4.1, 682, 698, 1.7, 45],
    "midShelf": [675, 623, 7.4, 664, 676, 2.8, 39],
    "foothill": [869, 455, 56, 578, 612, 15, 40],
    "fromHome": [749, 710, 106, 628, 688, 0, 43],
}.items():
    add(name, data, 5 if name in ("lipJune", "upper", "foothill") else 2)
for name, track in {
    "sweep": [
        [584, 435, 10.5, 591, 517, 2.4, 42],
        [635, 518, 7.1, 634, 587, 2, 42],
        [685, 602, 8.3, 670, 683, 2.7, 42],
        [714, 702, 6.5, 706, 782, 3.3, 42],
        [775, 794, 10.1, 771, 871, 3.5, 43],
    ],
    "breaker": [
        [692, 657, 5.4, 674, 675, 2.7, 47],
        [692, 678, 4.8, 680, 694, 2.7, 47],
        [697, 697, 4.6, 687, 707, 2.6, 45],
        [711, 720, 5, 692, 724, 2.6, 45],
    ],
    "lowAir": [
        [585, 437, 70, 609, 546, 5, 40],
        [704, 519, 49, 626, 608, 5, 42],
        [747, 647, 48, 664, 700, 5, 44],
        [770, 758, 49, 727, 825, 5, 42],
        [815, 857, 57, 754, 846, 5, 43],
    ],
}.items():
    out[name] = [track[0], track[-1], 2 if name == "breaker" else 5, track]


def rect(k):
    if k == 97:
        meta = read(B / "east22/sources.json")["bay97"]
        p = meta["crop"]
        M = np.array(
            [[p[2] / 1600, 0, p[0]], [0, p[3] / 900, p[1]], [0, 0, 1]]
        ) @ np.array(meta["P"])
        return M, K / meta["file"]
    M = np.array(read(B / "cloud29/native29.json")[str(k)])
    f = K / f"refs/video/clips/phone/{k}.jpg"
    return M, f if f.is_file() else K / f"shore28/photos/{k}.jpg"


def pose(M, x, y, w, h):
    C = -np.linalg.solve(M[:, :3], M[:, 3])
    view = M[2, :3].copy()
    scale = np.linalg.norm(view)
    M = M / scale
    view = M[2, :3]
    c = M[:2, :3] @ view
    V = M[:2, :3] - np.outer(c, view)
    F = np.linalg.norm(V, axis=1)
    rot = np.vstack([V / F[:, None], view])
    _, _, r = decompose(rot)
    return (
        np.array(
            [
                *C,
                *list(C + 790 * view),
                2 * np.rad2deg(np.arctan(0.5 * h / F[1])),
                -r,
                (c[0] - x) / w - 0.5,
                (c[1] - y) / h - 0.5,
            ]
        )
        .round(10)
        .tolist()
    )


def run():
    Path("ref").mkdir(exist_ok=True)
    records = {}
    for k in [166, 168, 170, 172, 178, 97]:
        M, f = rect(k)
        q = M @ np.array([626, 565, 2.7, 1.0])
        u, v = q[:2] / q[2]
        w, h = 1280, 288
        x = max(0, 2 * round((u - w / 2) / 2))
        y = 2 * round((v - h / 2) / 2)
        p = pose(M, x, y, w, h)
        print(k, x, y, np.round(p, 3))
        add("lens" + str(k), p, 2 if k in [166, 168] else 5)
        subprocess.run(
            [
                "ffmpeg",
                "-loglevel",
                "error",
                "-nostdin",
                "-y",
                "-i",
                str(f),
                "-vf",
                f"crop={w}:{h}:{x}:{y}",
                "-frames:v",
                "1",
                "-q:v",
                "1",
                f"ref/lens{k}.jpg",
            ],
            check=True,
        )
        records[k] = {
            "source": str(f.relative_to(K)),
            "P": M.tolist(),
            "box": [x, y, w, h],
            "pose": p,
        }
    Path("angles.json").write_text(json.dumps(records, indent=1) + "\n")
    Path("poses.json").write_text(json.dumps(out, indent=1) + "\n")


if __name__ == "__main__":
    run()
