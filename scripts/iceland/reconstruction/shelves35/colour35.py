"""Fuse only the photographed face of the upper hummock.

A nadir pixel on a sloping bank has a very different footprint than
one from the path below it. Z-test the two CC0 obliques, additionally
restricting each to a small neighbourhood of triangulated turf. Keep
the nadir survey in the occluded wedge, under the lip and on the back.
"""

import subprocess

import cv2
import numpy as np
from depth import triangle_depth
from elbow_color import surface
from geometry34 import RIG, centre, image, radial, screen
from matches35 import W
from register35 import registered
from relief34 import triangles
from scipy.ndimage import gaussian_filter


def ease(a, b, x):
    u = np.clip((x - a) / (b - a), 0.0, 1.0)
    return u * u * (3.0 - 2.0 * u)


def paint(folder, grid, source, points):
    model = np.fromfile(folder / "ground.bin", "f").reshape(41, 101, 4)
    trianglesHere = [triangles(model[::-1, :, :3]), triangles(grid)]
    for name in ("rocks", "rim", "grass", "sheet1", "river1"):
        f = folder / (name + ".bin")
        if f.exists():
            trianglesHere.append(np.fromfile(f, "f").reshape(-1, 3, 4)[:, :, :3])
    h, w = source.shape[:2]
    G, n, _ = surface(grid, h, w)
    if np.median(n[:, :, 2]) < 0:
        n = -n
    cams = registered()
    weight = np.zeros((h, w), "f")
    total = np.zeros_like(G)
    for k in (83, 84):
        P = cams[k].copy()
        x = points[
            (points[:, 3] > 0.35) & ((points[:, 4] // 1000 == k) | (points[:, 4] % 1000 == k)), :3
        ]
        uv = screen(P, x)
        origin = np.floor(uv.min(0)) - 21.0
        width, height = np.ceil(uv.max(0) - origin + 22.0).astype("i")
        P[:2] -= P[2] * origin[:, None]
        P = P.astype("f")
        z = None
        for mesh in trianglesHere:
            z = triangle_depth(mesh, P, width, height, z)
        support = np.ones((height, width), "u1")
        u, v = np.int32(uv - origin).T
        support[v, u] = 0
        certainty = ease(16.5, 3.2, cv2.distanceTransform(support, cv2.DIST_L2, 5))
        q = G @ P[:, :3].T + P[:, 3]
        tex = q[:, :, :2] / q[:, :, 2:]
        depth = cv2.remap(z, tex - 0.5, None, cv2.INTER_NEAREST)
        trust = cv2.remap(certainty, tex - 0.5, None, cv2.INTER_LINEAR)
        ray = centre(P) - G
        side = np.sum(n * ray, axis=2) / np.maximum(0.001, np.linalg.norm(ray, axis=2))
        trust *= ease(0.095, 0.024, abs(depth - q[:, :, 2])) * ease(0.095, 0.64, side)
        ij = radial(k, RIG[k], tex + origin).astype("f") - 0.5
        rgb = cv2.remap(image(k), ij, None, cv2.INTER_LINEAR)[:, :, ::-1].astype("f")
        r, g, b = rgb.transpose(2, 0, 1)
        l = 0.27 * r + 0.63 * g + 0.1 * b
        trust *= ease(158.0, 118.0, b) * ease(9.0, 21.0, l) * ease(-4.0, 12.0, np.minimum(r, g) - b)
        trust *= 1.14 if k == 84 else 1.0
        stop = np.array([0.985, 1.034, 1.084] if k == 83 else [1.056, 1.025, 1.053])
        rgb = rgb * stop + np.array([6.0, 9.0, 7.0])
        total += rgb * trust[:, :, None]
        weight += trust
    w = ease(0.05, 0.41, weight)
    a = gaussian_filter(w, 0.91)
    film = total / np.maximum(0.0001, weight[:, :, None])
    film = gaussian_filter(film * w[:, :, None], (0.64, 0.64, 0)) / np.maximum(
        0.0001, gaussian_filter(w, 0.64)[:, :, None]
    )
    fine = film - gaussian_filter(film, (1.32, 1.32, 0))
    film += 0.42 * np.clip(fine, -36, 36)
    base = source[::-1, :, :3]
    blend = ease(0.14, 0.86, a) * 0.96
    merged = base + (film - base) * blend[:, :, None]
    quality = np.maximum(blend, source[::-1, :, 5])
    print("obliques", int((blend > 0.55).sum()), int((weight > 1.14).sum()), "of", w.size)
    tex = np.uint8(np.clip(np.rint(np.dstack([merged[:, :, ::-1], quality * 255.0])[::-1]), 0, 255))
    cv2.imwrite(str(W / "terrace35.png"), tex)
    subprocess.run(
        [
            "cwebp",
            "-quiet",
            "-sharp_yuv",
            "-q",
            "95",
            "-alpha_q",
            "94",
            "-m",
            "6",
            str(W / "terrace35.png"),
            "-o",
            str(W / "terrace35.webp"),
        ],
        check=True,
    )
    return merged, blend
