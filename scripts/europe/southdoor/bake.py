"""Project licensed photographs through the fitted cameras.
Pass the root containing milan/aisle and milan/southdoor, then an output directory.
No movie frame or Google Arts & Culture photograph is needed.
"""

import hashlib
import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from survey import here, render

survey = json.loads((here / "survey.json").read_text())
references = json.loads((here / "sources.json").read_text())
base = survey["sill"]
glass = 38.4 + survey["glassDepth"]


def load(root, name):
    rec = references[name + ".jpg"]
    src = root / rec["photo"]
    if hashlib.sha256(src.read_bytes()).hexdigest() != rec["sha256"]:
        raise ValueError("Check original " + str(src))
    image = cv.imread(str(src))
    assert list(image.shape[:2][::-1]) == rec["size"]
    return image


def rectify(root, key, x, y, z):
    # The opencv image reader honors the EXIF quarter-turn in both iPhone views.
    src = load(root, key)
    view = survey["views"][key + ".jpg"]
    cam = np.array(view["camera"])
    xyz = np.column_stack([112 - x.ravel(), y.ravel(), glass - z.ravel()])
    scale = np.asarray(src.shape[:2][::-1]) / view["frame"]
    uv = (render(xyz, cam) + 0.5) * scale - 0.5
    return cv.remap(src, (uv.reshape(*x.shape, 2)).astype(np.float32), None, cv.INTER_CUBIC).astype("f")


def blend(im, overlay, alpha):
    return im + (overlay - im) * np.clip(alpha, 0, 1)[:, :, None]


def grade(im, black, white, ev):
    val = np.clip((im - black) / (white - black), 0, 1)
    hi = val.max(-1, keepdims=True)
    return val * (ev * 243 / (1 + (ev - 1) * hi)) + 2


def patch(root, name, x, y, hue=None):
    if hue is None:
        hue = y
    return rectify(root, name, x, base + hue, x * 0)


def grid(w, h):
    return np.meshgrid(np.linspace(0.0, 1.0, w), np.linspace(1.0, 0.0, h))


def lancets(root):
    u, v = grid(528, 3072)
    x, y = (u - 0.5) * 3.93, 22.54 * v
    # Small differences in foreshortening accumulate towards the top.
    # Register each saddle bar vertically, leaving the original scenes intact.
    levels = [
        0,
        1.217,
        2.44,
        3.662,
        4.885,
        6.11,
        7.346,
        10.218,
        11.442,
        12.659,
        13.88,
        15.101,
        16.323,
        17.544,
        18.768,
        20.016,
        22.54,
    ]
    yA = np.interp(
        y,
        levels,
        [
            0,
            1.205,
            2.425,
            3.657,
            4.877,
            6.101,
            7.373,
            10.13,
            11.352,
            12.563,
            13.76,
            14.94,
            16.133,
            17.294,
            18.395,
            19.568,
            21.925,
        ],
    )
    yB = np.interp(y, levels[:9], [0, 1.242, 2.463, 3.672, 4.893, 6.11, 7.34, 10.16, 11.38])
    yC = np.interp(y, levels[:4], [0, 1.212, 2.467, 3.629])
    # Resample at native camera width and retain the two possible exposure levels.
    im = grade(patch(root, "ca3", x, yA), 9, 255, 0.86)
    mid = grade(patch(root, "ca5", x, yB), 67, 250, 0.72)
    low = grade(patch(root, "ca4", x, yC), 6, 242, 1.13)
    im = blend(im, mid, np.clip((11.5 - y) / 0.29, 0, 1) * np.clip((y - 6.02) / 0.21, 0, 1))
    im = blend(im, low, np.clip((3.66 - y) / 0.092, 0, 1))
    return np.clip(im, 0, 255).astype("uint8")


def marble(root):
    # Five expanding sill courses. The steep lens cuts off the two bottom
    # corners. Reflect strips of adjacent stone over these narrow triangles.
    u, v = grid(880, 296)
    dims = survey["door"]
    x = (u - 0.5) * (3.93 * v + dims["sillWidth"] * (1 - v))
    h = base * v + dims["sillEdge"] * (1 - v)
    d = dims["sillDepth"] * (1 - v)
    raw = rectify(root, "ca3", x, h, d)
    # Recover the neutral value of the five cool-grey courses from 213.
    # The stained glass is several stops brighter than the stone and throws
    # a narrow yellow reflection at the eastern edge. Keep this reflection.
    lum = raw.mean(axis=2, keepdims=True)
    raw = np.clip((lum + 0.344 * (raw - lum)) * 6.87 + 71.0, 0, 245)

    for i, row in enumerate(raw):
        # Avoid projecting the camera's border and the mullion noses onto the sill.
        good = row.mean(-1) > 126
        t = np.where(good)[0]
        if len(t) < 10:
            continue
        left = t[0] + 6
        right = t[-1] - 6
        if right - left > 500:
            row[:left] = row[left : left * 2][::-1]
            row[right:] = row[2 * right - len(row) : right][::-1]
        if i < 7:
            row[:] = raw[8]
    # The timber is seen side-on in Chabe01. The exposed courses and patched
    # centre above the hood are retained. No visitors are in either crop.
    u, v = grid(728, 109)
    x = -2.566 + u * 5.81
    h = 3.603 + 0.786 * v
    d = x * 0 + dims["railDepth"]
    beam = rectify(root, "ch15", x, h, d)
    out = np.zeros((458, 928, 3), "uint8")
    regions = {}

    def place(key, im, X, Y):
        h, w = im.shape[:2]
        out[Y - 6 : Y + h + 6, X - 6 : X + w + 6] = cv.copyMakeBorder(
            np.clip(im, 0, 255).astype("uint8"), 6, 6, 6, 6, cv.BORDER_REPLICATE
        )
        regions[key] = [(X + 0.5) / 928, 1 - (Y + h - 0.5) / 458, (w - 1) / 928, (h - 1) / 458]

    place("sill", raw, 12, 12)
    place("joints", beam * 1.265, 12, 329)
    # One short, continuous section of an upright in the dark screen.
    u, v = grid(34, 99)
    x = -1.134 + u * 0.11
    place("post", rectify(root, "ch15", x, 2.067 + 0.481 * v, dims["railDepth"] + u * 0), 760, 332)
    return out, regions


def save(root, out):
    out.mkdir(parents=True, exist_ok=True)
    pane = lancets(root)
    # White reference for separately tinted translucent panes.
    # Entirely above the pointed intrados, outside the mapped glass.
    pane[:32, :32] = 255
    im, regions = marble(root)
    cv.imwrite(str(out / "catherine.webp"), pane, [cv.IMWRITE_WEBP_QUALITY, 85])
    cv.imwrite(str(out / "portal.webp"), im, [cv.IMWRITE_WEBP_QUALITY, 88])
    (out / "regions.json").write_text(json.dumps(regions, indent=2) + "\n")
    print(pane.shape, im.shape)


if __name__ == "__main__":
    save(*map(Path, sys.argv[1:]))
