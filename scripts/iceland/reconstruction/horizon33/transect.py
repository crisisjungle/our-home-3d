"""Measure the distant winter shadow, the oblique grazing light and
the open water between the headlands. Original Caio aerial poses.
"""

import sys

import cv2
import numpy as np
from block import W
from check31 import KEYS, read
from mountains import cover
from rays31 import angles, camera, source, unproject, visibility


def strips(key, width=1440, coarse=False):
    M, eye = camera(key, width)
    z = visibility(M, width) if coarse else cover(M, width)
    v, u = np.mgrid[int(width * 0.218) : int(width * 0.395), :width]
    uv = np.stack([u + 0.5, v + 0.5], axis=-1).astype("f")
    rays = unproject(M, uv)
    az, lift = angles(rays)
    reference = source(key, width)[v, u]
    xyz = eye[None, None] + z[v, u, None] * rays
    e, n, h = xyz.transpose(2, 0, 1)
    east = (e > 3980) & (e < 11300) & (n > 2150) & (n < 10945) & (h > 6) & (h < 475)
    land = cv2.erode(east.astype("u1"), np.ones((5, 5), "u1")) > 0
    bay = (
        (z[v, u] > 5650) & (az > -29.0) & (az < -8.0) & (lift >= -0.88) & (lift < 1.63)
    )
    west = (
        (z[v, u] > 5500) & (az > -29.0) & (az < -8.0) & (lift >= -0.85) & (lift < 0.84)
    )
    eastsea = (
        (az > 34.0)
        & (az < 51.0)
        & (lift < -0.55)
        & (lift > -2.04)
        & (z[v, u] > 2350)
        & (h <= 2)
    )

    mask = land | bay | eastsea
    return {
        "pixels": np.stack([v, u], -1)[mask],
        "points": xyz[mask].astype("f"),
        "ref": reference[mask],
        "angles": np.stack([az, lift], -1)[mask],
        "measured": land[mask],
        "west": west[mask],
        "gap": bay[mask],
        "water": eastsea[mask],
    }


def load(key, coarse=False):
    path = W / (("ground" if coarse else "terrain10") + key + ".npz")
    if not path.exists():
        np.savez(path, **strips(key, coarse=coarse))
    with np.load(path) as f:
        return dict(f)


def data(key, versions):
    pack = load(key)
    v, u = pack["pixels"].T
    return pack, np.stack(
        [pack["ref"]] + [read(tag, key, 1440)[v, u] for tag in versions]
    ).astype("f")


def summary(versions):
    for group in ("AB", "CD"):
        results = {}
        for key in KEYS:
            if key[0] not in group:
                continue
            p, obs = data(key, versions)
            e, n, h = p["points"].T
            hot = (e > 4900) & (e < 6500) & (n > 6860) & (h > 138)
            for region, m in [
                ("sea", p["water"]),
                ("north", p["gap"]),
                ("break", p["west"]),
                ("east", p["measured"]),
                ("warm", p["measured"] & hot),
                ("cold", p["measured"] & ~hot),
            ]:
                if m.sum() < 180:
                    continue
                rgb = obs[:, m]
                err = np.abs(rgb - rgb[:1]).mean((1, 2))
                results.setdefault(region, []).append(
                    np.column_stack((rgb.mean(1), err))
                )
        for k, rows in results.items():
            print(
                group,
                k,
                len(rows),
                " ".join(
                    "{:.1f} {:.1f} {:.1f} | {:.2f}   ".format(*tuple(a))
                    for a in np.mean(rows, axis=0)
                ),
            )


if __name__ == "__main__":
    summary(sys.argv[1:])
