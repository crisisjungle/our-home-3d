"""Register two reference frames and the CC0 west elevation photograph.

Requires OpenCV and NumPy. Source precision is limited to manually read
pixels, estimated camera height, unknown lens corrections and a simplified
model. Residuals are in image pixels, never survey errors in metres.
"""
import argparse
import json
from math import degrees, atan
from pathlib import Path
import numpy as np
import cv2 as cv

# x east, y up, z south, u right, v down. Image and terminal coordinates
# are public observations of the building. The two shot IDs in CREDITS
# identify the source and authors of the respective videos.
# Amazing Aerial / Storyblocks 358264346, t=12.70 s, 640 x 360.
WEST = [
    (-2.9, 0, -32.96, 233, 271), (-2.9, 0, 32.96, 490, 271),
    (-.16, 0, 0, 360, 271), (-.16, 10.30, 0, 360, 232),
    (-.2, 0, -23.28, 270, 271), (-.2, 0, 23.105, 451, 271),
    (-.2, 0, -13.82, 306, 271), (-.2, 0, 13.66, 414, 271),
    (-.2, 32.67, 0, 360, 150), (-.2, 43.84, 0, 360, 107),
    (97.6, 108.5, 0, 345, 4),
]
# Never included in the solve. These six corners belong to the G1,
# G10, G12, G13, G16 and G17 pinnacles of the west front.
WEST_CHECK = [
    (-1.87, 62.77, -9.18, 322, 33), (-1.87, 62.77, 9.18, 396, 32),
    (-1.87, 53.17, -18.66, 286, 69), (-1.87, 53.17, 18.66, 433, 68),
    (-1.87, 43.85, -31.46, 239, 105), (-1.87, 43.85, 31.46, 482, 105),
]
# Kmeel / Pexels 12498404, t=0.16 s, downsampled to 942 x 530.
# The outer archivolt and the dark sill are visible in seven windows.
SOUTH = [
    (6.4 + 9.6 * j, y, 29.96, u, v)
    for y, row in [
        (22.22, [(256, 247), (320, 259), (375, 270), (417, 278), (453, 285), (485, 290), (513, 295)]),
        (5.37, [(243, 369), (311, 369), (369, 369), (413, 369), (451, 369), (484, 369), (514, 369)]),
    ]
    for j, (u, v) in enumerate(row)
] + [
    (-2.88, 0, 32.91, 164, 423), (-2.88, 0, -32.91, 86, 389),
    (76.44, 0, 40.52, 584, 405), (118.82, 0, 40.52, 664, 403),
]
SOUTH_CHECK = [
    (97.6, 108.5, 0, 500, 84), (-1.87, 62.77, 9.18, 196, 43),
]

# Skarkkai, Milan-duomo-front-facade.jpg scaled from 3888 x 2592 to
# 960 x 640. The image is also the source of the wall colour atlas so
# these are observations of registration, not a blind geometry test.
PHOTO = [
    (x, y, z, u, v)
    for z, us, vs in [
        (-23.255, (214.5, 217, 222), (577, 508, 450)),
        (-13.819, (313, 313.5, 318), (577, 508, 450)),
        (0, (455.9, 456, 456), (577, 472, 381)),
        (13.659, (599, 598, 594), (576, 507, 449)),
        (23.115, (696, 694, 687), (576, 507, 447)),
    ]
    for x, y, u, v in zip((-.15, -.15, -.39), (0, 6.9, 12.964) if z else (0, 10.3, 20.094), us, vs)
] + [
    (-.32, 22.261, -13.819, 322, 361), (-.32, 32.815, 0, 455.8, 267),
    (-.32, 22.332, 13.659, 590.2, 361), (-.34, 44.397, 0, 456, 171),
    (-1.87, 62.77, -9.18, 372, 15), (-1.87, 62.77, 9.18, 538, 16),
    (-1.87, 43.85, -31.46, 165, 160), (-1.87, 43.85, 31.46, 743, 165),
]
PHOTO_CHECK = [
    (-1.87, 62.77, -6.13, 400.1, 16), (-1.87, 62.77, 6.13, 511.3, 16),
    (-1.87, 53.17, -18.66, 285, 89), (-1.87, 53.17, 18.66, 624, 91),
]


def fit(key, pairs, others, width, height, minimum, maximum):
    source = np.array(pairs + others, dtype=float)
    xyz, uv = source[:, :3], source[:, 3:]
    n = len(pairs)
    best = None
    # Sweep equivalent focal lengths between wide and telephoto lenses.
    # A height interval rejects nonphysical solutions behind the piazza.
    for f in np.arange(.43 * width, 2.8 * width):
        k = np.float64([[f, 0, width / 2], [0, f, height / 2], [0, 0, 1]])
        ok, rot, translation = cv.solvePnP(xyz[:n].copy(), uv[:n].copy(), k, None)
        if not ok:
            continue
        axis = cv.Rodrigues(rot)[0]
        eye = (-axis.T @ translation)[:, 0]
        if not minimum <= eye[1] <= maximum or eye[0] >= 0:
            continue
        pred = cv.projectPoints(xyz.copy(), rot, translation, k, None)[0][:, 0, :]
        squares = np.square(pred - uv).sum(axis=1)
        score = np.sqrt(squares[:n].mean())
        if best is None or score < best[0]:
            best = score, eye, axis, f, pred, squares
    if best is None:
        raise ValueError('Recheck focal range and physical camera bounds')
    fit_rms, eye, axis, f, projected, squares = best
    check_rms = np.sqrt(squares[n:].mean())
    print(f'{key} {width}x{height}, {n} fitted points RMS {fit_rms:.3f} px, '
          f'{len(others)} check landmarks RMS {check_rms:.3f} px')
    print('Check observations and projections (u,v):')
    print(np.hstack([uv[n:], projected[n:]]).round(1))
    target = eye + 100 * axis[2]
    fov = degrees(2 * atan(height / (2 * f)))
    return [key, eye.tolist(), target.tolist(), fov, 0, (-axis[1]).tolist()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    output = parser.parse_args().output
    output.parent.mkdir(parents=True, exist_ok=True)
    cameras = [
        fit('west1270', WEST, WEST_CHECK, 640, 360, 20, 28),
        fit('south016', SOUTH, SOUTH_CHECK, 942, 530, 1, 11),
        fit('skarkkai', PHOTO, PHOTO_CHECK, 960, 640, .25, 2.15),
    ]
    output.write_text(json.dumps(cameras), encoding='utf-8')


if __name__ == '__main__':
    main()
