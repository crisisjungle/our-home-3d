"""Rebuild just the small stone surfaces over the three high west windows.

Run west-arcade.py PLATES --front FRONT [--check] with the 3840 and 1920
public reductions identified by west_jambs and the 1920-wide frontal
photograph (see CREDITS). No scenery, sky or people are carried in the
openings. The heads are small fixed architectural corbels, not jamb statues.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np

from west_jambs import SOURCES

MILAN = Path(__file__).resolve().parents[3] / 'web/europe/milan'
FRONT = '56f25c90cc8ab4315164a249071a91f74981b41cb60ab64fa4fba14b8c7bf3d1'
# x-axis, visible crown, chin/beard, half width and projected half-widths
# within that crop at hair, brow, nose, lower jaw and neck. Ordered left
# to right in each unmirrored original. Never swap a head across the axis.
CENTRE = [
    (246, 584, 683, 54, [39, 53, 52, 50, 44]),
    (711, 583, 681, 54, [36, 51, 51, 49, 42]),
    (1184, 567, 669, 56, [42, 55, 53, 48, 40]),
    (1655, 578, 679, 56, [40, 55, 52, 46, 45]),
    (2125, 577, 677, 56, [36, 55, 54, 49, 46]),
    (2597, 578, 672, 57, [37, 56, 54, 47, 41]),
    (3074, 572, 672, 56, [41, 54, 53, 51, 46]),
    (3542, 575, 673, 55, [39, 54, 53, 49, 43]),
]
NORTH = [
    (402, 704, 771, 32, [20, 30, 29, 28, 24]),
    (701, 714, 775, 31, [20, 29, 28, 27, 26]),
    (996, 710, 793, 34, [23, 33, 32, 31, 28]),
    (1296, 702, 770, 33, [22, 32, 32, 30, 27]),
    (1593, 705, 767, 33, [23, 32, 31, 29, 25]),
]


def gray(path, digest):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, path
    return cv.imread(str(path), cv.IMREAD_GRAYSCALE).astype(np.float32)


def even(p, target, variation, radius):
    # Keep the local modelling but compress dark occlusion and W74's hard
    # sun shadows, especially the eighth, almost entirely shadowed head.
    s = np.log(np.maximum(6, p))
    flat = s - .47 * cv.GaussianBlur(s, (0, 0), radius)
    a, b = np.percentile(flat, (5, 95))
    delta = (flat - np.median(flat)) / max(.1, b - a)
    return np.clip(target + variation*delta, 64, 242)


# The ashlar surrounding the existing aperture. Pixel
# coordinates in the 68 x 48 m west plate (34 px/m). Edge blending
# uses the original plate; the light and the 3-D figures keep their UV.
MASONRY_BASE = '33033b23846dc6652914c3ea733fae6922638291c47bb02705ada55720d7925c'


def stone_strips(source, tile):
    view = next(info for info in json.loads(Path(__file__).with_name('west-views.json').read_text())
                if info['key'] == 'Wwheel')
    eye, up = np.array(view['eye']), np.array(view['up'])
    forward = np.array(view['target'])-eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, up)
    centre = np.array(view['frame'])*.5
    f = centre[1]/np.tan(np.radians(view['fov']*.5))
    base = gray(MILAN/'west.webp', MASONRY_BASE)
    result = []
    # The window-box corners are not square areas of darker stone. Map
    # the whole exterior of its pointed arch together, then split only
    # inside the chart, never on an exposed bed in the rendered wall.
    x0, y0 = 574, 605
    x, y = np.meshgrid(np.arange(222), np.arange(350))
    xx, yy = (x0+x+.5)/34-34, 48-(y0+y+.5)/34
    p = np.stack([np.full_like(xx, -.032), yy, xx], axis=-1)-eye
    u = centre[0] + f*(p @ right)/(p @ forward)
    v = centre[1] - f*(p @ up)/(p @ forward)
    # Real contours and orientation of the existing north window, kept
    # strictly separate from the Wwheel glass, the stone egg and the niche.
    spring, radius, rise = 26.674, 2.164, 3.225
    c = (rise*rise-radius*radius)/(2*radius)
    dx = np.abs(xx+13.819)
    distance = np.hypot(dx+c, np.maximum(0, yy-spring))-(radius+c)
    # Do not reproject the edge mouldings into the old wall behind them.
    u = np.minimum(u, np.interp(v, [462, 865, 885, 1097, 1306], [851, 851, 840, 841, 851]))
    u = np.maximum(u, np.interp(v, [460, 1306], [164, 159]))
    # Below the sill the shelf itself projects in front of the two
    # visible strips. Clamp its silhouette away and feather into the
    # original stone before the lower edge of the photograph.
    screen_left = np.interp(v, [1256, 1304], [254, 201])
    screen_right = np.interp(v, [1256, 1304], [756, 801])
    lower = v > 1256
    u[lower & (xx < -13.819)] = np.minimum(u, screen_left)[lower & (xx < -13.819)]
    u[lower & (xx >= -13.819)] = np.maximum(u, screen_right)[lower & (xx >= -13.819)]
    v = np.clip(v, 464, 1495)
    q = cv.remap(source, np.float32(u*2), np.float32(v*2), cv.INTER_CUBIC)
    # Reduce broad cast shadows. Keep the bed joints and veining.
    low = cv.GaussianBlur(q, (0, 0), 17)
    q += .43*(q-cv.GaussianBlur(q, (0, 0), 1.65))
    q -= low*.4
    q += 93 + (25+np.clip((low-108)*.55, 0, 18))*np.clip((xx+15.35)/3.2, 0, 1)
    q = np.clip(q, 83, 236)
    t = np.minimum(np.minimum(x, 221-x)/3, np.minimum(y/4, (349-y)/84)).clip(0, 1)
    t *= np.clip((distance-.04)*6.5, 0, 1)
    q = t*q+(1-t)*base[y0:y0+350, x0:x0+222]
    for i, (left, width) in enumerate([(0, 112), (112, 110)]):
        src = tile(q[:124, left:left+width], 1406+76*i, 48, 68, 122)
        result.append([src, [x0+left, y0, width, 124], False])
    for i, left in enumerate([0, 184]):
        src = tile(np.rot90(q[124:, left:left+38], -1), 966+120*i, 129, 110, 38)
        result.append([src, [x0+left, y0+124, 38, 226], True])

    # Below the ogee, the thin carved borders continue on a different
    # plane: the jamb-group face, d=2.863 m. Keep each exposed strip on
    # its own side and fade out before the lower edge of Wwheel.
    for i, (left, width, start, end, last) in enumerate([
            (543, 32, 2, 105, 1097), (793, 29, 863, 957, 1106)]):
        x, y = np.meshgrid(np.arange(width), np.arange(128))
        u = start+(end-start)*x/(width-1)+(-4 if not i else 3)*y/127
        v = last+(1495-last)*y/127
        p = cv.remap(source, np.float32(2*u).clip(1, 1918), np.float32(2*v), cv.INTER_CUBIC)
        p = np.clip(182+1.19*(p-cv.GaussianBlur(p, (0, 0), 4))
                    +.57*(p-np.median(p)), 73, 244)
        mask = np.clip(np.minimum(x if not i else width-1-x, 127-y)/6, 0, 1)
        p = mask*p+(1-mask)*base[828:956, left:left+width]
        src = tile(np.rot90(p, -1), 1206+96*i, 129, 86, width)
        result.append([src, [left, 828, width, 128], True])
    return result


def generate(plates, front):
    c, n = [gray(plates / (stem+'.jpg'), digest) for stem, digest in SOURCES]
    s = gray(front, FRONT)
    atlas = np.full((176, 2312), 182, np.float32)
    data = {'size': [2312, 176], 'heads': [], 'leaves': [], 'frieze': []}

    def tile(p, left, top, w, h):
        # Four pixels beyond each UV edge to keep distant mip rims neutral.
        v = cv.resize(p, (w, h), interpolation=cv.INTER_CUBIC)
        atlas[top-4:top+h+4, left-4:left+w+4] = np.pad(v, 4, mode='edge')
        return [left, top, w, h]

    for im, marks, offset, step, h in [(c, CENTRE, 0, 120, 150), (n, NORTH, 960, 88, 114)]:
        for i, (x, y, chin, r, profile) in enumerate(marks):
            end = chin+int(.43*r)
            patch = im[y:end, x-r:x+r+1]
            mask = even(patch, 177, 149, r*.31)
            mask += .31 * (mask-cv.GaussianBlur(mask, (0, 0), 1.91))
            box = tile(mask, offset+6+i*step, 6, step-12, h)
            data['heads'].append([box, [round(w/r, 3) for w in profile],
                                  round((chin-y)/(end-y), 3)])

    # Southern corbels are only five to six pixels wide in the overview.
    # Retain individual low-frequency tone, without supplying facial marks.
    for j, x in enumerate([1129, 1154, 1179, 1204, 1229]):
        p = s[566:574, x-2:x+3]
        box = tile(np.clip(124+p*.38, 105, 215), 1406+32*j, 6, 20, 32)
        data['heads'].append([box, [], .81])

    # One intact paired scroll and lily, and the two bands under the
    # moulding, per photographed design. Only the solid panels use them.
    for i, (im, xx, yy, w, h, fx, fy, fw, fh) in enumerate([
            (c, 1660, 268, 456, 264, 1285, 559, 264, 207),
            (n, 701, 501, 292, 181, 471, 701, 162, 93)]):
        p = even(im[yy:yy+h, xx:xx+w], 174, 134, w*.046)
        data['leaves'].append(tile(p, 1566+i*240, 6, 228, 154))
        band = even(im[fy:fy+fh, fx:fx+fw], 143, 99, fw*.055)
        data['frieze'].append(tile(band, 2046, 6+i*84, 194, 72))
    # A separate southern sample. No northern head, saint or ornament is
    # reflected into a southern position.
    data['leaves'].append(tile(94+s[549:563, 1155:1178]*.51, 2250, 6, 56, 42))
    data['frieze'].append(tile(81+s[565:574, 1160:1174]*.61, 2250, 60, 56, 32))
    data['ashlar'] = stone_strips(n, tile)
    color = atlas[:, :, None] * np.array([.955, .982, 1.029])
    # The plain wall has different tint and lighting from the projecting
    # reliefs. Keep their own white balance and margins untouched.
    for (x, y, w, h), _, _ in data['ashlar']:
        bounds = np.s_[y-4:y+h+4, x-4:x+w+4]
        color[bounds] = atlas[bounds][:, :, None]*np.array([1.016, .98, .962])
    ok, packed = cv.imencode('.webp', np.clip(color, 0, 255).astype('uint8'),
                            [cv.IMWRITE_WEBP_QUALITY, 94])
    assert ok
    return data, packed.tobytes()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plates', type=Path)
    parser.add_argument('--front', type=Path, required=True)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data, packed = generate(args.plates, args.front)
    corners = MILAN/'west-arcade.json'
    image = MILAN/'west-arcade.webp'
    if args.check:
        assert data == json.loads(corners.read_text())
        assert image.read_bytes() == packed
    else:
        corners.write_text(json.dumps(data, separators=(',', ':'))+'\n')
        image.write_bytes(packed)
    print(len(data['heads']), 'individual supports,', len(packed), 'bytes')

