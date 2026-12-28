"""Recheck the west front after fixing the centre from the terrace.

Three different cameras on the square. Retain the earlier rectification
of the small Wwheel study. Move its complete window seat with the corbel
register. In Sk19 only, the two inner and the two wing tower heads stay
out of the normal equations. The cornice levels on G12/17 are separate
measurements, never observations for the optimisation.

python wings.py [--source .../terrace/windows] [--save FILE]
All observations are in pixels on the 1920 px wide plates.
"""
import argparse
from hashlib import sha256
from pathlib import Path
import json

from facade import back, here, least_squares, lens, np, project, rms, views, west
from summit import rotation

gables = west['g']
initial = np.array([lens(west['old'][k]) for k in views])
photos = west['f']['PHOTOS']


def quatrefoils():
    for zone, uv in gables['FOILS'].items():
        key, x, y = gables['ZOOM'][zone]
        yield key, -1 if zone == 'PaN' else 1, np.array(uv)/2 + [x, y]
    # Two other insets in west-gables-fit.py. Ordering: nave to exterior.
    yield 'Sk19', -1, np.array([[595, 662], [497, 750], [393, 850], [294, 939]])/4 + [540, 260]
    yield 'Sk19', 1, np.array([[140, 637], [240, 740], [342, 835], [440, 921]])/4 + [1100, 266]


def samples(key):
    src = np.array(sum((west[group](key) for group in ('low', 'mid', 'high', 'peaks')), []))
    if key == 'Sk19':
        ends = [[*xyz, x*2, y*2] for *xyz, x, y in west['FRONT'][21:23]]
        src = np.vstack((src, ends))
    xyz = src[:, :3]
    x, y, z = xyz.T
    width = abs(z)
    peaks = (width < 5) & (y > 51)
    wings = (width > 10) & (x > 0) & (y > 40)
    spire = y > 60
    side = abs(y-53.17) < .001
    check = spire & (width < 8)
    if key == 'Sk19':
        check |= side
    corrected = xyz.copy()
    corrected[spire, 1] = 61.316
    corrected[peaks] = [[.059, 53.933-abs(j)*1.119, -.022+1.201*j] for j in range(-3, 4)]
    for earlier, height in [(44.397, 43.092), (32.825, 32.098), (45.466, 43.717), (31.318, 30.604)]:
        corrected[(abs(y-earlier) < .012) & (width < 5), 1] = height
    # The provisional 0.964 scale at the cornice (~31 m) gives a drop
    # of 1.11 m, consistent with the independent base checks below.
    # The projecting window seat is separate. Preserve the Wwheel span
    # and use the smaller displacement read on the two sills in Sk19.
    corrected[(width > 10) & (y < 30) & (y > 21), 1] -= .852
    corrected[(width > 10) & (y < 33) & (y > 30), 1] -= 1.11
    zones = [(s, uv) for k, s, uv in quatrefoils() if k == key]
    index = (13.816-width[wings])/1.3564

    def geometry(p):
        h, grade, z0, step, extra, top, corner = p
        pts = corrected.copy()
        pts[wings, 1] = h+grade*index+extra
        pts[wings, 2] = np.sign(z[wings])*(z0-step*index)
        pts[side, 1] = top
        pts[(y == 43.85) | (y == 44.08), 1] += corner
        foils = [[.02, h+grade*t, sign*(z0-step*t)]
                 for sign, _ in zones for t in [1.5, .5, -.5, -1.5]]
        return pts, foils

    weight = np.where(peaks | spire | wings, 2.69, np.where((y < 21) & (y > 0), 12., 3.72))
    return geometry, xyz, src[:, 3:], np.vstack([uv for _, uv in zones]), weight, check, wings


stations = [samples(key) for key in views]
origin = np.array([37.58, 1.264, 13.816, 1.3564, 5.81, 53.17, 0])


def solve():
    def residual(params):
        p = params[:7]
        cameras = initial.copy()
        cameras[:, :9] = params[7:].reshape(3, 9)
        errors = [(p-origin)/[1.57, .07, .26, .044, .55, 1.27, .66],
                  (cameras-initial)/[14, .7, 4, 2, 5, 5, 530, 44, 64, .031, .018]]
        for (geometry, _, xy, uv, weight, check, _), v in zip(stations, cameras):
            xyz, foils = geometry(p)
            errors.extend([((project(v, xyz)-xy)/weight[:, None])[~check],
                           (project(v, foils)-uv)/2.9, [min(v[1]-.2, 0)/.026]])
        return np.concatenate([np.ravel(e) for e in errors])

    out = least_squares(residual, np.r_[origin, initial[:, :9].ravel()],
                        loss='soft_l1', x_scale='jac', f_scale=2.6)
    q = initial.copy()
    q[:, :9] = out.x[7:].reshape(3, 9)
    return out.x[:7], q


def record(key, v):
    r = rotation(v[3:])
    h = photos[key][1]
    shift = 1-2*v[7:9]/[1920, h]
    return dict(key=key, frame=[1920, h], eye=v[:3].round(7).tolist(),
                target=(v[:3]+r[2]*82).round(7).tolist(), up=(-r[1]).round(7).tolist(),
                fov=round(float(np.degrees(2*np.arctan(.5*h/v[6]))), 7),
                hShift=round(float(shift[0]), 8), shift=round(float(shift[1]), 8))


def levels(key, v):
    out = []
    for k, num, (_, _, *rows) in west['DRUM']:
        if k != key:
            continue
        points = np.array([[-d, 38, west['PINS'][num][1]] for d in [2.974, *west['DEPTH']]])
        for _ in range(3):
            uv = project(v, points)
            uv[:, 1] = rows
            points = back(v, uv, points[:, 0])
        out.append(points[:, 1])
    return out


def needles(q, fixed=None):
    # Keep the centre of the structural bay. The two registered images
    # give residuals of opposite sign at the northern and southern heads.
    # Fit the lateral axis as well as the elevation. Pa8 is held back.
    def err(pair, v, key):
        marks = np.array(west['pair'](key))
        marks[:, 1] = pair[0]
        marks[:, 2] = pair[1]*np.sign(marks[:, 2])
        return project(v, marks[:, :3])-marks[:, 3:]

    def loss(p):
        return np.concatenate([err(p, v, k).ravel() for v, k in zip(q[:2], views[:2])])
    if fixed is None:
        fixed = least_squares(loss, [51.067, 19.25]).x
    return fixed, [float(rms(err(fixed, v, k))) for v, k in zip(q, views)]


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--source', type=Path)
    ap.add_argument('--save', type=Path)
    args = ap.parse_args()
    param, cameras = solve()
    print('Clover, grade, axis, pitch, flower, spire, corner', param.round(4))
    # Check the values used in west-wings.js to 2 mm (rounding).
    assert np.max(abs(param - [36.069, 1.292, 14.022, 1.309, 5.455, 51.581, -1.053])) < .002
    tiers = []
    for key, v, dataset, earlier in zip(views, cameras, stations, initial):
        if args.source:
            name, _, digest = photos[key]
            assert digest == sha256((args.source/name).read_bytes()).hexdigest()
        geom, before, xy, uv, _, check, wings = dataset
        pts, foils = geom(param)
        old_foils = geom(origin)[1]
        e = project(v, pts)-xy
        old = project(earlier, before)-xy
        print(key, 'all', len(e), rms(old), rms(e), 'wing flowers', sum(wings), rms(old[wings]), rms(e[wings]),
              'foils', len(uv), rms(project(earlier, old_foils)-uv), rms(project(v, foils)-uv),
              'held back', sum(check), rms(old[check]), rms(e[check]))
        assert rms(e[wings]) < 4.2 and rms(project(v, foils)-uv) < 3.3
        tiers.extend(levels(key, v))
    print('Independent heights', np.mean(tiers, 0).round(3))
    assert abs(np.mean(tiers, 0)[0]-31.305) < .08
    pair, errors = needles(cameras)
    np.testing.assert_allclose(pair, [48.438, 18.804], atol=.001)
    assert max(errors[:2]) < 2.2 and errors[2] < 7.4
    print('First bay, old, fixed width, fit and unseen Pa8', needles(cameras, [51.067,19.25]),
          needles(cameras, [48.486,19.25]), (pair, errors))
    if args.save:
        args.save.write_text(json.dumps([record(k, v) for k, v in zip(views, cameras)], indent=2)+'\n')
