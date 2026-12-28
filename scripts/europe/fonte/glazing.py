"""Assemble the two independently registered lights.

Upper V38 uses the 2015 open-licence photograph. V39 and the unobserved
lower area of V38 use measured outlines and a limited palette of colours.
"""

import argparse
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image

from abraham import drawing
from readings import (
    AT,
    CHIPS,
    NX,
    NY,
    camera,
    coordinates,
    openings,
    original,
    rays,
)
from transoms import ASSETS, HERE, PLANE, SILLS, project

SCALE = 4
DARK = np.uint8([17, 16, 19])


def study(n):
    data = json.loads((HERE / "observations.json").read_text())[str(n)]
    panel = np.full((NY * SCALE, NX * SCALE, 3), DARK, np.uint8)
    factor = SCALE / AT
    for i, *polys in data:
        col = CHIPS[i].astype(int).tolist()
        pts = [np.round(np.array(p).reshape(-1, 2) * factor + factor * 0.5).astype(np.int32) for p in polys]
        cv.fillPoly(panel, pts, col, lineType=cv.LINE_AA)
    if n == 38:
        # Right-hand light, second from the bottom. The drawn pane is kept
        # inside the bar edges and never repeated in the adjoining openings.
        x, y = 126 * SCALE, 862 * SCALE
        panel[y : y + 78 * SCALE, x : x + 40 * SCALE] = cv.resize(
            drawing(), (40 * SCALE, 78 * SCALE), interpolation=cv.INTER_AREA
        )
    # A fading bevel inside the recorded boundaries. No invented cuts or
    # unrelated generic repeating motifs are added to the glass.
    mask = (panel.max(axis=2) > 42).astype(np.uint8)
    distance = cv.distanceTransform(mask, cv.DIST_L2, 5)
    top = np.clip(1 - distance / 12, 0, 1)
    _, dy = np.gradient(distance)
    light = 1.015 - 0.225 * top + 0.165 * dy * top
    return np.clip(light[:, :, None] * panel, 0, 255).astype(np.uint8)


def actual(panel, photo):
    limit = 546
    scale = SCALE
    raw = rays(photo, 38, scale, limit).astype(np.float32)
    X, Y = coordinates(scale, limit)
    edge = 68.5 + (Y - 155) * 0.006
    upper = (Y < 543) & (X > -edge)
    upper &= openings(38, X, Y)
    # The centre finial rises part-way into the light above it. Exclude
    # the finial from both the colour and the later photographic projection.
    central = (np.abs(X) < 20) & (Y > 460)
    upper &= ~(central & ((abs(X) < 8) | (Y > 481 + (abs(X) - 7) * 0.8)))
    upper &= ~((X < -35) & (Y > 532) & (abs(X + 58) < 8))
    # The right-hand image boundary and the westernmost uncaptured strip
    # of the left light remain in the colour study.
    upper &= ~((X > 36) & (Y > 535 - 0.58 * (X - 38)))
    use = upper & (raw.max(axis=2) > 2)
    # Retain dark leads and hue. Limit blown-out whites in the original.
    bright = raw.max(axis=2)
    field = np.clip(1 + 0.26 * (1 - bright / 198), 0.87, 1.19)
    entry = panel[: scale * limit]
    mix = np.clip((X + edge) / 2, 0, 1)
    alpha = (mix * use)[:, :, None]
    entry[:] = np.clip((1 - alpha) * entry + alpha * raw * field[:, :, None], 0, 255).astype(np.uint8)
    print("2015 visible area", int(use.sum()), "drawing samples")
    return panel


def compare(photo=None, folder=None):
    # Change only the lens projection and field of view, leaving the same
    # camera centre. The original full frame also contains a wide ceiling view.
    w, h = 754, 1272
    y = 17.14
    cam = camera(38)[2:]
    x, _, _ = SILLS[38]
    p = np.array([0, y, 0])
    v = p - cam[:3]
    f = np.linalg.norm(v) * h / 5.65
    angle = np.rad2deg(np.arctan2(0.5 * h, f)) * 2
    eye = (cam[:3] + [x, 0, PLANE]).round(7).tolist()
    pose = [eye, [x, y, PLANE], round(float(angle), 7)]
    if photo is None:
        return pose, [w, h]
    u = v / np.linalg.norm(v)
    r = np.cross(u, [0, 1, 0])
    r /= np.linalg.norm(r)
    a = np.cross(r, u)
    xx, yy = np.meshgrid((np.arange(w) + 0.5 - w * 0.5) / f, (0.5 * h - np.arange(h) - 0.5) / f)
    pts = cam[:3] + u + r * xx[:, :, None] + a * yy[:, :, None]
    m = project(pts.reshape(-1, 3), cam).reshape(h, w, 2)
    assert np.all(m >= 0) and np.all(m < np.array(photo.shape[1::-1]) - 1)
    frame = cv.remap(photo, m.astype(np.float32), None, cv.INTER_LANCZOS4)
    Image.fromarray(frame).save(folder / "fonteLight.jpg", quality=96, subsampling=0)
    print("lens", eye, angle, [w, h])
    return pose, [w, h]


def build(folder):
    source = original(folder, "ln32.jpg")
    for n in (38, 39):
        panel = study(n)
        if n == 38:
            actual(panel, source)
            compare(source, folder)
        # The complete V38 and V39 textures have separate files and credits.
        rgb = cv.resize(panel, (NX * 3, NY * 3), interpolation=cv.INTER_AREA)
        dest = ASSETS / ("assemblage.webp" if n == 38 else "carpi-fields.webp")
        Image.fromarray(rgb).save(dest, quality=94, method=6)
        print(n, dest.name, dest.stat().st_size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    build(parser.parse_args().cache)
