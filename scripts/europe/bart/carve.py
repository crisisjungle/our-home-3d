"""Intersect calibrated silhouettes and constrain the measured surfaces."""

import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from camera import Camera, mask, xyz
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes


def at(im, x, y, empty):
    shape = (int(np.ceil(len(x) / 1024)), 1024)
    n = shape[0] * shape[1] - len(x)
    return cv.remap(
        im,
        np.pad(x, (0, n)).reshape(shape).astype("f"),
        np.pad(y, (0, n)).reshape(shape).astype("f"),
        interpolation=cv.INTER_LINEAR,
        borderValue=empty,
    ).reshape(-1)[: len(x)]


def signed(m):
    return cv.distanceTransform(m, cv.DIST_L2, 5) - cv.distanceTransform(255 - m, cv.DIST_L2, 5)


def lattice(pitch):
    lo = np.array([-0.455, -0.032, -0.43], dtype="f")
    hi = np.array([0.485, 1.994, 0.485], dtype="f")
    shape = np.ceil((hi - lo) / pitch).astype(int)
    field = np.zeros(shape, dtype="f") + 0.2
    return lo, field


def carve(base, origin, field, pitch, cameras, rad=0):
    for q, width in cameras.items():
        cam = Camera(q)
        dst = signed(mask(base, cam))
        rough = signed(cam.raw_mask())

        def dist(p):
            u, v, z = cam.project(p)
            # Exposure in some archive photographs clips tiny protrusions. Permit
            # a narrow uncertainty zone only where segmentation differs from trace.
            d = at(dst, u, v, 500)
            e = at(rough, u, v, 500)
            d = np.maximum(d, np.minimum(e - 3 * cam.scale, d + 1.35 * cam.scale))
            return (d + width * cam.scale) * (z / cam.focal)

        for u in range(0, len(field), 28):
            chunk = field[u : u + 28]
            idx = np.argwhere(chunk > -pitch * 2)
            if not len(idx):
                continue
            pts = idx.astype("f") * pitch + origin
            pts[:, 0] += u * pitch
            flat = tuple(idx.T)
            chunk[flat] = np.minimum(chunk[flat], dist(pts))
        if rad:
            d = dist(xyz)
            print(
                q,
                np.round(np.percentile(d, [0.25, 1, 50]) * 1000, 1),
                "negative",
                int((d < -0.005).sum()),
                flush=True,
            )
    return field


def march(origin, field, pitch):
    scalar = gaussian_filter(np.clip(field, -pitch * 2, pitch * 2), 0.79)
    scalar[[0, -1], :, :] = -pitch
    scalar[:, [0, -1], :] = -pitch
    scalar[:, :, [0, -1]] = -pitch
    V, F, _, _ = marching_cubes(scalar, 0, gradient_direction="ascent", allow_degenerate=False)
    return V * pitch + origin, F


def save(base, V, F, tag="raw"):
    np.savez_compressed(base / (tag + ".npz"), v=V, f=F)
    print(tag, len(V), len(F))


if __name__ == "__main__":
    base = Path(sys.argv[1])
    pitch = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0075
    views = {
        32: 1,
        44: 1.2,
        30: 1.4,
        34: 1.4,
        37: 1.4,
        18: 2.25,
        36: 2.6,
        12: 1.55,
        41: 1.6,
        33: 1.4,
        19: 1.35,
    }
    origin, field = lattice(pitch)
    carve(base, origin, field, pitch, views, True)
    np.savez_compressed(
        base / "vol.npz", field=np.clip(field, -0.03, 0.30).astype("f2"), origin=origin, pitch=pitch
    )
    V, F = march(origin, field, pitch)
    save(base, V, F)
