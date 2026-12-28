"""Reproduce the Salvátor crossing measurements without fetching any files.

The camera and 1887 plan scale come from plan.py. The check compares the
revised opening against the visible rear edge, keeping those inputs fixed.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from plan import SHOTS

HERE = Path(__file__).resolve().parent
HOUSE = HERE.parents[3] / 'web/europe/salvator/interior'
PLAN = json.loads((HOUSE / 'plan.json').read_text())
VIEWS = {v['key']: v for v in json.loads((HERE / 'views.json').read_text())}
PHOTOS = HOUSE.parents[1] / 'photographs/salvator'
CROSSING = PLAN['centre']
AXIS = PLAN['axes']
DEPTH = 1.106

# Absolute source pixel locations. Both images are upright after EXIF.
# Three columns and four courses on the drum. in34L shows the lower
# portion of the glass and two vertical mullions at the clearest scale.
SILL = {'in27L': (542., 600., 295.), 'in34L': (286., 333., 458.)}
# Baseline mesh intersections at the aperture centre with the original
# 16.281 m profile. study() in check.cjs measures the current geometry.
BASELINE = {'in6L': 98.78, 'in27L': 289.56, 'in34L': 445.59}
# Camera-aligned regions were fixed before changing surfaces or lighting.
BOXES = {
    'in27L': {'crossing': (369, 224, 767, 555), 'barrel': (381, 21, 751, 209),
              'drum': (449, 291, 682, 397), 'choir': (504, 443, 626, 551)},
    'in34L': {'crossing': (140, 372, 465, 651), 'barrel': (127, 58, 482, 340),
              'drum': (207, 455, 405, 536), 'choir': (255, 579, 357, 665)}
}


def camera(key):
    shot = VIEWS[key]
    origin = np.array(shot['eye'])
    centre = np.array(shot['size']) * .5
    f = centre[1] / np.tan(np.radians(shot['fov']) / 2)
    front = np.array(shot['target']) - origin
    front /= np.linalg.norm(front)
    side = np.cross(front, shot['up'])
    side /= np.linalg.norm(side)
    up = np.cross(side, front)

    def lift(x, u, v):
        ray = front * f + side * (u - centre[0]) - up * (v - centre[1])
        return origin + ray * ((x - origin[0]) / ray[0])

    def project(xyz):
        d = xyz - origin
        return centre + np.stack([d @ side, -d @ up], axis=-1) * (f / (d @ front))[..., None]

    return lift, project


def apertures():
    for key in VIEWS:
        marks = SHOTS[key[:-1]][2]
        lift, project = camera(key)
        nave = lift(AXIS[4] + DEPTH, *marks['apex0'])
        sanctuary = lift(AXIS[5] - DEPTH, *marks['apex1'])
        assert np.allclose(project(nave), marks['apex0']) and abs(nave[1] - 17.39) < .075
        print(key, 'nave rear, choir front m', np.round([nave[1], sanctuary[1]], 3))
        if key in SILL:
            left, right, y = SILL[key]
            z = CROSSING + 5.063
            top = lift(z - .249, (right + left) / 2, y)[1]
            width = lift(z, right, y)[2] - lift(z, left, y)[2]
            print('  top of sill, glass width m', np.round([top, width], 3))


def opening_trace(key, photo):
    """A silhouette fit, independent of brightness in the rendered image."""
    grey = photo.mean(axis=-1)
    if key == 'in27L':
        start, threshold = 242, 144
        x = 570 + np.arange(-135, 136, 9)
    else:
        start, threshold = 411, 102
        x = 307 + np.arange(-110, 111, 8)
    # Look for sustained light in the real image below the near rim.
    rows = []
    for col in x:
        a = grey[start:, col - 1:col + 2].mean(1)
        bright = (a[:-2] > threshold) & (a[1:-1] > threshold) & (a[2:] > threshold)
        rows.append(start + np.flatnonzero(bright)[0])
    _, project = camera(key)
    t = -np.cos(np.linspace(0, np.pi, 256))
    for label, top, shape in [('previous', PLAN['apex'], 2.), ('revised', 17.39, 2.07)]:
        z = PLAN['cross'] * t
        y = PLAN['capital'] + (top - PLAN['capital']) * (1 - abs(t)**shape)**(1 / shape)
        px = project(np.stack([np.full_like(z, AXIS[4] + DEPTH), y, z], axis=-1))
        delta = np.interp(x, px[:, 0], px[:, 1]) - rows
        print(key, label, len(rows), 'contour points, vertical RMS px',
              round(float(np.mean(delta**2)**.5), 3))


def strips(photo, directory):
    """Unroll the visible east halves of six nave soffits for inspection."""
    import cv2
    _, project = camera('in27L')
    t, z = np.meshgrid(np.linspace(.46, 0, 472), np.linspace(0, 1, 218), indexing='ij')
    y = PLAN['impost'] + (PLAN['arch'] - PLAN['impost']) * np.sin(np.pi * t)
    depth = PLAN['nave'] + z * (PLAN['pier'] + .799 - PLAN['nave'])
    tiles = []
    for j in (1, 2, 3):
        a = AXIS[j] + .702
        b = AXIS[j + 1] - (1.103 if j == 3 else .702)
        x = (a + b) / 2 + (b - a) / 2 * np.cos(np.pi * t)
        for s in (-1, 1):
            uv = project(np.stack([x, y, s * depth], axis=-1))
            q = cv2.remap(photo, np.float32(uv[..., 0]), np.float32(uv[..., 1]), cv2.INTER_LINEAR)
            grey = q.mean(axis=-1)
            # Local contrast is enhanced only on this measurement sheet.
            # The room uses the resulting contours, never these pixels.
            tiles.append(146 + (grey - cv2.GaussianBlur(grey, (0, 0), 11)) * 6.28)
    directory.mkdir(parents=True, exist_ok=True)
    sheet = np.uint8(np.clip(np.hstack(tiles), 0, 255))
    Image.fromarray(sheet).save(directory / 'soffits.png')


def load(path, key):
    with Image.open(path) as im:
        if list(im.size) != VIEWS[key]['size']:
            raise ValueError(f'Unregistered plate dimensions {path} {im.size}')
        return np.float32(im.convert('RGB'))


def compare(key, ref, before, after):
    for folder in [before, after]:
        img = load(folder / ('room-' + key + '.jpg'), key)
        for region, (l, t, r, b) in dict(full=(0, 0, img.shape[1], img.shape[0]), **BOXES[key]).items():
            a = ref[t:b, l:r, :]
            g = img[t:b, l:r, :]
            delta = np.abs(g - a).mean()
            corr = np.corrcoef(a.ravel(), g.ravel())[0, 1]
            print(f'{key} {folder.name} {region} RGB MAD {delta:.3f} correlation {corr:.3f}')


def check(folder):
    report = json.loads((folder / 'room-check.json').read_text())
    study = report['drum']
    assert study['lights'] == 96 and study['bars'] == 88
    assert report['indirect'] and report['windows'] == 59
    assert report['publicViews'] == 10 and report['walkCount'] == 1594
    assert len(report['frames']) == 36 and all(f['holes'] is None for f in report['frames'])
    assert len(study['levels']) == 3
    print('checked', len(report['frames']), 'opaque room passes,', report['triangles'], 'triangles')
    for q in study['levels']:
        key = q['key']
        assert SHOTS[key[:-1]][2]['apex0'] == [q['x'], q['y']]
        errors = np.abs(np.array([BASELINE[key], q['model']]) - q['y'])
        print(key, 'observed centre column', q['x'], 'absolute vertical errors px', np.round(errors, 3))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--photos', type=Path, default=PHOTOS, help='upright, registered WebP plates')
    parser.add_argument('--strips', type=Path, help='write the soffit diagnostic in the study directory')
    parser.add_argument('--compare', type=Path, nargs=2, metavar=('BEFORE', 'AFTER'))
    args = parser.parse_args()
    apertures()
    for name in BOXES:
        rgb = load(args.photos / (name + '.webp'), name)
        opening_trace(name, rgb)
        if name == 'in27L' and args.strips:
            strips(rgb, args.strips)
        if args.compare:
            compare(name, rgb, *args.compare)
    if args.compare:
        check(args.compare[1])
