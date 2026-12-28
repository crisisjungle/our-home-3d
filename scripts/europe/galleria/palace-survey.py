"""Check Palazzo Reale against two views without changing any cameras.

The 2022 street elevation sets the scale of the extra parapet and the
balcony. Its registration residuals measure fit, not independent accuracy.
The terrace pose is read as-is, including the crop offset, then checked
against additional marks read on Zairon's 3840 px photograph. Divide
source coordinates by four for reports at the comparison width of 960 px.
Occulted windows and the extrapolated upper right corner are not used
as new marks. Retain the original six-point result separately.

Run from anywhere with Python + numpy and the project's node dependencies.
The optional two photo paths only verify inputs, no images are written.
See web/europe/galleria/CREDITS.txt for attribution.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np

HERE = Path(__file__).resolve().parent
STREET = dict(eye=[14.536, 1.859, 73.969], target=[19.74, 1.968, 82.508],
              up=[-.019, 1, -.001], fov=84.733, hShift=.002, shift=-.002)
# Integer source coordinates, with two roof pinnacles crossing the row.
UPPER = {0: (592, 474), 1: (823, 431), 3: (1265, 344), 4: (1467, 304),
         5: (1660, 272), 6: (1846, 237), 7: (2019, 202), 8: (2180, 158),
         9: (2336, 127), 10: (2489, 100)}
FLIGHT_HASH = '6dc6df9c4a021fd8ac48c68b09813368cfa6150ef248c52905f34f133205d75a'
STREET_HASH = '2cbca7bf8e3645c1a2e843a3619e07adce0d36a5f013f839aa5bc9178155e546'


def project(camera, height, points):
    v = np.subtract(camera['target'], camera['eye'])
    v /= np.linalg.norm(v)
    r = np.cross(v, camera['up'])
    r /= np.linalg.norm(r)
    delta = np.asarray(points)-camera['eye']
    q = delta @ np.stack((r, np.cross(v, r), v)).T
    centre = [480*(1-camera.get('hShift', 0)), height*.5*(1-camera['shift'])]
    f = height*.5/np.tan(np.deg2rad(camera['fov']/2))
    return centre+f*q[:, :2]/q[:, 2:]


def rms(d):
    return np.sqrt(np.mean(np.sum(d*d, axis=1)))


def compare(name, camera, h, before, after, marks):
    old, new = [rms(project(camera, h, a)-np.asarray(marks)/4) for a in (before, after)]
    print(f'{name}: {old:.2f} -> {new:.2f} px RMS ({len(marks)} points at 960 px width)')
    return old, new


def check():
    built = json.loads(subprocess.check_output(
        ['node', str(HERE/'palace-check.mjs'), '--json'], text=True))
    terrace = json.loads((HERE.parent/'milan/terrace-fit.json').read_text())
    # The gallery is at piazza grade, 1 m below the cathedral sill.
    for key in ('eye', 'target'):
        terrace[key][1] += 1
    a, b = np.asarray(built['corners'])
    w = np.linalg.norm(b-a)
    ax, az = (b-a)/w

    def at(u, y, d):
        return [a[0]+(w/2+u)*ax-d*az, y, a[1]+(w/2+u)*az+d*ax]

    legacy = np.asarray([[70.08, 0, 92.31, 146, 274], [70.08, 20.84, 92.31, 98, 56],
                         [4.1, 0, 131.77, 689, 124], [4.1, 20.84, 131.77, 724, -34],
                         [37, 0, 112.04, 430, 208], [37, 6.13, 112.04, 430, 162]])
    error = rms(project(terrace, 752, legacy[:, :3])-legacy[:, 3:])
    print(f'Original 6 controls, including off-frame point and assumed gate: {error:.2f} px RMS')

    def old_window(j):
        port = j in (5, 7)
        row = 208 if port else 168 if j % 2 else 172
        y = .03+(21.45-.03)*(1-row/576)/(.917 if port else 1)
        return at((j-6)*w/13, y, .944 if abs(j-6) <= 1 else .132)

    _, win = compare('Terrace, visible upper shutters', terrace, 752,
                     [old_window(j) for j in UPPER], [built['windows'][j] for j in UPPER],
                     list(UPPER.values()))
    left = np.asarray([59.62, 64.42])
    right = np.asarray([-12.82, 107.6])

    def gate(p, q, t):
        x, z = p*(1-t)+q*t
        return [x, .108, z]

    prior = [at(-w/2, 21.48, .44), at(0, .108, .944),
             at(-w*1.5/13, 5.86, 2.52), at(w*1.5/13, 5.86, 2.52), gate(b, right, .5)]
    current = [at(-w/2, built['parapet'], .431), at(.244, .108, .944),
               at(.244-9.593, 6.449, 2.483), at(.244+9.593, 6.449, 2.483), built['wing']]
    # Left parapet, main threshold, lower balcony ends, right wing gate.
    # Report the wing separately too. In this oblique view its horizontal
    # error grows even though the correct second bay is unambiguous.
    marks = [(392, 205), (1854, 780), (1594, 653), (2152, 523), (2988, 591)]
    _, key = compare('Terrace, facade and gate', terrace, 752, prior, current, marks)
    shift = project(terrace, 752, [current[-1]])[0]-np.asarray(marks[-1])/4
    print(f'Right gate, terrace residual x={shift[0]:.1f}, y={shift[1]:.1f} px')

    old = [prior[0], at(w/2, 21.48, .44), at(0, 23.438, 1.65),
           prior[1], gate(a, left, .5), prior[-1]]
    new = [current[0], at(w/2, built['parapet'], .431), at(.244, built['attic'], 1.538),
           current[1], gate(a, left, .3), current[-1]]
    _, register = compare('Street elevation registration', STREET, 640.5, old, new,
                          [(710, 625), (3162, 568), (1931, 521),
                           (1934, 1352), (364, 1396), (3499, 1340)])
    assert win < 7 and key < 16 and register < 6
    print('Total court rays', 2*built['casts'], 'court triangles', built['triangles'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--photos', nargs=2, type=Path, metavar=('STREBEWEK10', 'LENZ'))
    args = parser.parse_args()
    if args.photos:
        for path, digest in zip(args.photos, (FLIGHT_HASH, STREET_HASH)):
            if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
                raise ValueError('Different source image: '+str(path))
    check()
