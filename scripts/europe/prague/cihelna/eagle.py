"""Cihelná 110/5. Preserve the return into the west wings. Split the
street roof at the step under the chimney. Keep the large, angled attic
separate so the pitched cheeks do not blend into the field of tiles.
Coordinates on Y1 run along the street, upwards, and inwards in metres.
"""

from pathlib import Path
import json, sys
import numpy as np
from scipy.ndimage import gaussian_filter
from heights import surface
from plates import AXES, axis
from hill_ipr import geometry

a, b = AXES["Y1"]
e, n, length = axis(a, b)


def world(u, v):
    return a[0] + u * e[0] - v * n[0], a[1] + u * e[1] - v * n[1]


def survey(table, u, v):
    return surface(*world(u, v), table)


def ridge():
    # Shared edge 19 / wall5[0] / 20 / 24. Leave the other wings intact.
    field = geometry("roofs", "76309")
    middle = geometry("wall5", "76309")[0]
    assert np.allclose(middle[1], [-102.0, 9.4, -236.15])
    p = np.stack([field[19, 1], middle[0], middle[2], field[20, 2], field[24, 0]])
    q = (p[:, [0, 2]] - a) @ np.array([e, -n]).T
    result = np.c_[q[:, 0], p[:, 1], q[:, 1]]
    assert np.allclose(result[:, 1], [12.22, 13.38, 12.5, 12.24, 12.98])
    return result


split = 6.978


def strips(table, high):
    r = ridge()
    cut = np.r_[split, [np.interp(split, r[:, 0], line) for line in r.T[1:]]]
    r = np.vstack([r[:3], cut]) if high else np.vstack([cut, r[3:]])
    width = split if high else length - split
    # A 19 cm strip lattice is more than five times coarser than the
    # height field. The ridge is fixed at both bends of the party line.
    x0 = 0 if high else split
    p0, p1 = r[0, 0], r[-1, 0]
    v = np.unique(np.r_[np.linspace(p0, p1, int(width / 0.19) + 1), r[:, 0]])
    upper = np.array([np.interp(v, r[:, 0], line) for line in r.T]).T
    s = (v - p0) / (p1 - p0) * width + x0
    diff = s - split
    front = 0.452 - 0.0352 * s if high else 0.397 - 0.02876 * diff
    rim = 9.784 + 0.0149 * s if high else 9.16 + 0.0064 * diff
    if not high:
        front[-1], rim[-1] = 0.0, 9.4
    lower = np.stack([s, rim, front], 1)
    t = np.linspace(0.0, 1.0, 23)[None, :, None]
    x, h, d = (lower[:, None, :] * (1.0 - t) + upper[:, None, :] * t).transpose(2, 0, 1)
    # Median of neighbouring measurements suppresses small chimneys.
    y = np.median(
        [
            survey(table, x + dx, d + dz)
            for dx, dz in ((0, 0), (0.049, 0.023), (-0.049, 0.023), (0.025, -0.047), (-0.025, -0.047))
        ],
        axis=0,
    )
    base = (
        9.537 + 0.646 * d + 0.009 * x + 0.47 * np.maximum(0, d - 1.43)
        if high
        else 8.984 + 0.49 * d + 0.013 * (x - 10.0) + 0.59 * np.maximum(0, d - 1.37)
    )
    invalid = (y < base - 1.21) | (y > base + 0.81)
    # The ornament and its little roof have their own skin.
    invalid |= (x > 1.543) & (x < 5.237) & (d < 2.819)
    if high:
        base += 0.382 * np.maximum(0.0, d - 1.6) * np.clip((4.65 - x) / 0.857, 0, 1)
    value = np.where(invalid, base, y)
    if not high:
        value[0] = value[1] + (base[0] - base[1])
    if high:
        value[x < 0.653] = base[x < 0.653]
    value = base + gaussian_filter(np.clip(value - base, -0.349, 0.253), (0.938, 0.842))
    # Fade to the original rear edge with a fillet of at least four
    # strips. This avoids a steep step against the unmodified wing.
    blend = np.minimum(1.0, np.minimum((1.0 - t[:, :, 0]) * 4.43, t[:, :, 0] * 10.0))
    h += blend * (value - h)
    return np.stack([x, h, d], axis=2)


def dormer(table):
    # Position of the projecting gable and folds measured independently
    # on the 2023 mesh. The 2026 orthophoto also shows the separation.
    cols = np.array(
        [
            1.743,
            1.91,
            2.147,
            2.425,
            2.637,
            2.889,
            3.157,
            3.416,
            3.65,
            3.81,
            4.124,
            4.321,
            4.571,
            4.831,
            5.044,
        ]
    )
    start = np.interp(cols, [1.743, 2.912, 3.416, 4.532, 5.044], [0.897, 0.431, 0.377, 0.498, 0.714])
    end = np.interp(cols, [1.743, 2.919, 3.42, 4.512, 5.044], [2.34, 2.781, 3.083, 2.773, 2.173])
    t = np.linspace(0.0, 1.0, 17)
    x = np.tile(cols[:, None], (1, len(t)))
    d = start[:, None] + (end - start)[:, None] * t
    h = survey(table, x, d)
    h0 = np.interp(
        cols,
        [1.743, 2.027, 2.73, 3.414, 4.078, 4.82, 5.044],
        [12.394, 12.484, 12.741, 13.049, 12.791, 12.522, 12.416],
    )
    base = h0[:, None] - 0.314 * np.maximum(0, d - 1.235)
    h = np.maximum(h, base - 0.113)
    h = np.minimum(h, base + 0.189)
    h = base + gaussian_filter(h - base, (0.771, 0.816))
    h[:, 0] = h0
    return np.stack([x, h, d], axis=2)


def main():
    table = np.load("heightBank.npz")["y"].astype("f4") * 0.001
    data = dict(long=strips(table, False), high=strips(table, True), attic=dormer(table))
    for key, r in data.items():
        print(
            key, r.shape, "rim", r[0, 0].round(3), r[-1, 0].round(3), "peak", round(r[:, :, 1].max(), 3)
        )
    out = {k: np.rint(r * 1000).astype(int).tolist() for k, r in data.items()}
    Path(sys.argv[1]).write_text(json.dumps(out, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
