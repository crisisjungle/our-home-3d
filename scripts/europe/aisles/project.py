"""Build the registered glass plates used by the Duomo's two elevations.

Run with a disposable cache directory. The four measured corners per photograph
are in top-left, top-right, bottom-left, bottom-right order on a guide scaled
to 500 px wide. Some points lie beyond the photograph, on extensions of the
real leads. Never stretch a cropped view over the rest of the window.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import cv2 as cv
import numpy as np
from PIL import Image, ImageOps

from fields import study

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2]/'web/europe/inside/aisles'
M = json.loads((HERE/'plates.json').read_text())
EDGE = 4096
WIDTH = 326
# 12 bays per row. Preserve gutters through the first three mip levels.
HEIGHT = 2016
U = np.linspace(0, 1, WIDTH, dtype=np.float32)[None, :]
V = np.linspace(0, 1, HEIGHT, dtype=np.float32)[:, None]
SHADOW = np.array([18, 22, 27], np.float32)


def read(cache, key, manifest=M):
    p = manifest['sources'][key]
    file = cache/p['path']
    if not file.exists():
        partial = file.with_suffix('.part')
        subprocess.run(['curl', '-fLsS', '--max-time', '1200', p['src'],
                        '-o', str(partial)], check=True)
        partial.replace(file)
    if hashlib.sha256(file.read_bytes()).hexdigest() != p['sha256']:
        raise ValueError(f'Check the source version of {file} before projecting')
    with Image.open(file) as source:
        im = ImageOps.exif_transpose(source).convert('RGB')
        if im.size != (p['width'], p['height']):
            raise ValueError(f'Unexpected orientation for {file}')
        return np.array(im)


def project(cache, entry):
    key, quad = entry
    im = read(cache, key)
    src = np.array(quad, np.float32).reshape((4, 2)) * im.shape[1]/500
    dst = np.float32([[0, 0], [WIDTH, 0], [0, HEIGHT], [WIDTH, HEIGHT]])
    projection = cv.getPerspectiveTransform(src, dst)
    return cv.warpPerspective(im, projection, (WIDTH, HEIGHT),
                              flags=cv.INTER_LANCZOS4,
                              borderValue=tuple(map(float, SHADOW))).astype(np.float32)


def combine(plate, second, weight):
    return plate+(second-plate)*np.clip(weight, 0, 1)[..., None]


def finish(plate, ev=1, black=12):
    # Separate transmitted light from ambient wall illumination. Leave the
    # outlines and the broad crossbars intact, especially in the quatrefoils.
    p = np.clip((plate-black)/(255.-black), 0, 1)
    l = p.max(axis=-1, keepdims=True)
    return 3 + p*245*(ev/(1+(ev-1)*l))


def opening(cache, number, rec):
    if rec.get('study') == 'full':
        return study(number, WIDTH, HEIGHT)
    p = [project(cache, src) for src in rec['plates']]
    base = p[0]
    if number == 1:
        # The wide exposure supplies the radial fan cropped in the second.
        base = combine(base, p[1], (V-.111)*70)
    elif number == 2:
        # The second photo only contains the bottom five registers.
        base = combine(base, p[1], (V-.526)*52)
    elif number == 4:
        # CVMI nos. 65–73. The Dall'Orto detail of Moses in prayer,
        # the manna and the angel blessing Jacob includes the bottom
        # three registers, with a narrow crop at the top of the third.
        count = round(HEIGHT*.225)
        detail = cv.resize(p[1], (WIDTH, count), interpolation=cv.INTER_AREA)
        base[-count:] = combine(base[-count:], detail, np.linspace(-.14, 4, count)[:, None])
    elif number == 6:
        # Follow the two sloping edges of the pediment. Keep the visible
        # tiled floor at the base of the upper chapel in the glass.
        base = combine(base, SHADOW, (V-.768-abs(U-.5)*.058)*105)
    elif number == 8:
        base = combine(base, SHADOW, (V-.908-abs(U-.5)*.07)*79)
        mask = (.56*V-.136 < U) & (U < .54*V-.012) & (V > .714)
        base[mask] = SHADOW
    elif number == 9:
        # The off-axis shot puts the crest at u=.70 in the photograph.
        # Preserve the blue Madonna and two gold panels to its left.
        edge_u = [.0, .16, .183, .262, .282, .355, .372, .454, .54,
                  .605, .68, .757, .832, .88, .982, 1.]
        edge_v = [.959, .938, .905, .904, .888, .888, .866, .865, .843,
                  .833, .831, .833, .839, .856, .861, .858]
        limit = np.interp(U, edge_u, edge_v).astype(np.float32)
        base = combine(base, SHADOW, (V-limit)*112)
    elif number == 15:
        base = combine(base, p[1], (.163-V)*57)
        base = combine(base, SHADOW, (V-.857-abs(U-.5)*.159)*91)
    elif number in (33, 34):
        base = combine(base, SHADOW, (V-.916-abs(U-.5)*.047)*64)
        low = (V > (.837 if number == 33 else .878)) & (abs(U-.5)<.128)
        base[low] = SHADOW
    elif number == 38:
        # Only the upper portion is visible behind the baptismal canopy.
        count = round(.526*HEIGHT)
        upper = cv.resize(base, (WIDTH, count), interpolation=cv.INTER_AREA)
        base[:] = study(number, WIDTH, HEIGHT)
        base[:count] = upper
    levels = {1: .84, 2: 1.28, 4: .85, 7: .95, 9: 1.32,
              14: 1.19, 15: 1.12, 30: .78, 32: 1.15, 37: 1.17}
    black = {16: 29, 33: 29, 34: 25, 35: 23, 36: 19, 37: 34}
    return finish(base, levels.get(number, 1.), black.get(number, 12))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('cache', type=Path)
    parser.add_argument('--sheet', action='store_true')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    canvas = np.zeros((EDGE, EDGE, 3), np.uint8)
    uv, tiles, n = {}, {}, 0
    # Keep previously registered image UVs stable when adding a colour
    # study. There are no photographic sources assigned to V26 or V39.
    for num, rec in sorted(M['windows'].items(), key=lambda item: 'plates' not in item[1]):
        if 'plates' not in rec and 'study' not in rec:
            continue
        # The south transept has a pair of high-resolution plates inside.
        # Downsample those same registrations for the exterior atlas.
        if num in ('15','16'):
            name = 'martino' if num == '15' else 'sacrestia'
            with Image.open(OUT.parent/'agnese'/(name+'.webp')) as source:
                plate = np.asarray(source.convert('RGB').resize(
                    (WIDTH,HEIGHT),Image.Resampling.LANCZOS))
        else:
            plate = opening(args.cache, int(num), rec)
        x, y = 8+340*(n % 12), 16+2048*(n//12)
        tile = np.uint8(np.clip(plate+.5, 0, 255))
        canvas[y-7:y+HEIGHT+7, x-7:x+WIDTH+7] = np.pad(
            tile, ((7, 7), (7, 7), (0, 0)), mode='edge')
        uv[num] = [x/EDGE, 1-(y+HEIGHT)/EDGE, WIDTH/EDGE, HEIGHT/EDGE]
        tiles[num] = tile
        n += 1
    # V25 has a dedicated full-resolution image inside. Use its visible
    # area in the last free slot outside, with the same vertical datum.
    assert n == 23
    x, y = 3748, 2064
    tile = np.asarray(Image.open(OUT.parent/'tecla'/'damasceno.webp')
                      .convert('RGB').resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS))
    canvas[y-7:y+HEIGHT+7, x-7:x+WIDTH+7] = np.pad(
        tile, ((7, 7), (7, 7), (0, 0)), mode='edge')
    uv['25'] = [x/EDGE, 1-(y+HEIGHT)/EDGE, WIDTH/EDGE, HEIGHT/EDGE]
    tiles['25'] = tile
    n += 1
    if n > 24:
        raise ValueError('The planned packing has 24 positions')
    image = OUT/'windows.webp'
    Image.fromarray(canvas).save(image, 'WEBP', quality=90, method=6)
    (OUT/'windows.json').write_text(json.dumps(uv, indent=2)+'\n')
    if args.sheet:
        board = np.zeros((1120, 1352, 3), np.uint8)
        for i, (num, tile) in enumerate(tiles.items()):
            a, b = (i%13)*104, (i//13)*560
            board[b:b+532, a:a+100] = cv.resize(tile, (100, 532), interpolation=cv.INTER_AREA)
            cv.putText(board, 'V'+num, (a+4, b+553), cv.FONT_HERSHEY_SIMPLEX,
                       .55, (255, 238, 173), 1, cv.LINE_AA)
        Image.fromarray(board).save(args.cache/'rectified.jpg', quality=95)
    print(len(tiles), 'registered plates,', image.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
