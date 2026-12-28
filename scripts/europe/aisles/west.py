"""Calibrated plates for the first five south-aisle bays.

The guide width for every source is 500 px. Each view has independent
lens and position estimates. Rectify supporting photographs separately
and retain the oblique returns for the carved figures.
"""
import argparse
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image

from project import HERE, OUT, read

M = json.loads((HERE/'west.json').read_text())
W, H = 3264, 3648
DETAILS = [
    # name, source, guide quadrilateral (top then bottom), output w/h
    ('foundation', 're2', [101, 92, 393, 95, 106, 338, 402, 343], 573, 472),
    ('gothic', 'da34', [82, 132, 420, 134, 61, 235, 438, 237], 916, 265),
    ('acanthus', 'da35', [54, 221, 173, 220, 40, 325, 184, 324], 327, 253),
    ('acanthusR', 'da36', [291, 243, 420, 245, 289, 326, 420, 325], 314, 201),
    ('mitre', 'rn3', [203, 39, 320, 36, 201, 127, 321, 125], 236, 167),
    ('carelliInscription', 'da41', [43, 37, 430, 34, 25, 237, 453, 236], 933, 463),
    ('effigy', 'da44', [45, 184, 490, 176, 45, 272, 493, 265], 929, 192),
    ('carelli1', 'da42', [71, 83, 145, 80, 74, 293, 154, 291], 177, 489),
    ('carelli2', 'da42', [201, 80, 274, 76, 208, 286, 288, 283], 178, 491),
    ('carelli3', 'da42', [319, 78, 390, 74, 332, 274, 406, 268], 171, 463),
    ('carelli4', 'da43', [121, 66, 190, 63, 124, 267, 196, 263], 170, 481),
    ('carelli5', 'da43', [229, 66, 301, 62, 244, 263, 317, 257], 175, 469),
    ('carelli6', 'da43', [359, 50, 430, 46, 364, 261, 441, 256], 181, 498),
    ('brothers', 're27', [42, 54, 446, 48, 28, 273, 465, 269], 963, 518),
    ('putti', 're26', [176, 27, 340, 25, 169, 113, 346, 112], 434, 223),
    ('canon', 're29', [144, 22, 357, 22, 132, 254, 374, 250], 549, 560)
]


def main(cache, sheet=False):
    (cache/'rooms').mkdir(parents=True, exist_ok=True)
    canvas = Image.new('RGB', (W, H), (41, 32, 29))
    places = {}
    views = {}
    cuts = [*DETAILS]
    for number, obj in {**M['fittings'], **M['fittings']['5']['adjacent']}.items():
        name = 'plate'+number
        key = obj['source']
        views[number] = [obj['camera'], obj['guide'], obj.get('offset', 0)]
        a, b, w, h = obj['guide']
        scale = min(1.66 if key in ('c155', 'c156') else 2.52, M['sources'][key]['width']/500.)
        cuts.append((name, key, [a, b, a+w, b, a, b+h, a+w, b+h],
                     round(w*scale), round(h*scale)))
    # A narrow skyline grid reserves space for both the photo and a
    # four-pixel edge extension, preventing dark bleed on the small slabs.
    skyline = np.zeros(W//4, np.int32)
    for name, key, corners, w, h in sorted(cuts, key=lambda p: -max(p[-2:])):
        span = (w+11)//4
        starts = np.lib.stride_tricks.sliding_window_view(skyline, span)
        i = np.argmin(starts.max(axis=1))
        x, y = int(i)*4+4, int(np.max(starts[i]))+4
        if y+h+4 > H:
            raise ValueError(f'Atlas too short for {name}, need {y+h+4}')
        skyline[i:i+span] = y+h+4
        source = read(cache, key, M)
        pts = np.float32(corners).reshape(4, 2)*source.shape[1]/500.
        target = np.float32([[0, 0], [w, 0], [0, h], [w, h]])
        matrix = cv.getPerspectiveTransform(pts, target)
        tile = cv.warpPerspective(source, matrix, (w, h), flags=cv.INTER_LANCZOS4,
                                  borderMode=cv.BORDER_REFLECT)
        if name in ('plate2', 'gothic', 'plate3'):
            # Average out the broad flash reflection on the shafts and
            # brass list, without replacing individual strokes of lettering.
            lum = cv.GaussianBlur(cv.cvtColor(tile, cv.COLOR_RGB2GRAY), (0, 0), 43)
            correction = np.clip((155./(lum+1.))**.49, .76, 1.32)
            tile = np.uint8(np.clip(tile.astype(np.float32)*correction[:, :, None], 0, 255))
        if key in ('c155', 'c156'):
            tile = np.uint8(255*(tile.astype(np.float32)/255.)**.73)
        if sheet:
            Image.fromarray(tile).save(cache/f'west-{name}.jpg', quality=96)
        canvas.paste(Image.fromarray(np.pad(tile, ((4, 4), (4, 4), (0, 0)),
                                            mode='edge')), (x-4, y-4))
        places[name] = [x/W, 1-(y+h)/H, w/W, h/H]
    print('West atlas', W, int(np.max(skyline)), 'of', H, 'pixels')
    canvas.save(OUT/'west.webp', quality=84, method=5)
    (OUT/'west.json').write_text(json.dumps({'plates': places, 'views': views},
                                             separators=(',', ':'))+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--sheet', action='store_true')
    args = parser.parse_args()
    main(args.cache, args.sheet)
