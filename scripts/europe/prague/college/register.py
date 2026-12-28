"""Reproduce the S51 entrance camera and check independent S20 wall marks.

S20 supplies the place and width of the hidden entrance relative to the
palace's windows. S51 supplies its profile and proportions. The camera is
constrained to an eye height of 1.63 m, 24 mm equivalent before cropping.
Pixel errors report image registration, not independent ground survey.
"""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
A, B = np.array([[-544.86781, -152.74855], [-531.37607, -145.66924]])
D = (B - A) / np.linalg.norm(B - A)
RIGHT = np.array([D[0], 0, D[1]])
OUT = np.array([-D[1], 0, D[0]])
HEIGHT = 11.47287 + 1.63
FRAME = [960, 1068]


def point(u, v, d):
    return np.array([A[0], 29 - v / 45.1, A[1]]) + RIGHT * ((u - 22.55) / 45.1) + OUT * d


def pose(p):
    u, d, yaw, pitch, roll, fov, sx, sy = p
    eye = point(u, (29 - HEIGHT) * 45.1, d)
    g = RIGHT * np.sin(yaw) - OUT * np.cos(yaw)
    vel = g * np.cos(pitch) + [0, np.sin(pitch), 0]
    ax = np.cross(vel, [0, 1, 0])
    ax /= np.linalg.norm(ax)
    up = np.cos(roll) * np.cross(ax, vel) + np.sin(roll) * ax
    a = lambda x: x.tolist()
    return {
        "eye": a(eye),
        "target": a(eye + vel * 5),
        "up": a(up),
        "w": FRAME[0],
        "h": FRAME[1],
        "fov": float(fov),
        "shift": float(sy),
        "hShift": float(sx),
    }


def project(q, xyz):
    eye = np.asarray(q["eye"])
    f = np.asarray(q["target"]) - eye
    f = f / np.linalg.norm(f)
    right = np.cross(f, q["up"])
    right /= np.linalg.norm(right)
    up = np.cross(right, f)
    h, w = q["h"], q["w"]
    a = np.stack((right, -up), 1)
    rel = np.asarray(xyz) - eye
    center = np.array([w / 2 * (1 - q["hShift"]), h / 2 * (1 - q["shift"])])
    return center + rel @ a / (rel @ f[:, None]) * h / 2 / np.tan(np.deg2rad(q["fov"] * 0.5))


# Native 1920 by 2136 px. The two planes differ by 189 mm.
FIT = np.array(
    [
        [145.25, 704.6, -0.16, 285, 923],
        [254.75, 704.6, -0.16, 1623, 887],
        [145.25, 781.2, -0.16, 302, 1822],
        [254.75, 781.2, -0.16, 1628, 1784],
        [200, 791.2, -0.16, 959, 1945],
        [200, 662.5, -0.16, 940, 383],
        [145.25, 704.6, 0.029, 253, 914],
        [254.75, 704.6, 0.029, 1664, 883],
        [200, 662.5, 0.029, 938, 339],
        [200, 648.5, 0.029, 924, 152],
        [131.25, 704.6, 0.029, 57, 930],
        [268.75, 704.6, 0.029, 1838, 885],
    ]
)
# The plates and the central division were not used to solve the camera.
CHECK = np.array(
    [
        [144.6, 650.9, 0.159, 174, 189],
        [253.8, 650.8, 0.159, 1664, 146],
        [199, 702.4, -0.112, 941, 882],
        [200, 788.7, -0.17, 963, 1927],
        [177, 709, -0.136, 663, 964],
        [221.5, 709, -0.136, 1226, 943],
    ]
)


def differences(q, marks):
    return project(q, [point(*r[:3]) for r in marks]) - marks[:, 3:] / 2


def rms(errors):
    return float(np.sqrt(np.mean(np.sum(errors * errors, axis=1))))


def fit():
    origin = np.array([200, 3.15, 0.0, -0.04, 0.018, 61.0, 0, 0])
    scale = np.array([9, 0.32, 0.09, 0.071, 0.04, 4.0, 0.055, 0.095])

    def loss(p):
        return np.r_[differences(pose(p), FIT).ravel() / 6.5, (p - origin) / scale]

    # Keep the full precision during numerical differentiation.
    p = least_squares(loss, origin, diff_step=1e-4, xtol=1e-11).x
    return pose(p)


def corner():
    # S20 uses 40 corners in ten openings, measured from (1650,2560)
    # in the 3840 px photo. The advertisement column cannot move this fit.
    image = np.float32(
        [
            [325, 248],
            [363, 222],
            [363, 357],
            [328, 361],
            [267, 295],
            [292, 273],
            [292, 397],
            [261, 407],
            [184, 356],
            [215, 332],
            [215, 440],
            [184, 457],
            [127, 396],
            [151, 380],
            [151, 494],
            [127, 502],
            [88, 436],
            [108, 419],
            [108, 516],
            [86, 528],
            [85, 660],
            [106, 644],
            [107, 754],
            [85, 756],
            [129, 642],
            [151, 627],
            [151, 737],
            [129, 744],
            [190, 606],
            [216, 599],
            [216, 723],
            [190, 728],
            [256, 575],
            [289, 558],
            [289, 695],
            [256, 710],
            [328, 550],
            [364, 531],
            [364, 678],
            [328, 689],
        ]
    )
    grid = []
    for y, z, xs in [
        (327, 401, [[563, 609], [458, 511], [335, 388], [221, 274], [119, 173]]),
        (503, 585, [[111, 157], [210, 255], [328, 382], [453, 505], [557, 606]]),
    ]:
        for a, b in xs:
            grid.extend([[a, y], [b, y], [b, z], [a, z]])
    H, _ = cv2.findHomography(image, np.float32(grid))
    rect = lambda xy: cv2.perspectiveTransform(np.float32([xy]), H)[0]
    width = float(np.linalg.norm(rect([[108, 900], [153, 900]])[0] - rect([[108, 900], [153, 900]])[1]))
    # Independent window calibration of plaques and crown in the oblique
    # image. Thick frames and occluded edges make this a secondary check.
    checks = rect([[104, 829], [152, 826], [128, 846], [201, 854], [297, 819]])
    refs = np.array([[144.6, 650.9], [253.8, 650.8], [200, 662.5], [351.5, 675.0], [502.5, 663.0]])
    delta = rms(checks - refs)
    return {
        "windowRms": rms(rect(image) - grid),
        "millimetresRms": delta * 1000 / 45.1,
        "fiveGridRms": delta,
        "width": width / 45.1,
    }


def run():
    q = fit()
    d = differences(q, FIT)
    held = differences(q, CHECK)
    print("S51 RMS in a 960 px frame", rms(d), rms(held), np.round(held, 2).tolist())
    print("S20", corner())
    return q


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    q = run()
    out = HERE / "door.json"
    if args.write:
        out.write_text(json.dumps(q, indent=2) + "\n")
    assert out.is_file()
    old = json.loads(out.read_text())
    assert np.max(np.abs(differences(old, FIT) - differences(q, FIT))) < 0.045
    print(out.read_text())
