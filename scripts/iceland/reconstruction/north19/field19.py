"""Project aerial film, boat cameras and low-frequency satellite colour to tangent charts."""

import json
import os
from pathlib import Path

import cv2
import numpy as np
import rasterio as rio
from depth import centre, depth, frontal
from geo import ROOT
from geo import Ground as BaseGround


class Ground(BaseGround):
    """Start from the measured western apron even with these two patches installed."""

    def details(self, records=None):
        if records is None:
            layers = json.loads((ROOT / "web/iceland/detail.json").read_bytes())
            records = [
                p
                for p in layers
                if p["kind"] not in {"northern-shingle", "northern-cape", "south-shoulder"}
            ]
        super().details(records)


K = Path(os.environ["K"])
A = Path(os.environ["A"])
CACHE = Path(os.environ["N19_CACHE"])
I = Path(os.environ["I"])
D = ROOT / "scripts/iceland/reconstruction"
HERE = Path(__file__).resolve().parent
cv2.setNumThreads(3)
p = 0.675
W, E, N, S = -616.8, 671.1, 2942.4, 1646.4
pitch = p
beta = 0.62


def step(a, b, u):
    t = np.clip((u - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2 * t)


def sample(im, x, y, method=cv2.INTER_LINEAR):
    return cv2.remap(im, np.float32(x), np.float32(y), method)


def blur(a, s):
    ratio = max(1, int(s / 3.5))
    if ratio == 1:
        return cv2.GaussianBlur(a, (0, 0), s)
    sub = cv2.resize(a, None, fx=1 / ratio, fy=1 / ratio, interpolation=cv2.INTER_AREA)
    return cv2.resize(
        cv2.GaussianBlur(sub, (0, 0), s / ratio),
        a.shape[1::-1],
        interpolation=cv2.INTER_LINEAR,
    )


def data(Q, k):
    if k in (78, 93, 94):
        P = np.array(json.loads((HERE / "native.json").read_bytes())[str(k)])
        f = K / f"refs/native/{k}.jpg"
    elif k in (3638, 3639, 5631):
        rec = next(
            d
            for d in json.loads((D / "northern-cameras.json").read_bytes())
            if d["plate"] == k
        )
        P = np.array(rec["M"])
        f = K / "refs/air10" / rec["full_local"]
    else:
        rec = json.loads((D / "north17/cameras.json").read_bytes())[str(k)]
        if "crop_projection" in rec:
            f = A / f"film/{k}-chip.tif"
            P = np.array(rec["crop_projection"])
        else:
            f = K / f"refs/field13/originals/{k}.tif"
            P = np.array(rec["native_projection"])
    im = cv2.imread(str(f), cv2.IMREAD_COLOR if k < 100 else cv2.IMREAD_GRAYSCALE)
    if im is None:
        raise FileNotFoundError(f)
    V = Q[::4, ::4] @ P[:, :3].T + P[:, 3]
    uv = V[:, :, :2] / V[:, :, 2:]
    left, top = np.maximum(0, np.min(uv, axis=(0, 1)).astype(int) - 60)
    right, bottom = np.minimum(
        im.shape[1::-1], np.max(uv, axis=(0, 1)).astype(int) + 60
    )
    P[:2] -= np.array([left, top])[:, None] * P[2]
    return P, im[top:bottom, left:right].copy()


def native(g):
    # Fixed N-beta*H increases toward the sea on the north-facing ramp.
    e = W + np.arange(0, round((E - W) / p), dtype="f") * p + 0.5 * p
    v = N - np.arange(0, round((N - S) / p), dtype="f") * p - 0.5 * p
    xyz = np.zeros([len(v), len(e), 3], "f")
    for i in range(0, len(e), 96):
        # Preserve the diagonal knots of the nested height grids.
        q = e[i : i + 96]
        n = np.arange(1460.0, 2954.0, 0.5, dtype="f")
        T = np.empty([len(q), len(n) * 2], "f")
        T[:, ::2] = n
        T[:, 1::2] = n + np.mod(q[:, None], 0.5)
        h = g.height(q[:, None], T)
        for r, k in enumerate(q):
            U = np.maximum.accumulate(T[r] - beta * h[r])
            y = np.interp(v, U, T[r])
            xyz[:, i + r, 0] = k
            xyz[:, i + r, 1] = y
            xyz[:, i + r, 2] = g.height(k, y)
    return xyz


def start():
    g = Ground(True)
    if Path("tidepatch.json").exists():
        g.details([json.loads(Path("tidepatch.json").read_bytes())])
    if Path("capepatch.json").exists():
        g.details([json.loads(Path("capepatch.json").read_bytes())])
    Q = native(g)
    G = g.points(-900, 981, 1300, 2961, 0.5)[::-1].copy().astype("f")
    n = frontal(G)
    normal = sample(n, (Q[:, :, 0] - G[0, 0, 0]) * 2, (G[0, 0, 1] - Q[:, :, 1]) * 2)
    normal /= np.maximum(0.001, np.linalg.norm(normal, axis=2, keepdims=True))
    return G, Q, normal


def observe(k, G, Q, normal):
    P, image = data(Q, k)
    h, w = image.shape[:2]
    z = depth(G, P, w, h)
    M = P.astype("f")
    C = centre(M)
    out = np.zeros((*Q.shape[:2], 5 if image.ndim == 3 else 3), dtype="f")
    for j in range(0, len(Q), 144):
        t = slice(j, j + 144)
        X = Q[t]
        eye = C - X
        facing = (normal[t] * eye).sum(2) / np.linalg.norm(eye, axis=2)
        pix = X @ M[:, :3].T + M[:, 3]
        u, v, d = pix.transpose(2, 0, 1)
        u = u / d - 0.5
        v = v / d - 0.5
        dz = np.abs(sample(z, u, v, cv2.INTER_NEAREST) - d)
        view = (
            step(0.026, 0.45, facing)
            * step(4.0, 1.05, dz)
            * step(1.85, 0.33, dz * np.maximum(0.12, facing))
        )
        edge = np.minimum(np.minimum(u, w - u), np.minimum(v, h - v))
        view *= step(3.0, 18.0, edge)
        q = sample(image, u, v, cv2.INTER_CUBIC)
        if image.ndim == 2:
            out[t, :, 0] = q
        else:
            out[t, :, :3] = q[:, :, ::-1]
        out[t, :, -2] = view
        out[t, :, -1] = facing
    return out


def ortho(Q, sid):
    path = (
        I
        / "ortho"
        / ("19910722_ground_2m.tif" if sid == "1991" else "20230711_visual.tif")
    )
    with rio.open(path) as f:
        x = (Q[:, :, 0] - f.bounds.left) / f.res[0] - 0.5
        y = (f.bounds.top - Q[:, :, 1]) / f.res[1] - 0.5
        if sid == "1991":
            return sample(f.read(1), x, y).astype("f")
        return sample(f.read([1, 2, 3]).transpose(1, 2, 0), x, y).astype("f")


def out(im, name, w=699):
    a = np.uint8(np.clip(im + 0.5, 0, 255))
    a = cv2.resize(
        a, (w, round(a.shape[0] * w / a.shape[1])), interpolation=cv2.INTER_AREA
    )
    cv2.imwrite(name + ".png", a[:, :, ::-1] if a.ndim > 2 else a)
