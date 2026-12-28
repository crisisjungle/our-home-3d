"""Inspect two-camera ties in the E 69–85 strip. Fitted views only."""

import numpy as np
from alcove_views import sam
from elbow_views import cross
from geometry34 import RIG, centre, obs, radial
from rig34 import matrices

from recheck import BASE, pairs

m = matrices()


def extract(p, i, j, a, b):
    Q = obs(p, i, j, a, b)
    Q = Q[(Q[:, 4] > 0.22) & (Q[:, 5] < 1.0)]
    z = cross(Q[:, :4], m[i], m[j])
    r = sam(Q[:, :4], m[i], m[j])
    e, n, h = z.T
    a = z - centre(m[i])
    b = z - centre(m[j])
    d = np.linalg.norm(np.cross(a, b), axis=1) / (
        np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1)
    )
    keep = (
        (e >= 69)
        & (e < 85)
        & (n >= -9)
        & (n <= 2)
        & (h >= 1.7)
        & (h <= 9.5)
        & (d > 0.083)
        & (abs(r) < 1.94)
    )
    return np.column_stack([z, r, Q[:, 4:], d, e * 0 + i, e * 0 + j])[keep]


def show(pts):
    if len(pts) == 0:
        return
    for e0 in np.arange(69, 85, 0.25):
        q = pts[(pts[:, 0] >= e0) & (pts[:, 0] < e0 + 0.25)]
        if len(q) < 3:
            continue
        print(
            "  E",
            e0,
            len(q),
            "median",
            np.round(np.median(q[:, :3], axis=0), 2),
            "N/H",
            np.round(np.percentile(q[:, 1:3], [10, 90], axis=0).ravel(), 2),
        )


def turf():
    # Approximate silhouette contacts in the two same-season images. The
    # eastern mark has poor support. Use it as a cue, not a hard constraint.
    def ray(k, u, scale, top):
        return radial(k, RIG[k], np.array(u) / scale + [0, top], inverse=True)

    for west, east in [([341, 512], [198, 409]), ([437, 657], [105, 445])]:
        q = np.r_[ray(83, west, 0.525, 1400), ray(84, east, 0.7, 1700)][None]
        print(
            "silhouette",
            cross(q, m[83], m[84])[0].round(3),
            "r",
            round(sam(q, m[83], m[84])[0], 2),
        )


if __name__ == "__main__":
    turf()
    union = []
    for p, i, j, a, b in pairs():
        if p.is_file():
            pts = extract(p, i, j, a, b)
            print("##", p.stem, len(pts))
            show(pts)
            union.append(pts)
    if union:
        np.save(BASE / "local.npy", np.vstack(union))
