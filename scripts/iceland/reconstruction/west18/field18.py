"""Metric camera-space samples on Kirkjufell's western slope. No camera in the player."""

from __future__ import annotations

import json
import os
from pathlib import Path

import cv2
import numpy as np
import rasterio as rio
from depth import centre, depth, frontal
from geo import ROOT
from geo import Ground as BaseGround

A = Path(os.environ["W18_SURVEY"])
CACHE = Path(os.environ["W18_CACHE"])


def original_layers():
    layers = json.loads((ROOT / "web/iceland/detail.json").read_text())
    if sum(p["kind"] == "western-gullies" for p in layers) != 1:
        raise ValueError("Expected one western-gullies patch from north17.")
    return [
        p for p in layers if p["kind"] not in {"western-runout", "northern-shingle", "northern-cape", "south-shoulder"}
    ]


class Ground(BaseGround):
    """Read the measured pre-runout surface even after the new patch has landed."""

    def details(self, records=None):
        super().details(original_layers() if records is None else records)


D = ROOT / "scripts/iceland/reconstruction"
proj = json.loads((D / "north17/cameras.json").read_text())
west = json.loads((D / "north17/sources.json").read_text())["ground_photo"]
cv2.setNumThreads(3)
U0, U1, N0, N1 = -105, 487, 1120, 2048
LAM = 0.72
GAM = 0.70
WEST = -200.0
EAST = 231.0


def step(a, b, u):
    t = np.clip((u - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2 * t)


def sample(a, x, y, it=cv2.INTER_LINEAR):
    return cv2.remap(a, x.astype("f", copy=False), y.astype("f", copy=False), it)


def blur(a, s):
    ratio = max(1, int(s / 3.5))
    if ratio <= 1:
        return cv2.GaussianBlur(a, (0, 0), s)
    d = cv2.resize(a, None, fx=1 / ratio, fy=1 / ratio, interpolation=cv2.INTER_AREA)
    return cv2.resize(
        cv2.GaussianBlur(d, (0, 0), s / ratio),
        a.shape[1::-1],
        interpolation=cv2.INTER_LINEAR,
    )


def mesh(g, pitch=0.25):
    u = np.arange(U0, U1, pitch, dtype="f") + 0.5 * pitch
    n = N1 - 0.5 * pitch - np.arange(0, N1 - N0, pitch, dtype="f")
    e = np.arange(WEST, EAST + 0.49, 0.5, dtype="f")
    # Intersect the original triangles, including the diagonal breakpoint.
    # At fixed N, E at the diagonal is E_left + (N - N_bottom).
    xyz = np.zeros((len(n), len(u), 3), "f")
    knot = np.empty((len(n), 2 * len(e)), "f")
    knot[:, 0::2] = e
    knot[:, 1::2] = e + np.mod(n[:, None], 0.5)
    for lo in range(0, len(n), 192):
        s = slice(lo, lo + 192)
        H = g.height(knot[s], n[s, None])
        for row, X in enumerate(knot[s]):
            a = lo + row
            z = np.maximum.accumulate(GAM * X + LAM * H[row])
            E = np.interp(u, z, X)
            xyz[a, :, 0] = E
            xyz[a, :, 1] = n[a]
            xyz[a, :, 2] = g.height(E, n[a])
    return xyz


def source(k, grid):
    if k == 65:
        P = np.array(west["P"])
        img = cv2.imread(str(CACHE / "west/65.jpg"), cv2.IMREAD_COLOR)
    else:
        P = np.array(proj[str(k)]["crop_projection"])
        img = cv2.imread(str(A / f"film/{k}-chip.tif"), cv2.IMREAD_GRAYSCALE)
    assert img is not None
    q = grid[::6, ::6] @ P[:, :3].T + P[:, 3]
    u, v = (q[:, :, :2] / q[:, :, 2:]).transpose(2, 0, 1)
    l, t = max(0, int(u.min()) - 100), max(0, int(v.min()) - 100)
    r, b = min(img.shape[1], int(u.max()) + 100), min(img.shape[0], int(v.max()) + 100)
    P[:2] -= np.array([l, t])[:, None] * P[2]
    return P, img[t:b, l:r].copy()


def observe(P, im, G, Q, normal):
    h, w = im.shape[:2]
    z = depth(G, P, w, h)
    M = P.astype("f")
    C = centre(M)
    out = np.zeros((*Q.shape[:2], 5 if im.ndim == 3 else 3), dtype="f")
    for j in range(0, len(Q), 160):
        I = slice(j, j + 160)
        X = Q[I]
        eye = C - X
        cos = np.sum(normal[I] * eye, axis=2) / np.linalg.norm(eye, axis=2)
        pix = X @ M[:, :3].T + M[:, 3]
        u, v, d = pix.transpose(2, 0, 1)
        u = u / d - 0.5
        v = v / d - 0.5
        dz = np.abs(sample(z, u, v, cv2.INTER_NEAREST) - d)
        view = (
            step(0.026, 0.45, cos)
            * step(4.0, 1.05, dz)
            * step(1.85, 0.33, dz * np.maximum(0.12, cos))
        )
        edge = np.minimum(np.minimum(u, w - u), np.minimum(v, h - v))
        view *= step(3.0, 18.0, edge)
        q = sample(im, u, v, cv2.INTER_CUBIC)
        if im.ndim == 2:
            out[I, :, 0] = q
        else:
            out[I, :, :3] = q[:, :, ::-1]
        out[I, :, -2] = view
        out[I, :, -1] = cos
    return out


def pgc(Q):
    with rio.open(A / "pgc/consensus.tif") as f:
        survey = f.read()
    x, y, h = Q.transpose(2, 0, 1)
    i = (x + 1040.0) * 0.5
    j = (2290.0 - y) * 0.5
    good = survey[1] >= 3
    confidence = (
        good.astype("f") * step(0.86, 0.31, survey[2]) * step(2.3, 5.4, survey[1])
    )
    median = np.where(good, survey[0] - survey[4], 0.0)
    support = sample(confidence, i, j)
    scale = sample(good.astype("f"), i, j)
    observed = sample(median, i, j) / np.maximum(0.01, scale)
    dz = np.where(scale > 0.95, observed - h, 0.0)
    return np.dstack((step(4.0, 1.0, abs(dz)) * support, dz)).astype("f")


def start(scale=0.5):
    g = Ground(True)
    if Path("runout.json").exists():
        g.details([json.loads(Path("runout.json").read_bytes())])
    G = g.points(-380, 705, 845, 2310, 0.5)[::-1].copy().astype("f")
    Q = mesh(g, scale)
    n = frontal(G)
    norms = sample(n, (Q[..., 0] - G[0, 0, 0]) * 2, (G[0, 0, 1] - Q[..., 1]) * 2)
    norms /= np.maximum(0.001, np.linalg.norm(norms, axis=2, keepdims=True))
    return G, Q, norms
