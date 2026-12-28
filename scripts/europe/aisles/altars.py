"""Reproject six lateral altars and the east ambulatory panels.

The raw measurements are on EXIF-oriented 500-pixel guides. Coordinates on
the plates are local metres, increasing to the photographer's right and up.
The cameras are estimates from the shafts, walls and plan, not a survey.
"""
import argparse
import json
from math import cos, sin

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw

from project import HERE, OUT, EDGE, Path, read

M = json.loads((HERE/'altars.json').read_text())
W, H = 1000, 1640
BORDER = (24, 21, 18)


def warp(cache, source, corners, target, size):
    frame = read(cache, source, M)
    src = np.float32(corners).reshape((4, 2))*frame.shape[1]/500
    matrix = cv.getPerspectiveTransform(src, np.float32(target).reshape((4, 2)))
    return cv.warpPerspective(frame, matrix, size, flags=cv.INTER_LANCZOS4, borderValue=BORDER)


def medici(cache):
    """Tie the three photographs to the shaft bases and crest on the archival
    front view. Only the Commons photographs are copied into the output."""
    sx = 64*6.02
    sy = 64*8.56

    def project(key, corners, reference):
        target = [[(.5+(x-230)/sx)*W, (1-(548-y)/sy)*H]
                  for x, y in np.float32(reference).reshape((4, 2))]
        return warp(cache, key, corners, target, (W, H))

    body = project('me3', [51, 159, 438, 146, 49, 326, 452, 313],
                   [80, 347, 381, 347, 80, 471, 381, 471])
    attic = project('me22', [51, 126, 400, 53, 51, 205, 407, 140],
                    [118, 242, 342, 242, 118, 293, 342, 293])
    crest = project('sg56', [147, 603, 448, 603, 216, 752, 366, 752],
                    [154, 132, 310, 132, 196, 215, 267, 215])
    row = np.arange(H)[:, None, None]
    for overlay, cutoff in [(attic, 206), (crest, 217)]:
        weight = np.clip((cutoff-548+sy*(1-row/H))/8, 0, 1)
        body = np.uint8(body*(1-weight)+overlay*weight)
    # The left end of the step is occluded by the ironwork.
    body[round(H*.89):, :round(W*.219)] = BORDER
    return body


def details(cache, canvas, coords):
    # Close details in the lower strip, independent of the front projections.
    fragments = [
        ('schuster', 'rn17', [41, 118, 436, 116, 51, 243, 421, 290], 12, 3344, 1372, 484),
        ('ferrari', 'rn14', [199, 260, 302, 257, 200, 292, 303, 288], 1418, 3344, 648, 269),
        ('candles', 'rn14', [329, 263, 418, 259, 333, 286, 429, 283], 1418, 3647, 648, 207),
        ('medici', 'me0', [201, 41, 341, 35, 215, 313, 359, 300], 2121, 3344, 428, 720)
    ]
    for name, src, quad, x, y, w, h in fragments:
        rect = [0, 0, w, 0, 0, h, w, h]
        p = warp(cache, src, quad, rect, (w, h))
        canvas.paste(Image.fromarray(p), (x, y))
        coords[name] = [x/EDGE, 1-(y+h)/EDGE, w/EDGE, h/EDGE]


def sight(record, u, v):
    """Project a vertical section through the axes of the front columns."""
    px, py, pz, tilt, focal, cx, cy = record['camera']
    z = pz-record['depth']
    t = z*cos(tilt)+(v-py)*sin(tilt)
    return (cx+focal*(u-px)/t, cy+focal*(z*sin(tilt)-(v-py)*cos(tilt))/t)


def crop(cache, n, rec):
    width, height = rec['width'], rec['height']
    if n == 9:
        return Image.fromarray(medici(cache))
    source = read(cache, rec['source'], M)
    if 'camera' in rec:
        corners = [[sight(rec, x, y) for x in (-.5*width, .5*width)] for y in (height, 0)]
        src = np.float32(corners).reshape((4, 2))
        dst = np.float32([[0, 0], [W, 0], [0, H], [W, H]])
    else:
        # Four corners of the dark case. The inner frame, textile, Pietà
        # and Chrismon tablet use separate geometry and UVs.
        src = np.float32([[186, 58.6], [285.9, 31.1], [190., 203], [286, 209.5]])
        dst = np.float32([[(.5+x/width)*W, (1-y/height)*H]
                          for y in (3.64, .43) for x in (-1.123, 1.123)])
    m = cv.getPerspectiveTransform(src * (source.shape[1]/500), dst)
    plate = cv.warpPerspective(source, m, (W, H), flags=cv.INTER_LANCZOS4, borderValue=BORDER)
    # Clip out worshippers, distant glass and portions hidden by the physical
    # votive stand. Do not make a second flat iron grille or a cutout visitor.
    sx = (np.arange(W)/W-.5)*width
    sy = (1-np.arange(H)[:, None]/H)*height
    if n != 19:
        low = {6: .94, 7: .88, 8: 1.71, 32: 1.38, 33: .94, 34: 1.47}[n]
        mask = (sy < low) | (sy > 8.51)
        plate[np.broadcast_to(mask, (H, W))] = BORDER
        if n in (6, 7, 33, 34):
            plate[(sy > 7.1) & (abs(sx) > .44) & (abs(sx) < .91)] = BORDER
    # Retain natural veining, especially on the two black stone pairs.
    # Compensate for baked-in weak illumination and the warm exhibit light.
    ev = {6: 1.33, 7: 1.23, 8: 1.23, 32: 1.04, 33: 1.12, 34: 1.19, 19: 1.37}
    p = np.float32(plate)/255.
    p = p*ev[n]/(1+(ev[n]-1)*p.max(axis=-1, keepdims=True))
    return Image.fromarray(np.clip(p*np.float32([.98, 1., 1.055])*255, 0, 255).astype('uint8'))


def run(cache, sheet=False):
    cache.mkdir(parents=True, exist_ok=True)
    canvas = Image.new('RGB', (EDGE, EDGE), BORDER)
    coords = {}
    for i, (number, rec) in enumerate(M['altars'].items()):
        n = int(number)
        p = crop(cache, n, rec)
        x, y = 12+1024*(i % 4), 12+1664*(i//4)
        canvas.paste(p, (x, y))
        width, height = rec['width'], rec['height']
        coords[n] = [width, height, x/EDGE, 1-(y+H)/EDGE, W/EDGE, H/EDGE]
        if sheet:
            g = p.resize((round(width*92), round(height*92)), Image.Resampling.LANCZOS)
            d = ImageDraw.Draw(g, mode='RGBA')
            for j in range(-6, 7):
                u = round((width+j)*46)
                d.line([(u, 0), (u, g.height)], fill=(180, 243, 255, 63))
                for h in (15, 390, g.height-18):
                    d.text((u+1, h), str(.5*j), fill='#91f0ff')
            for j in range(18):
                h = g.height-j*46
                d.line([(0, h), (g.width, h)], fill=(229, 244, 185, 66))
                d.text((1, h), str(.5*j), fill='#fffd95')
            g.save(cache/f'plate{number}.jpg', quality=96)
    details(cache, canvas, coords)
    out = json.dumps(coords, separators=(',', ':'))
    canvas.save(OUT/'altars.webp', quality=89, method=5)
    (OUT/'altars.json').write_text(out+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('cache', type=Path)
    parser.add_argument('--sheet', action='store_true')
    args = parser.parse_args()
    run(args.cache, args.sheet)
