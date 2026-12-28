"""Metre-registered field cover for the lower valley around Kirkjufellsfoss.

Náttúrufræðistofnun 17 August 2021 orthomosaic, CC BY 4.0. The uncalibrated
RGB separates grassy swards from bare gravel here. These are local appearance
estimates, not vegetation survey classes. Tufts are synthesised at runtime.
"""
import base64
import json
import zlib

import cv2
import numpy as np
from PIL import Image

from banks import WALKS, WEB, smooth
from orthomosaic import image

# Both the packing and GLSL UVs use a south-west origin. 3 samples per 2 m.
WEST, SOUTH, SIDE, SIZE = -112., -208., 512., 768
STEP = SIDE / SIZE


def exclusions():
    # Supersample narrow bends and buffer the pavement by the possible
    # displacement in the last cell and the radius of a seed head.
    roads = json.loads((WEB / 'map.json').read_text())['roads']
    mask = np.zeros((SIZE * 4, SIZE * 4), 'u1')

    def local(points):
        return np.rint((np.array(points) - [WEST, SOUTH]) * (4 / STEP) - .5).astype('i4')

    def stripe(points, width):
        cv2.polylines(mask, [local(points)], False, 1, round((width + .71) * 4 / STEP))

    for key, width, points in roads:
        if str(key) in WALKS['splices']:
            first, count, width, new = WALKS['splices'][str(key)]
            points[first:first+count] = new
        stripe(points, width + (1.24 if width > 5 else 0))
    a, b, width = WALKS['bridge']
    stripe([a, b], width + 1.)
    # Outside the survey, but keep the car park clear even if it expands.
    cv2.fillPoly(mask, [local([[-69, 218], [-46, 147], [-17, 142],
                               [-7, 171], [-25, 221], [-51, 226]])], 1)
    return mask.reshape(SIZE, 4, SIZE, 4).max((1, 3))


def field():
    a, box, (dx, dy) = image('valley')
    x = np.arange(SIZE, dtype='f') * STEP + WEST + STEP / 2
    y = np.arange(SIZE, dtype='f') * STEP + SOUTH + STEP / 2
    i, j = np.meshgrid((x-box.left) / dx - .5, (box.top-y) / dy - .5)
    raw = cv2.GaussianBlur(a, (0, 0), STEP / dx * .39)
    r, g, b, alpha = cv2.remap(raw, i, j, cv2.INTER_LINEAR).astype('f').transpose(2, 0, 1)
    edge = cv2.distanceTransform((alpha >= 254).astype('u1'), cv2.DIST_L2, 5) * STEP
    # Local contrast is stable across the sunny/cloudy flight strips.
    tone = .34*r + .53*g + .13*b
    color = (g-b) / np.maximum(62., tone)
    green = (g-r) / np.maximum(62., tone)
    meadow = smooth(.299, .633, color) * smooth(-.258, -.095, green)
    meadow *= smooth(37., 74., g) * smooth(201., 167., g)
    margin = smooth(.8, 9., edge)
    density = meadow * margin * (1-exclusions())
    # Distinguish light senescent stands from the cooler moist hollows.
    dry = .65*smooth(.018, -.165, green) + .35*smooth(85., 149., tone)
    value = np.clip((tone - 59.) / 111., 0, 1)
    dry[margin == 0] = 0.
    value[margin == 0] = .48
    return density, dry, value, margin


def quant(values, steps):
    return np.rint(np.clip(values, 0, 1) * steps).astype('u1')


def build():
    density, dry, value, margin = field()
    # The existing soil needs only its red band. Leave its pitch, wrap and
    # every byte unchanged. Pack the field into its three spare channels at
    # load time so the ground pass stays under the 16 sampler limit.
    with Image.open(WEB / 'grass.webp') as photo:
        red = np.asarray(photo)[:, :, 0]
    assert red.shape == (SIZE, SIZE)
    planes = [red[::-1], quant(density, 15) + quant(dry, 15)*16,
              quant(value, 31) + quant(margin, 7)*32]
    encoded = base64.b64encode(zlib.compress(b''.join(p.tobytes() for p in planes), 9))
    payload = dict(west=WEST, south=SOUTH, side=SIDE, size=SIZE, planes=encoded.decode())
    out = WEB / 'fen.json'
    out.write_text(json.dumps(payload, separators=(',', ':')) + '\n')
    print(out.name, out.stat().st_size, 'bytes, effective cover',
          round(float(np.sum(density))*STEP**2), 'm²')


if __name__ == '__main__':
    build()
