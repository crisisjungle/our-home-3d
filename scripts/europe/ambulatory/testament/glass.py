"""Assemble glass, one observed pane at a time. No replacement scene from
a neighbouring light, no reflected face, no generative restoration.
"""

from functools import cache, lru_cache

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter

from measure import (
    OUT,
    PITCH,
    QA,
    STEP,
    WIDTH,
    camera,
    homogeneous,
    image,
    project,
    source,
    stats,
    write,
)


@lru_cache(maxsize=3)
def raw(code):
    return image(source(code))


@cache
def pose(code):
    return camera(code)


def sample(im, xy):
    return cv.remap(im, np.float32(xy), None, cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE)


def remap(code, xy):
    a = raw(code)
    uv = project(pose(code), xy)
    w, h = a.shape[1], a.shape[0]
    margin = np.minimum.reduce([uv[..., 0], uv[..., 1], w - uv[..., 0], h - uv[..., 1]])
    return sample(a, uv), margin


def grid(x0, x1, y0, y1, w, h):
    x, y = np.meshgrid(x0 + (np.arange(w) + 0.5) * (x1 - x0) / w, y1 + (np.arange(h) + 0.5) * (y0 - y1) / h)
    return np.stack([x, y], axis=-1)


def step(t):
    t = np.clip(t, 0, 1)
    return (3 - 2 * t) * t * t


def webp(name, img, q=90):
    target = OUT / (name + ".webp")
    ok = cv.imwrite(str(target), img, [cv.IMWRITE_WEBP_QUALITY, q])
    assert ok
    print(target.name, img.shape[:2], target.stat().st_size)
    cv.imwrite(
        str(QA / (name + ".jpg")),
        cv.resize(img, None, fx=0.34, fy=0.34, interpolation=cv.INTER_AREA),
        [1, 96],
    )


def room(t, lo, hi):
    # A narrow margin buried in the stone rebates. Fade missing edges,
    # never stretch a face to the full width of its supporting post.
    capped = np.clip(t, lo, hi)
    gain = 1.0 - 0.982 * step(np.abs(t - capped) / 0.038)
    return capped, gain


def clear_edges(code, x, y, X, Y, c, row):
    p = pose(code)

    # The slope-dependent widths and exposed face widths come from the
    # 375 profiles in survey.json, grouped by the register of the rib.
    def post(x, i, side):
        face, front, back = (0.159, 0.061, 0.009) if i % 2 else (0.269, 0.075, 0.009)
        return x + side * face * 0.5 - (p[0] - x) * (back if side > 0 else front) / p[2]

    start = post(x, c, 1)
    end = post(X, c + 1, -1)
    low = y + 0.025 + (y - p[1]) * 0.059 / p[2]
    high = Y - 0.025 + (Y - p[1]) * 0.005 / p[2]
    return start, end, low, high


def cell(c, j, w, h):
    x = (c - 6) * PITCH
    y = j * STEP
    X = x + PITCH
    Y = y + STEP
    code = 64 if c == 0 and j == 0 else 153 if c == 11 and j <= 3 else 40
    xy = grid(x, X, y, Y, w, h)
    area = xy.copy()
    # The four gables, cusped heads and openwork have non-rectangular
    # lights. Do not force a square field or a continuous bar across them.
    rectangular = j < 4 or (4 <= c < 8 and j < 10) or (j >= 8 and (c < 4 or c >= 8))
    gain = 1.0
    if rectangular:
        a, b, f, g = clear_edges(code, x, y, X, Y, c, j)
        area[..., 0], gx = room(area[..., 0], a + 0.003, b - 0.003)
        area[..., 1], gy = room(area[..., 1], f + 0.003, g - 0.003)
        gain = (gx * gy)[..., None]
    frame, margin = remap(code, area)
    if np.any(margin < 2) and (not rectangular or np.any((margin < 2) & (gain[..., 0] > 0.54))):
        raise ValueError((code, c, j, float(margin.min())))
    return np.uint8(np.clip(frame * gain + 0.5, 0, 255))


def body():
    # A reference to #4..6 of row one is omitted in the terrain atlas.
    # Those three lights have a separate 2013 macro exposure.
    width, height = 224, 322
    out = np.zeros((11 * height, 12 * width, 3), np.uint8)
    for c in range(12):
        for j in range(11):
            if j == 0 and 3 <= c <= 5:
                continue
            slice_x = slice(c * width, (c + 1) * width)
            slice_y = slice((10 - j) * height, (11 - j) * height)
            out[slice_y, slice_x] = cell(c, j, width, height)
    webp("panels", out, 90)


def rose():
    # Use the denser 37 mm exposure once it contains the whole scroll.
    # Both exposures are of this window. Neither is an outside elevation.
    n = 1920
    start = 11 * STEP
    top = 22.36
    out = np.zeros((n, n, 3), np.uint8)
    for row in range(0, n, 80):
        height = 80
        low = top - (row + height) * (top - start) / n
        high = top - row * (top - start) / n
        xy = grid(-WIDTH * 0.5, WIDTH * 0.5, low, high, n, height)
        left, ma = remap(40, xy)
        right, mb = remap(66, xy)
        join = step((xy[..., 1] - 13.70) / 0.31)
        if (mb[join > 0.01] < 2).any() or (ma[join < 0.99] < 2).any():
            raise ValueError("Unobserved glass")
        gain = join[..., None]
        # The dark border of the aperture and the exterior wall above
        # the arch are omitted by geometry, not stretched into the window.
        val = left * (1 - gain) + right * gain
        out[row : row + height] = np.uint8(np.clip(val + 0.5, 0, 255))
    webp("rose", out, 91)


# Bottom-left, bottom-right, top-right, top-left of the three panels in
# Carlo Dell'Orto's plate. The unobserved right corners of the third are
# used to start the fit only. Every sample is tested against the actual crop.
CORNERS = [
    [(7, 481), (293, 473), (290, 36), (19, 36)],
    [(423, 471), (700, 467), (674, 34), (410, 37)],
    [(775, 460), (1051, 461), (1016, 24), (746, 32)],
]


def initial(c):
    x = (c - 6) * PITCH
    left, right = x + (0.142 if c % 2 == 0 else 0.084), x + PITCH - (0.142 if c % 2 else 0.084)
    q = np.array([[left, 0.051], [right, 0.051], [right, 1.123], [left, 1.123]])
    return cv.getPerspectiveTransform(np.float32(q), np.float32(CORNERS[c - 3]))


def genesis_field(c):
    H = initial(c)
    x, y = np.meshgrid(
        (np.arange(310) + 0.5 - 155) / 379 + (c - 5.5) * PITCH, 1.168 - (np.arange(443) + 0.5) / 379
    )
    xy = np.stack([x, y], -1)
    a, _ = remap(40, xy)
    b = cv.remap(raw(7), np.float32(homogeneous(H, xy)), None, cv.INTER_LINEAR)

    def feature(im):
        im = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
        im = cv.GaussianBlur(im, (0, 0), 0.84)
        k, d = cv.SIFT_create(contrastThreshold=0.010).detectAndCompute(im, None)
        return np.float32([k.pt for k in k]), d

    x, d = feature(a)
    y, e = feature(b)
    reverse = cv.BFMatcher().knnMatch(e, d, k=2)
    # The independently marked corners limit displacement to under five
    # centimetres. Reject the repeated lead joints of other corners.
    m = [
        i
        for i, j in cv.BFMatcher().knnMatch(d, e, k=2)
        if i.distance < 0.79 * j.distance
        and reverse[i.trainIdx][0].trainIdx == i.queryIdx
        and np.linalg.norm(x[i.queryIdx] - y[i.trainIdx]) < 18.95
    ]
    u = np.float32([x[i.queryIdx] for i in m])
    v = np.float32([y[i.trainIdx] for i in m])
    train = np.arange(len(u)) % 5 != 2
    A, mask = cv.estimateAffine2D(u[train], v[train], ransacReprojThreshold=3.0)
    assert A is not None and mask.sum() > 80
    hold = np.linalg.norm(u[~train] @ A[:, :2].T + A[:, 2] - v[~train], axis=1)
    measure = stats(hold)
    print("Genesis", c + 1, "inliers", int(mask.sum()), "holdout", measure.tolist())
    assert measure[1] < 2.35
    matrix = np.array(
        [[379.0, 0, 154.5 - 379 * (c - 5.5) * PITCH], [0, -379.0, 1.168 * 379 - 0.5], [0, 0, 1.0]]
    )
    H = H @ np.linalg.inv(matrix) @ np.vstack([A, [0, 0, 1]]) @ matrix
    return H, {"inliers": int(mask.sum()), "held": measure.tolist(), "transform": H.round(9).tolist()}


def genesis():
    fields = {}
    panels = []
    for c in (3, 4, 5):
        x = (c - 6) * PITCH
        H, fields[c + 1] = genesis_field(c)
        w, h = 416, 608
        xy = grid(x, x + PITCH, 0, STEP, w, h)
        uv = homogeneous(H, xy)
        frame = cell(c, 0, w, h).astype("f")
        close = sample(raw(7), uv).astype("f")
        nx = uv[..., 0]
        ny = uv[..., 1]
        inside = step((np.minimum.reduce([nx, ny, 958.0 - nx, 492.0 - ny]) - 3) / 22)
        # Fade only close to the iron and wherever the 2013 field ends.
        a, b, f, g = clear_edges(40, x, 0, x + PITCH, STEP, c, 0)
        edge = np.minimum.reduce([xy[..., 0] - a, b - xy[..., 0], xy[..., 1] - f, g - xy[..., 1]])
        mask = inside * step((edge + 0.011) / 0.030)
        # Use the 2016 luminance as a gentle, local exposure reference.
        weight = gaussian_filter(mask, (16, 16))
        delta = gaussian_filter((frame - close) * mask[..., None], (16, 16, 0))
        close = close + 0.51 * np.clip(delta / (weight[..., None] + 0.002), -34.0, 34.0)
        merged = frame + (close - frame) * mask[..., None]
        fields[c + 1]["coverage_of_visible_area"] = float(np.mean(mask[edge > 0]))
        panels.append(np.uint8(np.clip(merged + 0.5, 0, 255)))
    webp("genesis", np.hstack(panels), 94)
    write("genesis", fields)


if __name__ == "__main__":
    genesis()
    body()
    rose()
