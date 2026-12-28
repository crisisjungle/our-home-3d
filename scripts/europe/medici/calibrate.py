import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from assembly import cal, high, look, names, solve_altar, unpack
from glass import axes, here, render, rms, spots

X = 83.2
Z = 38.4


def pose(q):
    c = q.copy()
    c[0], c[2] = X - q[0], Z - q[2]
    return c


def report(v, extra):
    p, C = unpack(v)
    vals = {}
    for i, k in enumerate(names):
        cam = pose(C[i])
        keys, diff, _ = look(i, p, C[i])
        lens = C[i].copy()
        lens[-1] = 0
        vals[k] = {
            "camera": cam.tolist(),
            "count": len(keys),
            "rms": rms(diff),
            "threeRms": rms(look(i, p, lens)[1]),
        }
    for key, c, count, err, err0 in extra:
        lens = c.copy()
        lens[[0, 1, 2]] += [p.light, p.sill, -p.recess]
        lens[3] -= np.pi
        vals[key] = {"camera": pose(lens).tolist(), "count": count, "rms": err, "threeRms": err0}
    return {
        "origin": [X, 0.0, Z],
        "solution": v.tolist(),
        "glass": cal.tolist(),
        "spotYs": high.tolist(),
        "views": vals,
        "metres": vars(p),
    }


def samples(folder, n):
    det = cv.SIFT_create(12000)

    def calc(idx, sl, lt):
        a = cv.imread(str(folder / ("ja" + str(idx) + ".jpg")), 0)
        roi = a[sl[0] : sl[1], lt[0] : lt[1]]
        k, d = det.detectAndCompute(roi, None)
        return np.array([p.pt for p in k]) + [lt[0], sl[0]], d

    p, d = calc(11, [100, 2700], [570, 1200])
    x, b = calc(n, [0, 2800], [220, 1660])
    cv.setRNGSeed(27)
    m = cv.FlannBasedMatcher({"algorithm": 1, "trees": 5}, {"checks": 50}).knnMatch(b, d, 2)
    match = [i for i, j in m if i.distance < j.distance * 0.722]
    a = np.array([p[i.trainIdx] for i in match])
    q = np.array([x[i.queryIdx] for i in match])
    _, mask = cv.findHomography(a, q, cv.USAC_MAGSAC, 6.1)
    use = mask.ravel() != 0
    return a[use], q[use]


def undist(q, c):
    delta = q - c[7:9]
    v = delta / c[6]
    for j in range(5):
        v = delta / c[6] / (1 + c[9] * (v * v).sum(axis=1))[:, None]
    eye, ray = c[:3], np.c_[np.ones(len(v)), v[:, 0], -v[:, 1]].dot(axes(c[3:6]))
    return eye - ray * (eye[2] / ray[:, 2])[:, None]


def details(folder, n):
    raw, target = samples(folder, n)
    a = undist(raw, cal[6:])
    if n == 9:
        initial = np.array([0.21, -4.15, 15.3, np.pi, 0.417, 0.002, 6039, 960, 1449, 0.018])
    if n == 10:
        initial = np.array([0.51, -4.15, 12.3, np.pi, 0.83, 0.002, 6592, 960, 1449, 0.018])
    if n == 8:
        initial = np.array([0.89, -4.14, 17.13, np.pi, 0.64, 0.006, 3119, 960, 1449, -0.018])

    def error(c):
        return np.r_[
            (render(a, c) - target).ravel(),
            (c - initial) / [2.24, 0.718, 6.0, 0.19, 0.3, 0.04, 196.0, 21.0, 21.0, 0.038],
        ]

    c = least_squares(error, initial, x_scale="jac", loss="soft_l1", f_scale=1.8).x
    return "ja" + str(n), c, len(a), rms(render(a, c) - target), rms(render(a, np.r_[c[:9], 0.0]) - target)


def run(root):
    v = solve_altar()
    imgroot = root / "milan/aisle"
    # Validate the matching sources in addition to the texture stages.
    import hashlib

    refs = json.loads((here / "sources.json").read_text())
    for key, ref in refs.items():
        f = root / ref["photo"]
        assert hashlib.sha256(f.read_bytes()).hexdigest() == ref["sha256"], f"Changed source {key}"
    pos = spots(cal)
    c = cal[6:]

    def bias(lens):
        return rms(render(pos[:, :3], lens) - pos[:, 3:])

    extra = [("ja11", c, len(pos), bias(c), bias(np.r_[c[:9], 0.0]))]
    extra += [details(imgroot, n) for n in [8, 9, 10]]
    data = report(v, extra)
    for k, r in data["views"].items():
        print(k, r["count"], round(r["rms"], 2), round(r["threeRms"], 2), np.round(r["camera"][:3], 4))
    (here / "survey.json").write_text(json.dumps(data, indent=2) + "\n")
    web = here.parents[2] / "web/europe/inside/medici"
    out = {
        "p": {k: round(x, 6) for k, x in data["metres"].items()},
        "step": round(cal[0], 6),
        "net": round(cal[1], 6),
        "marks": high.round(6).tolist(),
    }
    (web / "sizes.json").write_text(json.dumps(out, indent=2) + "\n")


if __name__ == "__main__":
    run(Path(sys.argv[1]))
