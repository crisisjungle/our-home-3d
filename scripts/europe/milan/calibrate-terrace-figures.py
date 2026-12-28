"""Strebewek 10. Fixed-camera fit in original pixels, no rectification.
The 3840 x 3007 image uses the existing 3840 x 3008 virtual sensor.
The values below were transcribed on that image. No download is needed.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
FLIGHT = json.loads((HERE / 'terrace-fit.json').read_text())
EYE = np.array(FLIGHT['eye'])
FORWARD = np.subtract(FLIGHT['target'], EYE)
FORWARD /= np.linalg.norm(FORWARD)
RIGHT = np.cross(FORWARD, FLIGHT['up'])
RIGHT /= np.linalg.norm(RIGHT)
BASIS = np.stack([RIGHT, np.cross(FORWARD, RIGHT), FORWARD])
FOCAL = 1504 / np.tan(np.deg2rad(FLIGHT['fov'] / 2))
CENTER = [1920, 1504 * (1 - FLIGHT['shift'])]
HASHES = {
    'big1.jpg': '8a7ee1adf016becb7a024bacc54a33fcf2d67f0cb4c666488134c733dded397c',
    'big4.jpg': 'ee8a6664df483f4ab9ed1bf0c2c80c62554f01ee194077aa260529dc8b637049',
    'big10.jpg': '6dc6df9c4a021fd8ac48c68b09813368cfa6150ef248c52905f34f133205d75a',
}

# Centre of the seating plate at each pair of feet. The outer-left body
# disappears beyond the source frame but its plinth remains visible.
SEATS = [(61, -1, 3452, 1271), (61, 1, 3754, 1280),
         (62, -1, 86, 1252), (62, 1, 368, 1255)]
# Site, kiosk, column, foot and springing line in each of the two edge
# crops. Local x=0 means x=3096 on G61 and x=0 on G62. Local y=0 is 625.
COLUMNS = [
    (61, -1, 7, (189, 713), (269, 496)), (61, -1, 0, (214, 738), (291, 508)),
    (61, -1, 1, (270, 749), (347, 520)), (61, 0, 6, (393, 804), (476, 579)),
    (61, 0, 7, (442, 836), (521, 598)), (61, 0, 0, (499, 837), (581, 603)),
    (62, 0, 7, (224, 819), (142, 594)), (62, 0, 0, (294, 817), (217, 580)),
    (62, 0, 1, (338, 782), (272, 552)), (62, 1, 6, (437, 738), (369, 506)),
    (62, 1, 7, (501, 718), (432, 483)), (62, 1, 0, (533, 682), (466, 455))]
# The first read on the white cap followed the projecting side rather
# than the centre of its upper face. Retain it to reproduce the first fit.
OLD_CAPS = [(61, -1, (447, 50)), (61, 0, (676, 123)),
            (62, 0, (95, 308)), (62, 1, (355, 182))]
CAPS = [*OLD_CAPS[:2], (62, 0, (87, 278)), OLD_CAPS[3]]
# Same x origins, y now starts at 1490. Two shafts directly below each
# axial kiosk. Lower points are axes near the foreground flower crest.
UNDER = [(61, [(327, 296), (400, 300)], [(215, 592), (278, 622)]),
         (62, [(330, 268), (399, 269)], [(454, 607), (502, 573)])]


def world(site, azimuth, y, radius, offset=0):
    a = np.deg2rad(azimuth)
    return np.array([site['x'] + radius * np.sin(a) + offset * np.cos(a), y,
                     site['z'] + radius * np.cos(a) - offset * np.sin(a)])


def screen(p):
    x, y, z = BASIS @ (p - EYE)
    return np.array([x, y]) * FOCAL / z + CENTER


def bracket_error(p, sites):
    y, distance, phase_61, phase_62 = p
    residual = []
    for i, side, u, v in SEATS:
        a = 180 + (phase_61 if i == 61 else phase_62) + 22.5 * side
        residual.extend(screen(world(sites[i], a, y, distance)) - [u, v])
    return np.array(residual)


def kiosk_error(p, sites, caps=CAPS):
    front, radius, bed, spring, cap_a, cap_b, delta = p[:7]
    oblique = front if len(p) == 7 else p[7]

    def axis(i, j, k, y):
        phase = np.rad2deg(sites[i]['phase']) + (delta if i == 61 else -delta)
        a = phase + 45 * j
        forward, side = oblique if j else front, 0
        if k is not None:
            f = np.deg2rad(22.5 + k * 45)
            forward += radius * np.cos(f)
            side = radius * np.sin(f)
        return screen(world(sites[i], a, y, forward, side)) - [3096 if i == 61 else 0, 625]

    residual = []
    for i, j, k, bottom, upper in COLUMNS:
        residual.extend(axis(i, j, k, bed) - bottom)
        residual.extend(axis(i, j, k, spring) - upper)
    for i, j, center in caps:
        residual.extend(axis(i, j, None, cap_a if i == 61 else cap_b) - center)
    return np.array(residual)


def under_error(p, sites, support):
    half, a, b = p
    upper, lower = [], []
    for i, spring, feet in UNDER:
        theta = 180 + (a if i == 61 else b)
        offset = [3096 if i == 61 else 0, 1490]
        for side, top, foot in zip([-1, 1], spring, feet):
            line = [screen(world(sites[i], theta, support['spring'] - h,
                                 support['reach'], side * half)) - offset for h in [0, 1]]
            direction = np.subtract(line[1], line[0])
            v = (foot[1] - line[0][1]) / direction[1]
            upper.extend(line[0] - top)
            lower.append(line[0][0] + v * direction[0] - foot[0])
    return np.array(upper), np.array(lower)


def rms(d):
    return np.sqrt(np.mean(np.square(d)))


def report(name, error):
    radial = np.linalg.norm(error.reshape(-1, 2), axis=1)
    print(f'{name}: {len(radial)} points, RMS xy {rms(error):.2f}, '
          f'RMS distance {rms(radial):.2f}, max {max(radial):.2f} px')


def output_views(path, sites):
    # Pure diagnostics. Neither the two edge enlargements nor these local
    # orbits are new source images or entries in the city camera register.
    path.mkdir(parents=True, exist_ok=True)
    roof = json.loads((HERE / 'roof.json').read_text())
    full = [['flight', FLIGHT['eye'], FLIGHT['target'], FLIGHT['fov'], 0,
             FLIGHT['up'], [0, FLIGHT['shift'] / 2]],
            next(row for row in roof if row[0] == 'P176terrace')]
    (path / 'whole.json').write_text(json.dumps(full))
    views = []
    for i, site in sites.items():
        x = 3096 if i == 61 else 0
        fov = 2 * np.rad2deg(np.arctan(532 / FOCAL))
        crop = [(x + 372 - CENTER[0]) / 744, (625 + 532 - CENTER[1]) / 1064]
        views.append([f'crop{i}', FLIGHT['eye'], FLIGHT['target'], fov, 0, FLIGHT['up'], crop])
        views.append([f'lower{i}', FLIGHT['eye'], FLIGHT['target'], fov, 0, FLIGHT['up'],
                      [crop[0], (1360 + 532 - CENTER[1]) / 1064]])
        a = np.rad2deg(site['phase']) + (-22.5 if i == 61 else 22.5)
        for name, offset, y, r, d, field in [
                ('whole', 0, 45.52, 6.2, .7, 53), ('primary', 0, 45.13, 2.64, 1.146, 42),
                ('far', -30, 44.6, 3.07, 1.146, 38), ('near', 33, 45.43, 3, 1.146, 38),
                ('secondary', 45 if i == 61 else -45, 45.17, 2.85, 1.146, 37),
                ('below', 12, 43.29, 3.42, 1.146, 45)]:
            eye = world(site, a + offset, y, r)
            target = world(site, a + (offset if name == 'secondary' else 0), 44.95, d)
            views.append([f'{name}{i}', eye.tolist(), target.tolist(), field])
    (path / 'views.json').write_text(json.dumps(views))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plates', type=Path, help='Verify optional 3840 px source plates')
    parser.add_argument('--views', type=Path, help='Write inputs for review.cjs here')
    args = parser.parse_args()
    if args.plates:
        for name, expected in HASHES.items():
            assert hashlib.sha256((args.plates / name).read_bytes()).hexdigest() == expected, name
        print('Strebewek 01, 04, 10: local hashes verified. Only 10 enters the fit.')
    result = json.loads(subprocess.check_output(['node', HERE / 'terrace-figures-check.mjs', '--json']))
    sites = {int(k): s for k, s in result['sites'].items()}
    fit = least_squares(bracket_error, [44.5, 1.1, 0, 0], args=(sites,))
    phases = [np.rad2deg(s['phase']) - 180 for s in sites.values()]
    actual = [result['seat'], result['reach'], *phases]
    print('Plate elevation, reach and two phases', np.round(fit.x, 4), 'built', np.round(actual, 4))
    assert np.max(np.abs(fit.x - actual) / [.001, .001, .05, .05]) < 1
    report('Seats', bracket_error(actual, sites))
    q = result['kiosk']
    # Baseline is the first kiosk study. The shipping generic shaft had
    # no corresponding split windows, bracket figures or plinth centres.
    first = [.808, .207, 43.893, 44.69, 46.19, 45.73, 0.]
    fit = least_squares(kiosk_error, first, args=(sites, OLD_CAPS))
    delta = [np.rad2deg(s['angle'] - s['phase']) for s in sites.values()]
    assert abs(sum(delta)) < 1e-6
    common = [q[k] for k in ('distance', 'radius', 'bed', 'spring', 'cap61', 'cap62')] + [4.6]
    assert abs(fit.x[-1] - common[-1]) < .02
    assert np.max(np.abs(fit.x[:6] - common[:6])) < .001
    report('First study, old cap read', kiosk_error(first, sites, OLD_CAPS))
    old = kiosk_error(common, sites, OLD_CAPS)
    report('One radius, old cap read', old)
    base = kiosk_error(common, sites)
    print('G62 white cap, old vs corrected xy', old[-4:-2].round(1), base[-4:-2].round(1))
    # Keep chamber heights and the stone model for each kiosk fixed. On
    # each subset refit just the two radii and the angular offset. The cap
    # heights had already been set from this photo, so this is an internal
    # consistency check, not independent validation by a second camera.
    def updated(p):
        return [p[0], *common[1:6], p[2], p[1]]

    def solve(index):
        opt = least_squares(lambda p: kiosk_error(updated(p), sites)[index],
                            [common[0], common[0], common[-1]])
        return opt.x

    feet = np.arange(48).reshape(-1, 4)[:, :2].ravel()
    heads = np.arange(48).reshape(-1, 4)[:, 2:].ravel()
    for label, index in [('feet', feet), ('springing lines', heads), ('caps', slice(48, None))]:
        print(label, 'axial, diagonal, offset', np.round(solve(index), 4))
    actual = [q['front'], q['oblique'], delta[0]]
    assert np.max(np.abs(solve(slice(48)) - actual)) < .001
    current = kiosk_error(updated(actual), sites)
    # A registration shift of a whole tower cannot remove the opposite
    # vertical residuals on its two kiosks.
    per_tower = base[:48].reshape(2, 12, 2)
    translated = per_tower - per_tower.mean(axis=1, keepdims=True)
    report('Best image translation per shaft', translated.ravel())
    for label, err in [('Common', base), ('Split', current)]:
        report(label + ' columns', err[:48])
        report(label + ' caps', err[48:])
        report(label + ' full group', err)
        print('Mean column dy per kiosk', err[:48].reshape(4, 6, 2)[:, :, 1].mean(axis=1).round(1))
        print('Cap dx and dy G61 oblique/axial then G62 axial/oblique', err[48:].reshape(-1, 2).round(1))
    assert all(rms(current[index]) < rms(base[index]) for index in (feet, heads, slice(48, None)))
    # The four lower shafts have their own azimuth and separation. Their
    # upper controls fit those parameters. The lower four abscissae do not.
    support = result['support']
    fit = least_squares(lambda p: under_error(p, sites, support)[0], [.11, 0, -10])
    actual = [support['half'], support['61'], support['62']]
    assert np.max(np.abs(fit.x - actual)) < .001
    upper, lower = under_error(actual, sites, support)
    report('Four lower shafts, top centres', upper)
    print('Four lower points dx', lower.round(1), 'RMS', round(rms(lower), 2))
    for i, s in sites.items():
        span = np.array(s['rows'])
        dx = span[:, 3:] - span[:, 1:3]
        print(f'G{i}: {len(dx)} body rows, horizontal RMS {rms(dx):.2f}, '
              f'max {np.abs(dx).max()} px, visible within photographed spans '
              f'{s["area"]} px, legacy depth within 0.12 m or closer {s["old"]}')
    if args.views:
        output_views(args.views, sites)


if __name__ == '__main__':
    main()
