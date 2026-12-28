"""Match detail on both red pairs. The old white reredos is excluded."""

import hashlib
import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np

from alignment import HERE, photo, slab, solve


def sources(folder):
    files = [folder / f for f in ("ln33.jpg", "ln34.jpg", "basso.jpg", "archi.jpg")]
    records = json.loads((HERE / "sources.json").read_text())
    for f in files:
        if hashlib.sha256(f.read_bytes()).hexdigest() != records[f.name]["sha256"]:
            raise ValueError(f"Verify the original plate before deriving geometry: {f.name}")
    images = [cv.imread(str(f)) for f in files]
    for im, shape in zip(images, [(3456, 5184), (3456, 5184), (3641, 2728), (3000, 1943)], strict=True):
        assert im.shape[:2] == shape
    images[2] = cv.rotate(images[2], cv.ROTATE_90_CLOCKWISE)
    return images


def points(c, side, xy):
    # Normalized drawings are 960 x 620. The true aspect ratio is different
    # on either side of the centre joint. Map to physical coordinates first.
    w = slab(c, side)[2, 0] * 2
    return (np.array(xy) - [480, 620]) * [w / 960, -c[40] / 620]


def sampled(images, c, i, side, xy):
    coords = points(c, side, xy).reshape(-1, 2)
    rays = photo(c, i, side, np.column_stack([coords, np.zeros(len(coords))]))
    if i < 2:
        rays *= 5184 / 1560
    return cv.remap(images[i], rays.reshape(xy.shape).astype(np.float32), None, cv.INTER_LANCZOS4)


def normal(im):
    gray = cv.cvtColor(im, cv.COLOR_BGR2GRAY).astype(np.float32)
    s = gray - cv.GaussianBlur(gray, (0, 0), 6)
    return (s / (np.sqrt(cv.GaussianBlur(s * s, (0, 0), 10)) + 4)).astype(np.float32)


def station(c, i, side):
    origin = c[i * 10 : i * 10 + 3].copy()
    if i == 3:
        origin[0] -= (side - 0.5) * (slab(c, side)[2, 0] * 2 + c[-1])
    return origin


def parallax(c, side, older, xy, z):
    # Physical difference between the orthorectified images of the same
    # stone point raised by z towards the aisle, from the inscription plane.
    a = station(c, side, side)
    b = station(c, older, side)
    uv = points(c, side, xy)
    actual = uv + (a[:2] - uv) * np.asarray(z) / a[2]
    old = b[:2] + (actual - b[:2]) / (1 - np.asarray(z) / b[2])
    w = slab(c, side)[2, 0] * 2
    return (old - uv) * [960 / w, -620 / c[40]]


def locate(c, side, older, img1, img2):
    a, b = normal(img1), normal(img2)
    r = 29 if older == 3 else 24
    d = 14 if older == 3 else 10
    n = d + r
    margin = np.ones_like(a, np.uint8)
    margin[:n] = 0
    margin[-n:] = 0
    margin[:, :n] = 0
    margin[:, -n:] = 0
    corners = cv.goodFeaturesToTrack(a, 1600, 0.01, 6, mask=margin, blockSize=5)

    def peak(p, q, r):
        return 0.5 * (p - r) / (p - 2 * q + r) if p + r < 2 * q else 0

    def match(p, q, x, y):
        template = p[y - d : y + d + 1, x - d : x + d + 1]
        search = q[y - n : y + n + 1, x - n : x + n + 1]
        m = cv.matchTemplate(search, template, cv.TM_CCOEFF_NORMED)
        _, score, _, (u, v) = cv.minMaxLoc(m)
        if min(u, v, 2 * r - u, 2 * r - v) < 1:
            return np.zeros(2), 0
        return np.array([u - r + peak(*m[v, u - 1 : u + 2]), v - r + peak(*m[v - 1 : v + 2, u])]), score

    output = []
    threshold = 0.48 if older == 3 else 0.59
    for ((x, y),) in corners.astype(int):
        delta, score = match(a, b, x, y)
        if score < threshold:
            continue
        X, Y = np.round([x, y] + delta).astype(int)
        if min(X, Y, 959 - X, 619 - Y) < n:
            continue
        back, q = match(b, a, X, Y)
        if q < threshold or np.linalg.norm(delta + back) > 1.35:
            continue
        vec = parallax(c, side, older, [x, y], 0.1)
        if np.linalg.norm(vec) < 3:
            continue
        ratio = (vec @ delta) / (vec @ vec)
        z = ratio * 0.1 / (1 + 0.1 * (ratio - 1) / c[older * 10 + 2])
        residual = np.linalg.norm(delta - parallax(c, side, older, [x, y], z))
        if -0.272 < z < 0.202 and residual < (4.8 if older == 3 else 2.45):
            output.append([x, y, z, score, residual, *delta])
    return np.array(output)


def records(images, c):
    y, x = np.mgrid[:620, :960]
    xy = np.stack([x, y], -1)
    for s, i in [(0, 3), (1, 3), (1, 2)]:
        a = sampled(images, c, s, s, xy)
        b = sampled(images, c, i, s, xy)
        yield s, i, locate(c, s, i, a, b)


if __name__ == "__main__":
    data = sources(Path(sys.argv[1]))
    c = solve()
    for s, i, cloud in records(data, c):
        print(
            s,
            i,
            len(cloud),
            np.percentile(cloud[:, 2], [5, 25, 50, 75, 95]),
            np.sqrt(np.mean(cloud[:, 4] ** 2)),
        )
        if len(sys.argv) > 2:
            np.savetxt(Path(sys.argv[2]) / f"depth{s}{i}.tsv", cloud, fmt="%.6f")
