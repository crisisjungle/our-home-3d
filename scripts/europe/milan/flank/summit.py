"""Register the westward nave terrace, independent of the façade views.

Numbers are in the frame of survey.py. summit.json holds the observations
in full-size, distorted pixels. The two nearer columns have foreshortened
bases. The centre joints and the lower and upper shaft mouldings can be
checked independently of the two sets of street photographs.

python summit.py [--source <folder>] [--plates <folder>]
The source folder must contain roof110.jpg, Daniel Case's full photograph.
"""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from survey import here, orient, pose, project, rotation

obs = json.loads((here / 'summit.json').read_text())
columns = np.array(obs['station'])
dimensions = np.array(obs['imageSize'])
output = here.parents[3] / 'web/europe/milan'
ascending = ('heads', 'feet', 'lowerMoulding', 'upperMoulding')
ends = ('inner', 'outer', 'course', 'base')


def back(v, uv, coordinate, axis=0):
    p = (np.array(uv) - v[7:9]) / v[6]
    r = np.sum(p*p, axis=-1, keepdims=True)
    p = p / (1+r*(v[9]+r*v[10]))
    ray = np.concatenate((p, np.ones_like(r)), -1) @ rotation(v[3:])
    return v[:3] + ray*(np.asarray(coordinate)[..., None]-v[axis])/ray[..., axis:axis+1]


def points(q, index):
    # Repeated inner and outer terminations at the eastern face of the ribs.
    h, grade, a, b, c, d, inner, outer, dx = q[14:]
    u, w, start = (a, b, 40.) if index%2 == 0 else (c, d, 30.4)
    z = np.array([u, w, -w, -u])
    y = h - grade*(np.abs(z)-a)
    if index < 2:
        y[:] = h + (inner if index == 0 else outer-grade*(d-a))
    return np.array([[[start+dx-9.6*i, height, offset] for height, offset in zip(y, z)]
                     for i in range(3)])


def model(q, name):
    xy = np.asarray(obs[name])
    return back(q[:11], xy, columns)


def spread(q):
    return np.array([[1], [-1]]) * np.r_[q[11:13], q[13]*np.ones(3)]


def fit():
    lines = np.array(obs['verticals']).reshape(-1, 2, 2)
    seed = np.array([56.1, 48.39, .043, .01, .01, -90., 4830, 1974, 2493, 0., 0.,
                     6.13, 9.18, 9.62, 46.795, .225, .775, 1.372, 7.126, 7.694, .366, .383, .13])
    scale = [3.8, .33, .31, .25, 1.6, 1.9, 232, 238, 176, .024, .08,
             .076, .116, .221, .207, .032, .064, .108, .17, .17, .066, .066, .203]
    north = {'ZN49': [[40., 526, 76.5], [30.4, 640, 75], [20.8, 757, 75]],
             'ZN48': [[40., 634, 39.7]]}

    def residual(q):
        v, h, grade, width = q[:11], q[14], q[15], q[16]
        errors = [(q-seed)/scale, orient(v, lines, 1)/1.63]
        # Allow for leaning figures and perspective across each plinth.
        for name in ascending:
            xyz = model(q, name)
            y = xyz[..., 1]
            errors += [(xyz[..., 2]-spread(q))/(.083 if name == 'heads' else .052),
                       (y[0, :2].mean()-y[1, :2].mean())/.097, (y[0, 2:]-y[1, 2:])/.158]
            if name == 'heads':
                errors += [(y[:, 2:]-60.84)/.215, (y[:, :2]-62.77)/.52]
            if name == 'feet':
                errors += [(y[:, 2:]-59.14)/.39]
        errors += [(h-grade*(9.86474-width)-44.54)/.166, (v[1]-h-1.65)/.137]
        for sign, row in zip((1, -1), obs['finials']):
            xyz = [[x, 49.38569, sign*9.86474] for x in (25.6, 16., 6.4)]
            errors.append((project(v, xyz)[:, 1]-np.array(row)[:, 1])/13.)
        for i, name in enumerate(ends):
            error = project(v, points(q, i))-obs[name]
            errors.append(error[..., 1]/(4.7 if i < 2 else 8.4))
            if i < 2:
                errors.append(error[..., 0]/4.92)
        for key, raw in north.items():
            xyz = [[x, 60.84, -q[13]] for x, u, v0 in raw]
            errors.append((project(pose(key), xyz)-np.array(raw)[:, 1:])/2.1)
        return np.concatenate([np.ravel(e) for e in errors])

    return least_squares(residual, seed, loss='soft_l1', f_scale=1.4, x_scale='jac').x


def camera(v, size, crop):
    r = rotation(v[3:])
    left, top, right, bottom = crop
    wh = np.array(size)-[left+right, top+bottom]
    point = v[7:9]-[left, top]
    assert np.all(wh % 2 == 0)
    offset = (1-2*point/wh).round(8)
    return dict(eye=v[:3].round(7).tolist(), target=(v[:3]+r[2]*13).round(7).tolist(),
                fov=round(float(np.degrees(2*np.arctan(.5*wh[1]/v[6]))), 7),
                up=(-r[1]).round(8).tolist(), hShift=float(offset[0]), shift=float(offset[1]),
                frame=(wh//2).tolist())


def photo(folder, name='roof110.jpg', checksum=obs['sha256']):
    f = folder / name
    if sha256(f.read_bytes()).hexdigest() != checksum:
        raise ValueError(f'Unexpected photograph {f}')
    return cv.imread(str(f), cv.IMREAD_COLOR | cv.IMREAD_IGNORE_ORIENTATION)


# Crop invalid corners after undistortion. Keep the off-axis principal
# point relative to the part of the image that survives the crop.
margin = (50, 62, 46, 6)


def write_plate(out, key, v, image, crop):
    pose = camera(v, image.shape[1::-1], crop)
    width, height = pose['frame']
    grid = np.mgrid[:height, :width][::-1].transpose(1, 2, 0)
    xy = grid*2+crop[:2]+.5
    rays = np.concatenate(((xy-v[7:9])/v[6], np.ones((height, width, 1))), -1)
    pixel = project(v, v[:3]+rays@rotation(v[3:]))
    assert pixel.min() > 0 and (pixel+1 < image.shape[1::-1]).all()
    plate = cv.remap(image, np.float32(pixel), None, cv.INTER_CUBIC)
    out.mkdir(exist_ok=True, parents=True)
    if not cv.imwrite(str(out/(key+'.jpg')), plate, [cv.IMWRITE_JPEG_QUALITY, 96]):
        raise IOError(out)
    (out/(key+'.json')).write_text(json.dumps(pose)+'\n')


def verify(q):
    print('DC110', json.dumps(camera(q[:11], dimensions, margin)))
    print('spire offsets and roof profile', np.round(q[11:], 6))
    for i, name in enumerate(ends):
        error = project(q[:11], points(q, i))-obs[name]
        print(name, '12 corners, RMS x y, px', np.sqrt((error**2).mean(axis=(0, 1))).round(3))
    assert np.max(np.abs(q[13:18]-[9.24383, 46.87677, .25993, .76650, 1.39044])) < .001
    assert abs(q[22]-.08699) < .001
    for name in ascending:
        y = model(q, name)[..., 1]
        print(name, 'west / nave, m', y[:, :2].mean().round(3), y[:, 2:].mean().round(3))


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--source', type=Path)
    parser.add_argument('--plates', type=Path)
    args = parser.parse_args()
    solution = fit()
    verify(solution)
    if args.plates:
        if not args.source:
            parser.error('--plates requires --source')
        write_plate(args.plates, 'DC110', solution[:11], photo(args.source), margin)
