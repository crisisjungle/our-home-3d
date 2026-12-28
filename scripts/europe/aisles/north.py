"""Perspective cuts for the Arzo columns, ceiling and north wall sculptures."""
import argparse
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image

from project import HERE, OUT, read
from meridiana import dial_images

M = json.loads((HERE/'north.json').read_text())
W, H = 3072, 2352
# Each source uses its own measured reference width. Quads run across the
# top then across the bottom. See also photos and measurements in CREDITS.
DETAILS = [
    # key, source, guide width, corners, left, top, target width, target height
    ('arzo', 'ln31', 500, [225, 300, 261, 298, 219, 673, 278, 673], 12, 12, 226, 1454),
    ('base', 'ln31', 500, [203, 671, 287, 671, 199, 713, 292, 713], 253, 12, 312, 160),
    ('capital', 'ln31', 500, [201, 251, 288, 251, 201, 297, 288, 297], 253, 186, 312, 167),
    ('post', 'fo3', 500, [116, 97, 177, 97, 122, 202, 182, 203], 253, 370, 259, 433),
    ('frieze', 'ln31', 500, [241, 156, 449, 335, 243, 242, 422, 380], 254, 819, 905, 173),
    ('tympanum', 'ln31', 500, [96, 222, 145, 198, 102, 257, 153, 216], 1169, 816, 213, 134),
    ('ceiling', 'ln5', 330, [98, 40, 262, 39, 110, 183, 256, 181], 580, 12, 528, 528),
    ('painting', 'ln6', 330, [122, 59, 250, 59, 126, 176, 247, 176], 581, 556, 245, 236),
    ('meander', 'ln5', 330, [80, 10, 171, 8, 81, 32, 172, 33], 842, 559, 254, 66),
    ('rose', 'ln6', 330, [31, 49, 86, 48, 39, 91, 87, 91], 842, 644, 143, 143),
    ('porphyry', 'fo3', 500, [256, 173, 269, 173, 256, 197, 269, 197], 1004, 644, 51, 93),
    ('left', 'ln33', 330, [25, 23, 303, 15, 8, 192, 320, 189], 256, 1011, 571, 332),
    ('right', 'ln34', 330, [27, 21, 292, 25, 9, 186, 311, 185], 839, 1011, 571, 332),
    ('foot', 'fo3', 500, [113, 217, 182, 212, 116, 274, 184, 277], 1153, 13, 280, 252),
    # The whole frontal plate preserves the veins across the two orders.
    # A second exposure resolves the three faces and a third the inscription.
    ('archbishops', 'ln7', 500, [49, 86, 459, 86, 49, 631, 459, 631], 1456, 12, 938, 1246),
    ('busts', 'ln8', 500, [134, 120, 314, 118, 124, 189, 331, 187], 1473, 1274, 540, 199),
    ('epigraph', 'ln12', 500, [55, 85, 434, 77, 54, 330, 449, 330], 41, 1490, 985, 648),
]


def main(cache, sheet=False):
    cache.mkdir(parents=True, exist_ok=True)
    canvas = Image.new('RGB', (W, H), (38, 31, 25))
    coords = {}
    areas = []
    previous = ''
    for name, key, guide, corners, x, y, w, h in DETAILS:
        assert x > 0 and y > 0 and x+w < W and y+h < H
        assert all(x+w+5 < a or a+c+5 < x or y+h+5 < b or b+d+5 < y for a, b, c, d in areas)
        areas.append((x, y, w, h))
        if key != previous:
            im = read(cache, key, M)
            previous = key
        pts = np.float32(corners).reshape(4, 2)*im.shape[1]/guide
        target = np.float32([[0, 0], [w, 0], [0, h], [w, h]])
        m = cv.getPerspectiveTransform(pts, target)
        tile = cv.warpPerspective(im, m, (w, h), flags=cv.INTER_LANCZOS4)
        if key == 'ln31':
            tile = np.uint8(255*(np.float32(tile)/255.)**.8)
        if name == 'archbishops':
            # Reduce the uneven flash spot without erasing masonry joints.
            lum = cv.GaussianBlur(cv.cvtColor(tile, cv.COLOR_RGB2GRAY), (0, 0), 68)
            tile = np.uint8(np.clip(tile.astype(np.float32) *
                                    np.clip((186./(lum+1.))**.64, .81, 1.29)[:, :, None], 0, 255))
        tile = Image.fromarray(tile)
        if sheet:
            tile.save(cache/f'north-{name}.jpg', quality=94)
        canvas.paste(Image.fromarray(np.pad(np.asarray(tile), ((2, 2), (2, 2), (0, 0)),
                                            mode='edge')), (x-2, y-2))
        coords[name] = [x/W, 1-(y+h)/H, w/W, h/H]
    n = 0
    for name, tile in dial_images(cache, M):
        if name == 'meridian':
            # Store vertically, with increasing northing along V.
            tile = tile.transpose(Image.Transpose.ROTATE_270)
            x, y = 2434, 725
        elif name == 'solstice':
            x, y = 2434, 12
        else:
            x, y = 1040+(n % 4)*332, 1530+(n//4)*225
            n += 1
        w, h = tile.size
        assert x+w < W and y+h < H
        assert all(x+w+6 < a or a+c+6 < x or y+h+6 < b or b+d+6 < y for a, b, c, d in areas)
        areas.append((x, y, w, h))
        canvas.paste(Image.fromarray(np.pad(np.array(tile), ((3, 3), (3, 3), (0, 0)),
                                            mode='edge')), (x-3, y-3))
        if sheet:
            tile.save(cache/f'north-{name}.jpg', quality=95)
        coords[name] = [x/W, 1-(y+h)/H, w/W, h/H]
    canvas.save(OUT/'north.webp', quality=89, method=5)
    (OUT/'north.json').write_text(json.dumps(coords, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('cache', type=Path)
    p.add_argument('--sheet', action='store_true')
    args = p.parse_args()
    main(args.cache, args.sheet)
