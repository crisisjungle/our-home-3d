import json
import os
from pathlib import Path

import cv2
import numpy as np
from depth import centre
from geo import axes, decompose
from peak23.check import control, disk

cv2.setNumThreads(2)
K = Path(os.environ["K"])
B = Path(os.environ["B"])


def read(p):
    return json.loads(Path(p).read_bytes())


def save(k, d):
    Path(k).write_text(json.dumps(d, indent=1, separators=(",", ":")) + "\n")


W, H = 1280, 720
fixed = read(B / "peak23/cameras.json")
known = read(B / "peak23/sources.json")


def game(P):
    xyz = centre(P)
    d = P[2, :3]
    u = P[:2, :3] @ d
    f = np.linalg.norm(P[0, :3] - u[0] * d)
    rot = np.vstack([(P[:2, :3] - np.outer(u, d)) / f, d])
    _yaw, _pitch, roll = decompose(rot)
    return [
        *xyz,
        *(xyz + 500.0 * d),
        2 * np.rad2deg(np.arctan(H * 0.5 / f)),
        -roll,
        u[0] / W - 0.5,
        u[1] / H - 0.5,
    ]


def matrix(camera):
    a, b = np.array(camera[:3]), np.array(camera[3:6])
    d = b - a
    d = d / np.linalg.norm(d)
    x = np.cross(d, [0.0, 0.0, 1.0])
    x /= np.linalg.norm(x)
    y = np.cross(d, x)
    rot = np.array([x, y, d])
    f = H * 0.5 / np.tan(np.deg2rad(camera[6]) * 0.5)
    return (
        np.array([[f, 0, W * 0.5], [0, f, H * 0.5], [0, 0, 1.0]])
        @ rot
        @ np.column_stack([np.eye(3), -a])
    )


def remap(raw, c, M, lens):
    _ww, _hh = raw.shape[1::-1]
    f, cx, cy = c
    y, x = np.mgrid[:H, :W].astype("f") + 0.5
    dx = (x - M[0][2]) / M[0][0]
    dy = (y - M[1][2]) / M[1][1]
    r = dx * dx + dy * dy
    u = cx + dx * f * (1.0 + r * lens[0])
    v = cy + dy * f * (1.0 + r * lens[0])
    return cv2.remap(raw, np.float32(u - 0.5), np.float32(v - 0.5), cv2.INTER_LANCZOS4)


def add(k, P, im, group, mode=2):
    view = game(P)
    views[k] = [view, view, mode]
    controls[k] = {"P": P.tolist(), "eye": centre(P).tolist(), "group": group}
    if im is not None:
        cv2.imwrite("reference/" + k + ".jpg", im, [cv2.IMWRITE_JPEG_QUALITY, 97])


def existing(k, group, mode=2):
    raw = disk(K, k, known)
    ref = control(raw, fixed[k])
    jpeg = cv2.imencode(".jpg", ref, [cv2.IMWRITE_JPEG_QUALITY, 97])[1]
    img = cv2.imdecode(jpeg, cv2.IMREAD_COLOR)
    M = np.diag([W / 1600.0, H / 900.0, 1.0]) @ np.array(fixed[k]["P"])
    add(k, M, cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA), group, mode)


def holdout():
    d = read("hold101.json")
    im = cv2.imread(str(K / d["file"]))
    e, n, z, yaw, tilt, roll, f, k1, dx, dy = d["f1"]
    frac = 1.033
    N = np.array(
        [
            [f * W / 2000.0 * frac, 0, W * 0.5 + dx * W / 2000.0 * frac],
            [0, f * W / 2000.0 * frac, H * 0.5 + dy * W / 2000.0 * frac],
            [0, 0, 1.0],
        ]
    )
    P = N @ axes(yaw, tilt, roll) @ np.column_stack([np.eye(3), -np.array([e, n, z])])
    r = im.shape[1] / 2000.0
    patch = remap(im, [f * r, (1000.0 + dx) * r, (562.5 + dy) * r], N, [k1])
    add("south101", P, patch, "low")


def falls():
    for name, q in read(B / "chute-reference.json").items():
        if name not in ["A", "M", "K", "D"]:
            continue
        p = read(Path(__file__).with_name("falls.json"))[name]
        im = cv2.imread(str(K / q["path"]))
        h, w = im.shape[:2]
        E, N, H0, yaw, pitch, roll, f, k = p["pose"]
        scale = min(w / W, h / H) / 1.095
        sx = 0.0
        sy = {"A": -0.068, "D": -0.058, "K": -0.062, "M": -0.062}[name] * h
        T = np.array(
            [
                [f / scale, 0, W * 0.5 - sx / scale],
                [0, f / scale, H * 0.5 - sy / scale],
                [0, 0, 1.0],
            ]
        )
        P = (
            T
            @ axes(yaw, pitch, roll)
            @ np.column_stack([np.eye(3), -np.array([E, N, H0])])
        )
        patch = remap(im, [f, w * 0.5, h * 0.5], T, [k * f * f / max(w, h) ** 2])
        add("fall" + name, P, patch, "fall")


if __name__ == "__main__":
    Path("reference").mkdir(exist_ok=True)
    views = {}
    controls = {}
    for k in ["south98", "south82", "south99", "south100", "south81"]:
        existing(k, "low")
    holdout()
    falls()
    for k in ["bay97", "bay166", "bay168", "bay170", "bay172"]:
        existing(k, "east")
    for k in ["ship78", "ship93", "ship94", "west65"]:
        existing(k, "north")
    for k in ["Bei", "Vac", "Yar", "pub6"]:
        existing(k, "high")
    for k, mode in [("south98", 1), ("caio_027", 3), ("caio24_012", 3)]:
        existing(k, "guard", mode)
        new = "guard" + k
        for dic in (views, controls):
            dic[new] = dic.pop(k)
    existing("south98", "low")
    live = {
        "veranda": [18.0, -44.0, 25.0, 18.0, 1284.0, 124.0, 55.0],
        "fjord": [672.0, 2128.0, 357.0, 876.0, 128.0, 96.0, 54.0],
        "cabin": [18.0, -44.0, 25.0, 143.0, 1228.0, 116.0, 49.0],
        "portrait": [77.0, -85.0, 36.0, 161.0, 1440.0, 252.0, 52.0],
        "turf": [125.0, 618.0, 176.0, 215.0, 1390.0, 328.0, 50.0],
        "ridge": [280.0, 965.0, 331.0, 220.0, 1405.0, 323.0, 57.0],
        "above": [300.0, 1157.0, 429.0, 220.0, 1435.0, 369.0, 56.0],
        "cliff": [239.0, 1453.0, 497.0, 226.0, 1955.0, 219.0, 57.0],
        "gulf": [227.0, 1688.0, 500.0, 462.0, 2631.0, 25.0, 59.0],
        "shore": [286.0, 1997.0, 452.0, 981.0, 1770.0, 125.0, 58.0],
        "across": [1120.0, 1350.0, 198.0, 212.0, 1450.0, 203.0, 59.0],
        "seaHigh": [1320.0, 1791.0, 1134.0, 251.0, 1362.0, 116.0, 69.0],
        "isle": [-1106.0, 788.0, 183.0, 246.0, 1718.0, 194.0, 64.0],
        "winter": [18.0, -44.0, 25.0, 18.0, 1284.0, 124.0, 55.0],
    }
    for k, val in live.items():
        add(k, matrix(val), None, "live", 0 if k == "winter" else 2)
    for i in [1, 3, 4]:
        k = "veranda" + str(i)
        add(k, matrix(live["veranda"]), None, "guard", i)
    save("views.json", views)
    save("controls.json", controls)
    print(len(views), len(controls))
