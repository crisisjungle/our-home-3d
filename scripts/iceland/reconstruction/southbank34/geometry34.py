"""Lower cliff foundations. Convert the bank cameras to the existing
south-lip coordinate system by a single measured similarity transform.
The 83,84 image pair must be invariant in image space. Do not transplant
local adjustments outside the few metres they describe.
"""

import json
from functools import lru_cache

import cv2
import numpy as np
from alcove_views import sam, screen
from basin_samples import cameras
from basin_views import P, dims, radial
from elbow_views import cross
from geo import ROOT
from ties import IMAGES, pairs

V = json.loads((ROOT / "scripts/iceland/compare/views.json").read_text())
RIG = cameras()


def wall(k):
    a = np.array(V[f"wall{k}"][0])
    d = a[3:6] - a[:3]
    return P(
        k,
        np.r_[
            a[:3],
            np.arctan2(d[0], d[1]),
            np.arctan2(d[2], np.hypot(*d[:2])),
            -a[7],
            dims(k)[0] * 9 / 32 / np.tan(np.radians(a[6] / 2)),
            0.0,
            0.0,
        ],
    )


def centre(m):
    return np.linalg.solve(m[:, :3], -m[:, 3])


def basis():
    a, b = P(83, RIG[83]), P(84, RIG[84])
    z, w = wall(83), wall(84)
    r = cv2.decomposeProjectionMatrix(a)[1].T @ cv2.decomposeProjectionMatrix(z)[1]
    k = np.linalg.norm(centre(a) - centre(b)) / np.linalg.norm(centre(z) - centre(w))
    T = np.eye(4)
    T[:3, :3] = k * r
    T[:3, 3] = centre(a) - k * r @ centre(z)
    grid = np.mgrid[58:75, -13:12, 1:13].reshape(3, -1).T
    for x, y in [(a, z), (b, w)]:
        # Limit native image error over the whole region, including rounding
        # of the legacy 7-decimal observer matrices.
        assert np.max(abs(screen(x @ T / k, grid) - screen(y, grid))) < 0.001
    return T, k


SIM, SCALE = basis()
CAM = {k: P(k, p) @ SIM / SCALE for k, p in RIG.items()}


def small(k, uv):
    return (uv - dims(k) * 0.5) * (1920 / dims(k)[0]) + [960, 540]


def full(k, uv):
    return (np.array(uv) - [960, 540]) * (dims(k)[0] / 1920) + dims(k) * 0.5


@lru_cache(3)
def image(k):
    return cv2.imread(IMAGES[k][0], cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)


def rays(k, u):
    return radial(k, RIG[k], u, inverse=True)


def project(k, z):
    return radial(k, RIG[k], screen(CAM[k], z))


def obs(path, i, j, a, b):
    with np.load(path) as rows:
        assert np.all(rows["a"] == a) and np.all(rows["b"] == b)
        q = rows["xy"].astype("d")
        conf = rows["certainty"]
        fb = rows["fb"]
    return np.column_stack((rays(i, q[:, :2]), rays(j, q[:, 2:]), conf, fb))


def triangulate(i, j, q):
    a, b = CAM[i], CAM[j]
    return cross(q[:, :4], a, b), sam(q[:, :4], a, b)


def available():
    for path, i, j, a, b in pairs():
        if path.exists():
            yield path.stem, i, j, obs(path, i, j, a, b)


def report():
    print("similarity", SCALE, SIM.round(6))
    for name, i, j, q in available():
        q = q[(q[:, 4] > 0.33) & (q[:, 5] < 0.91)]
        if len(q) < 50:
            continue
        x, r = triangulate(i, j, q)
        use = np.all((x > [59.0, -9, 2.3]) & (x < [72.0, -1.0, 9.4]), axis=1)
        if use.sum() < 20:
            continue
        r = r[use]
        print(
            name,
            len(r),
            np.percentile(r, [10, 50, 90]).round(2),
            round(float((abs(r) < 2.0).mean()), 2),
        )


if __name__ == "__main__":
    report()
