"""North elevation of the nave. Refit the three cameras offline, then
compare their observations in working pixels. No sculpture enters the
camera fit. Positive X east, Y from the nave floor, positive Z south.

python survey.py [--source <folder>] [--plates <folder>]
The first folder contains 20.jpg, 48.jpg, 49.jpg as listed in cameras.json.
Use --plates to rebuild undistorted comparisons, preserving off-axis centres.
"""
import argparse
import hashlib
import json
import sys
from functools import lru_cache
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parents[1] / 'galleria' / 'raffaele'))
from via import film
from projection import rotation

cameras = json.loads((here / 'cameras.json').read_text())
controls = json.loads((here / 'control.json').read_text())


def pose(key):
    return np.array(cameras[key]['pose'])


def project(v, xyz):
    return film(np.asarray(xyz) - v[:3], v[3:])


def orient(v, lines, axis):
    # Unproject each of the retained LSD line segments. Compute
    # perpendicular error in pixels relative to its vanishing point.
    xy = (lines - v[7:9]) / v[6]
    r = np.sum(xy * xy, axis=2)
    ray = xy / (1 + r * (v[9] + v[10] * r))[:, :, None]
    edge = ray[:, 1] - ray[:, 0]
    z = rotation(v[3:])[:, axis]
    direction = z[:2] - z[2] * ray.mean(1)
    cross = edge[:, 0] * direction[:, 1] - edge[:, 1] * direction[:, 0]
    return cross / np.linalg.norm(direction, axis=1) * v[6]


def refit(key):
    ctl = controls[key]
    image = cameras[key]
    p = np.array(ctl['points'])
    v0 = np.array(ctl['start'])
    vertical, east = (np.array(ctl[k]).reshape(-1, 2, 2) for k in ('vertical', 'east'))

    def residual(v):
        diff = (project(v, p[:, :3]) - p[:, 3:5]) / p[:, 5:]
        return np.r_[(v - v0) / ctl['deviation'], diff.ravel(),
                     orient(v, vertical, 1) / .58, orient(v, east, 0) / .81]

    v = least_squares(residual, v0, loss='soft_l1', x_scale='jac',
                      f_scale=.64 if len(vertical) else 1.).x
    err = np.linalg.norm(project(v, p[:, :3]) - p[:, 3:5], axis=-1)
    rms = float(np.mean(err ** 2) ** .5)
    print(key, len(p), 'controls, lines', len(vertical), len(east),
          'centre RMS / max px', np.round([rms, np.max(err)], 2))
    assert len(p) == image['points'] and abs(rms - image['rms']) < .012
    np.testing.assert_allclose(v, pose(key), atol=.011, rtol=.00005)
    w, h = image['work']
    view = image['view']
    K = pose(key)
    np.testing.assert_allclose(K[:3], view['eye'], atol=1e-6)
    np.testing.assert_allclose(K[:3] + 27 * rotation(K[3:])[2], view['target'], atol=1e-6)
    np.testing.assert_allclose(-rotation(K[3:])[1], view['up'], atol=1e-6)
    np.testing.assert_allclose(.5 - K[7:9] / [w, h], [view['hShift'], view['shift']], atol=1e-6)
    np.testing.assert_allclose(2 * np.degrees(np.arctan(.5 * h / K[6])), view['fov'], atol=1e-6)


@lru_cache(maxsize=3)
def original(folder, key):
    rec = cameras[key]
    data = (folder / rec['file']).read_bytes()
    assert hashlib.sha256(data).hexdigest() == rec['sha256'], rec['info']
    source = cv.imdecode(np.frombuffer(data, np.uint8), cv.IMREAD_COLOR | cv.IMREAD_IGNORE_ORIENTATION)
    assert list(source.shape[1::-1]) == rec['size'], rec['info']
    return source


def rectify(source, key):
    v = pose(key)
    w, h = cameras[key]['work']
    # Filter before remapping. No crop, centre translation, or perspective warp.
    picture = cv.resize(source, (w, h), interpolation=cv.INTER_AREA)
    x, y = np.meshgrid(np.arange(w), np.arange(h))
    xy = np.stack([x, y], axis=-1) - v[7:9]
    z = np.sum(xy ** 2, axis=2) / v[6] ** 2
    r = z
    for _ in range(6):
        scale = 1 + r * (v[9] + v[10] * r)
        r = z * scale * scale
    samples = np.float32(v[7:9] + xy * scale[:, :, None])
    return cv.remap(picture, samples, None, cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path)
    parser.add_argument('--plates', type=Path)
    args = parser.parse_args()
    if args.plates:
        if not args.source:
            parser.error('--plates requires --source')
        args.plates.mkdir(exist_ok=True, parents=True)
    for key in controls:
        refit(key)
        if args.source:
            photo = original(args.source, key)
            if args.plates:
                assert cv.imwrite(str(args.plates / (key + '.jpg')), rectify(photo, key),
                                  [cv.IMWRITE_JPEG_QUALITY, 97])
