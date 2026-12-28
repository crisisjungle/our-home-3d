"""Internal-only comparison of surveyed grass and older inferred paths; no photography exported."""

import cv2
import numpy as np
from depth import centre
from geo import Ground
from views24 import read

G = Ground(True)
cv2.setNumThreads(2)
marks = {
    "west": [
        [791, 656],
        [787, 621],
        [800, 614],
        [812, 596],
        [832, 561],
        [849, 548],
        [872, 523],
        [932, 497],
        [966, 464],
        [969, 421],
        [953, 396],
        [965, 369],
    ],
    "east": [
        [886, 668],
        [970, 635],
        [992, 620],
        [1045, 582],
        [1094, 571],
        [1123, 552],
        [1142, 535],
        [1186, 503],
        [1223, 482],
        [1268, 477],
    ],
}


def measured(camera, seq, spacing):
    c = centre(camera)
    px = np.c_[np.array(seq, dtype="f") + 0.5, np.ones(len(seq))]
    vecs = px @ np.linalg.inv(camera[:, :3]).T
    t = np.arange(0.55, 456.0, spacing)
    lines = c + vecs[:, None, :] * t[None, :, None]
    delta = lines[:, :, 2] - G.height(*lines[..., :2].transpose(2, 0, 1))
    i = (delta < 0.0).argmax(axis=1)
    xy = lines[np.arange(len(i)), i]
    return xyz3(xy)


def xyz3(pts):
    return np.round(pts, 3).tolist()


def solve():
    p = np.array(read("fieldposes.json")["close141"]["P"])
    tracks = {}
    for key, seq in marks.items():
        pts = np.array(measured(p, seq, 0.026))
        lo = np.array(measured(p, np.array(seq) + [0, -2], 0.026))
        hi = np.array(measured(p, np.array(seq) + [0, 2], 0.026))
        margin = np.linalg.norm(hi - lo, axis=1) / 2.0
        print(key, "U-V, E-N, uncertainty")
        print(np.round(np.c_[seq, pts[:, :2], margin], 2))
        tracks[key] = pts
    return p, tracks


if __name__ == "__main__":
    p, v = solve()
    for key, a in v.items():
        if key == "west":
            t = (a[:8, 1] - 515.0) / 20.0
            val = a[:8, 0]
            fit = np.polyfit(t, val, 2)
        else:
            t = (a[:, 0] - 26.5) / 20.0
            val = a[:, 1]
            fit = np.polyfit(t, val, 1)
        print(
            key,
            "coefficients",
            fit,
            "mean perpendicular residual proxy",
            np.abs(np.polyval(fit, t) - val).mean(),
        )
