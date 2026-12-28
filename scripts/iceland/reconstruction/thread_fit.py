"""Model the turning summer branch against the static side wall and #32.

Run thread-scan.cjs first. All pixels refer to the registered 960x540 crop
of Lee Vilenski's photograph. The nine abscissas are a manual centre line
through the spray, not depth observations. We constrain the trajectory in
the image plane and the near side of real triangles, and regularise its
width and second derivative. Horizontal offsets are approximated in
summerThread() with end conditions and a final shoulder clearance.
No geometry or reference data is modified by this diagnostic.
"""

import json
from pathlib import Path

import numpy as np
from plunge_depth import raster as raster_faces
from scipy.interpolate import CubicSpline
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares

D = Path("work/thread24")
web = Path(__file__).resolve().parents[3] / "web/iceland"
projection = np.array(json.loads((web / "chute-caps.json").read_text())["projection"])
measurements = json.loads((D / "jets.json").read_text())


def uv(p):
    q = np.asarray(p) @ projection[:, :3].T + projection[:, 3]
    return (2.0 / 3.0) * q[:, :2] / q[:, 2:]


pitch = 0.006
origin = np.array([-13.8, 10.45])


def raster():
    return raster_faces(D / "rocks.bin", origin, pitch, 900, 1560)


z = raster()
q = [(n, np.asarray(p)) for n, p in measurements["wet"] if n < -10.3]


def face(n, h):
    idx = (np.stack([n, h]) - origin.reshape(2, *[1] * n.ndim)) / pitch
    return map_coordinates(z, idx[::-1], order=1, mode="nearest")


ages = np.arange(49) / 48
T = np.array([0, 0.08, 0.164, 0.25, 0.337, 0.421, 0.556, 0.775, 1])
Y = np.array([275, 296, 324, 352, 384, 417, 445, 468, 501])
X = np.array([166, 154, 148, 135, 129, 142, 137, 148, 153])
loc = np.array([p[:, :3] for n, p in q])
axis = loc.mean(0)


def project(p):
    x, y = uv(p).T
    a = np.interp(Y, y, x)
    return a


def shape(params):
    d = np.zeros((len(T), 2))
    d[1:-1] = params[: len(T[1:-1]) * 2].reshape(-1, 2)
    offset = CubicSpline(T, d, bc_type=((1, np.zeros(2)), (1, np.zeros(2))))(ages)
    width = CubicSpline(T, np.r_[1, params[-7:], 1], bc_type="clamped")(ages)
    p = loc.copy()
    p[:, :, :2] = (
        axis[:, :2] + offset + (p[:, :, :2] - axis[:, :2]) * width[None, :, None]
    )
    return p


def constraints(p):
    e, n, h = np.moveaxis(p, 2, 0)
    safet = np.clip(0.029 + 0.066 * ages + 0.036 * ages**2, 0.0, 0.09)
    safet = safet * (1 - np.clip((ages - 0.5) * 7, 0.0, 1))
    return e - face(n, h) - safet


def loss(params):
    p = shape(params)
    mid = p.mean(0)
    x = project(mid)
    err = constraints(p)
    band = np.maximum(0, 0.48 - params[-7:])
    accel = np.diff(mid[:, :2], n=2, axis=0) / (0.02735**2)
    weightacc = np.where(ages[1:-1] < 0.39, 0.48, 1.0)
    vel = np.diff(mid[:, :2], axis=0) / 0.02735
    crawl = np.minimum(0, vel[:, 0] - 0.11)
    return np.r_[
        ((x - X) / 7),
        params[:-7] / 0.24,
        (params[-7:] - [0.74, 0.52, 0.73, 1.17, 1.31, 1.04, 0.85]) / 0.14,
        band / 0.021,
        np.minimum(0, err[:, 1:26]).ravel() / 0.007,
        np.ravel(accel[:34] * weightacc[:34, None]) / 78,
        np.ravel(vel[:, :2]) / 44,
        crawl[:21] / 0.22,
    ]


def spray_clearance():
    """Check the visible part of the ballistic arcs at 5 ms intervals.

    The sampled wall includes the bridge embankment, the bed and all
    overhangs. It sees east-facing extremal depth, not a height field.
    Also check five launch perturbations between the two shader limits.
    """
    beads = np.asarray(measurements["beads"])
    x, h, n, vx, drop, vn, _, random, _, size, lift = beads.T
    assert np.max(abs(h - drop - 10.86)) < 1e-5
    life = np.where(vx > 0, 0.142 + 0.067 * random, 0.164 + 0.113 * random)
    stop = (lift + np.sqrt(lift**2 + 19.62 * drop)) / 9.81
    assert np.all(life < stop)
    times = np.minimum(life[:, None], np.arange(0, 0.284, 0.005))
    height = h[:, None] + times * (lift[:, None] - 4.905 * times)
    margin = np.full_like(x, 100.0)
    for gust in np.linspace(-1, 1, 7):
        east = -x[:, None] - (vx[:, None] + 0.037 * gust) * times
        north = n[:, None] + (vn[:, None] - 0.058 * gust) * times
        assert north.min() > -13.8 and north.max() < -8.7
        gap = east - face(north, height) - size[:, None]
        margin = np.minimum(margin, gap.min(axis=1))
    print(
        "spray paths",
        len(x),
        "minimum horizontal clearance after radius",
        round(margin.min(), 4),
        "m",
    )
    if margin.min() <= 0:
        print("blocked", int(np.sum(margin <= 0)), beads[np.argmin(margin)].round(4))
        raise ValueError("Visible spray intersects wall")


if __name__ == "__main__":
    a = np.r_[np.zeros(14), np.ones(7) * 0.92]
    print("before", project(axis).round(1))
    m = least_squares(loss, a, x_scale="jac", max_nfev=41, ftol=1e-5, xtol=1e-5)
    print("after", project(shape(m.x).mean(0)).round(1))
    print(np.c_[T[1:-1], m.x[:14].reshape(-1, 2), m.x[-7:]].round(3))
    print("clear", constraints(shape(m.x))[:, 1:24].min(axis=0).round(3))
    current = loc.copy()
    current[:, :, :2] += np.array([p[:, 4:] for _, p in q])
    before = project(axis)
    after = project(current.mean(0))
    print("runtime", after.round(1))
    print(
        "absolute centre error, px", np.mean(abs(before - X)), np.mean(abs(after - X))
    )
    print(
        "runtime min wall distance by age [m]",
        (current[:, :, 0] - face(current[:, :, 1], current[:, :, 2]))
        .min(0)[1:24]
        .round(3),
    )
    spray_clearance()
