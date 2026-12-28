"""Unwrap the enclosed stones, including returns and side faces."""

import cv2
import numpy as np
from depth import triangle_depth, visibility
from peat_material import blend, blur, lum, normalize, ortho, to8
from tooth_views import IMAGES, lens, size

from rubble import COLS, ROWS, SIDES, TILE, blocks, faces, matrix, pack
from scarp import read_scene, smooth

W, H = TILE


def panel(tiles):
    return tiles.reshape(-1, COLS, H, W, 3).transpose(0, 2, 1, 3, 4).reshape(-1, COLS * W, 3)


def remesh(points):
    x = (np.arange(W) - 3.0) / (W - 7)
    y = (np.arange(H) - 3.0) / (H - 7)
    x, y = np.meshgrid((x % 1) * SIDES, np.clip(y, 0.0, 1.0) * (ROWS - 1))
    i, j = np.minimum(x.astype("i"), SIDES - 1), np.minimum(y.astype("i"), ROWS - 2)
    u = (x - i)[None, :, :, None].astype("f")
    v = (y - j)[None, :, :, None].astype("f")
    a = points[:, j, i]
    b = points[:, j, i + 1]
    c = points[:, j + 1, i]
    d = points[:, j + 1, i + 1]
    return np.where(
        u + v <= 1.0, a + u * (b - a) + v * (c - a), d + (1.0 - v) * (b - d) + (1.0 - u) * (c - d)
    )


def stones(banks):
    g, _ = read_scene(keys="REKDWJ")
    g["C"] = np.concatenate([b.faces for b in banks])
    points, moss, major = blocks(g)
    f = faces(points)
    g["F"] = f
    data = pack(points, moss, major)
    need = (-len(points)) % COLS
    nodes = np.concatenate([points, np.repeat(points[-1:], need, axis=0)], axis=0)
    grid = remesh(nodes)
    norm = normalize(np.cross(np.gradient(grid, axis=1), np.gradient(grid, axis=2)))
    norm[:, :5] = norm[:, 5:6]
    norm[:, -5:] = norm[:, -6:-5]
    x = panel(grid)
    n = panel(norm)
    # Aerial fallback and a neutral weathered surface on unseen returns.
    e, t, _h = x.transpose(2, 0, 1)
    pic = ortho(0.018, 1, 26, 33, 2)
    uv = np.dstack(
        [
            (e + 1.2 * smooth(6.8, 11.4, t) - 1.0) / 0.018,
            (26.0 - t + 0.24 * smooth(6.8, 11.4, t)) / 0.018,
        ]
    ).astype("f")
    top = cv2.remap(pic, uv - 0.5, None, cv2.INTER_CUBIC).astype("f")
    weight = top[:, :, 3] / 255.0 * smooth(0.08, 0.95, n[:, :, 2])
    earth = top[:, :, :3] * np.array([1.0, 0.97, 0.959], "f")
    avg = blur(lum(earth), 6.0)
    base = np.array([111.0, 95.0, 75.0], "f") * np.clip(0.53 + avg / 203.0, 0.73, 1.39)[:, :, None]
    col = blend(base, earth, 0.68 * weight)
    for k in [76, 32, 99]:
        P = matrix(k)
        d = None
        for key in "TCEKRF":
            d = triangle_depth(g[key], P, *size(k), d)
        v, u, w = visibility(x, n, P.astype("f"), d, 0.074)
        q = points @ P[:, :3].T + P[:, 3]
        uv = q[:, :, :, :2] / q[:, :, :, 2, None]
        delta = lens(k, uv.reshape(-1, 2)).reshape(uv.shape) - uv
        delta = np.concatenate((delta, np.repeat(delta[-1:], need, axis=0)))
        delta = panel(
            remesh(np.concatenate((delta, np.zeros(delta.shape[:-1] + (1,))), 3).astype("f"))
        )[:, :, :2]
        tex = np.dstack([u, w]) - 0.5 + delta
        c = cv2.remap(cv2.imread(IMAGES[k][0]), tex, None, cv2.INTER_CUBIC)[:, :, ::-1].astype("f")
        y = lum(c)
        stable = (
            smooth(11.0, 26.0, y)
            * smooth(229.0, 196.0, y)
            * smooth(0.36, -0.05, (c[:, :, 2] - c[:, :, 0]) / (y + 1.0))
        )
        gain = np.clip((128.0 / (blur(y, 5.0) + 24.0)) ** 0.29, 0.81, 1.28)
        c *= gain[:, :, None]
        col = blend(col, c, smooth(0.02, 0.49, v) * stable * (0.95 if k == 99 else 0.74))
    # Reinforce physical creases only where an observation justifies them.
    y = lum(col)
    col *= np.clip(1.0 + 0.23 * (y - blur(y, 2.03)) / (y + 21.0), 0.73, 1.34)[:, :, None]
    return to8(col), data, f
