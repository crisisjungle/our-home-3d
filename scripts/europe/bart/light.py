"""Exposure balancing and z-tested colour transfer. No image is reflected."""

import json

import cv2 as cv
import numpy as np
from camera import Camera, here, mask, read
from carve import at
from pix import raster, unit

weights = {44: 4.8, 32: 1.9, 34: 2.5, 30: 2.8, 37: 1.3, 36: 1.5, 18: 0.8, 33: 0.8, 46: 1.5, 40: 0.55}


def load(q):
    if q in {40, 46}:
        return Camera(q, json.loads((here / "back.json").read_text())[str(q)])
    return Camera(q)


def marble(im, m):
    h, w = im.shape[:2]
    im = im.astype("f")
    gray = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    # Correct the photographs for very different lamps and viewpoints.
    # Only a small part of low-frequency lighting survives in the map.
    a = m.astype("f") / 255
    S = 96

    def blur(x):
        y = cv.resize(x, (S, S), interpolation=cv.INTER_AREA)
        return cv.resize(cv.GaussianBlur(y, (15, 15), 3.9), (w, h), interpolation=cv.INTER_LINEAR)

    g = blur(gray * a) / np.maximum(blur(a), 0.001)
    med = max(50, np.median(gray[m > 70]))
    k = np.clip((g + 14) / (med + 14), 0.41, 1.6)
    Y = 183 * np.clip((gray + 11) / (g + 11), 0.085, 1.47) ** 0.73 * k**0.34
    chroma = np.clip((im + 16) / (gray[..., None] + 16), 0.55, 1.36) ** 0.23
    Y = Y + (Y - cv.GaussianBlur(Y, (5, 5), 0.84)) * 0.68
    return np.clip(Y[..., None] * chroma * [0.867, 0.986, 1.054], 0, 255).astype("uint8")


def field(base, cam, v, f):
    im = read(base, cam.q, 1512)
    if im.shape[:2] != (cam.h, cam.w):
        im = cv.resize(im, (cam.w, cam.h))
    m = mask(base, cam)
    im = marble(im, m)
    dist = cv.distanceTransform(m, cv.DIST_L2, 5)
    depth, _, _ = raster(np.column_stack(cam.project(v)), f, cam.w, cam.h)
    depth = np.minimum(depth, 1000.0)
    return im, dist, depth


def paint(cam, context, v, n):
    im, dist, depth = context
    x, y, z = cam.project(v)
    incidence = (unit(cam.eye - v) * n).sum(1)
    clearance = at(dist, x, y, 0)
    dis = at(depth, x - 0.5, y - 0.5, 0) - z
    ok = (
        (x >= 0)
        & (y >= 0)
        & (x < cam.w - 1)
        & (y < cam.h - 1)
        & (incidence > 0.04)
        & (dis > -0.019)
        & (clearance > 1.2)
    )
    idx = np.flatnonzero(ok)
    weights = np.maximum(0, np.minimum(1, (clearance[idx] - 1.2) / 9))
    weights *= np.clip(incidence[idx], 0, 1) ** 3.1
    weights *= np.clip((dis[idx] + 0.019) / 0.012, 0, 1)
    sample = im[np.rint(y[idx]).astype(int), np.rint(x[idx]).astype(int)]
    return idx, weights, sample


def colour(base, v, f, p, n):
    score = np.zeros(len(p), "f")
    numer = np.zeros((len(p), 3), "f")
    for q, boost in weights.items():
        cam = load(q)
        idx, c, m = paint(cam, field(base, cam, v, f), p, n)
        # A single physical face side takes precedence at the bridge of the
        # nose and around the eyes. Avoid averaging two misaligned face images.
        head = p[idx, 1] > 1.677
        if q == 44:
            c[head] *= 14
        elif q in (32, 33, 34):
            c[head] *= 0.77
        # Keep the inscription in one view across two shallow changes in its
        # plane. Height detail at the toes otherwise looks like letter strokes.
        text = (p[idx, 1] < 0.096) & (p[idx, 2] > 0.146)
        if q == 44:
            c[text] *= 44
        elif q in (32, 33):
            c[text] *= 0.23
        if q == 46:
            c[p[idx, 2] < -0.128] *= 2.1
        a = (c * boost) ** 2.1
        score[idx] += a
        numer[idx] += m * a[:, None]
    # A separate projection of the stone support is required where the
    # posterior photograph cuts off at knee height. In photo 40 this is
    # the narrow, gnarled vertical carving with two bridges to the calf.
    stem = (
        (p[:, 1] < 0.842)
        & (p[:, 1] > 0.082)
        & (p[:, 0] > -0.128)
        & (p[:, 0] < 0.055)
        & (p[:, 2] < -0.129)
    )
    if np.any(stem):
        x, y, z = p[stem].T
        curve = np.interp(
            y, [0.08, 0.21, 0.38, 0.46, 0.59, 0.7, 0.839], [108, 105, 110, 125, 123, 113, 102]
        )
        radius = np.interp(y, [0.08, 0.32, 0.56, 0.78, 0.839], [39, 36, 18, 16, 13])
        side = np.clip(0.66 * n[stem, 0] - 0.64 * n[stem, 2], -0.986, 0.986)
        u = 476 + (curve + side * radius) * 741 / 388
        v = 682 + np.interp(y, [0.08, 0.385, 0.699, 0.842], [335, 207, 122, 76]) * 741 / 388
        colour40 = read(base, 40)
        patch = colour40[np.rint(v).astype(int), np.rint(u).astype(int)].astype("f")
        grey = cv.cvtColor(patch.reshape(-1, 1, 3), cv.COLOR_BGR2GRAY).ravel()
        color = np.clip((61 + grey * 1.04)[:, None] * [0.85, 0.983, 1.058], 0, 224)
        numer[stem] = color
        score[stem] = 1
    return numer / np.maximum(1.0e-8, score[:, None]), score
