"""Check the lower edge against the existing walk controls and a
second, unmatched oblique view. The colour of one aperture in the
walk cannot determine the pose of a movable sash.
"""

import ast
import json

import numpy as np
from scipy.optimize import least_squares

from baseline import (
    HERE,
    PITCH,
    STEP,
    flat,
    image,
    local,
    pairs,
    pose,
    project,
    room,
    source,
    stats,
    unproject,
    write,
)


def screen(camera, q):
    eye = np.asarray(camera["eye"])
    forward = camera["target"] - eye
    forward /= np.linalg.norm(forward)
    side = np.cross(forward, camera["up"])
    side /= np.linalg.norm(side)
    up = np.cross(side, forward)
    w, h = camera["w"], camera["h"]
    f = h * 0.5 / np.tan(np.deg2rad(camera["fov"]) * 0.5)
    pts = room(q) - eye
    rays = pts @ np.stack([side, -up, forward], axis=1)
    return rays[:, :2] / rays[:, 2:] * f + [w * 0.5, h * 0.5]


def foot():
    # The marks were read by hand from the video player. Read the data
    # expression only, so replay never recalculates a neighbouring module.
    module = ast.parse((HERE.parent / "gospelFilm.py").read_text())
    controls = next(
        ast.literal_eval(x.value)
        for x in module.body
        if isinstance(x, ast.Assign) and getattr(x.targets[0], "id", "") == "raw"
    )
    cameras = json.loads((HERE.parent / "gospelFilm.json").read_text())
    results = {}
    for frame in controls:
        if "lights" not in frame:
            continue
        t = frame["t"]
        p = next(q for q in cameras if q["t"] == t)
        marks = np.asarray(frame["lights"])
        loc = np.c_[flat(np.c_[marks[:, 0], np.zeros(len(marks))]), np.zeros(len(marks))]
        px = screen(p, loc)
        error = np.linalg.norm(px - marks[:, 1:], axis=1)
        corners = np.array(
            [
                [-3 * PITCH + 0.061, 0.002, 0.019],
                [-2 * PITCH - 0.113, 0.002, 0.019],
                [-2 * PITCH - 0.113, STEP - 0.017, 0.019],
                [-3 * PITCH + 0.061, STEP - 0.017, 0.019],
            ]
        )
        results[t] = {
            "frame": [p["w"], p["h"]],
            "control_centres": len(marks),
            "projected_fourth": screen(p, corners).round(1).tolist(),
            "rms_px": round(np.sqrt(np.mean(error**2)), 3),
            "error_px": stats(error).tolist(),
            "link": p["source"],
        }
        assert results[t]["rms_px"] < 10.0
    print("Film", results)
    return results


def relocation():
    # The narrow 105 mm plate is almost planar. Its least-squares pupil
    # would collide with the model's choir pier. Project from the clear
    # side of that pier, retaining all image pixels in their original
    # order. The principal point of this equivalent camera is off-axis.
    # First remove lens distortion around the real principal point.
    # An equivalent pinhole must not also move the centre of distortion.
    p = pose(3)
    p[9] = 0.0
    h, w = image(source(3)).shape[:2]
    x, y = np.meshgrid(np.linspace(0, w - 1, 14), np.linspace(0, h - 1, 10))
    points = np.c_[x.ravel(), y.ravel()]
    plane = unproject(p, points)
    initial = p.copy()
    initial[0] = -2.94
    initial[2] = 7.08

    def prior(q):
        x, _, z = room(q[:3])
        return np.maximum(0.0, [2.24 - np.hypot(x - 140.0, z - 4.18769), min(141.36 - x, 8.86 - z)]) / 0.001

    def err(q):
        return project(q, plane) - points

    def cost(q):
        sd = np.r_[0.74, 0.089, 0.009, 0.32, 0.45, 0.16, w * 0.61, w * 0.211, h * 0.333, 1e-9]
        return np.r_[err(q).ravel() / 3.8, (q - initial) / sd, prior(q)]

    opt = least_squares(cost, initial, x_scale="jac", max_nfev=500)
    equivalent = opt.x
    equivalent[9] = 0
    spread = stats(np.linalg.norm(err(equivalent), axis=1))
    assert spread[1] < 2.0
    print("Equivalent", room(equivalent[:3]), spread)
    return {"camera": equivalent.round(10).tolist(), "difference_px": spread.tolist()}


def compare(code):
    # Darafsh photo 19 is a separate 18 mm exposure from the side. The
    # painted panes use neither this plate nor its image coordinates.
    a = source(code)
    b = source(29)
    _, u, v = pairs(a, b, 2560, 2592, 0.80, 14)
    A = unproject(pose(code), u * image(a).shape[1] - 0.5)
    B = unproject(pose(29), v * image(b).shape[1] - 0.5)
    keep = (np.abs(A[:, 0]) < 4.71) & (A[:, 1] > 0.0) & (A[:, 1] < 12.8)
    distances = np.linalg.norm((A - B)[keep], axis=1)
    print("Separate view", code, stats(distances * 1000))
    assert len(distances) > 65 and np.median(distances) < 0.05
    return stats(distances * 1000).tolist()


def stay():
    # Three points on the dark line in Zairon 65, resized to 500 pixels
    # wide. The hanging painting covers the end at the left of the plate.
    marks = np.array([[209.0, 81.35], [293.0, 94.52], [376.0, 106.32]])
    p = pose(65)
    scale = 500 / image(source(65)).shape[1]

    def test(a):
        xs, zs = np.asarray([a, [136.781565, 19.2]]).T

        def residual(h):
            q = local(np.c_[xs, np.full(2, h[0]), zs])
            uv = project(p, q[:, :2], q[:, 2]) * scale
            assert np.ptp(uv[:, 0]) > np.ptp(marks[:, 0])
            line = np.polyfit(uv[:, 0], uv[:, 1], 1)
            return np.polyval(line, marks[:, 0]) - marks[:, 1]

        r = least_squares(residual, [23.74])
        return {
            "height": round(r.x.item(), 5),
            "error_px": r.fun.round(3).tolist(),
            "at23_74_px": residual([23.74]).round(3).tolist(),
        }

    a = test([134.4, 9.6])
    b = test([149.684, 7.421359])
    assert np.max(np.abs(a["error_px"])) < 4.0
    assert np.max(np.abs(b["error_px"])) > 40
    return {"plate_width": 500, "marks": marks.tolist(), "transverse": a, "diagonal": b}


if __name__ == "__main__":
    write(
        "validation",
        {"film": foot(), "detail": relocation(), "separateView_mm": {32: compare(32)}, "stay": stay()},
    )
