"""Fit the Pufui choir views to eight ledge corners. No image editing.

All coordinates are metres in the church model or pixels after resizing
the reference to the stated width. Two independent origins recover the
projected step edges and opus sectile field under different foreshortening.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares


OUT = Path(__file__).with_suffix('.json')
R = 11.34
T = np.arange(8)*np.pi/4+np.pi/8
RING = np.c_[108+R/np.cos(np.pi/8)*np.cos(T), np.full(8, 1.50), R/np.cos(np.pi/8)*np.sin(T)]
VIEWS = [
    ('cross_10', [840, 783], [[822,468],[606,657],[224,657],[19,474],
                              [82,301],[308,192],[568,192],[775,291]], [109.8,27.64,35.52]),
    ('cross_11', [800, 771], [[722,245],[748,484],[551,686],[222,686],
                              [39,482],[95,245],[288,119],[516,119]], [95.1,31.86,15.29]),
]
# Corresponding top step, altar plinth, wood insert and mensa corners.
# Used after the fit, not fed back into the estimate of the camera.
SAMPLES = [
    ('step', .48, [[264,441],[352,500],[512,500]], [[334,487],[463,487],[554,404]]),
    ('plinth', .49, [[347,352],[367,326],[508,326],[515,479],[377,479],[345,453]],
                    [[296,362],[301,327],[383,267],[535,387],[441,459],[412,459]]),
    ('wood', .79, [[376,348],[391,335],[485,335],[487,448],[390,448],[376,440]],
                  [[320,341],[322,329],[385,287],[502,384],[435,435],[413,435]]),
    ('table', 1.82, [[406,325],[457,325],[456,404],[402,404]],
                    [[346,326],[384,297],[468,366],[429,392]]),
    ('east', .49, [[622,344],[609,352],[610,448],[631,455]],
                  [[468,229],[468,242],[567,314],[584,314]]),
]


def solve(index):
    key, size, marks, guess = VIEWS[index]
    guess = np.array(guess)
    axis = np.array([108,0,0])-guess
    axis /= np.linalg.norm(axis)
    side = np.cross(axis, [0,1,0])
    side /= np.linalg.norm(side)
    seed = cv2.Rodrigues(np.array([side, np.cross(axis, side), axis]))[0].ravel()

    def unpack(v):
        # The south transept origin must stay under the conch and clear of
        # the balustrade. The unconstrained perspective solution is outside.
        eye = np.r_[v[3], guess[1:]] if not index else v[3:6]
        return cv2.Rodrigues(v[:3])[0], eye, v[-1]

    def error(v):
        rotation, eye, f = unpack(v)
        pos = (RING-eye) @ rotation.T
        return (pos[:, :2]/pos[:, 2:]*f + np.array(size)*.5 - marks).ravel()

    init = np.r_[seed, guess if index else guess[:1], 1190]
    q = least_squares(error, init, loss='soft_l1', f_scale=4).x
    rotation, eye, f = unpack(q)
    rms = float(np.sqrt(np.mean(np.sum(error(q).reshape(-1,2)**2, axis=1))))
    camera = np.r_[eye, eye+40*rotation[2], np.degrees(2*np.arctan2(size[1]*.5, f)), 0, -rotation[1]]
    row = dict(key=key, id='fiore', size=size, inside=True, walkable=False,
               source=key+'-full', camera=camera.round(8).tolist(), marks=len(marks), rmsPx=round(rms,3))
    print(key, 'ring RMS', round(rms,3), 'px, eye', eye.round(2))
    points = []
    for name, height, *images in SAMPLES:
        uv = np.array(images[index])
        dirs = np.c_[(uv-np.array(size)*.5)/f, np.ones(len(uv))] @ rotation
        xyz = eye + dirs*(height-eye[1])/dirs[:, 1:2]
        points.append(xyz[:, [0,2]]-[108,0])
    return row, points


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--measures', action='store_true')
    args = parser.parse_args()
    rows, coords = zip(*(solve(i) for i in range(2)))
    residuals = []
    for sample, a, b in zip(SAMPLES, *coords, strict=True):
        if args.measures:
            print(sample[0], 'XZ (m) from centre', ((a+b)*.5).round(2).tolist())
        residuals.extend(np.linalg.norm(b-a, axis=1))
    print(len(residuals), 'correspondences, median plan discrepancy',
          round(float(np.median(residuals)), 3), 'm, max', round(max(residuals), 3))
    if args.write:
        OUT.write_text(json.dumps(rows, indent=2)+'\n')
    else:
        for actual, saved in zip(rows, json.loads(OUT.read_text()), strict=True):
            np.testing.assert_allclose(actual.pop('camera'), saved.pop('camera'), rtol=0, atol=1e-5)
            assert actual == saved


if __name__ == '__main__':
    main()
