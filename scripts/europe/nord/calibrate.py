"""Fit the seven altar cameras, glass and floor independently.
The source dimensions are those of legible upright copies, not EXIF.
No vegetation, furniture or visitors enter the least-squares solution.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from archinto import here, strips, sites, step, unpack, names, render, rms, axes
from inscription import stations
import lights


def floorcam():
    # This is a pose relative to the rectified plane, NOT a second
    # survey of its dimensions. The XY points form a synthetic grid.
    _, toimage = stations()
    v, u = np.mgrid[0:1:8j, 0:1:6j].reshape(2, -1)
    target = toimage(np.c_[u * 661 - 318, (19 + 931 * v) * 1374 / 960 - 778])
    xyz = np.c_[82.515 + 1.306 * u, np.zeros(len(u)), -34.179 + 1.881 * v]
    q = np.all((target > 0) & (target <= [960, 1280]), axis=1)
    xyz = xyz[q]
    target = target[q]

    def err(c):
        r = render(xyz, c) - target
        return np.r_[
            r.ravel(),
            (c[1] - 1.49) / 0.38,
            (c[6] - 1378) / 262,
            (c[7] - 480) / 8,
            (c[8] - 640) / 10,
            c[9] / 0.041,
        ]

    c = least_squares(
        err,
        [83.53, 1.633, -32.4, 3.53, -1.121, -0.365, 1128, 480, 640, -0.045],
        x_scale="jac",
        loss="soft_l1",
    ).x
    return xyz, target, c


def samples(p, i):
    wall, glass = [], []
    for key, fn, data, _ in sites:
        if len(data) > i and data[i]:
            wall.append((fn(p), data[i]))
    if i < len(strips):
        for j, row in enumerate(strips[i]):
            for a, t in enumerate(row):
                for k in range(2):
                    glass.append(
                        (
                            [(a - 1.5) * p.span + (k - 0.5) * p.clear, p.sill + j * p.pitch, -p.back],
                            t[k * 2 : 2 * k + 2],
                        )
                    )
    return wall, glass


def frame(c, groups, origin=0, clear=False):
    eye = c.copy()
    eye[:3] += origin
    # A, E and F were photographed beside the pier. The mesh's walk
    # clearance includes the radius of the visitor, so move to the
    # nearest accessible position and aim at the original focus plane.
    pinhole = eye.copy()
    pinhole[9] = 0
    if clear:
        fwd = axes(eye[3:6])[0]
        delta = (-37.93 - eye[2]) / fwd[2]
        target = eye[:3] + fwd * delta
        pinhole[0] = max(pinhole[0], 80.53)
        x, y, z = target - pinhole[:3]
        pinhole[3] = np.arctan2(x, z)
        pinhole[4] = np.arctan2(y, np.hypot(x, z))
    # The scene uses a rectilinear projection. Re-fit the pinhole
    # with tight camera priors to minimise the displacement caused by
    # omitting the radial distortion and by the visitor clearance.
    X, pixels = map(np.asarray, zip(*(a for data in groups.values() for a in data)))
    sigma = np.r_[0.041, 0.015, 0.056, 0.011, 0.012, 0.013, pinhole[6] * 0.024, 9.0, 9.0]

    def residual(a):
        return np.r_[((render(X + origin, np.r_[a, 0]) - pixels) / 2).ravel(), (a - pinhole[:9]) / sigma]

    low = np.full(9, -np.inf)
    if clear:
        low[0] = 80.52
    pinhole[:9] = least_squares(
        residual,
        pinhole[:9],
        x_scale="jac",
        loss="soft_l1",
        f_scale=2.0,
        bounds=(low, np.inf),
        max_nfev=110,
    ).x
    stats = {}
    for key, points in groups.items():
        if not points:
            continue
        xyz, xy = map(np.asarray, zip(*points))
        stats[key] = dict(
            count=len(points),
            rms=round(rms(render(xyz + origin, eye) - xy), 4),
            threeRms=round(rms(render(xyz + origin, pinhole) - xy), 4),
        )
    return dict(camera=eye.round(11).tolist(), pinhole=pinhole.round(11).tolist(), **stats)


def calc(solution):
    p, c = unpack(solution.copy())
    c[:, 3] += np.pi
    origin = np.r_[83.2 - p.axis, 0.0, -38.4]
    views = {}
    for i, name in enumerate(names):
        wall, glass = samples(p, i)
        views[name + ".jpg"] = frame(c[i], dict(altar=wall, leads=glass), origin, True)
    v = lights.fit()
    xyz, xy = lights.obs(v)
    cam = v[5:].copy()
    cam[7:9] += [588, 97]
    offset = np.r_[origin[0], p.sill - lights.shelf, origin[2] - p.back]
    views["sg63-1920.jpg"] = frame(cam, dict(leads=list(zip(xyz, xy + [588, 97]))), offset)
    xyz, xy, cam = floorcam()
    views["bur3-960.jpg"] = frame(cam, dict(reprojection=list(zip(xyz, xy))))
    return dict(
        solution=solution.tolist(),
        measures={k: round(v, 7) for k, v in vars(p).items()},
        levels=lights.levels(v).round(7).tolist(),
        lightFit=v.round(10).tolist(),
        views=views,
    )


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--solution", type=Path, help="optional .npy from archinto.py")
    args = cli.parse_args()
    result = calc(np.load(args.solution) if args.solution else step())
    for name, v in result["views"].items():
        print(name, v["pinhole"][:3], list(v.values())[2:])
    (here / "survey.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    run()
