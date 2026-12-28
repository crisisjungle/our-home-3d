"""Project the jamb meshes onto each reference. All distances in metres."""

import cv2 as cv
import numpy as np
from scipy.ndimage import map_coordinates, uniform_filter

from carve import height, make
from common import CHECK, SILL, absolute, camera, capture, plate, save


def surface(s, j):
    from model import normals

    m, v, w, t = make(s, j)
    n = normals(v, t)
    occ = np.zeros(len(v))
    for rad, weight in [(3, 0.36), (8, 0.35), (18, 0.29)]:
        r = round(rad / m.step)
        A = uniform_filter((m.F < 0).astype("f"), 2 * r + 1, mode="constant", cval=0)
        q = (100 * v + 0.22 * rad * n - [x[0] for x in m.X]) / m.step
        occ += weight * map_coordinates(A, q.T, order=1)
    np.savez(CHECK / f"study{s}_{j}.npz", w=w, t=t, v=v, occ=occ.astype("f"))
    return {
        "ledge_y": round(SILL + height[s][j], 4),
        "head_y": round(float(w[:, 1].max() + SILL), 4),
        "width": round(float(np.ptp(v[:, 0])), 4),
        "depth": round(float(np.ptp(v[:, 2])), 4),
        "triangles": len(t),
        "centre": absolute(np.mean(w, 0)).round(4).tolist(),
    }


def zbuffer(j, w, t, long=1140):
    p = camera(j)
    uv = capture(p, w)
    origin = np.floor(uv.min(axis=0)) - 5
    maxs = np.ceil(uv.max(axis=0)) + 5
    size = maxs - origin
    scale = long / np.max(size)
    pixel = np.round((uv - origin) * scale).astype("i")
    dist = np.linalg.norm(p[:3] - w, axis=1)
    z = dist[t].mean(1).tolist()
    depth = np.full(np.ceil(size[::-1] * scale).astype("i"), 1e4, "f")
    c = pixel[t]
    order = np.argsort(z)[::-1]
    for n in order:
        cv.fillConvexPoly(depth, c[n], z[n])
    return depth, origin, scale, pixel, order


def monitor(j, w, t, h=302):
    from model import normals

    src = plate(j)
    p = camera(j)
    depth, l, r, pix, order = zbuffer(j, w, t, h)
    coords = (np.moveaxis(np.indices(depth.shape), 0, -1)[..., ::-1] + 0.5) / r + l
    img = cv.remap(src, coords.astype("f"), None, cv.INTER_CUBIC)
    key = np.uint8((depth < 9999) * 255)
    grey = cv.cvtColor(img, cv.COLOR_BGR2GRAY)
    a = np.percentile(grey[key > 0], [8, 96])
    gain = min(12.0, 223 / max(a[1], 9.0))
    viewed = np.uint8(np.clip(255 * (img.astype("f") * gain / 255.0) ** 0.79, 0, 255))
    mixed = viewed.copy()
    mask = cv.morphologyEx(key, cv.MORPH_GRADIENT, np.ones((2, 2), "u1"))
    mixed[mask > 0] = [100, 239, 32]
    n = normals(w, t)
    v = p[:3] - w
    v = v / np.linalg.norm(v, axis=1)[:, None]
    lum = np.sqrt(
        np.clip(0.42 + 0.43 * n @ np.asarray([-0.66, 0.51, 0.52]) + 0.14 * np.sum(v * n, axis=1), 0.042, 1)
    )
    shade = np.uint8(255 * lum[t].mean(1)).tolist()
    rep = np.zeros_like(key)
    for i in order:
        cv.fillConvexPoly(rep, pix[t[i]], shade[i])
    return np.concatenate([viewed, mixed, cv.cvtColor(rep, cv.COLOR_GRAY2BGR)], axis=1)[:h]


def review(s, j):
    a = np.load(CHECK / f"study{s}_{j}.npz")
    views = ([64, 39] if j == 0 else [64, 40]) if s < 0 else ([39, 64] if j == 0 else [39, 40])
    imgs = [monitor(i, a["w"], a["t"]) for i in views]
    shape = np.hstack(imgs)
    assert cv.imwrite(str(CHECK / f"review{s}_{j}.jpg"), shape, [1, 97])


def survey():
    catalog = {}
    for s in (-1, 1):
        catalog[s] = []
        for j in range(4):
            catalog[s].append(surface(s, j))
            print(s, j, catalog[s][-1], flush=True)
            review(s, j)
    save("sections", catalog)


if __name__ == "__main__":
    survey()
