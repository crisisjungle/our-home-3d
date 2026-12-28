"""Fit the July hillside skyline and report image-space fence and pole checks."""

from pathlib import Path
import argparse
import hashlib
import json
import sys
import cv2
import numpy as np
from scipy.ndimage import median_filter
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.dont_write_bytecode = True
from geo import Ground, ROOT
from municipal import params, shot

data = json.loads((HERE / "slope-marks.json").read_text())
sources = json.loads(
    (ROOT / "scripts/iceland/reconstruction/log22/sources.json").read_text()
)
views = json.loads((HERE / "slope-views.json").read_text())
g = Ground(True)
eye = np.array(data["eye"])
marks = np.asarray(data["marks"])
cv2.setNumThreads(1)


def camera(eye, d, roll, f, x, y):
    d = d / np.linalg.norm(d)
    r = np.cross(d, [0.0, 0.0, 1.0])
    r = r / np.linalg.norm(r)
    u = np.cross(r, d)
    r, u = r * np.cos(roll) + u * np.sin(roll), u * np.cos(roll) - r * np.sin(roll)
    p = np.array([r * f + x * d, -u * f + y * d, d])
    return np.column_stack((p, -p @ eye))


def project(p, xyz):
    v = xyz @ p[:, :3].T + p[:, 3]
    return v[:, :2] / v[:, 2:]


def skyline():
    # The upper 738 bands contain only sky. Detect the first non-blue
    # band below each column. Use robust loss around the far-right shoulder.
    source = next(r for r in sources if r["name"] == "#141")
    path = Path(source["path"])
    if hashlib.sha256(path.read_bytes()).hexdigest() != source["sha256"]:
        raise ValueError("Unexpected #141 original")
    b, _, r = np.moveaxis(cv2.imread(str(path)).astype("f"), -1, 0)
    return median_filter(np.argmax((b < r + 25)[738:], axis=0) + 738, 7)


def horizon():
    ang, d = np.meshgrid(np.arange(-0.65, 1, 0.001), np.arange(26.0, 2330.0, 2.0))
    e, n = d * np.sin(ang) + eye[0], d * np.cos(ang) + eye[1]
    h = g.height(e, n)
    i, j = ((h - eye[2]) / d).argmax(0), np.arange(e.shape[1])
    return np.c_[e[i, j], n[i, j], h[i, j]]


def fit():
    Y = skyline()
    XYZ = horizon()
    u = np.arange(55, 3950, 5)

    def lens(par):
        yaw, pit, roll, f = par
        d = np.array(
            [np.sin(yaw) * np.cos(pit), np.cos(yaw) * np.cos(pit), np.sin(pit)]
        )
        return camera(eye, d, roll, f, 2016.0, 1512.0)

    def err(par):
        uv = project(lens(par), XYZ)
        return np.interp(u, uv[:, 0], uv[:, 1]) - Y[u]

    q = least_squares(err, np.array([0.23, 0.29, 0.0, 3010]), loss="soft_l1", f_scale=8)
    print(
        f"skyline {len(u)} columns, pixels p50, p90",
        np.percentile(np.abs(err(q.x)), [50, 90]).round(2),
    )
    print("yaw pitch roll in radians, focal length in px", q.x.round(5))
    return lens(q.x)


def compare(P, actual, old):
    # The first 15 stations are on the owner-gallery side, out of frame.
    # Nine higher picks may straddle two fences. Do not force them into
    # the model. Compare the foot of the fitted row to the old line only
    # over their common field of view.
    a = actual[15:]
    observed = marks[: len(a)]
    x, y, top = observed.T
    foot = project(P, a[:, :3])
    cap = project(P, a[:, :3] + np.c_[np.zeros_like(foot), a[:, 3]])
    projected = project(P, old)
    use = (x >= projected[0, 0]) & (x <= projected[-1, 0])
    prior = np.interp(x[use], projected[:, 0], projected[:, 1])
    residual = np.linalg.norm(foot - observed[:, :2], axis=1)
    visible = (foot - cap)[:, 1]
    print("fitted marks, not independent accuracy", len(a))
    print("base error px, p50 p90 max", np.percentile(residual, [50, 90, 100]).round(2))
    print(
        "upright height error px, p50 p90",
        np.percentile(np.abs(visible - y + top), [50, 90]).round(2),
    )
    print(
        "common horizontal range, count and median vertical discrepancy, old and new",
        int(use.sum()),
        round(float(np.median(abs(prior - y[use]))), 2),
        round(float(np.median(abs(foot[use, 1] - y[use]))), 2),
    )
    return foot, cap


def utility():
    # Each pole base is partly occluded. The possible locations describe
    # a corridor, not triangulated positions or confirmed utility records.
    cameras = {}
    for k, info in data["utility"].items():
        w = info["width"]
        h = w / 2
        dx, dy = info["roofOffset"]
        a = views["eves" + k][0]
        c = np.asarray(a[:3])
        cameras[k] = camera(
            c,
            a[3:6] - c,
            a[7],
            h * 0.5 / np.tan(np.deg2rad(a[6] / 2)),
            w * (0.5 + a[8]) + dx,
            h * (0.5 + a[9]) + dy,
        )
    p = cameras["99"]
    inv = np.linalg.inv(p[:, :3])
    c = -inv @ p[:, 3]
    n = np.arange(140.0, 521.0, 5)
    lines = []
    q = np.asarray(params["solution"])
    for x, y, _ in data["utility"]["99"]["observations"]:
        d = inv @ np.array([x, y, 1.0])
        top = c + (n - c[1])[:, None] / d[1] * d
        bottom = top.copy()
        bottom[:, 2] = g.height(*bottom[:, :2].T)
        lines.append((top, bottom))
        for j in ["36", "100"]:
            uv = project(cameras[j], top)
            print(
                f"projected arm in #{j} crop, range",
                np.round([uv.min(0), uv.max(0)], 1).tolist(),
            )
        for k in (806, 809):
            uv = shot(q, k, top)
            print(
                f"projected arm in DJI {k}, range",
                np.round([uv.min(0), uv.max(0)]).astype(int).tolist(),
            )
    return lines


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("probe", type=Path, help="JSON output from post-check.cjs")
    args = parser.parse_args()
    state = json.loads(args.probe.read_text())
    compare(fit(), np.array(state["stakes"]), np.array(state["lower"]))
    utility()
