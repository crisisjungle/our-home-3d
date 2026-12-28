"""Fit separate shots to the *rendered* ceiling surfaces.

First run check.cjs --inside --plates --charts. The working directory
(default /tmp/ai-runs/home/europe/domes) needs photos/ and QA-only video/
frames. No film pixels or descriptors go into the model. Each match links
a measured source pixel to the actual triangle carrying it, then projects
the resulting 3D point into a separate photograph or video frame. Reserve
one fifth of source cells before estimation for a check on other motifs.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares


DATA = {
    'fiore': ('c3_4_8', [143, 19, 814, 680], 108, [
        'video/fiore-in_01.42s.jpg', 'video/fiore-in_08.90s.jpg', 'video/fiore-in_16.01s.jpg']),
    'agnese': ('c4_2', [209, 228, 742, 762], 16.02, [
        'video/ag-in_01.51s.jpg', 'video/ag-in_09.44s.jpg', 'video/ag-in_16.99s.jpg']),
    'loreto': ('d4_2', [49, 43, 913, 907], 10, ['photos/lind3-full.jpg']),
    'nome': ('d5_0_4', [171, 53, 759, 603], 12.41, ['photos/nind3.jpg']),
}


def features(file, width):
    im = cv2.imread(str(file))
    if im is None:
        raise FileNotFoundError(file)
    h, w = im.shape[:2]
    img = cv2.resize(im, (width, round(h*width/w)), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray = cv2.createCLAHE(clipLimit=2.25, tileGridSize=(8, 8)).apply(gray)
    sift = cv2.SIFT_create(nfeatures=6000, contrastThreshold=.022)
    keys, desc = sift.detectAndCompute(gray, None)
    desc /= np.maximum(np.sum(desc, axis=1, keepdims=True), 1e-8)
    return np.array([item.pt for item in keys]), np.sqrt(desc), (w, h), width


def observations(src, dst, limit):
    x1, d1, _, _ = src
    x2, d2, size, width = dst
    pair = cv2.BFMatcher().knnMatch(d1, d2, k=2)
    w, h = size
    w, h = min(960, w), round(h*min(960, w)/w)
    m = np.array([[*x1[a.queryIdx], *x2[a.trainIdx], a.distance/b.distance] for a, b in pair
                  if a.distance < b.distance*limit])
    m[:, :2] /= 2
    m[:, 2:4] *= w / width
    m = m[m[:, 4].argsort()]
    # One vote per observed feature, even for coincident SIFT orientations.
    _, keep = np.unique(np.rint(m[:, 2:4]), axis=0, return_index=True)
    return (w, h), m[keep]


def surface(file, bounds, pairs):
    chart = np.fromfile(file, np.float32).reshape(-1, 3, 5).astype(float)
    lo, hi = np.array(bounds).reshape(2, 2)
    uv = lo + chart[:, :, :2] * (hi - lo)
    lower, upper = uv.min(1), uv.max(1)
    o, a, b = uv.transpose(1, 0, 2)
    a -= o
    b -= o
    det = a[:, 0]*b[:, 1] - b[:, 0]*a[:, 1]
    valid = (np.abs(det) > 1e-7)
    # Spatial hash of the source faces keeps the search independent of mesh density.
    cells = {}
    for i in np.flatnonzero(valid):
        u, v = (lower[i]//24).astype(int)
        r, d = (upper[i]//24).astype(int)
        for x in range(u, r+1):
            for y in range(v, d+1):
                cells.setdefault((x, y), []).append(i)
    points = []
    for x, y, u, v, ratio in pairs:
        indices = cells.get((int(x//24), int(y//24)))
        if not indices:
            continue
        dx, dy = ([x, y] - o[indices]).T
        s = (dx*b[indices, 1] - dy*b[indices, 0])/det[indices]
        t = (dy*a[indices, 0] - dx*a[indices, 1])/det[indices]
        ok = np.flatnonzero((s >= 0) & (t >= 0) & (s+t <= 1))
        if not ok.size:
            continue
        j = ok[0]
        xyz = np.array([1-s[j]-t[j], s[j], t[j]]) @ chart[indices[j], :, 2:]
        holdout = ((int(x//30) + 2*int(y//30)) % 5 == 0)
        points.append([*xyz, u, v, holdout, ratio])
    return np.array(points)


def fit(data, size, centre, threshold):
    w, h = size
    xyz, pix = np.ascontiguousarray(data[:, :3]), data[:, 3:5]
    check = data[:, 5].astype(bool)
    keep = ~check
    def project(q):
        pos = (xyz-q[3:6]) @ cv2.Rodrigues(q[:3])[0].T
        return pos[:, :2]*q[6]/pos[:, 2:] + [w*.5, h*.5] - pix
    def residual(q, selected):
        return project(np.insert(q, 4, 1.63))[selected].ravel()
    def error(q):
        return np.linalg.norm(project(q), axis=1)
    best = -1
    init = None
    for angle in np.arange(12, 91, 3):
        f = h*.5 / np.tan(np.deg2rad(angle)*.5)
        K = np.array([[f, 0, w*.5], [0, f, h*.5], [0, 0, 1]])
        cv2.setRNGSeed(97)
        ok, rot, tr, inliers = cv2.solvePnPRansac(
            xyz[keep], pix[keep], K, None, flags=cv2.SOLVEPNP_EPNP,
            reprojectionError=threshold, iterationsCount=420)
        if not ok or len(inliers) < 7:
            continue
        eye = (-cv2.Rodrigues(rot)[0].T @ tr).ravel()
        q = np.r_[rot.ravel(), eye, f]
        score = (1/(1+(error(q)[keep]/threshold)**2)).sum() - abs(eye[1]-1.63)*.5
        if score > best and -11 < eye[1] < 21 and np.hypot(eye[0]-centre, eye[2]) < 28:
            init, best = q, score
    if init is None:
        raise ValueError('Too few observations for a stable camera')
    q = init
    # Florence has a fenced choir inside x=96.04. Keep the video camera
    # west of that rail and all eye heights at the walker's standing height.
    lower = np.full(6, -np.inf)
    upper = np.full(6, np.inf)
    if centre == 108:
        upper[3] = 95.98
    for radius in (2, 1.5, 1, 1):
        group = keep & (error(q) < radius*threshold)
        free = least_squares(residual, np.minimum(np.delete(q, 4), upper), args=(group,),
                             bounds=(lower, upper), loss='soft_l1', f_scale=1.4).x
        q = np.insert(free, 4, 1.63)
    e = error(q)
    R = cv2.Rodrigues(q[:3])[0]
    eye = q[3:6]
    camera = np.r_[eye, eye + 40*R[2], np.degrees(2*np.arctan2(h*.5, q[6])), 0, -R[1]]
    for label, selected in (('fit', keep), ('holdout', check)):
        inside = selected & (e < threshold)
        q50 = np.median(e[selected])
        rms = np.mean(e[inside]**2)**.5 if inside.any() else np.nan
        print(f'  {label}: {inside.sum()}/{selected.sum()}, RMS(in) {rms:.2f}, median(all) {q50:.2f}')
    print('  camera', camera.round(3), flush=True)
    return camera.round(8).tolist()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cache', type=Path, default=Path('/tmp/ai-runs/home/europe/domes'))
    cli.add_argument('--output', type=Path)
    args = cli.parse_args()
    rows = []
    for name, (key, bounds, centre, files) in DATA.items():
        src = features(args.cache/'photos'/f'{key}-raw.jpg', 1920)
        for file in files:
            print(name, file)
            dst = features(args.cache/file, 1280 if file.startswith('video/') else 1536)
            size, pairs = observations(src, dst, .827 if name == 'agnese' else .72)
            data = surface(args.cache/'renders'/f'chart-{name}.f32', bounds, pairs)
            camera = fit(data, size, centre, size[0]/80)
            rows.append(dict(id=name, key=Path(file).stem, size=size, camera=camera))
    if args.output:
        args.output.write_text(json.dumps(rows, indent=2)+'\n')


if __name__ == '__main__':
    main()
