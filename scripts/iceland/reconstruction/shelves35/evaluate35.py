"""Project first solid hits to comparison cameras, ignoring spray and grass stems."""

import json
import sys
from pathlib import Path

import numpy as np
from depth import triangle_depth
from geometry34 import centre, screen
from matches35 import VERIFY
from register35 import cache, registered
from relief34 import triangles
from stereo35 import cross, keep, sam, stable


def scene(folder):
    g = np.fromfile(folder / "ground.bin", "f").reshape(41, 101, 4)
    yield triangles(g[::-1, :, :3])
    for name in ("rocks", "grass", "rim", "hill", "shelf", "outer"):
        file = folder / (name + ".bin")
        if file.is_file():
            yield np.fromfile(file, "f").reshape(-1, 3, 4)[:, :, :3]


def assess(names, all_pairs=False):
    cams = registered()
    data = cache()
    accum = {}
    for (i, j), q in data.items():
        if j not in VERIFY and not all_pairs:
            continue
        a, b = cams[i], cams[j]
        xyz = cross(q[:, :4], a, b)
        e, n, h = xyz.T
        use = (
            (abs(sam(q, a, b)) < 1.6) & (q[:, 4] > 0.36) & (q[:, 5] < 0.81) & stable(a, b, xyz, 6.0)
        )
        use &= (e > 45.4) & (e < 53.31) & (n > -12.47) & (n < -6.71) & (h > 8.73) & (h < 11.61)
        if use.sum() < 30:
            continue
        q = q[use]
        xyz = xyz[use]
        order = np.argsort(q[:, 5] - 0.79 * q[:, 4])
        ids = order[keep(q[order, :2], 5)]
        q = q[ids]
        xyz = xyz[ids]
        if len(q) < 20:
            continue
        table = []
        low = np.floor(q[:, :2].min(axis=0)) - 4
        w, h = np.ceil(q[:, :2].max(axis=0) - low + 5).astype(int)
        P = a.copy()
        P[:2] -= low[:, None] * P[2:]
        u = q[:, :2] - low
        x, y = np.floor(u).astype(int).T
        r = np.column_stack((u, np.ones(len(q)))) @ np.linalg.inv(P[:, :3]).T
        for folder in names:
            z = None
            for obj in scene(Path(folder)):
                z = triangle_depth(obj, P, w, h, z)
            p = centre(P) + z[y, x, None] * r
            diff = np.linalg.norm(screen(b, p) - q[:, 2:4], axis=1)
            # A ray leaving the exported region is a failed observation.
            error = np.column_stack((diff, np.linalg.norm(p - xyz, axis=1)))
            error[z[y, x] >= 1.0e6] = np.inf
            table.append(error)
        accum[f"{i}-{j}"] = np.stack(table, axis=1)
    if not accum:
        raise ValueError(
            "No visible observations. Evaluate fit cameras separately if coverage is insufficient."
        )
    accum["all"] = np.vstack(list(accum.values()))
    stats = {}
    for k, p in accum.items():
        stats[k] = {
            "n": len(p),
            "misses": (~np.isfinite(p[:, :, 0])).sum(axis=0).tolist(),
            "median": np.round(np.median(p, axis=0), 4).tolist(),
            "p90": np.round(np.percentile(p, 90, axis=0), 4).tolist(),
            "within10": np.round((p[:, :, 0] < 10.0).mean(axis=0), 4).tolist(),
        }
        print(k, len(p), "median", stats[k]["median"], "within10", stats[k]["within10"])
    return stats


if __name__ == "__main__":
    meta = assess(sys.argv[1:], all_pairs=True)
    (Path(sys.argv[-1]) / "positions.json").write_text(json.dumps(meta, indent=2) + "\n")
