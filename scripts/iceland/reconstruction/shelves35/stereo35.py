"""Generate point correspondences on exposed static rocks only."""

from collections import defaultdict

import numpy as np
from alcove_views import sam
from elbow_views import cross
from geometry34 import centre, obs
from matches35 import pairs
from rig34 import matrices


def measure():
    for src, i, j, a, b in pairs():
        if src.is_file():
            q = obs(src, i, j, a, b)
            yield src.stem.split("_")[0], i, j, q


def volume(x):
    return np.all((x > [50.8, -11.3, 3.6]) & (x < [70.9, 2.5, 11.82]), axis=1)


def stable(a, b, x, minimum=4):
    A = x - centre(a)
    B = x - centre(b)
    angle = (A * B).sum(axis=1) / np.maximum(
        np.linalg.norm(A, axis=1) * np.linalg.norm(B, axis=1), 1.0e-10
    )
    return (angle < np.cos(np.deg2rad(minimum))) & (angle > 0.65)


def keep(xy, stride=7):
    ix = np.floor(xy / stride).astype("i")
    return np.unique(ix[:, 0] * 65536 + ix[:, 1], return_index=True)[1]


def diagnostic():
    regs = matrices()
    g = defaultdict(list)
    for name, i, j, q in measure():
        ok = (q[:, 4] > 0.47) & (q[:, 5] < 0.64)
        q = q[ok]
        a, b = regs[i], regs[j]
        p = cross(q[:, :4], a, b)
        u = stable(a, b, p) & volume(p)
        q = q[u]
        if len(q):
            g[i, j].append(q)
    for (i, j), data in g.items():
        q = np.vstack(data)
        q = q[np.argsort(q[:, 5] - 0.63 * q[:, 4])]
        q = q[keep(q[:, :2])]
        a, b = regs[i], regs[j]
        p = cross(q[:, :4], a, b)
        r = sam(q, a, b)
        print(
            i,
            j,
            len(q),
            np.round(np.percentile(r, [10, 50, 90]), 2),
            np.round(np.mean(abs(r) < 1), 2),
            int(np.sum((p[:, 0] < 60.5) & (p[:, 1] > -4.9) & (p[:, 2] > 5.9) & (abs(r) < 2))),
        )


if __name__ == "__main__":
    diagnostic()
