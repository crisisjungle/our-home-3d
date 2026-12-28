"""Foreground roofs from Malá Strana Bridge Tower, Mostecká 49/12 and 50/10.

Rebuild in the dated IPR scratch directory. Native image coordinates:
L20 by A.Savin (Free Art License) and V0 by Jakub Hałun (CC BY-SA 4.0).
Column centres are fitted jointly to both cameras where possible. Ridge
endpoints under the eaves are from the municipal building TIN. A point
on a ridge in one camera need not correspond to the same longitude in
the second: minimise the image normal distance to each projected course.
"""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
from angles import PLATE16, PLATE19, view_rays
from hearth import R19, local, p, v19, v20
from scipy.optimize import least_squares

axes = [
    [[-377.65, -96.5], [-376.75, -102.90]],
    [[-372.35, -95.1], [-371.2, -103.00]],
    [[-367.30, -93.8], [-366.25, -102.30]],
]


def site(i):
    o, b = np.array(axes[i])
    t = b - o
    t /= np.linalg.norm(t)
    n = t[::-1] * [-1, 1]

    def xyz(u, d, h):
        p = o + np.asarray(u)[..., None] * t + np.asarray(d)[..., None] * n
        return np.stack((p[..., 0], 0 * p[..., 0] + h, p[..., 1]), axis=-1)

    return xyz


# The measured apron levels at the ridge and at the change in fall.
# The caps sit above the apron. IPR 2023 returns include cap and flashing.
ridges = [
    [[0.987, -0.065, 22.497], [3.70, -0.095, 22.461], [6.463, -0.127, 22.419]],
    [
        [0.444, -0.127, 23.341],
        [2.591, 0.00, 22.704],
        [5.762, -0.004, 22.62],
        [8.102, -0.052, 22.605],
        [13.338, -0.348, 22.461],
        [17.492, -0.61, 22.302],
    ],
    [
        [0.205, -0.078, 23.231],
        [1.531, 0.011, 22.532],
        [4.413, -0.071, 22.49],
        [8.619, -0.283, 22.562],
        [15.06, -0.41, 22.641],
        [21.074, -1.114, 22.486],
    ],
]
# Pixel centres on the cylindrical ridge caps, never the top outline.
# The first and last samples on each long ridge are left out for readback.
real19 = [
    [
        [1244, 2330],
        [1324, 2328],
        [1423, 2326],
        [1497, 2323],
        [1619, 2320],
        [1665, 2318],
    ],
    [
        [1238, 2421],
        [1317, 2441],
        [1402, 2456],
        [1496, 2456],
        [1579, 2454],
        [1686, 2453],
        [1818, 2450],
        [1894, 2449],
    ],
    [
        [1227, 2596],
        [1283, 2625],
        [1341, 2657],
        [1421, 2661],
        [1467, 2659],
        [1574, 2655],
        [1728, 2646],
        [1850, 2638],
    ],
]
real16 = [
    [
        [582, 2387],
        [662, 2371],
        [768, 2350],
        [837, 2337],
        [940, 2318],
        [1019, 2303],
        [1063, 2296],
    ],
    [
        [401, 2513],
        [482, 2517],
        [590, 2512],
        [690, 2493],
        [823, 2469],
        [976, 2439],
        [1087, 2418],
        [1175, 2401],
    ],
    [
        [157, 2758],
        [211, 2767],
        [303, 2785],
        [462, 2749],
        [604, 2710],
        [740, 2674],
        [932, 2626],
        [1173, 2562],
        [1392, 2503],
    ],
]


def trace(i, params, held=False):
    rows = []
    for f, ref in [(v19, real19[i]), (v20, real16[i])]:
        x, y = f(site(i)(*params.T)).T
        a, b = np.array(ref).T
        loc = np.clip(np.searchsorted(x, a) - 1, 0, len(x) - 2)
        m = (y[loc + 1] - y[loc]) / (x[loc + 1] - x[loc])
        err = (y[loc] + m * (a - x[loc]) - b) / np.hypot(m, 1)
        rows.extend(err[[0, -1]] if held else err[1:-1])
    return np.array(rows)


def fit_line(i, H):
    origin = np.array(ridges[i])
    xyz = site(i)

    # Hold the ground footprint of the street edge while allowing
    # the two bend points to move along the ridge.
    def err(v):
        p = v.reshape(-1, 3)
        diff = (p - origin) / [0.108, 0.099, 0.086]
        if i:
            diff[1, 0] *= 0.58
            diff[0, 2] *= 0.58
        return np.r_[trace(i, p) / 3.225, diff.ravel()]

    solution = least_squares(err, origin.ravel(), loss="soft_l1").x.reshape(-1, 3)
    points = xyz(*solution.T)
    for x, y, z in points:
        j, k = np.rint(([x, z] - np.array([-466, -153])) / 0.034 - 0.5).astype(int)
        assert H[k, j] > 18 or k > 1723
    return solution


def runs(H):
    out = []
    rms = lambda x: np.round(np.mean(x * x) ** 0.5, 2)
    for i in range(3):
        knots = fit_line(i, H)
        print(
            "ridge",
            i,
            "calibration",
            rms(trace(i, knots)),
            "independent ends",
            rms(trace(i, knots, True)),
            "px",
        )
        print(knots.round(3))
        print(trace(i, knots, True).round(2))
        out.append(knots.round(5).tolist())
    return out


# All dimensions are metres. L20 resolves the three apertures on an
# L-shaped cap and the two aerial brackets beside the rear chimney.
caps = {
    "square": (
        [-373.60, -100.75, 23.548, 0.481, 0.513, 0.151],
        [[856, 2337], [895, 2330], [894, 2344], [853, 2351]],
        [[1552, 2322], [1589, 2321], [1599, 2334], [1563, 2337]],
    ),
    "double": (
        [-364.47, -100.54, 24.127, 0.627, 0.853, 0.139],
        [[958, 2545], [1025, 2528], [1036, 2563], [966, 2579]],
        None,
    ),
    "elbow": (
        [-369.294, -104.235, 24.042, 1.174, 0.723, 0.153],
        [[1203, 2324], [1253, 2315], [1322, 2328], [1219, 2348]],
        None,
    ),
    "brick": (
        [-373.03, -109.61, 24.537, 0.441, 0.416, 0.146],
        [[1532, 2135], [1557, 2130], [1567, 2137], [1538, 2141]],
        None,
    ),
    "mast": (
        [-367.96, -108.21, 24.456, 0.665, 0.664, 0.133],
        [[1597, 2262], [1637, 2254], [1648, 2262], [1605, 2276]],
        None,
    ),
}


def cap_shape(key, params):
    x, z, h, w, d, r = params
    o, U, N = local(x, z, r)
    edge = np.array([[-1.0, -1], [1, -1], [1, 1], [-1, 1]])
    if key == "elbow":
        edge[1, 0] = -0.031
    return (
        np.array(o) + [0, h, 0] + edge[:, :1] * w * 0.5 * U + edge[:, 1:] * d * 0.5 * N
    )


def mouths():
    results = {}
    for key, (initial, ref16, ref19) in caps.items():

        def error(v, key=key, ref16=ref16, ref19=ref19, initial=initial, report=False):
            q = cap_shape(key, v)
            a = v20(q) - ref16
            if ref19 is not None:
                a = np.concatenate((a, v19(q) - ref19), axis=0)
            if report:
                return np.sqrt(np.mean(np.sum(a * a, axis=1)))
            return np.r_[
                a.ravel() / 5.31,
                (v - initial) / [0.099, 0.148, 0.135, 0.083, 0.159, 0.075],
            ]

        fitted = least_squares(error, initial, loss="soft_l1").x
        print(key, fitted.round(3), round(error(fitted, report=True), 2))
        results[key] = fitted.round(5).tolist()
    return results


def space(i, p):
    a, b = np.array(axes[i])
    t = b - a
    t /= np.linalg.norm(t)
    n = t[::-1] * [-1, 1]
    v = p[..., [0, 2]] - a
    return np.stack((v @ t, v @ n, p[..., 1]), -1)


def capture(pts, newer):
    if newer:
        return R19[:3], view_rays(R19, pts)
    return p[:3], view_rays(p, np.array(pts) * 1920.0 / 4839, [960, 600])


def intersect(i, pts, newer, slope, intercept, tilt=0.0):
    o, d = capture(pts, newer)
    a = space(i, o)
    r = space(i, d + o) - a
    n = np.array([tilt, slope, 1])
    return a + r * ((intercept - a @ n) / (r @ n))[:, None]


# Seam intersections measured from V0. The rectified camera is kept
# fixed. Coordinates remain subpixel in the shader. The apparent pitches
# are estimates; the direct hip sample in L20 is separate from the gables.
tileSets = [
    [
        [1286.487, 2350.643],
        [1508.676, 2344.824],
        [1517.325, 2401.438],
        [1293.62, 2404.912],
    ],
    [
        [1422.140, 2476.461],
        [1645.762, 2473.545],
        [1663.915, 2552.396],
        [1436.448, 2557.607],
    ],
    [
        [1409.520, 2685.125],
        [1659.815, 2676.969],
        [1678.163, 2771.470],
        [1427.867, 2778.456],
    ],
]
laps = [[17, 3, 1.21, 22.45], [15, 3, 1.083, 22.56], [14, 3, 0.993, 22.40]]


def course(i, quad):
    width, rows, slope, crest = laps[i]
    x = intersect(i, quad, True, slope, crest)
    a = (x[1, 0] - x[0, 0]) / width
    b = np.linalg.norm(x[2] - x[1]) / rows
    print(f"tile {i}, {a * 1000:.1f} mm wide, {b * 1000:.1f} mm lap")
    assert 0.173 < a < 0.193 and 0.247 < b < 0.351
    return [float(a * width), float(b * rows)]


# Foremost hatch appears in both oblique views. The larger frame is
# foreshortened and visible in L20 and IPR only. Use one tilted plane
# per window so all panes are coplanar. Its bevel projects above the tiles.
small19 = [[1569, 2817], [1622, 2815], [1635, 2877], [1582, 2879]]
small16 = [[573, 2888], [643, 2869], [640, 2931], [569, 2952]]
large16 = [[1152, 2624], [1329, 2574], [1368, 2806], [1184, 2871]]


def shape_window(par):
    u, d, y, w, h, dip, fall = par
    a = np.array([np.cos(dip), np.sin(dip), 0])
    b = np.array(
        [-np.sin(dip) * np.cos(fall), np.cos(dip) * np.cos(fall), -np.sin(fall)]
    )
    e = np.array([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]])
    return np.array([u, d, y]) + e[:, 0:1] * a * w + e[:, 1:2] * b * h


def fit_window(start, targets, sigma):
    def error(p, summary=False):
        q = site(2)(*shape_window(p).T)
        rows = np.concatenate([project(q) - expected for project, expected in targets])
        if summary:
            return np.sqrt(np.mean(np.sum(rows**2, axis=1)))
        # Very narrow stereo baseline. Without the IPR height constraint
        # the small hatch would hover several decimetres above the tiles.
        expected = 22.40 - 0.944 * p[1] if len(targets) == 2 else 22.213 - 0.982 * p[1]
        return np.r_[
            (p[2] - expected) / 0.023,
            rows.ravel() / sigma,
            (p - start) / [0.132, 0.06, 0.093, 0.056, 0.106, 0.045, 0.05],
        ]

    par = least_squares(error, start, loss="huber", f_scale=1.75).x
    print("sky window", par.round(4), "fit", round(error(par, True), 2))
    return par.round(6).tolist()


def measure(folder):
    H = np.load(folder / "height.npz")["y"] * 0.001
    knots = runs(H)
    tiles = [course(i, q) for i, q in enumerate(tileSets)]
    out = {
        "caps": mouths(),
        "ridges": knots,
        "axes": axes,
        "tileSets": tileSets,
        "courses": np.round(tiles, 6).tolist(),
        "single": fit_window(
            [3.936, 1.391, 21.158, 0.535, 0.641, -0.03, 0.79],
            [(v20, small16), (v19, small19)],
            7.8,
        ),
        "eight": fit_window(
            [9.60, 1.269, 21.137, 1.791, 2.777, -0.065, 0.795], [(v20, large16)], 6.45
        ),
    }
    return out


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    geometry = measure(args.folder)
    (args.out / "forefield.json").write_text(json.dumps(geometry, indent=1) + "\n")
    for name, plate, rect in [
        ("saffron", PLATE19, (1148, 1934, 772, 954)),
        ("summer", PLATE16, (0, 1970, 1904, 1054)),
    ]:
        path = args.folder / "tower" / Path(plate["file"]).name
        assert hashlib.sha256(path.read_bytes()).hexdigest() == plate["sha256"]
        subprocess.run(
            [
                "cwebp",
                "-quiet",
                "-q",
                "96",
                "-crop",
                *map(str, rect),
                str(path),
                "-o",
                str(args.out / (name + ".webp")),
            ],
            check=True,
        )


if __name__ == "__main__":
    run()
