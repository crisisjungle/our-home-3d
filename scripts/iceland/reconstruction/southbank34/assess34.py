"""Cross-camera geometry check on stations not used in this bank fit.

Use only features on static dry ground in the left sensor. Exclude
near-coincident observers. Score the first opaque intersection from the
anchor, including coarse terrain and previous occluders. Changes in light
or in stage are not a geometry metric. All errors are relative to the
same local camera poses, not GNSS.
"""

import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from alcove_views import sam, screen
from correspond import select
from depth import triangle_depth
from elbow_views import cross
from geometry34 import available, centre
from relief34 import chart, triangles
from rig34 import matrices
from ties import CHECK, W


def observations(poses):
    pairs = defaultdict(list)
    for _, i, j, q in available():
        if j not in CHECK:
            continue
        tags, _ = select(i, q[:, :2])
        q = q[((tags == 1) | (tags == 3)) & (q[:, 4] > 0.26) & (q[:, 5] < 0.89)]
        if not len(q):
            continue
        a, b = poses[i], poses[j]
        xyz = cross(q[:, :4], a, b)
        s, v, r = chart(xyz)
        p, u = xyz - centre(a), xyz - centre(b)
        ang = 1.0 - np.sum(p * u, axis=1) / (np.linalg.norm(p, axis=1) * np.linalg.norm(u, axis=1))
        ok = (s > -1.12) & (s < 5.68) & (v > 2.94) & (v < 8.64) & (r > -2.1) & (r < 1.53)
        ok &= (abs(sam(q, a, b)) < 3.24) & (ang > 1.0 - np.cos(np.deg2rad(8.0)))
        if ok.any():
            pairs[i, j].append(np.column_stack([q, xyz])[ok])
    for (i, j), groups in pairs.items():
        pts = np.concatenate(groups)
        # One representative per 5 x 5 source pixels per camera pair.
        pts = pts[np.argsort(pts[:, 5] - 0.91 * pts[:, 4])]
        ids = pts[:, :2].astype(int) // 5
        _, unique = np.unique(ids, axis=0, return_index=True)
        if len(unique) > 36:
            yield i, j, pts[unique]


def scene(directory):
    a = np.fromfile(directory / "ground.bin", "f").reshape(41, -1, 4)
    # Lattice starts at the north-west corner in the browser.
    yield triangles(a[::-1, :, :3])
    for name in ("rocks", "rim", "grass", "hill", "shelf", "outer"):
        f = directory / (name + ".bin")
        if f.exists():
            yield np.fromfile(f, "f").reshape(-1, 3, 4)[:, :, :3]


def metrics(out):
    stats = {}
    for key, x in out.items():
        a = np.vstack(x)
        stats[key] = {
            "n": len(a),
            "median": np.median(a, axis=0).round(5).tolist(),
            "p90": np.percentile(a, 90, axis=0).round(5).tolist(),
            "pass10": np.mean(a[:, :2] < 10.0, axis=0).round(5).tolist(),
        }
        print(key, len(a), np.array(stats[key]["median"]), stats[key]["pass10"])
    return stats


def score(before, after):
    poses = matrices()
    pairs = list(observations(poses))
    maps = {}
    for i in sorted({i for i, _, _ in pairs}):
        left = np.vstack([q[:, :2] for k, _, q in pairs if k == i])
        low = np.floor(left.min(axis=0)).astype(int) - 2
        m = poses[i].copy()
        m[:2] -= low[:, None] * m[2]
        dims = np.ceil(left.max(axis=0) - low).astype(int) + 3
        zz = []
        for d in [before, after]:
            depth = None
            for obj in scene(d):
                depth = triangle_depth(obj, m, *dims, depth)
            zz.append(depth)
        maps[i] = (m, low, zz)
    out = defaultdict(list)
    for i, j, q in pairs:
        m, low, zz = maps[i]
        uv = q[:, :2] - low
        x, y = uv.astype(int).T
        rays = np.column_stack([uv, np.ones(len(uv))]) @ np.linalg.inv(m[:, :3]).T
        ok = (zz[0][y, x] < 110.0) & (zz[1][y, x] < 110.0)
        reproj = []
        distance = []
        for z in zz:
            hit = rays * z[y, x, None] + centre(m)
            reproj.append(np.linalg.norm(screen(poses[j], hit) - q[:, 2:4], axis=1))
            distance.append(np.linalg.norm(hit - q[:, 6:9], axis=1))
        vals = np.column_stack(reproj + distance)[ok]
        out[f"{i}-{j}"].append(vals)
        out["all"].append(vals)
    return metrics(out)


if __name__ == "__main__":
    before = Path(sys.argv[1]) if len(sys.argv) > 1 else W / "before"
    after = Path(sys.argv[2]) if len(sys.argv) > 2 else W / "current"
    stats = score(before, after)
    (after / "geometry.json").write_text(json.dumps(stats, indent=2) + "\n")
