"""Measure transport of ground detail from CC0 cameras to a held-out photo.
Use the same centre crop and intersection mask. No image-plane registration
is allowed after the camera fit, which includes pose-only ties for 98.
"""

import json

import cv2
import numpy as np

from cliffnorth import sample
from depth import backproject, depth
from geo import Ground
from south_stereo import BASE, OUT


def lens(k, width):
    c = json.load(open(OUT / "raw.json"))[str(k)]
    raw = cv2.imread(c["file"], 0)
    s = width / raw.shape[1]
    return np.diag([s, s, 1]) @ c["P"], cv2.resize(raw, None, fx=s, fy=s, interpolation=cv2.INTER_AREA).astype(
        "f"
    )


def view(g, M, roi):
    G = g.points(-286, 837, 244.0, 1860.0, 0.54)
    D = depth(G, M, *roi.shape[::-1])
    X = backproject(M, D).astype("f")
    X[D > 4000] = 0
    return G, D, X


def norm(x):
    a = cv2.GaussianBlur(x, (0, 0), 0.86) - cv2.GaussianBlur(x, (0, 0), 9.0)
    return a / np.sqrt(cv2.GaussianBlur(a * a, (0, 0), 16.0) + 2.4)


def compare(cases, anchor=98):
    M, I = lens(anchor, 3792)
    M[:2] -= M[2] * np.array([[818], [478]])
    roi = I[478:1798, 818:3716]
    A = norm(roi)
    frames = {}
    for name, records in cases.items():
        g = Ground()
        g.details(records)
        frames[name] = view(g, M, roi)
    X = next(iter(frames.values()))[2]
    e, n, z = X.transpose(2, 0, 1)
    valid = (e > 75) & (e < 574) & (n > 420) & (n < 1549) & (z > 26) & (z < 451)
    record = {}
    for k, w in [(82, 3571), (99, 4930), (81, 4670), (100, 4820)]:
        N, source = lens(k, w)
        by = {}
        usable = valid.copy()
        for key, (G, Z, Xi) in frames.items():
            Q = (Xi @ N[:, :3].T + N[:, 3]).astype("f")
            Q[~valid] = [0.1, 0.1, 1.0]
            D = depth(G, N, *source.shape[::-1])
            seen = sample(D, Q, 1.0e6)
            good = (Z < 3100) & (np.abs(seen - Q[:, :, 2]) < 4.5)
            usable &= good
            u = sample(source, Q, 0)
            by[key] = norm(u)
        usable = cv2.erode(usable.astype("u1"), np.ones((19, 19), "u1")).astype(bool)
        data = {}
        for lo, hi in [(26, 87), (87, 152), (152, 250), (250, 451)]:
            ix = usable & (z > lo) & (z < hi)
            a = A[ix]
            corr = lambda b: round(float(np.dot(a, b) / np.sqrt(np.dot(a, a) * np.dot(b, b))), 5)
            val = {key: corr(v[ix]) for key, v in by.items()}
            print(k, lo, ix.sum(), val, flush=True)
            data[lo] = dict(pixels=int(ix.sum()), corr=val)
        record[k] = data
    return record


if __name__ == "__main__":
    cv2.setNumThreads(4)
    result = compare(
        {"before": json.loads(BASE.read_text()), "after": json.loads((OUT / "ridge.json").read_text())}
    )
    (OUT / "transport.json").write_text(json.dumps(result, indent=2))
