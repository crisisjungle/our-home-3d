"""Check nonadjacent image motifs and fixed 3-D points between consecutive views."""

import json
from functools import lru_cache

import cv2
import numpy as np
from chart import HERE
from chart import G as terrain
from depth import backproject, depth

cv2.setNumThreads(2)
width, height = 1024, 576
routes = json.loads((HERE / "routes.json").read_text())


@lru_cache
def surface():
    return terrain.points(-170.0, 610.0, 827.0, 1980.0, 0.5)[::-1].copy().astype("f")


def camera(v):
    view = np.array(v, dtype=float)
    a, b = view[:3], view[3:6]
    f = height * 0.5 / np.tan(np.deg2rad(view[6]) * 0.5)
    d = b - a
    d /= np.linalg.norm(d)
    x = np.cross(d, [0.0, 0.0, 1.0])
    x /= np.linalg.norm(x)
    y = np.cross(d, x)
    rot = np.stack([x, y, d])
    K = np.array([[f, 0, width / 2], [0, f, height / 2], [0, 0, 1.0]])
    return K @ rot @ np.column_stack([np.eye(3), -a])


def signal(path):
    raw = cv2.resize(
        cv2.imread(str(path), 0), (width, height), interpolation=cv2.INTER_AREA
    )
    y = np.log(raw.astype("f") + 18.0)
    return cv2.GaussianBlur(y, (0, 0), 1.14) - cv2.GaussianBlur(y, (0, 0), 5.08)


def repetition(im, land):
    tiles = []
    xy = []
    size = 55
    for i in range(22, height - size, 31):
        for j in range(19, width - size, 31):
            roi = np.s_[i : i + size, j : j + size]
            if land[roi].mean() < 0.952:
                continue
            patch = cv2.resize(im[roi], (19, 19), interpolation=cv2.INTER_AREA).reshape(
                -1
            )
            patch -= patch.mean()
            if patch.std() < 0.015:
                continue
            tiles.append(patch / np.linalg.norm(patch))
            xy.append([j, i])
    if len(tiles) < 4:
        return {"tiles": len(tiles), "pairs": 0}
    v = np.array(tiles)
    xy = np.array(xy)
    score = v @ v.T
    keep = np.triu(((xy[None] - xy[:, None]) ** 2).sum(-1) > 130**2)
    if not keep.any():
        return {"tiles": len(tiles), "pairs": 0}
    k, l = np.unravel_index(np.where(keep, score, -10).argmax(), score.shape)
    return {
        "tiles": len(tiles),
        "pairs": int(keep.sum()),
        "q99": round(float(np.percentile(score[keep], 99)), 4),
        "maximum": round(float(score[k, l]), 4),
        "nearCopies": int((score[keep] > 0.9).sum()),
        "windows": [xy[k].tolist(), xy[l].tolist()],
    }


def packet(name, v, folders, root):
    M = camera(v)
    d = depth(surface(), M, width, height)
    X = backproject(M, d).astype("f")
    e, n, h = X.transpose(2, 0, 1)
    zone = (
        (h > 308)
        & (h < 464)
        & (e > 81)
        & (e < 350)
        & (n > 1150)
        & (n < 1580)
        & (d < 6000)
        & (d > 4)
    )
    jump = cv2.dilate(d, np.ones((3, 3), "u1")) - cv2.erode(d, np.ones((3, 3), "u1"))
    ok = cv2.erode((zone & (jump < 4)).astype("u1"), np.ones((11, 11), "u1")) > 0
    imgs = [signal(root / tag / (name + ".jpg")) for tag in folders]
    return {
        "name": name,
        "M": M,
        "d": d,
        "X": X,
        "zone": zone,
        "ok": ok,
        "images": imgs,
    }


def passage(p, q, folders):
    Y = p["X"] @ q["M"][:, :3].T + q["M"][:, 3]
    uv = (Y[:, :, :2] / np.maximum(0.1, Y[:, :, 2:]) - 0.5).astype("f")
    distance = cv2.remap(q["d"], uv, None, cv2.INTER_LINEAR)
    clear = cv2.remap(q["ok"].astype("f"), uv, None, cv2.INTER_LINEAR)
    valid = (
        p["ok"]
        & (clear > 0.96)
        & (abs(distance - Y[:, :, 2]) < 0.35)
        & (Y[:, :, 2] > 0)
    )
    if valid.sum() < 300:
        return {"points": int(valid.sum())}
    out = {"points": int(valid.sum())}
    for root, a, b in zip(folders, p["images"], q["images"]):
        x = a[valid]
        y = cv2.remap(b, uv, None, cv2.INTER_LINEAR)[valid]
        out[root] = round(float(np.corrcoef(x, y)[0, 1]), 5)
    return out


def run(root, folders):
    result = {}
    flow = {}
    for name, (_, __, sky, poses) in routes.items():
        prev = None
        for i, pose in enumerate(poses):
            key = name + str(i)
            now = packet(key, pose, folders, root)
            result[key] = {
                r: repetition(a, now["zone"]) for r, a in zip(folders, now["images"])
            }
            if prev is not None:
                flow[key] = passage(prev, now, folders)
            prev = now
    return result, flow
