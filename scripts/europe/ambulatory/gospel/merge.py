"""Merge the same glass seen from different sight lines.

The openwork uses the long 2018 exposure, with missing areas supplied
by Spens03 in 2012. No hanging canvas, tie rod or pillar is transferred
to the coloured glass. Three columns in rows three and four receive
a separate 105 mm exposure of the same six lights.
"""

from functools import cache, lru_cache

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter

from baseline import (
    OUT,
    PITCH,
    QA,
    STEP,
    WIDTH,
    grid,
    hide_rims,
    homogeneous,
    image,
    pose,
    project,
    sample,
    source,
    stats,
    step,
    write,
)


@lru_cache(maxsize=3)
def raw(code):
    return image(source(code))


@cache
def cam(code):
    return pose(code)


def map_to(code, xy):
    p = cam(code)
    uv = project(p, xy)
    im = raw(code)
    h, w = im.shape[:2]
    edge = np.minimum.reduce([uv[..., 0], uv[..., 1], w - uv[..., 0], h - uv[..., 1]])
    return sample(im, uv), edge


def output(name, a, quality):
    dest = OUT / (name + ".webp")
    assert cv.imwrite(str(dest), a, [cv.IMWRITE_WEBP_QUALITY, quality])
    print(dest.name, a.shape[:2], dest.stat().st_size)
    thumb = cv.resize(a, None, fx=0.33, fy=0.33, interpolation=cv.INTER_AREA)
    cv.imwrite(str(QA / (name + ".jpg")), thumb, [1, 97])


def clean(a):
    # The 2012 plate contains scattered low-light grain with a magenta
    # cast in the dark stone. Keep the tiny lead joints at the rim.
    f = cv.bilateralFilter(a, 5, 29.0, 2.8).astype("f")
    balanced = np.maximum(f - [54.0, 45.0, 64.0], 0)
    shade = step((balanced.max(axis=2) - 12.0) / 32.0)
    return np.uint8(np.clip(balanced * 1.36 * shade[..., None], 0, 255))


def features(frame):
    G = cv.cvtColor(frame, cv.COLOR_BGR2GRAY)
    C = cv.createCLAHE(1.6, (11, 11)).apply(G)
    k, d = cv.SIFT_create(nfeatures=18500, contrastThreshold=0.014, edgeThreshold=16).detectAndCompute(
        C, None
    )
    return np.float32([x.pt for x in k]), d


def register():
    w = 1480
    xy = grid(-5.0, 5.0, 13.0, 23.0, w, w)

    def detail(code):
        frame = cv.remap(raw(code), np.float32(project(cam(code), xy)), None, cv.INTER_CUBIC)
        return features(clean(frame) if code == 19 else frame)

    x, d = detail(19)
    y, e = detail(65)
    cv.setRNGSeed(48)
    matcher = cv.FlannBasedMatcher({"algorithm": 1, "trees": 6}, {"checks": 88})
    m = matcher.knnMatch(d, e, k=2)
    bg = matcher.knnMatch(e, d, k=2)
    L = [
        i
        for i, j in m
        if i.distance < j.distance * 0.82
        and bg[i.trainIdx][0].trainIdx == i.queryIdx
        and np.linalg.norm(x[i.queryIdx] - y[i.trainIdx]) < 56
    ]
    u = x[[i.queryIdx for i in L]]
    v = y[[i.trainIdx for i in L]]
    fit = np.arange(len(u)) % 5 != 2
    # Keep a subset independent of the homography estimation. Repeated
    # tracery can still yield false positives. Use a robust median here.
    T, n = cv.findHomography(v[fit], u[fit], cv.USAC_MAGSAC, 4.0)
    error = np.linalg.norm(homogeneous(T, v[~fit]) - u[~fit], axis=1)
    evidence = {"inliers": int(n.sum()), "reserved_px": stats(error).tolist(), "proof_width": w}
    assert n.sum() > 170 and np.median(error) < 2.55
    rect = np.array([[148, 0, 739.5], [0, -148, 23 * 148 - 0.5], [0, 0, 1.0]])
    H = np.linalg.inv(rect) @ T @ rect
    evidence["correction"] = H.round(10).tolist()
    return H, evidence


def wheel():
    H, result = register()
    print("Wheel", result)
    n = 1728
    base = 11 * STEP
    top = 22.63
    img = np.empty((n, n, 3), dtype=np.uint8)
    count = 0
    for row in range(0, n, 96):
        low = top - (row + 96) * (top - base) / n
        high = top - row * (top - base) / n
        xy = grid(-WIDTH / 2, WIDTH / 2, low, high, n, 96)
        plate, ma = map_to(65, xy)
        b, mb = map_to(19, homogeneous(H, xy))
        b = clean(b).astype("f")
        # Areas of 65 occupied by a hanging picture, metal rod, waxed
        # wall or stone jamb. Units refer to crown65.jpg, 100 px/m.
        x = 500 + xy[..., 0] * 100
        y = (23 - xy[..., 1]) * 100
        left = step((x - 217) / 42) + step((y - 960) / 20)
        right = 1 - step((x - 882) / 20)
        rod = step((np.abs(y - 0.452 * x + 83) - 14.0) / 16.0)
        use = np.minimum(1, left) * right * rod * step((ma - 3) / 14)
        # At the top of the arch the 2012 negative ends at the upper
        # right. Keep the illuminated 2018 detail where the plate ends.
        ends = 1 - step((mb - 3) / 11)
        use = 1 - (1 - use) * (1 - ends)
        count += int(np.sum((ends > 0.5) & (ma <= 2)))
        a = plate.astype("f")
        # Preserve the fine, lower-exposure contour at highlights.
        # A plate-specific colour balance leaves real shadows in place.
        bright = np.clip(10 + 255 * np.maximum(b / 255.0, 0) ** 0.78 * 1.18, 0, 255)
        intensity = cv.GaussianBlur(b.max(axis=2), (0, 0), 2.3)
        detail = step((intensity - 36.0) / 87.0)
        mix = use * (0.76 - 0.39 * detail * (1 - ends))
        value = bright + (a - bright) * mix[..., None]
        img[row : row + 96] = np.uint8(np.clip(value + 0.5, 0, 255))
    assert count == 0
    output("rose", img, 91)
    write("wheel", result)


def projection_limits(i, c, j):
    p = cam(i)
    x, y = (c - 6) * PITCH, j * STEP

    # As the sight line moves, the near face of each post can cover
    # a larger portion of the image on one side. Hide only the rebate.
    def edge(u, number, sign):
        width, depth = (0.163, 0.068) if number % 2 else (0.267, 0.091)
        z = depth if (u - p[0]) * sign > 0 else 0.006
        return u + sign * width * 0.5 + (u - p[0]) * z / p[2]

    a = edge(x, c, 1)
    b = edge(x + PITCH, c + 1, -1)
    low = y + 0.032 + (y - p[1]) * 0.063 / p[2] if j else 0.024
    high = y + STEP - 0.032 + (y + STEP - p[1]) * 0.004 / p[2]
    return a, b, low, high


def cell(c, j, w, h, code):
    x = (c - 6) * PITCH
    y = j * STEP
    xy = grid(x, x + PITCH, y, y + STEP, w, h)
    regular = j < 4 or (4 <= c < 8 and j < 10) or (j >= 8 and not 4 <= c < 8)
    gain = np.ones((h, w))
    if regular:
        a, b, l, t = projection_limits(code, c, j)
        xy[..., 0], gx = hide_rims(xy[..., 0], a + 0.003, b - 0.003)
        xy[..., 1], gy = hide_rims(xy[..., 1], l + 0.003, t - 0.003)
        gain = gx * gy
    glass, margin = map_to(code, xy)
    assert np.all((gain < 0.35) | (margin > 2)), (code, c, j, float(margin.min()))
    return np.uint8(np.clip(glass * gain[..., None] + 0.5, 0, 255))


def panels():
    w, h = 256, 370
    atlas = np.zeros((11 * h, 12 * w, 3), dtype=np.uint8)
    for j in range(11):
        for c in range(12):
            if c < 3 and j in (2, 3):
                continue
            source_id = 5 if j < 7 else 32
            tile = cell(c, j, w, h, source_id)
            atlas[(10 - j) * h : (11 - j) * h, c * w : (c + 1) * w] = tile
    output("panels", atlas, 90)


def ministry():
    w, h = 640, 932
    atlas = np.zeros((2 * h, 3 * w, 3), dtype=np.uint8)
    coverage = {}
    for j in (2, 3):
        for c in range(3):
            x = (c - 6) * PITCH
            y = j * STEP
            xy = grid(x, x + PITCH, y, y + STEP, w, h)
            a = cell(c, j, w, h, 5).astype("f")
            b, margin = map_to(3, xy)
            b = b.astype("f")
            l, r, bot, top = projection_limits(3, c, j)
            edge = np.minimum.reduce([xy[..., 0] - l, r - xy[..., 0], xy[..., 1] - bot, top - xy[..., 1]])
            blend = step((edge + 0.009) / 0.034) * step((margin - 2.0) / (raw(3).shape[1] * 0.016))
            coverage[f"{c + 1},{j + 1}"] = float(np.mean(blend[edge > 0.0]))
            # In the rim hidden by cropping, taper to the wider plate
            # showing the very same scene, not an adjoining pane.
            weight = gaussian_filter(blend.astype("f"), 22)
            hue = gaussian_filter((a - b) * blend[..., None].astype("f"), (22, 22, 0))
            b += 0.42 * np.clip(hue / (weight[..., None] + 0.002), -37.0, 37.0)
            out = a + (b - a) * blend[..., None]
            atlas[(3 - j) * h : (4 - j) * h, c * w : (c + 1) * w] = np.uint8(np.clip(out + 0.5, 0, 255))
    assert min(coverage.values()) > 0.85
    output("ministry", atlas, 93)
    write("ministry", coverage)


if __name__ == "__main__":
    panels()
    ministry()
    wheel()
