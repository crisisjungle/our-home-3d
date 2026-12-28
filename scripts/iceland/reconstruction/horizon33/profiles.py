"""Compare the convex skyline of each connected mesh component to the
unthinned DEM. Rays are independent of the profile selection bearings.
"""

import sys

import numpy as np
from headland import K, W, build, crop, encode, line, trace


def test(g, f, a):
    az = np.arange(-44.89, 24.999, 0.04251)
    cases = [
        (124.8, 278.6, 109.7),
        (-52.2, 149.3, 55.8),
        (-2791, 2302, 29),
        (1551, 3201, 753),
        (-3012, -1735, 681),
        (2391, -3201, 1128),
        (-1627, 2736, 213),
        (1311, -2590, 21),
    ]
    for eye in cases:
        hit = trace(a, eye, az)
        sea = -np.sqrt(2 * eye[2] / K)
        ref = np.maximum(hit[:, 2], sea)
        est = np.maximum(line(g, f, eye, az), sea)
        live = (ref > sea) | (est > sea)
        err = 1518.4 * (est - ref)[live]
        print(
            eye,
            live.sum(),
            "mean/FHD",
            round(err.mean(), 3),
            "|err| 50/90/95/99/max",
            np.round(np.percentile(np.abs(err), [50, 90, 95, 99, 100]), 3),
            f"at {az[live][np.abs(err).argmax()]:.2f}°",
        )
        if "--save" in sys.argv:
            np.savez(
                W / ("profile-" + str(eye[0]) + ".npz"),
                az=az,
                ref=ref,
                est=est,
                hit=hit,
            )


if __name__ == "__main__":
    a = crop()
    raw = np.load(W / "headland.npz")
    g, f = raw["g"], raw["f"]
    if "--verify" in sys.argv:
        from geo import ROOT

        rebuilt = encode(*build(a))
        assert rebuilt == (ROOT / "web/iceland/headland.json").read_text()
        assert rebuilt == encode(g, f)
    test(g, f, a)
