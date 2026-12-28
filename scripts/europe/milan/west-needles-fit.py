"""West first bay. Native pixels in the four existing 1920-wide photographs.

No changes to the camera list. Use --views FILE to export local cameras for
west-needles-check.mjs. --plates DIR also verifies exact inputs. The auxiliary
north-west frame Ob6 is measured in place and has no distributed pixels.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

import numpy as np
from scipy.optimize import least_squares

GABLES = runpy.run_path(str(Path(__file__).with_name('west-gables-fit.py')))
CAMERA = runpy.run_path(str(Path(__file__).with_name('west-lights-fit.py')))['camera']
PHOTOS = {
    'Sk19': ('front.jpg', 1280, '56f25c90cc8ab4315164a249071a91f74981b41cb60ab64fa4fba14b8c7bf3d1'),
    'Pe5': ('glass5.jpg', 1440, '098b3cbd9de3e257cdabcc996023b5f124dc9d8704072ab31840c876a782d41a'),
    'Ob6': ('glass6.jpg', 1440, '6dfa68f9632d98109c2f0dfe420852e21f223b6b518711659bb35536e40cf342'),
    'Pa8': ('glass8.jpg', 2560, '695cd0fc0e18d22b94446ebeb13036660a98b909e2d0d2acc8787a8fc8e9041c')}
# Sk19 is Skarkkai's full frame. Ob6 controls are the six preceding pinnacles,
# three central window landmarks, both aisle arches and the Madonnina.
CONTROLS = [
    (-1.87, 53.17, -18.66, 420, 249), (-1.87, 53.17, 18.66, 939, 288),
    (-1.87, 62.77, -9.18, 557, 130), (-1.87, 62.77, -6.13, 600, 134),
    (-1.87, 62.77, 6.13, 769, 150), (-1.87, 62.77, 9.18, 811, 154),
    (-.22, 44.397, 0, 685, 414), (-.464, 32.825, -3.4, 637, 571),
    (-.464, 32.825, 3.4, 734, 572), (-.22, 29.899, -13.819, 485, 609),
    (-.22, 29.853, 13.696, 873, 625), (97.6, 108.5, 0, 360, 24)]
TRAIN = [('Sk19', -1, 603, 335), ('Sk19', 1, 1214, 337),
         ('Ob6', 1, 1392, 983), ('Pe5', 1, 1372, 772)]
TEST = [('Pa8', -1, 385, 640), ('Pa8', 1, 1578, 641)]


def rms(xy):
    return np.sqrt(np.mean(np.square(xy).sum(axis=1)))


def stations():
    # Pair marks were read on the 1200-wide crop whose native top is 375.
    src = np.array(CONTROLS)

    def err(t):
        p = CAMERA(t, 720, 'Ob6')[0]
        return p(src[:, :3])*2 - (src[:, 3:]*1.6 + [0, 375])

    r = least_squares(lambda t: err(t).ravel(), [119, -62, 39, -4, 1400, -.005],
                      loss='soft_l1', f_scale=5.8)
    print('Ob6 controls RMS %.3f px' % rms(err(r.x)))
    v = CAMERA(r.x, 720, 'Ob6')[1]
    views = {'Sk19': ['Sk19', *GABLES['WEST'][1:]],
             'Ob6': ['Ob6', v['eye'], v['target'], v['fov'], 0, v['up']]}
    for key in ['Pe5', 'Pa8']:
        views[key] = GABLES['fit'](key)[0]
    return views


def lens(v):
    key, eye, target, angle, _, up = v
    eye, up = np.array(eye), np.array(up)
    forward = np.array(target)-eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, up)
    mid = PHOTOS[key][1]*.5
    f = mid/np.tan(np.radians(angle*.5))

    def project(x, y, z):
        d = np.array([x, y, z])-eye
        return np.array([960+f*(d@right)/(d@forward), mid-f*(d@up)/(d@forward)])

    def invert(u, v, x=11.2):
        ray = forward+((u-960)*right+(mid-v)*up)/f
        return eye+(x-eye[0])*ray/ray[0]

    return project, invert


def measure(views):
    rays = {key: lens(v) for key, v in views.items()}

    def residual(p, rows):
        x, y, z = p
        return np.array([rays[k][0](x, y, s*z)-[u, v] for k, s, u, v in rows])

    old = [11.2, 53.24, 19.25]
    free = least_squares(lambda p: residual(p, TRAIN).ravel(), old)
    print('unconstrained, off the pier grid, rejected', free.x.round(3))
    solve = least_squares(lambda h: residual([11.2, h[0], 19.25], TRAIN).ravel(), [53.24])
    height = round(float(solve.x[0]), 3)
    new = [11.2, height, 19.25]
    assert height == 51.067
    print('on pier grid', new)
    for label, rows in [('fit', TRAIN), ('held out', TEST), ('all', TRAIN+TEST)]:
        a, b = [residual(p, rows) for p in [old, new]]
        print('%s n=%d nominal tip RMS %.2f -> %.2f px' % (label, len(rows), rms(a), rms(b)))
        if label == 'all':
            for row, before, after in zip(rows, a, b):
                k, s, u, v = row
                p = rays[k][1](u, v)
                print(k, 86 if s < 0 else 59, 'estimated y,z', p[1:].round(3),
                      'residual xy', before.round(2), '->', after.round(2))
    # Section changes are differential readings, so a common top offset in
    # one view does not become a systematic error in the drum or figure.
    for station, u, v, foot, change, base in [
            ('Sk19', 1214, 337, 360, 383, 426),
            ('Sk19', 603, 335, 355, 380, 423),
            ('Pe5', 1372, 772, 813, None, None),
            ('Pa8', 1578, 641, 685, None, None),
            ('Pa8', 385, 640, 679, None, None)]:
        inv = rays[station][1]
        drops = [inv(u, v)[1]-inv(u, y)[1] for y in (foot, change, base) if y]
        print(station, 'at', u, 'observed top to foot / shoulder / ledge (m)',
              np.round(drops, 3))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--views', type=Path)
    parser.add_argument('--plates', type=Path)
    args = parser.parse_args()
    if args.plates:
        for file, _, digest in PHOTOS.values():
            assert sha256((args.plates/file).read_bytes()).hexdigest() == digest, file
        print('4 measurement sources verified')
    views = stations()
    measure(views)
    if args.views:
        args.views.write_text(json.dumps(list(views.values()), indent=2)+'\n')
