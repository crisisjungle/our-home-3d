"""A survey of broad colours and visible outlines, north bays one and two.

The small VFD images and 2014 visitor image are local observations only.
Measure polygonal outlines and a palette index for each large piece. Do
not use their pixels in either the viewer texture or the comparisons.
"""

import hashlib
import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np

from transoms import HERE, IMAGES, SILLS, fit, project

sys.path.insert(0, str(HERE.parent / "aisles"))
from fields import PALETTE

# Common drawing coordinates on a 176 x 1024 guide. Three axes at ±58.
STEP = 58.0
NX = 176
NY = 1024
AT = 2
CHIPS = np.vstack(
    [
        PALETTE,
        [
            [113, 81, 57],
            [68, 115, 80],
            [29, 51, 51],
            [228, 224, 210],
            [196, 209, 202],
            [171, 168, 146],
            [121, 119, 101],
            [84, 82, 80],
            [206, 152, 79],
            [173, 71, 50],
            [120, 49, 49],
            [85, 103, 71],
            [59, 81, 63],
            [248, 238, 198],
            [231, 206, 158],
            [179, 152, 117],
            [149, 131, 105],
            [75, 114, 137],
            [62, 92, 127],
            [130, 91, 98],
            [224, 193, 182],
            [81, 39, 35],
            [94, 70, 51],
            [177, 141, 79],
            [159, 167, 198],
            [109, 139, 155],
            [95, 116, 149],
            [66, 57, 98],
            [142, 67, 50],
            [182, 51, 91],
            [101, 155, 143],
            [137, 201, 176],
            [227, 205, 87],
            [250, 240, 114],
            [162, 194, 223],
            [120, 163, 221],
        ],
    ]
)
HASHES = {
    "../aisle/of39.jpg": "7a40d12b6478c1b9de7a363a3d4cc7ddb6b1a9d6f0ed8b39e325580e32677fef",
    "../aisle/ofo38.jpg": "20b98fce52f4f97c17680a76f028695e184552d5a7cc516b692ba4a92dedf0d1",
    "../aisle/rooms/carpi.jpg": "eccb334f9d40560419bf98788efc78a2a2bda6fbca0753f1a5572d405debe724",
    "g92.jpg": "6795a5f9e72f9f60724a07afe872fc96b1ce58b23ab8eb78df2f5910bd2975cc",
    "g98.jpg": "14c42c0be7c06a19d18d1a55e1b9eaed8abb0604d98c5ff83cb375a17de50bcf",
    "g112.jpg": "12768e2e6875655410968aee942dcb0199834af24622d3bb66e8b2ab830ff835",
}


def original(folder, tag):
    f = folder / tag
    sha = HASHES[tag] if tag in HASHES else json.loads((HERE / "sources.json").read_text())[tag]["sha256"]
    if hashlib.sha256(f.read_bytes()).hexdigest() != sha:
        raise ValueError("Check " + str(f))
    return cv.cvtColor(cv.imread(str(f)), cv.COLOR_BGR2RGB)


def camera(n):
    p, _ = fit(n)
    q, r = fit(n, p[:2].round(3))
    assert np.sqrt(np.mean(r * r)) < 1.62
    return q


def coordinates(scale, limit=NY):
    return np.meshgrid((np.arange(scale * NX) + 0.5) / scale - 88, (np.arange(scale * limit) + 0.5) / scale)


def rays(image, n, scale, limit=NY):
    p = camera(n)
    _, b, h = SILLS[n]
    X, Y = coordinates(scale, limit)
    X = X * p[0] / STEP
    Y = b + (1 - Y / NY) * h
    P = np.column_stack([X.ravel(), Y.ravel(), np.zeros(X.size)])
    pix = project(P, p[2:]).reshape(X.shape + (2,))
    if n == 39:
        pix *= np.array(image.shape[1::-1]) / IMAGES[n][0]
    return cv.remap(image, pix.astype(np.float32), None, cv.INTER_LANCZOS4)


def guide(n, raw, scale):
    X, Y = coordinates(scale)
    centres = [28, 85, 142] if n == 38 else [32, 91, 151]
    x = np.interp(X, [-88, -58, 0, 58, 88], [centres[0] - 30, *centres, centres[2] + 30])
    return cv.remap(raw, (x / 2 - 0.5).astype(np.float32), (Y / 2 - 0.5).astype(np.float32), cv.INTER_CUBIC)


def openings(n, X, Y):
    # Exclude the stone between adjacent lights. Each little spear above the
    # cross rail is a separate occlusion, not an additional narrative panel.
    c = np.clip(np.rint(X / STEP), -1, 1)
    d = np.abs(X - c * STEP)
    centre = c == 0
    middle = np.where(centre, 544, 623)
    small = np.where(centre, 132, 103)
    cap = np.where(centre, 144, 117)
    side = (d < 20.6) & (Y < 1020) & (Y > cap + np.power(d / 20, 2) * 10)
    rose = np.hypot(X, (Y - 60) * 0.99) < 45.4
    pearl = np.hypot(d, Y - small) < 9.8
    side &= (Y < middle - 40 + (-10 + np.minimum(d, 17) * 0.64)) | (Y > middle - 9 + 0.018 * d * d)
    blade = (Y > middle - 84) & (Y < middle - 45) & (d < 6.3)
    jewel = np.hypot(d, Y - middle + 31) < 5.4
    return rose | pearl | (side & ~blade) | jewel


def zones(rgb, live, active):
    # A field observation resolves only large lead boundaries. On the lower
    # part of V39, read the stronger line positions from the 2014 exposure
    # but sample colours from the VFD plate independently of that mask.
    h, w = active.shape
    ref = cv.GaussianBlur(rgb, (3, 3), 0.65).astype(np.float32)
    lum = ref.max(axis=2)
    mx = cv.dilate(lum, np.ones((11, 11), np.uint8))
    vfd = (lum > 28) & (lum > 0.35 * mx)
    obs = ref.copy()
    if live is not None:
        bright = cv.GaussianBlur(live, (3, 3), 0.57).max(axis=2).astype(np.float32)
        good = np.arange(h)[:, None] > 442 * AT
        vfd = np.where(good, bright > 57, vfd)
        # The pigments appear more distinct in the second exposure when
        # saturation survived clipping. Use a coarse colour family, no grey detail.
        weight = np.clip(np.ptp(live, axis=2).astype(float) / 140, 0, 1)
        weight = np.minimum(0.56 + 0.32 * weight, 0.91)[..., None]
        obs = np.where(good[:, :, None], ref * (1 - weight) + live * weight, obs)

    hues = cv.cvtColor(np.clip(obs, 0, 255).astype(np.uint8), cv.COLOR_RGB2HSV)
    h, s, v = hues.transpose(2, 0, 1)
    family = np.digitize(h, [9, 22, 39, 78, 98, 126, 158, 174])
    family[family == 8] = 0
    family = np.where(s < 54, 9, family).astype(np.uint8)
    family += 10 * np.digitize(v, [77, 139, 208]).astype(np.uint8)
    family = cv.medianBlur(family, 3)
    pieces = []
    for k in np.unique(family):
        mask = ((family == k) & active & vfd).astype("uint8")
        cnt, lab, stats, _ = cv.connectedComponentsWithStats(mask, connectivity=4)
        for i in range(1, cnt):
            x, y, w, h, area = stats[i]
            if area < 8 or w < 3 or h < 3:
                continue
            sub = (lab[y : y + h, x : x + w] == i).astype(np.uint8)
            loops, hierarchy = cv.findContours(sub, cv.RETR_CCOMP, cv.CHAIN_APPROX_SIMPLE)
            # Roughly one centimetre in guide space. Ignore tiny internal holes.
            contours = []
            for j, c in enumerate(loops):
                if cv.contourArea(c) < (4 if hierarchy[0, j, 3] < 0 else 22):
                    continue
                c = cv.approxPolyDP(c, 1.04, True)[:, 0, :]
                if len(c) < 3:
                    continue
                contours.append((c + [x, y]).ravel().tolist())
            if not contours:
                continue
            vals = obs[y : y + h, x : x + w][sub > 0]
            high = np.quantile(vals.max(axis=1), 0.55)
            value = np.median(vals[vals.max(axis=1) >= high], axis=0)
            hue = np.mean(value)
            value = np.clip(hue + 1.42 * (value - hue), 0, 255)
            value = 247 * (value / 255) ** 0.75
            chip = int(np.argmin(np.sum((CHIPS - value) ** 2, axis=1)))
            pieces.append([int(area), chip, *contours])
    return [p[1:] for p in sorted(pieces, reverse=True)]


def observe(folder):
    data = {}
    for n in (38, 39):
        full = guide(n, original(folder, "../aisle/ofo38.jpg" if n == 38 else "../aisle/of39.jpg"), AT)
        live = rays(original(folder, "../aisle/rooms/carpi.jpg"), n, AT) if n == 39 else None
        X, Y = coordinates(AT)
        active = openings(n, X, Y)
        if n == 38:
            active &= (Y > 456) | ((X < -61) & (Y > 98))
            active &= ~((X > 36) & (Y > 861) & (Y < 941))  # independently traced panel 2c
        data[n] = zones(full, live, active)
        print(
            "V" + str(n),
            len(data[n]),
            "colour fields",
            sum(len(r) // 2 for p in data[n] for r in p[1:]),
            "corner observations",
        )
    (HERE / "observations.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    observe(Path(sys.argv[1]))
