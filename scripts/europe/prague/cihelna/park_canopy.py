"""IPR Praha, summer 2023. Densify the measured outlines where the
original small point set leaves gaps between the water and the crowns.
Use the same height/color representation and point sprite as the city."""

from pathlib import Path
import json, sys
import numpy as np
import cv2 as cv
from arsenal import BOUNDS, RES

# Estimate bole position in metres on the April orthophoto, with
# separate masks for the leaning waterside trees.
bases = [
    [-39.23, -324.24, 0.305, 23.04, 5.24],
    [-28.99, -324.71, 0.273, 12.90, 4.75],
    [-31.87, -242.08, 0.31, 12.18, 5.01],
    [-30.66, -235.39, 0.337, 11.42, 5.55],
    [-17.75, -277.47, 0.255, 12.77, 5.924],
    [-18.78, -283.47, 0.294, 14.176, 7.177],
    [-20.51, -290.64, 0.209, 12.33, 5.791],
]


def build():
    heights = np.load("heightPark.npz")["y"].astype("f4") * 0.001
    cover = cv.GaussianBlur(cv.imread("iprPark.png"), (0, 0), 2.91)
    m, n = heights.shape
    xs = np.arange(-44.0, -7.1, 0.392)
    zs = np.arange(-335.0, -226.0, 0.392)
    x, z = np.meshgrid(xs, zs)
    i = np.rint((x - BOUNDS[0]) / RES - 0.5).astype(int)
    j = np.rint((z - BOUNDS[1]) / RES - 0.5).astype(int)
    assert (i >= 0).all() and (i < n).all() and (j >= 0).all() and (j < m).all()
    y = heights[j, i]
    b, g, r = np.moveaxis(cover[j, i].astype("f4"), -1, 0)
    mask = (y > 5.1) & (g > r * 0.965) & (g > b * 0.934) & (g > 18.0) & (g < 165.0)
    total = np.zeros_like(mask)
    items = []
    for a, c, width, top, rad in bases:
        D = np.hypot(x - a, z - c)
        T = np.arctan2(z - c, x - a)
        region = (D < rad) & mask & (y < top + 0.655)
        samples = [a, c, width, top]
        ray = []
        for j in range(18):
            msk = (np.cos(T - j * np.pi / 9) > 0.93) & region
            ray.append(round(float(np.quantile(D[msk], 0.913)), 3) if msk.any() else 1.35)
        items.append(samples + [ray])
        total |= region
    u, v = np.nonzero(total)
    # A less dense sample suffices here. Do not create inferred layers
    # beneath the photographed leaf surface.
    pick = (u * 7 + v * 11) % 17 < 4
    records = np.column_stack(
        [x[total] * 100, y[total] * 100, z[total] * 100, r[total], g[total], b[total]]
    )
    return dict(outlines=items, points=np.rint(records[pick]).astype(int).ravel().tolist())


if __name__ == "__main__":
    out = build()
    print("additional foliage samples", len(out["points"]) // 6)
    (Path(sys.argv[1]) / "canopy.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
