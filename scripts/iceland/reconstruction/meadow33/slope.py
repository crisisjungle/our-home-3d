from pathlib import Path

import numpy as np

from field33 import ground, map_data

Path("local").mkdir(exist_ok=True)
from tide19 import samples

n, e = np.mgrid[3050:2100:-2.0, -1490:-530:2.0]
v = ground.height(e, n)
z, c, m, t = samples(e, n)
ok = (c >= 4) & (m < 0.63) & (v > 1.3)
np.savez_compressed(
    "local/scan.npz",
    z=z.astype("f"),
    c=c.astype("uint8"),
    mad=m.astype("f"),
    v=v.astype("f"),
)
for j in range(2100, 3000, 100):
    k = (n > j) & (n < j + 100) & (e < -610) & (e > -1350) & ok
    print(
        j,
        np.count_nonzero(k),
        np.round(np.percentile(c[k], [5, 50, 90]), 1) if k.any() else "",
        np.round(np.percentile(z[k] - v[k], [2, 10, 50, 90, 98]), 2) if k.any() else "",
    )
for a in map_data["houses"]:
    id, x, y, w, h, o = a
    if -1530 < x < -500 and 2200 < y < 3060:
        b = np.cos(o)
        d = np.sin(o)
        xx = (e - x) * b + (n - y) * d
        yy = (e - x) * d - (n - y) * b
        k = (abs(xx) < w / 2) & (abs(yy) < h / 2)
        q = ok & k
        print(
            id,
            round(float(np.median(v[k])), 2),
            "sample",
            q.sum(),
            "of",
            k.sum(),
            np.round(np.percentile(z[q] - v[q], [10, 50, 90, 98]), 2)
            if q.any()
            else "",
        )
        hgrid = ground.height(
            np.array(
                [x + b * w / 2 * i + d * h / 2 * j for i in [-1, 1] for j in [-1, 1]]
            ),
            np.array(
                [y + d * w / 2 * i - b * h / 2 * j for i in [-1, 1] for j in [-1, 1]]
            ),
        )
        print("foot", np.round(hgrid, 2))
