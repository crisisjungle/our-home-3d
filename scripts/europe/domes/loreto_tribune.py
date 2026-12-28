"""Independent offline checks of the Loreto octagonal drum.

Photo IDs, authors, licenses and checksums are in photographs.json.
See forum_views.py for the registered cameras. No view is fitted here.
Heights in metres use the existing base model as their scale reference.
"""
import argparse
import hashlib
import json
from math import pi
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
VIEWS = {row['key']: row for row in json.loads((HERE / 'views.json').read_text())}

# Photo, face (4 is the door), observed upper and lower eave rows,
# lower anchor (height, projection), then (outward projection, pixel row).
# The projections are estimates. Each row refers to the centre of the bay.
BASE = (11.081, 1.761)
UPPER = (19.485, 10.319 * np.cos(pi / 8) - 8.566)
BAYS = {
    'front': [
        ('smdl37', 4, 396., 682., BASE, {
            'rail': (.774, 586.5), 'ledge': (1.137, 630.), 'outer': (.68, 454.5),
            'inner': (.544, 475.7), 'glass': (.216, 514.)}),
        ('smdl72', 4, 827.5, 1066., BASE, {
            'rail': (.774, 988.5), 'ledge': (1.137, 1018.), 'outer': (.68, 875.5),
            'inner': (.544, 899.), 'glass': (.216, 920.)})],
    'side': [
        ('smdl72', 6, 826.5, 1055., BASE, {
            'peak': (.65, 879.), 'glass': (.17, 916.5), 'sill': (.23, 985.)}),
        ('d2_6', 6, 245., 371., BASE, {
            'peak': (.65, 275.5), 'glass': (.17, 293.), 'sill': (.23, 328.)})],
    'diagonal': [
        ('smdl72', 5, 832.5, 1059., (11.013, 0.), {
            'foot': (.046, 979.), 'spring': (.166, 917.), 'crown': (.015, 898.)})]
}


def projection(key, axis):
    """The centre line of a bay, then inverse on its vertical wall plane."""
    shot = VIEWS[key]
    centre = np.array(shot['size']) / 2
    pose = np.array(shot['camera'], float)
    eye = pose[:3]
    view = pose[3:6] - eye
    view /= np.linalg.norm(view)
    right = np.cross(view, [0., 1., 0.])
    right /= np.linalg.norm(right)
    focal = centre[1] / np.tan(np.radians(pose[6]) / 2)
    p = np.stack([right * focal, np.cross(view, right) * focal, view])
    angle = axis * pi / 4
    c, s = np.cos(angle), np.sin(angle)

    def local(d, y, z):
        xyz = [10 + (8.566 + d) * c + z * s, y, (8.566 + d) * s - z * c]
        return p @ (xyz - eye)

    def image(y, d):
        q = local(d, y, 0.)
        return centre + q[:2] / q[2]

    def inverse(d, x, y):
        a = local(d, 0., 0.)
        plane = np.stack([local(d, 0., 1.) - a, local(d, 1., 0.) - a, a], axis=1)
        q = np.linalg.solve(plane, np.r_[[x, y] - centre, 1.])
        return q[:2] / q[2]

    return image, inverse


def measures():
    for name, samples in BAYS.items():
        estimates = []
        for key, face, high, low, base, marks in samples:
            image, inverse = projection(key, face)
            a, b = image(*UPPER)[1], image(*base)[1]
            # Use just the two eaves to account for the original camera's
            # framing residual. This never changes the camera or the render.
            def row(v):
                return a + (v - high) * (b - a) / (low - high)

            values = [inverse(d, image(15., d)[0], row(v))[1] for d, v in marks.values()]
            estimates.append(values)
            print(name, key, 'eave offsets px', round(a - high, 2), round(b - low, 2),
                  'm', np.round(values, 3))
            if name == 'diagonal':
                left, right = [inverse(.015, x, row(940.))[0] for x in (504.5, 540.5)]
                print('diagonal opening half-width m', round((right - left) / 2, 3))
        values = np.round(np.mean(estimates, axis=0), 3)
        print(name, 'mean m', dict(zip(marks, values.tolist())))

    # Uncorrected plate coordinates of the 120 x 50 apron tile in
    # atlasLoreto. The source is taken lower down on this very drum.
    _, inverse = projection('smdl72', 5)
    corners = [(427., 1028.), (488.5, 1027.), (488.5, 1051.), (428., 1050.5)]
    q = np.array([inverse(.01, *xy) for xy in corners])
    width = (q[1:3, 0] - q[[0, 3], 0]).mean()
    height = (q[:2, 1] - q[2:, 1]).mean()
    print('apron brick patch width and height m', np.round([width, height], 3))


def cross_check(source):
    """Falk2's oblique view is used for counts, not to fit the elevations."""
    if source:
        records = json.loads((HERE / 'photographs.json').read_text())
        expected = next(q for q in records if q['id'] == 'py_19-3840')
        if hashlib.sha256(source.read_bytes()).hexdigest() != expected['sha256']:
            raise ValueError('Expected the 3840 x 2581 py_19 photograph.')
    # Read around column 416. A simple eave-to-eave vertical fraction
    # ignores depth, foreshortening and the differing cornice projections.
    # Use the nominal elevations, not the obscuring centre-block silhouette.
    y_top, y_base = 1004.3, 1200.6
    scale = (y_base - y_top) / (UPPER[0] - BASE[0])

    def rows(levels):
        return y_top + (UPPER[0] - np.asarray(levels)) * scale

    marks = [1065.7, 1085.8, 1141.4, 1163.]
    print('py_19 approximate rows of arch, glazing, rail and projecting ledge')
    for which, levels in [
            ('previous', [16.517 + 1.081, 16.519, 13.527 + .179 / 2, 12.787 + .102 / 2]),
            ('revised', [17.118, 16.219, 13.856, 12.684 + .086 / 2])]:
        residual = rows(levels) - marks
        print(which, 'delta px', np.round(residual, 2),
              'RMS px', round(np.sqrt(np.mean(residual ** 2)), 3))
    print('separate upper hood, revised only, delta px', round(rows(17.804) - 1046.5, 2))


# Fixed outer drum boxes, x0, y0, x1, y1. Keep the same camera, scene,
# season and crop for both sets. There is no pixel alignment in this test.
BOXES = {
    'smdl37': (339, 427, 631, 658), 'smdl72': (250, 849, 738, 1043),
    'd2_6': (232, 263, 486, 355), 'vetC': (234, 289, 391, 347)
}


def compare(photos, before, after):
    from PIL import Image

    for key, box in BOXES.items():
        def get(directory, original=False):
            paths = [directory / (key + '.webp')] if original else [
                directory / (key + '-model.jpg'), directory / ('view-' + key + '.jpg')]
            path = next((p for p in paths if p.is_file()), paths[0])
            with Image.open(path) as photo:
                w, h = VIEWS[key]['size']
                # pairs.cjs trims the bottom 20 rows of vetC. The origin
                # and the part of the image containing the drum stay fixed.
                if photo.size != (w, h) and not (key == 'vetC' and photo.size == (w, h - 20)):
                    raise ValueError(f'Unexpected dimensions for {path} {photo.size}')
                return np.asarray(photo.convert('RGB').crop(box), np.float32)

        ref = get(photos, True)
        for label, directory in [('before', before), ('after', after)]:
            delta = get(directory) - ref
            print(key, label, 'RGB 0-255 MAE %.3f RMS %.3f' % (
                np.abs(delta).mean(), np.sqrt(np.mean(delta ** 2))))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, help='verify the 3840 px py_19 original')
    parser.add_argument('--compare', nargs=3, type=Path, metavar=('PHOTOS', 'BEFORE', 'AFTER'),
                        help='registered study plates and two renders from check.cjs --plates loreto')
    args = parser.parse_args()
    measures()
    cross_check(args.source)
    if args.compare:
        compare(*args.compare)
