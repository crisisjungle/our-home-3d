"""Offline plate checks for the Loreto cap. No re-registration or relighting.

The X/Y origins are those in views.json. The bottom crop on vetC is outside
the measured area. The lateral dimensions are estimates, not a survey.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import find_objects, label

from loreto_tribune import projection

HERE = Path(__file__).resolve().parent

# (globe centre, lower lead edge), upper aperture, lower aperture. Estimate
# elevations by row relative to the existing globe and eave as in the drum.
ROWS = {
    'smdl37': (4, (100., 340.), 250., 291.),
    'smdl72': (5, (232.5, 740.), 577., 667.),
    'd2_6': (6, (50.5, 210.), 155., 183.5),
}

# Roof and lantern boxes, followed by the lower eye and the tall open arch.
# vetC and smdl70 are comparison views. The rear image shows the lantern
# above the roofline of a separate building, without a full lower eye.
PLATES = {
    'smdl37': ((419, 139, 567, 335), (454, 268, 519, 311), (479, 181, 507, 219)),
    'smdl72': ((330, 298, 651, 735), (484, 638, 544, 707), (480, 388, 503, 465)),
    'd2_6': ((291, 70, 451, 209), (327, 167, 361, 194), (365, 100, 378, 132)),
    'vetC': ((251, 118, 372, 251), (315, 218, 341, 244), (312, 140, 324, 167)),
    'smdl70': ((294, 48, 396, 146), None, None),
}


def elevations():
    for key, (bay, (globe, foot), top, low) in ROWS.items():
        forward, inverse = projection(key, bay)
        a = forward(41.279, -8.566)[1]
        b = forward(22.308, 8.62 - 8.566)[1]

        def height(row, r):
            y = a + (row - globe) * (b - a) / (foot - globe)
            return inverse(r - 8.566, forward(26., r - 8.566)[0], y)[1]

        print(key, 'approx. eye heights m', np.round([height(top, 5.779), height(low, 8.137)], 3))
        if key == 'smdl72':
            print(key, 'approx. arch crown and platform bottom m',
                  np.round([height(392., 1.423), height(536., 3.41)], 3))


def check_sources(side, other):
    archive = json.loads((HERE / 'photographs.json').read_text())
    for name, file in [('d2_6-raw', side), ('py_19-3840', other)]:
        record = next(r for r in archive if r['id'] == name)
        if hashlib.sha256(file.read_bytes()).hexdigest() != record['sha256']:
            raise ValueError(f'Not the registered source {name}')
    # Independent check on Falk2's photograph. The exterior margins are
    # hand-read on two oblique outer rims. Ignore their perspective offsets.
    with Image.open(other) as im:
        a = np.asarray(im.convert('L'))
    for y, x, left, right in [(888, 439, 411, 463), (897, 582, 557, 609)]:
        dark = int(np.count_nonzero(a[y, x-17:x+18] < 45))
        print('py_19-3840 row', y, 'dark width / outside rim', dark, right-left,
              round(dark / (right-left), 3))
    print('nominal inner / outer radius before and after', np.round([.786/1.243, .595/1.121], 3))


def dark_part(rgb, box):
    x, y, r, t = box
    values = rgb[y:t, x:r] @ np.array([.299, .587, .114])
    labels, n = label(values < 45)
    if not n:
        return 0, 0, 0.
    areas = np.bincount(labels.ravel())[1:]
    i = int(areas.argmax())
    v, u = find_objects(labels)[i]
    return int(areas[i]), u.stop-u.start, y+(v.start+v.stop)/2


def compare(photos, before, after):
    def frame(folder, key):
        names = [key+'.webp'] if folder == photos else [key+'-model.jpg', 'view-'+key+'.jpg']
        path = next(folder / k for k in names if (folder / k).is_file())
        with Image.open(path) as im:
            return np.asarray(im.convert('RGB'), np.float32)

    for key, (region, eye, arch) in PLATES.items():
        images = [frame(folder, key) for folder in [photos, before, after]]
        x, y, r, t = region
        parts = [a[y:t, x:r] for a in images]
        mae = [np.abs(a-parts[0]).mean() for a in parts[1:]]
        print(key, 'RGB MAE 0-255', np.round(mae, 3))
        if eye:
            marks = [dark_part(a, eye) for a in images]
            print('  aperture width px', [m[1] for m in marks], 'centre row', [m[2] for m in marks])
            print('  dark area in tall arch px', [dark_part(a, arch)[0] for a in images])

    for key in ['m6_1', 'm6_4', 'd2_3']:
        delta = np.abs(frame(before, key)-frame(after, key))
        y, x = np.where(delta.max(axis=2) > 16)
        print(key, 'max channel difference', delta.max(), 'above 16', len(x),
              [int(v) for v in (x.min(), y.min(), x.max(), y.max())] if len(x) else [])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sources', nargs=2, type=Path, metavar=('D2_6_RAW', 'PY_19_3840'))
    parser.add_argument('--compare', nargs=3, type=Path, metavar=('PHOTOS', 'BEFORE', 'AFTER'))
    args = parser.parse_args()
    elevations()
    if args.sources:
        check_sources(*args.sources)
    if args.compare:
        compare(*args.compare)
