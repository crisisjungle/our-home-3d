"""Western screen, observed from both sides. All coordinates are metres.

DC110 was fit to the side parapets, paving and spires (summit.py). Its
camera is fixed here. In the reverse view, project the marks back through
the screen before estimating the positions of the wall, tablet and grille.
Three independent exterior stations check the height against the piazza.
All uncertainties below are modelling weights, not instrument precisions.
"""
from argparse import ArgumentParser
import contextlib
from io import StringIO
import json
from pathlib import Path
import runpy

from summit import back, fit, here, least_squares, np, obs, project, photo, write_plate

marks = json.loads((here / 'facade.json').read_text())
west = runpy.run_path(str(here.parent / 'west-aisle-fit.py'))
views = ['Sk19', 'Pe5', 'Pa8']


def position(p, v, key):
    wall, plaque, upper, lower, lamp = p[11:]
    east = dict(petal=.059, neck=.059, lancet=.268, arch=.268,
                thin=.068, board=wall, plate=plaque, rail=[upper, upper, lower, lower], light=lamp)
    xy = marks['DC110'][key]
    return back(v, xy[1:-1] if key == 'thin' else xy, east[key])


def reverse(p, v):
    return {k: project(p[:11], position(p, v, k))-xy for k, xy in marks['Z44'].items()}


def terrace(v):
    seed = np.array([15.5, 48.47, 0, 0, 6, -90, 6630, 2196, 1722, 0., 0.,
                     1.9, 1.83, 2.1, 2.5, 2.14])
    sigma = [2.6, .24, .16, .32, 4, 1.7, 458, 242, 686, .04, .08, .38, .43, .45, .72, .5]

    def residual(p):
        errors = [(p-seed)/sigma, [(p[11]-p[12]-.05)/.145, (p[13]-p[11]-.025)/.137]]
        for k, e in reverse(p, v).items():
            reliable = k in ('petal', 'neck', 'thin', 'board', 'plate')
            errors.append(e.ravel() / (7.7 if reliable else 15.6))
        return np.concatenate(errors)

    return least_squares(residual, seed, loss='soft_l1', x_scale='jac', f_scale=1.15).x


def lens(view):
    key, a, target, fov, _, up = view
    h = west['f']['PHOTOS'][key][1]
    f = np.array(target)-a
    f = f/np.linalg.norm(f)
    right = np.cross(f, up)
    angles = np.arcsin(-right[1]), np.arcsin(f[1]), np.arctan2(f[0], -f[2])
    return np.r_[a, np.rad2deg(angles), .5*h/np.tan(np.deg2rad(fov*.5)), 960, h/2, 0, 0]


def observations(k):
    all_rows = []
    for key in ('low', 'mid', 'high', 'peaks'):
        for x, y, z, a, b in west[key](k):
            if key != 'low' and abs(z) > 10:
                continue
            label = key
            if key == 'mid':
                label = 'corbel' if y > 45 else 'glazing' if y > 40 else 'sill'
            all_rows.append([x, y, z, a, b, label])
    return np.array([r[:5] for r in all_rows]), np.array([r[5] for r in all_rows])


def elevation(v):
    # Camera seeds use the earlier survey. The apex heights, longitudinal
    # offsets and spacing are then free to vary, with lateral opening
    # widths held fixed. The lower zone has only a global vertical scale.
    with contextlib.redirect_stdout(StringIO()):
        stations = [lens(west['solve'](k)) for k in views]
    datasets = [observations(k) for k in views]
    seed = np.r_[56., 1.226, 1.15, -.044, 0., 62.5, -1.87, 45.466, -.622, 44.397,
                  32.825, 1., np.ravel(stations)]
    sigma = np.r_[2., .04, .09, .06, .1, 1.5, .12, .65, .08, .74, .55, .007,
                  np.tile([12, .7, 6, 2.5, 6, 5, 653, 40, 56, .03, .024], 3)]

    def residual(p):
        height, step, pitch, axis, x, tip, d, y, h, peak, sill, ratio = p[:12]
        errors = [(p-seed)/sigma]
        row = [[x, height-abs(i)*pitch, axis+step*i] for i in range(-3, 4)]
        towers = [[d, tip, j] for j in (6.13, 9.18, -6.13, -9.18)]
        for (points, label), view in zip(datasets, p[12:].reshape(3, 11)):
            pts = points.copy()
            pts[label == 'peaks', :3] = row
            pts[label == 'high', :2] = [d, tip]
            pts[label == 'corbel', :2] = [h, y]
            pts[label == 'glazing', 1] = peak
            pts[label == 'sill', 1] = sill
            pts[label == 'low', 1] *= ratio
            delta = project(view, pts[:, :3])-pts[:, 3:]
            errors.append(delta/np.where(np.isin(label, ['high', 'peaks']), 2.26, 3.85)[:, None])
        errors.append((project(v, row)-marks['DC110']['petal'][::-1])/6)
        errors.append((project(v, towers)-np.array(obs['heads'])[:, :2].reshape(4, 2))/13)
        return np.concatenate([e.ravel() for e in errors])

    return least_squares(residual, seed, x_scale='jac', loss='soft_l1', f_scale=2).x


def rms(error):
    return np.round(np.sqrt((error**2).sum(axis=-1).mean()), 2)


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--source', type=Path)
    parser.add_argument('--plates', type=Path)
    args = parser.parse_args()
    if args.plates and not args.source:
        parser.error('--plates requires --source')
    v = fit()[:11]
    t = terrace(v)
    np.set_printoptions(precision=5, suppress=True)
    print('Z44', t[:11], 'wall and attachments x', t[11:])
    print('Z44 transfer errors (px)', {k: float(rms(e)) for k, e in reverse(t, v).items()})
    print('Estimate from three ground views and DC110', elevation(v)[:12])
    assert abs(t[11]-1.914) < .002 and rms(reverse(t, v)['petal']) < 5
    if args.plates:
        image = photo(args.source, 'roof44.jpg', marks['sha256'])
        write_plate(args.plates, 'Z44', t[:11], image, (6, 6, 6, 4))
