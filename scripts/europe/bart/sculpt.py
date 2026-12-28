"""Recover the main marble volume. The inscription is registered separately from the stand."""

import sys
from pathlib import Path

import numpy as np
from camera import Camera, xyz
from carve import at, carve, lattice
from depth import support
from scipy.ndimage import gaussian_filter, label
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from supports import book, cores, envelope, folds

# Pixel allowances are in the common 240 x 400 drafting frame.
views = {
    32: 1,
    44: 1.9,
    30: 1.65,
    34: 1.9,
    37: 1.3,
    18: 1.65,
    36: 2.65,
    12: 1.7,
    41: 1.4,
    33: 1.6,
    19: 1.8,
}


def facial_depth(x, y):
    p = xyz[(xyz[:, 1] > 1.674) & (xyz[:, 2] > -0.008)]
    valid = (y > 1.684) & (y < 1.945) & (np.abs(x) < 0.141)
    z = np.zeros_like(x) + 0.5
    dist, id = cKDTree(p[:, :2]).query(np.column_stack((x[valid], y[valid])), k=9)
    w = np.exp(-0.5 * (dist / 0.011) ** 2)
    zz = (w * p[id, 2]).sum(1) / np.maximum(1.0e-9, w.sum(1))
    zz += 0.001 + dist[:, 0] * 0.21 + np.maximum(0, dist[:, 0] - 0.012) * 1.6
    z[valid] = zz
    return z


def merge(a, b, blend):
    return np.maximum(a, b) + (0.25 / blend) * np.maximum(0, blend - np.abs(a - b)) ** 2


def cut(a, b, blend):
    return -merge(-a, -b, blend)


def engraved(x, y, z):
    # The inscribed slab is not a cylinder. In projection under the right
    # foot the front line turns twice before the projecting left toes.
    xx = np.array(
        [
            -0.363,
            -0.32,
            -0.279,
            -0.231,
            -0.177,
            -0.068,
            -0.025,
            0.046,
            0.113,
            0.18,
            0.224,
            0.266,
            0.286,
            0.309,
        ]
    )
    zz = np.array(
        [0.012, 0.146, 0.197, 0.209, 0.219, 0.224, 0.229, 0.269, 0.294, 0.287, 0.267, 0.217, 0.147, 0.037]
    )
    edge = np.interp(x, xx, zz).astype("f")
    back = (1 - np.sqrt(((x + 0.026) / 0.338) ** 2 + ((z - 0.042) / 0.303) ** 2)) * 0.29
    face = np.minimum(np.minimum(edge - z, x + 0.35), 0.306 - x)
    footprint = np.where(z < 0.087, back, np.minimum(face, back + 0.012))
    return cut(footprint, np.minimum(y, 0.093 - y), 0.005)


def undercut(x, y, z):
    # Structural support visible from the east and back. The branch between
    # the calves is a bridge, not a third leg and not a black flat mask.
    X = -0.031 - 0.01 * np.sin(10 * y)
    Z = -0.217 + 0.024 * y
    dx = x - X
    dz = z - Z
    r = 0.057 + 0.003 * np.cos(3.6 * np.arctan2(dz, dx) + 13 * y) + 0.013 * np.clip((0.43 - y) * 3, 0, 1)
    stem = np.minimum(r - np.sqrt(dx * dx + dz * dz), np.minimum(y - 0.056, 0.912 - y))
    link = np.minimum(
        0.029 - np.sqrt((x + 0.066) ** 2 + (y - 0.402) ** 2), np.minimum(z + 0.231, -0.068 - z)
    )
    upper = np.minimum(
        0.034 - np.sqrt((x + 0.073) ** 2 + (y - 0.756) ** 2), np.minimum(z + 0.23, -0.079 - z)
    )
    return merge(merge(stem, link, 0.016), upper, 0.021)


def fit(base, pitch):
    origin, field = lattice(pitch)
    carve(base, origin, field, pitch, views)
    gate = {q: Camera(q) for q in [32, 44, 34, 37, 30, 18, 19, 41, 36]}
    dep = {q: support(cam) for q, cam in gate.items()}
    for i in range(0, field.shape[0], 16):
        vol = field[i : i + 16]
        idx = np.argwhere(vol > -0.024)
        if not len(idx):
            continue
        p = idx.astype("f") * pitch + origin
        p[:, 0] += i * pitch
        x, y, z = p.T
        sel = tuple(idx.T)
        h = vol[sel]
        e = merge(envelope(x, y, z), folds(x, y, z), 0.026)
        h = cut(merge(h, cores(x, y, z), 0.016), e, 0.023)
        # Tendons and the shoulders cast shadows in different directions. Take
        # a trimmed lower envelope rather than accepting isolated deep outliers.
        dis = []
        for q, cam in gate.items():
            u, v, d = cam.project(p)
            dis.append(d - at(dep[q], u * 0.25, v * 0.25, 0))
        dd = np.partition(np.stack(dis), 2, axis=0)
        trim = (dd[1] * 0.8 + dd[2] * 0.2) + 0.0015
        fade = np.maximum.reduce([np.zeros_like(y), y - 1.58, 0.777 - y])
        h = cut(h, trim + fade * 1.15, 0.012)
        h = cut(h, facial_depth(x, y) - z, 0.006)
        # The outer planes meet at the back of the skull, shoulders and fold.
        # Replace only unsupported back extrema. They remain estimates.
        back = -0.26 + 0.095 * np.clip((y - 1.47) * 4, 0, 1) + 0.056 * np.clip((y - 1.67) * 8, 0, 1)
        back -= 0.105 * np.exp(-(((x - 0.211) / 0.09) ** 2) - ((y - 1.181) / 0.178) ** 2)
        h = cut(h, z - back, 0.024)
        vol[sel] = h
        xx, yy, zz = np.ogrid[i : i + len(vol), 0 : vol.shape[1], 0 : vol.shape[2]]
        X = xx.astype("f") * pitch + origin[0]
        Y = yy.astype("f") * pitch + origin[1]
        Z = zz.astype("f") * pitch + origin[2]
        # Retain the triangulated book and correct the low light on the
        # support, where several cuts stop at the foot rather than the rock.
        vol[:] = merge(vol, book(X, Y, Z), 0.007)
        vol[:] = merge(vol, undercut(X, Y, Z), 0.011)
        vol[:] = merge(vol, engraved(X, Y, Z), 0.005)
    lab, count = label(field > 0)
    area = np.bincount(lab.ravel())
    area[0] = 0
    main = np.argmax(area)
    field[(lab > 0) & (lab != main)] = -pitch
    # Recalculate the distance band before smoothing. Do not smooth the
    # stone lettering or the edges of the book into the adjoining foot.
    scalar = gaussian_filter(np.clip(field, -pitch * 2, pitch * 2), 0.8)
    spread = gaussian_filter(np.clip(field, -pitch * 4, pitch * 4), max(0.84, 0.012 / pitch))
    y = np.arange(field.shape[1], dtype="f") * pitch + origin[1]
    w = np.minimum(np.clip((y - 0.143) / 0.075, 0, 1), np.clip((1.759 - y) / 0.09, 0, 1))
    u = np.arange(field.shape[0], dtype="f") * pitch + origin[0]
    w = w[None, :, None] * (
        1
        - np.clip((u[:, None, None] - 0.103) / 0.13, 0, 1)
        * np.clip((1.18 - y[None, :, None]) * 10, 0, 1)
        * 0.84
    )
    value = scalar * (1 - w) + spread * w
    value[[0, -1], :, :] = -pitch
    value[:, [0, -1], :] = -pitch
    value[:, :, [0, -1]] = -pitch
    V, F, _, _ = marching_cubes(value, 0, gradient_direction="ascent", allow_degenerate=False)
    return V * pitch + origin, F


if __name__ == "__main__":
    base = Path(sys.argv[1])
    pitch = float(sys.argv[2]) if len(sys.argv) > 2 else 0.005
    V, F = fit(base, pitch)
    np.savez_compressed(base / "sculpt.npz", v=V, f=F)
    print("Carved", len(V), len(F))
