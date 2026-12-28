"""Inspect repeat topographic measurements above the summer waterline."""

import json
import os
from pathlib import Path

import cv2
import numpy as np
from coast19 import read
from field19 import ortho
from geo import Ground
from tide19 import samples

K = Path(os.environ["K"])
B = Path(os.environ["B"])
A = Path(os.environ["A"])


def film(q, k):
    v = json.loads((B / "north17/cameras.json").read_bytes())[str(k)]
    if "crop_projection" in v:
        mat = np.array(v["crop_projection"])
        file = A / "film" / f"{k}-chip.tif"
    else:
        mat = np.array(v["native_projection"])
        file = K / "refs/field13/originals" / f"{k}.tif"
    raw = cv2.imread(str(file), 0)
    uv = q @ mat[:, :3].T + mat[:, 3]
    u, v = np.moveaxis((uv[:, :, :2] / uv[:, :, 2:]).astype("f"), 2, 0)
    return cv2.remap(raw, u - 0.5, v - 0.5, cv2.INTER_LINEAR)


def survey():
    g = Ground(True)
    n, e = np.mgrid[1032:298:-2, 376:794:2]
    h = g.height(e, n)
    pos = np.stack([e, n, h], axis=2)
    m, c, d, t = samples(e, n)
    jul = ortho(pos, "2023")
    aug = read(pos, "20230813")
    old = ortho(pos, "1991")
    main = np.where(c >= 4, m, h)
    q = np.stack([e, n, main], 2)
    cams = [7654, 7655, 7726]
    f = np.stack([film(q, k) for k in cams])
    v = {
        "e": e.astype("f"),
        "n": n.astype("f"),
        "h": h,
        "m": m,
        "c": c.astype("u1"),
        "d": d,
        "t": t.astype("f"),
        "jul": jul.astype("u1"),
        "aug": aug.astype("u1"),
        "old": old.astype("u1"),
        "film": f,
    }
    np.savez_compressed("observations.npz", **v)
    return v


def overview(v):
    e, n, h, m, c, d, t, jul, aug, old, f = [
        v[k] for k in ("e", "n", "h", "m", "c", "d", "t", "jul", "aug", "old", "film")
    ]
    ok = (c >= 4) & (d < 0.46)
    zone = (e >= 380) & (e <= 790) & (n > 318) & (n < 1050) & (h >= -1) & (h < 18)
    print(
        "date coverage",
        np.isfinite(t[:, zone]).sum(1),
        zone.sum(),
        "valid",
        ok[zone].sum(),
    )
    for low, high in [
        (-1.0, 0.05),
        (0.05, 1.0),
        (1.0, 2.0),
        (2.0, 3.0),
        (3.0, 5.0),
        (5.0, 8.0),
        (8.0, 12.0),
        (12.0, 18.0),
    ]:
        mask = zone & (h >= low) & (h < high)

        def p(a, mask=mask):
            return (
                np.percentile(a[mask], [10, 50, 90]).round(1).tolist()
                if mask.sum()
                else []
            )

        print(
            low,
            high,
            int(mask.sum()),
            round(ok[mask].mean(), 2),
            p(m - h, mask & ok),
            p(jul[:, :, 0]),
            p(aug[:, :, 0]),
            p(old),
            [int(np.median(r[mask])) for r in f],
        )
    for y in [
        350,
        390,
        420,
        470,
        500,
        550,
        600,
        640,
        690,
        720,
        765,
        810,
        840,
        875,
        895,
    ]:
        iy = np.argmin(abs(n[:, 0] - y))
        k = np.where(h[iy] > 0)[0][-1]
        ii = k + np.array([-16, -12, -10, -8, -6, -4, -3, -2, -1, 0, 1, 2, 4])
        ii = np.clip(ii, 0, e.shape[1] - 1)
        print(y, int(e[iy, k]), "old", h[iy, ii].round(1))
        print(
            "new",
            np.where(ok[iy, ii], m[iy, ii], -9).round(1),
            "Jul",
            jul[iy, ii, 0],
            "Aug",
            aug[iy, ii, 0],
        )
    if os.environ.get("INSPECT"):
        Path("verify").mkdir(exist_ok=True)
        sets = [
            (h + 1) * 19,
            ok * m * 19,
            (m - h) * ok * 45 + 117,
            jul[:, :, 0] * 1.55,
            aug[:, :, 0] * 1.45,
            old,
            *f,
        ]
        cv2.imwrite("verify/fields.png", np.uint8(np.clip(np.hstack(sets), 0, 255)))


if __name__ == "__main__":
    data = (
        survey()
        if not Path("observations.npz").is_file()
        else dict(np.load("observations.npz"))
    )
    overview(data)
