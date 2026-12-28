"""Check the bronze geometry against an oblique photograph not used for
the height field. Run after facade.py. The two test cameras approximate
the uncropped lens centres, but do not reproduce lens distortion.
"""
import argparse
import json
from pathlib import Path

import cv2 as cv
import numpy as np

from bronze import BOUNDS, WIDTH, HEIGHT, SILL, parallax
from facade import OUT, SOURCES, read

CAMERAS = [
    ['Bcon', [-7.2933, .7593, 2.1845], [-2.41236, 3.56728, .11286], 90.3279, 0,
     [-.430772, .883731, .182910], [.05670647, .02467757]],
    ['Bdattola', [-4.5553, 1.4614, -1.2834], [.940795, 3.31331, .25392], 106.07718, 0,
     [-.298603, .951163, -.078267], [.0131348, -.06712259]]
]


def features(gray):
    equal = cv.createCLAHE(clipLimit=1.9, tileGridSize=(20, 20)).apply(gray)
    sift = cv.SIFT_create(nfeatures=30000, contrastThreshold=.045)
    key, desc = sift.detectAndCompute(equal, None)
    root = np.sqrt(desc / np.maximum(desc.sum(axis=1, keepdims=True), 1.))
    return np.array([k.pt for k in key]), root


def pairs(root):
    for key in ['portalCat17', 'con']:
        read(root, key, SOURCES)
    front, view = [cv.imread(str(root / SOURCES[k]['file']), 0) for k in ('portalCat17', 'con')]
    l, t, r, _ = BOUNDS
    origin, a = features(cv.resize(front[t:SILL, l:r], (WIDTH, HEIGHT)))
    other, b = features(view)
    matcher = cv.FlannBasedMatcher(dict(algorithm=1, trees=4), dict(checks=100))
    ids = np.array([(p.queryIdx, p.trainIdx) for p, q in matcher.knnMatch(a, b, k=2)
                    if p.distance < .82*q.distance])
    uv, xy = origin[ids[:, 0]], other[ids[:, 1]]
    # Fit a single planar registration, held fixed for both predictions.
    plane = cv.findHomography(xy, uv, cv.USAC_MAGSAC, 6, maxIters=8000)[0]
    flat = cv.perspectiveTransform(xy[:, None], plane)[:, 0]
    return uv, flat


def verify(root):
    cv.setNumThreads(4)
    cv.setRNGSeed(6954)
    uv, flat = pairs(root)
    x, y = uv.T
    # Reject mismatches >12.5 cm in the reference plane. Netting over the
    # top, door edges and inscription are outside the measured register.
    valid = ((np.linalg.norm(uv-flat, axis=1) < 35) & (y > 920) & (y < 2690)
             & (x > 15) & (x < 1385))
    rosettes = ((y >= 1595) & (y <= 2079)
                & (((x > 110) & (x < 579)) | ((x > 828) & (x < 1314))))
    plate = json.loads((OUT/'west-carvings.json').read_text())['tiles']['bronze']
    nx, ny = plate['grid']
    levels = plate['levels']
    code = np.array([levels.index(s) for s in plate['depth']], np.float32)
    depth = code.reshape((ny+1, nx+1)) * plate['range']/(len(levels)-1) - .098
    _, top, _, bottom = BOUNDS
    grid = np.float32(np.dstack([x*nx/WIDTH, y*ny*(SILL-top)/(HEIGHT*(bottom-top))]))
    offsets = cv.remap(depth, grid, None, cv.INTER_LINEAR)[0]
    eye = (2.1845, .7593, 7.0313)
    flow = parallax(eye, uv)
    predicted = flow * (offsets/(1.-offsets/eye[2]))[:, None]
    for what, area in [('register', valid), ('two medallions', valid & rosettes)]:
        def rms(delta):
            return np.sqrt(np.mean((delta[area]**2).sum(axis=1)))
        before, after = rms(flat-uv), rms(flat-uv-predicted)
        count = int(area.sum())
        print(f'{what}: {count} matches, plane {before:.3f} px, relief {after:.3f} px RMS')
        assert count > (500 if what == 'register' else 120)
        assert after < .92 * before, 'Review source orientation and reprojection'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('views', type=Path)
    args = parser.parse_args()
    verify(args.root)
    args.views.write_text(json.dumps(CAMERAS, indent=2) + '\n')
