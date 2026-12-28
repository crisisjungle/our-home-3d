"""Reproject static tie points against actual triangles, independent of shading."""

import json

import numpy as np
from alcove_views import screen
from depth import depth, triangle_depth
from geometry34 import centre

from verify import BASE, extract, m, pairs


def score():
    grid = np.fromfile(BASE / "terrain.bin", "f").reshape(49, 65, 3)
    tri = np.fromfile(BASE / "corner.bin", "f").reshape(-1, 3, 3)
    raw = []
    for f, i, j, a, b in pairs():
        if i != 84 or j != 68:
            continue
        q = extract(f, i, j, a, b)
        q = q[(q[:, 0] >= 73.1) & (q[:, 0] < 75.72)]
        raw.append(q)
    q = np.concatenate(raw)
    uv = screen(m[84], q[:, :3])
    groups = np.floor(uv / 5).astype(int)
    order = np.argsort(q[:, 5] - 0.9 * q[:, 4] + 0.18 * abs(q[:, 3]))
    bins = np.unique(groups[order], axis=0, return_index=True)[1]
    q = q[order[bins]]
    uv = screen(m[84], q[:, :3])
    lo = np.floor(uv.min(axis=0)) - 6
    out = np.ceil(uv.max(axis=0) - lo).astype(int) + 8
    M = m[84].copy()
    M[:2] -= lo[:, None] * M[2]
    xy = uv - lo
    x, y = xy.astype(int).T
    rock = screen(m[68], q[:, :3])
    old = depth(grid, M, *out)
    new = triangle_depth(tri, M, *out, old.copy())
    rays = np.column_stack([xy, np.ones(len(xy))]) @ np.linalg.inv(M[:, :3]).T
    stats = {"native_pixel_tiles": len(q)}
    for name, mask in [("western", q[:, 0] < 74.3), ("eastern", q[:, 0] > 74.3)]:
        stats[name] = {}
        for label, z in [("prior", old), ("new", new)]:
            hit = rays * z[y, x, None] + centre(m[84])
            diff = np.linalg.norm(hit - q[:, :3], axis=1)
            pixel = np.linalg.norm(screen(m[68], hit) - rock, axis=1)
            valid = mask & (z[y, x] < 100.0)
            if not valid.sum():
                continue
            stats[name][label] = {
                "count": int(valid.sum()),
                "distance_m_p50_p90": np.percentile(diff[valid], [50, 90])
                .round(4)
                .tolist(),
                "other_pixels_p50_p90": np.percentile(pixel[valid], [50, 90])
                .round(2)
                .tolist(),
            }
    print(json.dumps(stats, indent=1))
    return stats


if __name__ == "__main__":
    score()
