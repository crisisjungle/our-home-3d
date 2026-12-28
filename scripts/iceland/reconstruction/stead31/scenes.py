"""Original camera centres, lines of sight and local crops. No background photos run in the game."""

import json
import os
import subprocess
from pathlib import Path

import numpy as np
from camera import en, local, q, views
from municipal import extr, params

K = Path(os.environ["K"])
from geo import decompose
from municipal import ray

out = {}
record = {}


def center(key):
    if key == "d806":
        return extr(np.array(params["solution"]), 806)[0]
    P = np.array(views[key]["P"])
    return -np.linalg.solve(P[:, :3], P[:, 3])


def direction(key, p):
    if key == "d806":
        v = ray(np.array(params["solution"]), 806, np.asarray(p)[None, :])[0]
    else:
        v = np.linalg.solve(np.array(views[key]["P"])[:, :3], np.r_[p, 1])
    return v / np.linalg.norm(v)


def add(tag, p, light=5):
    out[tag] = [p, p, light]


def shotCam(key, actual, w, h, light):
    C = center(key)
    projected = local(key, 0, 0, 9.0)
    B = direction(key, projected)
    x = direction(key, projected + [1.0, 0]) - B
    y = direction(key, projected + [0.0, 1.0]) - B
    focal = 1.0 / np.linalg.norm(y)
    M = np.stack([x / np.linalg.norm(x), y / np.linalg.norm(y), B])
    _, _, tilt = decompose(M)
    angle = 2.0 * np.rad2deg(np.arctan(0.5 * h / focal))
    p = np.array([*C, *list(C + 700 * B), angle, -tilt]).round(10).tolist()
    left = round((actual[0] - w * 0.5) * 0.5) * 2
    top = round((actual[1] - h * 0.5) * 0.5) * 2
    record[key] = {
        "original": views[key]["f"],
        "fixedPoint": [*q, 9],
        "projectedUV": projected.round(2).tolist(),
        "box": [left, top, w, h],
        "imageCentre": actual,
        "pose": p,
        "sky": light,
    }
    name = "lens" + key
    add(name, p, light)
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-nostdin",
            "-y",
            "-i",
            str(K / views[key]["f"]),
            "-vf",
            f"crop={w}:{h}:{left}:{top},scale=960:540:flags=bicubic",
            "-frames:v",
            "1",
            "-q:v",
            "1",
            f"reference/{name}.jpg",
        ],
        check=True,
    )


def pos(x, z, y, a=0, b=0, c=8.96, fov=39):
    return np.array([*en(x, z), y, *en(a, b), c, fov]).round(4).tolist()


def main():
    Path("reference").mkdir(exist_ok=True)
    for key, p, w, h, sky in [
        ("p172", [1613, 1468], 176, 100, 5),
        ("p170", [1293, 1782], 176, 100, 5),
        ("p178", [1225, 2011], 176, 100, 5),
        ("p168", [1597, 1440], 160, 90, 2),
        ("p97", [488, 1242], 160, 90, 2),
        ("d806", [7135, 2182], 544, 306, 2),
    ]:
        shotCam(key, p, w, h, sky)
        print(key, out["lens" + key][0])
    for tag, x, z, y, fov, sky in [
        ("aerial", -13, 18, 28, 38, 5),
        ("beach", 0, 25, 9.8, 33, 5),
        ("corner", -15, 14, 10, 39, 5),
        ("yard", -19, 1, 10.0, 36, 2),
        ("inland", -7, -16, 10.46, 40, 5),
        ("skyLow", -22, -23, 19.5, 31, 2),
        ("seaEast", 17, 11, 9.9, 39, 5),
        ("north", 15, -16, 11.0, 36, 5),
        ("westRise", -18, 1, 15.0, 36, 5),
        ("porch", -11, 0, 9.45, 57, 5),
        ("day", -19, 5, 14, 41, 4),
        ("night", -19, 5, 14, 41, 0),
    ]:
        add(tag, pos(x, z, y, fov=fov), sky)
    for tag, sky, t in [
        (
            "roofPass",
            5,
            [
                (-27, 11, 16.5),
                (-14, 19, 18.0),
                (-3, 21, 18.5),
                (9, 18, 17.0),
                (19, 12, 15.5),
            ],
        ),
        (
            "longWall",
            2,
            [
                (-16, 12, 10.4),
                (-18, 6, 10.1),
                (-18, -1, 10.0),
                (-16, -8, 10.3),
                (-11, -13, 10.4),
            ],
        ),
        (
            "rearPass",
            5,
            [
                (18, 10, 11.5),
                (18, -1, 11.9),
                (14, -13, 13.2),
                (0, -21, 16.5),
                (-10, -22, 20.3),
            ],
        ),
    ]:
        track = [pos(*v, fov=36) for v in t]
        out[tag] = [track[0], track[-1], sky, track]
    Path("angles.json").write_text(json.dumps(record, indent=1) + "\n")
    Path("poses.json").write_text(json.dumps(out, indent=1) + "\n")


if __name__ == "__main__":
    main()
