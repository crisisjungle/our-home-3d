"""Estimate the position of Zairon's 960 × 752 Strebewek 10 view.

The dotted bays are ambiguous without a background. Try four adjacent
bays against the palace and print the preferred pose alongside the others.
This diagnostic does not overwrite roof.json.
"""
import json
import math
import numpy as np
from scipy.optimize import least_squares


def residual(camera, marks):
    x, y, z, tilt, pan, focal = camera
    right = np.array([-math.cos(pan), 0, math.sin(pan)])
    direction = np.array([math.sin(pan)*math.cos(tilt), -math.sin(tilt),
                          math.cos(pan)*math.cos(tilt)])
    up = np.cross(right, direction)
    delta = marks[:, :3]-[x, y, z]
    projected = focal*(delta @ np.stack([right, -up], axis=1))/(delta @ direction)[:, None]
    return projected+[480, 376]-marks[:, 3:]


def landmarks(c):
    # World XYZ and pixels from the top left corner. The top edge of the
    # palace is extended beyond the crop. Paired stone marks are approximate.
    return np.float64([
        (70.08, -1, 92.31, 146, 274), (70.08, 19.84, 92.31, 98, 56),
        (4.1, -1, 131.77, 689, 124), (4.1, 19.84, 131.77, 724, -34),
        (37, -1, 112.04, 430, 208), (37, 5.13, 112.04, 430, 162),
        (c+4.8, 26, 31.18, 322, 568), (c-4.8, 26, 31.18, 635, 568),
        (c+3.20, 29.38, 29.79, 379, 452), (c-3.20, 29.38, 29.79, 565, 452),
        (c+3.20, 25.85, 29.79, 376, 558), (c-3.20, 25.85, 29.79, 565, 558),
        (c+4.8, 38.1, 31.18, 275, 104), (c-4.8, 38.1, 31.18, 674, 104),
        (c+3.84, 34.44, 19.339, 271, 702), (c-3.84, 34.44, 19.339, 674, 702)
    ])


def solve(bay):
    c = 6.4+9.60*bay
    marks = landmarks(c)
    bounds = ([c-1.5, 38.5, 2, .181, -.25, 434], [c+1.5, 55, 21, 1.004, .25, 1496])
    fit = least_squares(lambda p: residual(p, marks).flatten(),
                        [c, 48.25, 9, .63, 0, 874], bounds=bounds,
                        loss='soft_l1', f_scale=12)
    x, y, z, t, a, f = fit.x
    err = residual(fit.x, marks)
    target = [x+math.sin(a)*math.cos(t)*20, y-20*math.sin(t), z+math.cos(a)*math.cos(t)*20]
    rms = np.sqrt(np.mean(np.square(err).sum(axis=1)))
    return rms, ['P176terrace', [x, y, z], target, 2*math.degrees(math.atan(376/f))]


if __name__ == '__main__':
    for bay in range(2, 6):
        rmse, pose = solve(bay)
        print(f'Bay {bay+1}, {rmse:.2f} px', json.dumps(pose))
