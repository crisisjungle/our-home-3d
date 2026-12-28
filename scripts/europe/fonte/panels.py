"""Relief and photographic UVs for the two pairs of red marble slabs."""

import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from alignment import (
    ASSETS,
    FRONT,
    HALF,
    WALL,
    mounting,
    slab,
    solve,
    spacing,
)
from parallax import records, sampled, sources
from tracing import DETAIL, FIGURES, HEADS, KEYS, SHAFTS

# Chart coordinates are in source pixels. Relief values below are in mm.
Y, X = np.mgrid[:620, :960].astype(np.float32)
TILES = (216, 140)
WIDTH, HEIGHT, GUTTER = 1920, 1240, 10
BASE = -182


def path(values):
    return np.fromstring(values, sep=" ", dtype=np.int32).reshape(-1, 2)


def distance(polyline, r=None):
    line = np.zeros(Y.shape, np.uint8)
    if r is None:
        cv.fillPoly(line, [polyline], 1)
    else:
        cv.polylines(line, [polyline], False, 1, thickness=r)
    return cv.distanceTransform(line, cv.DIST_L2, 5)


def soft(d, a):
    v = np.clip(d / a, 0, 1)
    return v * (2 - v)


def figure(n):
    height = np.full_like(X, BASE)
    vertical = np.zeros_like(X)
    carved = np.zeros_like(X)

    def add(element):
        np.maximum(height, element, out=height)

    # The circular nimbus sits behind each head. The bishops' and apostles'
    # coats overlap their lower edges in the two exposures.
    for h, (trace, feet, folds), details in zip(HEADS[n], FIGURES[n], DETAIL[n], strict=True):
        hx, hy, rx, ry, cx, cy, a, b, x1, y1, x2, y2 = h
        r = np.hypot((X - hx) / rx, (Y - hy) / ry)
        add(BASE + (BASE * -1 - 68) * soft(1 - r, 0.15) + 16 * np.exp(-(((r - 0.9) / 0.06) ** 2)))
        d = distance(path(trace))
        body = BASE + 84 * soft(d, 9) + 60 * soft(d, 56)
        np.maximum(carved, soft(d, 6), out=carved)
        # Deep creases run under, not over, each carved book or raised hand.
        for f in folds:
            ridge = distance(path(f), 18)
            body += 18 * soft(ridge, 10) - 9 * soft(np.roll(ridge, 8, axis=1), 7)
        add(body)
        for tx, ty, mx, my, fx, fy in feet:
            leg = distance(np.array([[tx, ty - 10], [mx, my]], np.int32), 21)
            add(BASE + 128 * soft(leg, 13))
            foot = distance(np.array([[mx, my - 4], [fx, fy]], np.int32), 20)
            add(BASE + (148 + 84 * np.clip((Y - my + 9) / 25, 0, 1)) * soft(foot, 10))
        # Cranial dome, cheek plane and the individually measured bridge line.
        face = (X - cx) ** 2 / a**2 + (Y - cy) ** 2 / b**2
        add(BASE + 192 * np.sqrt(np.clip(1.06 - face, 0, 1)))
        nose = distance(np.array([[x1, y1], [x2, y2]], np.int32), 13)
        height += soft(nose, 6) * (21 + 16 * np.clip((Y - y1) / (y2 - y1), 0, 1))
        for dx in [-11, 11]:
            height -= 9 * np.exp(-(((X - x1 - dx) / 4) ** 2) - ((Y - y1 - 2) / 3) ** 2)
        for value, outline in details:
            hand = distance(path(outline))
            add(BASE + (value - BASE) * soft(hand, 10) - np.minimum(5, np.maximum(0, hand - 9)) * 0.66)
    if n == 1:
        for line in KEYS:
            d = distance(path(line), 10)
            add(BASE + 213 * soft(d, 5))

    # Faceted upright shafts. Their heights and the widths at the three
    # changes of order follow the photograph rather than a regular pitch.
    for head, foot, r, base, t, neck in SHAFTS[n]:
        centre = head + (foot - head) * np.clip((Y - neck) / (557 - neck), 0, 1)
        width = np.interp(
            Y,
            [35, 49, 77, neck - 6, neck, neck + 6, 538, 553, 560, 573, 585],
            [t, t, t * 0.85, r + 2, r + 4, r, r, r + 1, base * 0.88, base, base],
        )
        q = np.abs(X - centre) / width
        rise = np.interp(
            Y,
            [32, 49, 75, neck - 6, neck, neck + 4, 538, 553, 560, 573, 585],
            [0, 15, 8, -23, -16, -26, -28, -18, -7, -2, 0],
        )
        uplift = np.where(Y < neck, 15 * np.cos(q * 5 + np.sin(Y / 16)), 0)
        shaft = BASE + (rise - BASE - 35 * q + uplift) * soft(1 - q, 0.23)
        add(shaft)
        np.maximum(vertical, soft(1 - q, 0.18), out=vertical)
    # The incised friezes are independent of the projecting toes.
    upper = np.interp(X, [0, 225, 450, 670, 959], [40, 41, 40, 40, 38])
    lower = np.interp(X, [0, 225, 450, 670, 959], [584, 582, 581, 583, 582])
    add(BASE - BASE * soft(np.maximum(upper - Y, Y - lower) + 2, 5))
    return height, vertical, carved


def volume(side, im, observations, joint):
    height, vertical, carved = figure(side)
    # The photographs on the two historical plates have very different lighting.
    # Weight mutually consistent sight lines by contrast, locality and distance
    # from the hand-traced base. Do not transfer a stray match across an edge.
    num = np.zeros_like(height)
    den = np.zeros_like(height)
    n = 0
    for s, i, cloud in observations:
        if side != s:
            continue
        for x, y, z, quality, resid, *_ in cloud:
            x, y = int(x), int(y)
            dz = z * 1000 - height[y, x]
            if abs(dz) > 68 or min(y, 620 - y) < 54:
                continue
            weight = (quality**2) / (1 + (resid / 2.4) ** 2)
            num[y, x] += weight * dz
            den[y, x] += weight
            n += 1
    num = gaussian_filter(num, 14)
    den = gaussian_filter(den, 14)
    height += np.clip(num / (den + 0.00037), -20, 20)
    print("stereo observations admitted", side, n)

    luminance = cv.cvtColor(im, cv.COLOR_BGR2GRAY).astype(np.float32)
    smooth = cv.GaussianBlur(luminance, (0, 0), 4)
    small = cv.GaussianBlur(luminance, (0, 0), 1.3)
    fine = np.clip((small - smooth) / (smooth + 18), -0.56, 0.56)
    height += fine * (12 * carved + 21 * vertical + 8)
    height = gaussian_filter(height, 2.25)
    # A small break between each pair follows the measured vertical joint.
    width = joint * 960
    groove = np.clip(1 - np.abs(X - width) / 4.2, 0, 1)
    height -= 21 * groove
    border = np.minimum.reduce([X, Y, 959 - X, 619 - Y])
    height *= soft(border, 6)
    yy, xx = np.mgrid[0 : 620 : complex(TILES[1] + 1), 0 : 960 : complex(TILES[0] + 1)].astype(np.float32)
    sampled_height = cv.remap(height, xx, yy, cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE)
    return np.round(sampled_height.clip(-189, 66) + 189).astype(np.uint8)


def texture(images, c, n):
    gy, gx = np.mgrid[:HEIGHT, :WIDTH].astype(np.float32)
    xy = np.stack([(gx + 0.5) * 960 / WIDTH, (gy + 0.5) * 620 / HEIGHT], -1)
    im = sampled(images, c, n, n, xy)
    # Low-frequency exposure compensation keeps the bay at left visible while
    # preserving the marble veins, pinholes, damaged feet and inscription.
    gray = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    small = cv.resize(gray, (120, 78), interpolation=cv.INTER_AREA).astype(np.float32)
    field = cv.GaussianBlur(small, (0, 0), 6.5)
    gain = np.clip((136 / np.maximum(50, field)) ** 0.63, 0.91, 1.63)
    gain = cv.resize(gain, (WIDTH, HEIGHT), interpolation=cv.INTER_CUBIC)
    out = np.clip(im.astype(np.float32) * gain[..., None], 0, 255).astype(np.uint8)
    return cv.copyMakeBorder(out, GUTTER, GUTTER, GUTTER, GUTTER, cv.BORDER_REPLICATE)


def table(c):
    w = 2 * slab(c, 1)[2, 0]
    y0 = round(float(np.median(mounting(c))), 4)
    depth = WALL + FRONT
    zaxis = [c[:3], c[10:13]]
    layout = {
        "tiles": TILES,
        "width": 2 * HALF,
        "gap": spacing(c)["gap"],
        "split": round(float(2 * HALF - w), 6),
        "bottom": y0,
        "height": round(float(c[40]), 6),
        "front": round(depth, 4),
        "eye": [g.round(6).tolist() for g in zaxis],
        "joints": [round(float(0.5 + slab(c, i)[1, 0] / (2 * slab(c, i)[2, 0])), 6) for i in [0, 1]],
        "uv": [round(GUTTER / (WIDTH + 2 * GUTTER), 8), round(GUTTER / (HEIGHT + 2 * GUTTER), 8)],
    }
    return layout


def save(folder):
    images = sources(folder)
    c = solve()
    layout = table(c)
    beams = list(records(images, c))
    depth = []
    paint = []
    for i in [0, 1]:
        deck = texture(images, c, i)
        paint.append(deck)
        original = cv.resize(deck[GUTTER:-GUTTER, GUTTER:-GUTTER], (960, 620), interpolation=cv.INTER_AREA)
        depth.append(volume(i, original, beams, layout["joints"][i]))
    rgb = cv.cvtColor(np.hstack(paint), cv.COLOR_BGR2RGB)
    Image.fromarray(rgb).save(ASSETS / "apostles.webp", quality=86, method=6)
    np.stack(depth).tofile(ASSETS / "panels.bin")
    (ASSETS / "order.json").write_text(json.dumps(layout, indent=2) + "\n")
    print(layout)
    print([len(d[2]) for d in beams])


if __name__ == "__main__":
    save(Path(sys.argv[1]))
