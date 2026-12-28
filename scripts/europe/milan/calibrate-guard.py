"""Reproject the 352690805 pan onto a representative upper flight.

The preview is required only when rerunning the measurement. Pixel
coordinates refer to the 640 x 360, 24 Hz release. This reads the video
locally. It emits camera parameters and errors, never image data.

Frame-to-frame matches determine relative rotation and an effective
pinhole focal length. Nearly vertical masonry edges fix the direction of
gravity. The other scale constraints are the model height and pier grid.
There is no identification of a particular bay or ground control here.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares
from scipy.sparse import lil_matrix
from scipy.spatial.transform import Rotation


HASH = '79f85f46f73706548fb5ac406bec6d6b4e34b26d6d320d9535d72ffd6a481028'
EXTRA = [2, 58, 113, 166, 254, 343, 456, 480, 600, 696, 840, 900]
HEIGHT = 1.34
# Horizontal placement has weak parallax in a pan. The adjacent spire is
# hidden behind the pier in frame 600. This constrains the yaw approximately.
YAW = -.043
BASE = np.float64([49.6-.586, 32.78+4.332, 19.24-1.76])


def observe(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASH:
        raise ValueError('Unexpected preview. Align frame numbers and resolution first.')
    cap = cv.VideoCapture(str(path))
    assert cap.get(cv.CAP_PROP_FPS) == 24 and cap.get(cv.CAP_PROP_FRAME_COUNT) == 906
    assert cap.get(cv.CAP_PROP_FRAME_WIDTH) == 640 and cap.get(cv.CAP_PROP_FRAME_HEIGHT) == 360
    ids = sorted(set(list(range(2, 903, 12))+EXTRA))
    sift = cv.SIFT_create(nfeatures=800, contrastThreshold=.035)
    detector = cv.createLineSegmentDetector()
    frames, lines = [], []
    for k in range(max(ids)+1):
        assert cap.grab()
        if k not in ids:
            continue
        gray = cv.cvtColor(cap.retrieve()[1], cv.COLOR_BGR2GRAY)
        keys, desc = sift.detectAndCompute(gray, None)
        frames.append((np.array([key.pt for key in keys]), desc))
        if k in EXTRA[:-2]:
            for x, y, u, v in detector.detect(gray)[0].reshape(-1, 4):
                length = np.hypot(x-u, y-v)
                if length >= 49 and abs(x-u) <= .36*abs(y-v):
                    lines.append((k, x, y, u, v, length))
    cap.release()
    matcher = cv.BFMatcher()
    pairs = []
    for i, (pts, vectors) in enumerate(frames):
        for j in range(i+1, min(i+4, len(ids))):
            other, desc = frames[j]
            matches = [(a.queryIdx, a.trainIdx)
                       for a, b in matcher.knnMatch(vectors, desc, k=2)
                       if a.distance < .76*b.distance]
            if len(matches) < 12:
                continue
            a, b = np.int32(matches).T
            p, q = pts[a], other[b]
            _, mask = cv.estimateAffinePartial2D(p, q, ransacReprojThreshold=4, maxIters=1000)
            if mask.sum() >= 9:
                keep = mask[:, 0] > 0
                pairs.append((i, j, p[keep]-[320, 180], q[keep]-[320, 180]))
    return ids, pairs, lines


def track(ids, pairs):
    n = len(ids)
    edges = np.vstack([np.eye(n)[b]-np.eye(n)[a] for a, b, _, _ in pairs])
    shifts = [np.median(q-p, axis=0) for _, _, p, q in pairs]
    seed = np.linalg.lstsq(edges[:, 1:], shifts, rcond=1.e-8)[0]
    start = np.r_[np.column_stack([seed, np.zeros((n-1,))]).ravel(), 2200.]
    data = np.vstack([np.column_stack([np.full(len(p), a), np.full(len(p), b), p, q])
                     for a, b, p, q in pairs])
    i, j = data[:, :2].astype(int).T
    x0, y0, u, v = data[:, 2:].T
    # Each correspondence depends only on its two endpoints and focal.
    pattern = lil_matrix((len(x0)*2, 3*n+1))
    row = np.arange(len(x0), dtype=int)*2
    for axis in range(3):
        for dim in range(2):
            for index in [i, j]:
                pattern[row+dim, 3*index+axis] = 1
    pattern[:, -1] = 1

    def angles(p):
        return np.vstack([np.zeros(3), p[:-1].reshape(-1, 3)])

    def residual(p):
        a, f = angles(p), p[-1]
        dx, dy, roll = ((a[j]-a[i])/f).T
        x, y, z = x0, y0, f
        y, z = np.cos(dy)*y+np.sin(dy)*z, np.cos(dy)*z-np.sin(dy)*y
        x, z = np.cos(dx)*x+np.sin(dx)*z, np.cos(dx)*z-np.sin(dx)*x
        x, y = np.cos(roll)*x-np.sin(roll)*y, np.cos(roll)*y+np.sin(roll)*x
        return np.column_stack([x*f/z-u, y*f/z-v]).ravel()

    fit = least_squares(residual, start, jac_sparsity=pattern.tocsr()[:, 3:],
                        x_scale='jac', loss='soft_l1', f_scale=.5, max_nfev=15)
    errors = np.linalg.norm(residual(fit.x).reshape(-1, 2), axis=1)
    focal = fit.x[-1]
    print(f'{len(ids)} samples, {len(pairs)} frame pairs, {len(errors)} matched points')
    print('Tracking residuals in pixels, median and 95th percentile',
          np.percentile(errors, [50, 95]).round(3), 'focal', round(focal, 2))
    rotations = {ids[0]: np.eye(3)}
    for a, b, d in zip(ids, ids[1:], np.diff(angles(fit.x), axis=0)):
        delta = Rotation.from_euler('xyz', [-d[1]/focal, d[0]/focal, d[2]/focal])
        rotations[b] = delta.as_matrix()@rotations[a]
    return focal, rotations


def place(focal, rotations, lines):
    def ray(k, x, y):
        return rotations[k].T @ [x-320, y-180, focal]

    walls, lengths = [], []
    for k, x, y, u, v, length in lines:
        normal = np.cross(ray(k, x, y), ray(k, u, v))
        walls.append(normal/np.linalg.norm(normal))
        lengths.append(length)

    def vertical(p):
        direction = np.float64([p[0], -1., p[1]])
        return direction/np.linalg.norm(direction)

    cost = lambda p: (walls@vertical(p))*lengths
    fit = least_squares(cost, [0., .57], loss='cauchy', f_scale=.5)
    up = vertical(fit.x)
    right = np.cross([0, 0, 1], up)
    right /= np.linalg.norm(right)
    inward = np.cross(up, right)
    basis = np.stack([right*math.cos(YAW)+inward*math.sin(YAW), up,
                      inward*math.cos(YAW)-right*math.sin(YAW)])

    def anchor(k, x, y, offset):
        r = basis@ray(k, x, y)
        return r/r[2], HEIGHT*offset

    # The pedestal rim and top of the model helmet set the scale. The
    # offset along the optical axis is estimated from the sculpted depth.
    a, az = anchor(2, 287, 230, .061)
    b, bz = anchor(166, 279, 53, .024)
    distance = (HEIGHT+b[1]*bz-a[1]*az)/(b[1]-a[1])
    x, y, _ = a*(distance-az)
    eye = BASE-[distance, y, x-.002]
    vfov = math.degrees(2*math.atan(180/focal))
    print('Vertical edge candidates', len(lines), 'eye', eye.round(4),
          'vertical field of view', round(vfov, 4))
    cameras = {}
    for k in [2, 166, 343, 456, 600, 696]:
        frame = (basis@rotations[k].T)[[2, 1, 0]]
        target = eye+distance*frame[:, 2]
        cameras[k] = [f'guard{k}', eye.round(6).tolist(), target.round(6).tolist(),
                      round(vfov, 6), 0, (-frame[:, 1]).round(6).tolist()]
    return cameras


# Coordinates from the model profiles. These are in-sample comparisons,
# not independent survey controls. A hand-picked point has finite width.
MARKS = [
    (2, 'greave', -.020, .166, .109, 272, 162),
    (2, 'right knee', -.038, .304, .081, 271, 104),
    (2, 'front step', .023/HEIGHT, -.147, .156, 299, 282),
    (166, 'belt', .009, .51, .135, 289, 211),
    (166, 'hand', -.052, .598, .143, 263, 169),
    (166, 'brooch', .094, .807, .064, 324, 115),
    (166, 'chin', .017, .861, .054, 292, 96),
    (166, 'skirt', -.014, .336, .125, 283, 274),
    (343, 'canopy rose', .023/HEIGHT, 1.227, .180, 301, 170),
    (343, 'canopy top', .023/HEIGHT, 1.55, .179, 303, 67),
    (456, 'octagonal cap', .023/HEIGHT, 1.763, .107, 308, 170),
    (600, 'finial', .023/HEIGHT, 2.581, .061, 308, 147)
]


def compare(cameras):
    errors = []
    for k, name, x, y, z, u, v in MARKS:
        _, eye, target, vfov, _, up = cameras[k]
        d = np.subtract(target, eye)
        d /= np.linalg.norm(d)
        r = np.cross(d, up)
        q = BASE+np.float64([-z, y, x])*HEIGHT-eye
        f = 180/math.tan(math.radians(vfov/2))
        delta = [320-u, 180-v]+f*np.array([r@q, -np.dot(up, q)])/(q@d)
        errors.append(np.linalg.norm(delta))
        print(k, name, 'delta pixels', delta.round(1))
    print('Profile comparison RMS in pixels', round(np.sqrt(np.mean(np.square(errors))), 2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('video', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    cv.setNumThreads(2)
    frames, pairs, lines = observe(args.video)
    views = place(*track(frames, pairs), lines)
    compare(views)
    args.output.write_text(json.dumps(list(views.values()), indent=2)+'\n')
