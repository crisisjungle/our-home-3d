"""Independent street and roof sections at Mostecká 47/16.

U,D: metres along and perpendicular to the upper course, with D advancing
towards the street. Positions from the 34 mm 2023 orthographic section.
S95 is the rectified 548 x 1321 street photograph from mostecka_art.py.
Run inside the local IPR working directory prepared by ipr.py fetch.
"""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from hearth import v19, v29
from scipy.optimize import least_squares
from shed import elevations

ORIGIN = np.array([-394.0, -109.9])
V = np.array([7.85, 1.30])
V /= np.linalg.norm(V)
D = V[::-1] * [-1, 1]
A = np.array([-394.97, -101.59])
B = np.array([-387.38, -99.32])
# Source S95 window edges, gutter, cornice and level 16 IPR section.
# The original door level (V=1000) is used as a datum at 7.510 m.
vertical = np.array(
    [
        [-311, 39],
        [-210, 118],
        [-132, 162],
        [-33, 231],
        [0, 276],
        [23, 290],
        [133, 346],
        [272, 442],
        [359, 511],
        [450, 579],
        [599, 672],
        [682, 735],
        [774, 801],
        [1000, 966.68],
    ]
)
# Centre lines on both floors and the attic. Two parallel outside wall
# boundaries remain at the actual cadastral joins, rather than extrapolating.
horizontal = np.array(
    [[0, 0], [239, 78], [448, 158], [521, 197], [642, 236], [819, 315], [1000, 412]]
)
# Centres measured on the other floor, used for independent verification.
check = np.array([[239, 72], [521, 194], [819, 309]])


def fit_strip(folder):
    src = np.load("height.npz")
    top = src["y"].astype("f8") * 0.001
    h, w = np.indices((348, 316))
    idx = np.stack((w + 2068, h + 1236), axis=-1)
    XZ = (idx + 0.5) * 0.034 + [-466, -153]
    s, t = np.moveaxis((XZ - ORIGIN) @ np.stack([V, D], axis=1), 2, 0)
    y = top[idx[:, :, 1], idx[:, :, 0]]
    valid = src["v"][idx[:, :, 1], idx[:, :, 0]]

    def fit(name, mask):
        assert valid[mask].all()
        X = np.stack((s[mask], t[mask], np.ones(mask.sum())), axis=-1)
        f = least_squares(
            lambda a: X @ a - y[mask], [0.0, 0.0, 25.0], loss="soft_l1", f_scale=0.031
        ).x
        r = abs(X @ f - y[mask])
        print(
            name,
            len(X),
            f.round(6),
            "cm median/90%",
            np.round(100 * np.quantile(r, [0.5, 0.9]), 2),
        )
        if name in ("east", "west"):
            assert np.median(r) < 0.007 and np.quantile(r, 0.9) < 0.018
        return f.round(6).tolist()

    east = fit("east", (t > 3.99) & (t < 7.84) & (s > 4.32) & (s < 5.85))
    west = fit("west", (t > 3.66) & (t < 7.62) & (s > 2.3) & (s < 3.69))
    north = fit("north", (t < -0.64) & (t > -3.8) & (s > 0.75) & (s < 6.02))
    # The rear corners of the street gable meet two different pitches.
    # The eastern valley turns at the party wall of 48/14.
    low = fit("west valley", (t > 3.02) & (t < 6.21) & (s > 0.744) & (s < 1.29))
    high = fit("east valley", (t > 3.02) & (t < 6.21) & (s > 6.792) & (s < 7.461))
    # The masonry changes plane at the dormer sill. A second reading
    # of the same eave on either side tests the full height range.
    scene, strip = elevations()
    try:
        upright = strip(A, B, 7.1, 26.1, -0.33, 1.48, 412, 988)
        cv2.imwrite(str(folder / "house16.png"), upright)
        assert upright[250:260, 100:316].mean() > 48
    finally:
        scene.close()
    height = np.c_[vertical[:, 0], 26.1 - vertical[:, 1] / 52]
    u = np.c_[horizontal[:, 0], horizontal[:, 1] / 412]
    print("Other window row in IPR section, horizontal RMS px")
    for ip in [check[:, 0] * 0.412, np.interp(check[:, 0], u[:, 0], u[:, 1]) * 412]:
        print(round(np.sqrt(np.mean((ip - check[:, 1]) ** 2)), 2))
    assert abs(height[-1, 1] - 7.51) < 1e-5
    assert np.all(np.diff(height[:, 1]) < 0)
    along = (B - A) / np.linalg.norm(B - A)
    normal = along[::-1] * [-1, 1]
    for i, d in [(219, -0.272), (531, -0.407), (827, -0.475)]:
        station = np.interp(i, u[:, 0], u[:, 1])
        x, z = A + (B - A) * station + normal * d
        p = [x, height[0 if i == 531 else 1, 1], z]
        print(
            "cap",
            i,
            np.round(p, 3),
            "V0",
            v19(p)[0].round(1),
            "L29",
            v29(p)[0].round(1),
        )
    return {
        "east": east,
        "west": west,
        "north": north,
        "low": low,
        "high": high,
        "vertical": height.round(5).tolist(),
        "horizontal": u.round(6).tolist(),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    dst = parser.parse_args().out
    dst.mkdir(exist_ok=True, parents=True)
    (dst / "attic.json").write_text(json.dumps(fit_strip(dst), indent=1) + "\n")
