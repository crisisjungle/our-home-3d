"""Measure the grounded tread, posts and fill on the actual WebGL geometry."""
import json
import os
import sys
from pathlib import Path

import numpy as np
import shapely as sh


def load(path):
    q = Path(path)
    h = np.fromfile(q / "hill.bin", "<f4").reshape(101, 121)
    deck, road = [np.fromfile(q / f"{k}.bin", "<f4").reshape(-1, 3, 6) for k in ("deck", "road")]
    return h, deck, road, json.loads((q / "station.json").read_text())


def surface(grid, xy):
    x, y = np.moveaxis(np.asarray(xy, dtype=float), -1, 0)
    a = (x + 17) * 2
    b = (-11 - y) * 2
    assert a.min() >= 0 and b.min() >= 0 and a.max() < 120 and b.max() < 100
    i, j = a.astype(int), b.astype(int)
    u, v = a - i, b - j
    d = u + v - 1
    return np.where(
        d < 0,
        -d * grid[j, i] + u * grid[j, i + 1] + v * grid[j + 1, i],
        (1 - v) * grid[j, i + 1] + (1 - u) * grid[j + 1, i] + d * grid[j + 1, i + 1],
    )


def typed(mesh, kind):
    return mesh[np.isclose(mesh[:, 0, 5], kind, atol=1e-5), :, :3]


def shells(mesh):
    # Split at shared vertex coordinates, grouping both smooth and
    # face-normal copies of the same position.
    parent = list(range(len(mesh)))
    shared = {}
    def head(a):
        while a != parent[a]:
            a = parent[a]
        return a

    for i, tri in enumerate(mesh):
        for p in tri:
            other = shared.setdefault(tuple(p), i)
            parent[head(i)] = head(other)
    groups = {}
    for i in range(len(mesh)):
        groups.setdefault(head(i), []).append(i)
    return [mesh[ix].reshape(-1, 3) for ix in groups.values()]


def measure(path, control=None):
    root = Path(os.getenv("DECK_ROOT") or Path(__file__).resolve().parents[4])
    plan = json.loads((root / "web/iceland/overlook.json").read_text())
    grid, deck, road, meta = load(path)
    result = {"deck_collision_cells": len(meta["collisions"])}
    if control:
        g0, d0, r0, m0 = load(control)
        assert m0 == meta
        assert np.array_equal(grid, g0)
        for kind in (2, 3):
            assert np.array_equal(typed(deck, kind), typed(d0, kind))
        assert np.array_equal(typed(road, 1.018), typed(r0, 1.018))
        result["unchanged_vs_control"] = ["ground", "collisions", "steel", "stairs", "other footpaths"]

    def burial(tag, kind):
        xy = np.asarray(plan[tag])
        edges = np.roll(xy, -1, axis=0) - xy
        faces = typed(deck, kind)
        inside = np.isclose(faces[:, :, None, :2], xy[None, None], atol=5e-6).all(-1).any(-1).all(-1)
        z = float(faces[inside, :, 2].min())
        samples = xy + np.linspace(0., 1., 1001)[:, None, None] * edges
        return float(surface(grid, samples).min() - z)

    out = {"upper_bench": 1.15, "upper_concrete": 1.}
    for tag, kind in out.items():
        result[tag + "_min_burial_m"] = round(burial(tag, kind), 5)
        if len(typed(road, 1.081)):
            assert result[tag + "_min_burial_m"] > .025

    top = sh.Polygon(plan["upper_bench"])
    tracks = np.vstack([typed(road, 1.07), typed(road, 1.081)])
    crossing = sh.intersection(sh.polygons(tracks[:, :, :2]), top)
    result["unmasked_overlap_m2"] = round(float(sh.area(crossing).sum()), 5)
    link = typed(road, 1.081)
    if len(link):
        means = link.mean(1)
        h = means[:, 2] - surface(grid, means[:, :2])
        assert abs(h - .042).max() < .00001
        result["join_triangles"] = len(h)
        result["join_lift_m"] = [round(float(h.min()), 6), round(float(h.max()), 6)]
        assert not result["unmasked_overlap_m2"]

    stones = typed(deck, 4)
    extra = stones[stones[:, :, 0].max(axis=1) < 13]
    if len(extra):
        pieces = shells(extra)
        contact = [p[:, 2] - surface(grid, p[:, :2]) for p in pieces]
        result["loose_stones"] = len(pieces)
        result["unrooted"] = sum(int(h.min() > 0) for h in contact)
        result["covered"] = sum(int(h.max() < 0) for h in contact)
        result["loosest_stone_burial_m"] = round(float(min(-h.min() for h in contact)), 5)
        result["highest_stone_above_soil_m"] = round(float(max(h.max() for h in contact)), 5)
        steps = sh.Polygon(plan["upper_stair"])
        bounds = sh.multipoints(extra[:, :, :2].reshape(-1, 2))
        result["nearest_chip_to_stairs_m"] = round(float(sh.distance(steps, bounds)), 5)
        assert not result["unrooted"] and result["nearest_chip_to_stairs_m"] > .03

    cable = typed(road, 0).reshape(-1, 3)
    a, b = (cable[:, :2] - [.19, -27.5]).T
    s, t = .584 * a - .81175 * b, .81175 * a + .584 * b
    local = (s > 5) & (s < 31) & (abs(t) < 5)
    if local.any():
        result["rope_start_approx_s_m"] = round(float(s[local].min()), 3)
        below = cable[:, 2] - surface(grid, cable[:, :2]) < -.1
        valid = local & below
        posts = []
        for k in [True, False]:
            subset = valid & ((t > -.71) == k)
            x = s[subset]
            ids = np.flatnonzero(subset)[np.argsort(x)]
            for group in np.split(ids, np.flatnonzero(np.diff(s[ids]) > 2.) + 1):
                if not len(group):
                    continue
                c = cable[group]
                center = .5 * (c[:, :2].min(0) + c[:, :2].max(0))
                embed = float(surface(grid, center) - c[:, 2].min())
                posts.append([round(float(s[group].mean()), 2), round(embed, 4)])
        result["buried_ropes"] = posts
        if len(link):
            assert result["rope_start_approx_s_m"] > 18. and len(posts) == 6
            assert all(.146 < d < .150 for _, d in posts)
    return result


if __name__ == "__main__":
    values = measure(*sys.argv[1:3])
    print(json.dumps(values, indent=2, ensure_ascii=False))
