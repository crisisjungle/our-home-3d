"""Project the IPR Praha summer 2023 integrated mesh onto the Cihelná roofs.

Run outside the repository, in an empty, dated Prague scratch directory.
Only downloads survey tiles for the local rectangle. Urban videos are
not used as textures. See sources.md for provenance and reproduction.
"""
from pathlib import Path
from zipfile import ZipFile
from contextlib import contextmanager
import argparse
import sys
import json
import numpy as np
from scipy.ndimage import distance_transform_edt
import cv2 as cv
from PIL import Image

PRAGUE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PRAGUE))
from photos import Bake
from sources import MeshData
from roofline.ipr import fetch, RES
from hill_ipr import geometry
from cihelna.camera import R1, R2, R3, R4, R5, RT

BOUNDS = [-154., -290., -19., -120.]
AXES = {
    'R1': R1, 'R2': R2, 'R3': R3, 'R4': R4,
    'R5': ([-51.9, -185.75], [-61.8, -190.9]),
    'Q1': ([-84.55, -162.1], [-100.05, -153.1]),
    'Q2': ([-70.7, -173.5], [-84.55, -162.1]),
    'Q3': ([-67.45, -179.45], [-70.7, -173.5]),
    'Q4': ([-100.05, -153.1], [-94.95, -143.45]),
    'H1': R5, 'H2': ([-78.2, -256.9], [-93.7, -257.5]),
    'H3': ([-93.7, -257.5], [-94.95, -214.85]),
    'H4': ([-94.95, -214.85], [-87.9, -208.05]),
    'H5': ([-87.9, -208.05], [-86.05, -207.75]),
    'H6': ([-86.05, -207.75], [-79.25, -207.75]),
    'V1': ([-61.2,-193.8],[-71.85,-204.55]),
    'V2': ([-71.85,-204.55],[-82.25,-193.7]),
    'V3': ([-82.25,-193.7],[-79.9,-191.35]),
    'V4': ([-79.9,-191.35],[-82.6,-188.5]),
    'V5': ([-82.6,-188.5],[-74.4,-180.4]),
    'V6': ([-74.4,-180.4],[-71.5,-183.25]),
    'V7': ([-71.5,-183.25],[-67.45,-179.45]),
    'W1': ([-99.4,-156.25],[-102.7,-172.95]),
    'W2': ([-101.4,-180.85],[-93.65,-188.4]),
    'W3': ([-93.65,-188.4],[-86.05,-207.75]),
    'W4': ([-104.6,-178.3],[-101.4,-180.85]),
    'W5': ([-102.7,-172.95],[-112.8,-170.6]),
    'W9': ([-113.15,-172.2],[-122.5,-170.05]),
    'W10': ([-112.8,-170.6],[-113.15,-172.2]),
    'W6': ([-107.65,-179.55],[-104.6,-178.3]),
    'W7': ([-94.95,-214.85],[-106.95,-183.4]),
    'W8': ([-106.95,-183.4],[-101.4,-180.85]),
    'N1': ([-128.4,-175.5],[-126.1,-181.4]),
    'N2': ([-126.1,-181.4],[-123.8,-181.2]),
    'N3': ([-123.8,-181.2],[-120.85,-188.6]),
    'N4': ([-120.85,-188.6],[-122.6,-189.15]),
    'N5': ([-122.6,-189.15],[-120.7,-194.1]),
    'N6': ([-120.7,-194.1],[-121.6,-194.45]),
    'N7': ([-121.6,-194.45],[-119.85,-198.25]),
    'X1': ([-125.75,-206.4],[-103.45,-207.15]),
    'X2': ([-103.45,-207.15],[-101.8,-236.15]),
    'Y1': ([-102.,-236.15],[-102.6,-256.10]),
    'T1': RT, 'T2': ([-60., -174.7], [-63.1, -176.25]),
    'T3': ([-63.1, -176.25], [-65.35, -171.95]),
    'T4': ([-65.35, -171.95], [-62.2, -170.3]),
}
AREAS = {'old': (['77645', '77297'], [-101., -205.5, -51., -142.5]),
         'court': (['77694','77079'], [-114., -216., -85., -152.]),
         'garden': (['77227','77454'], [-142., -203., -112., -174.]),
         'eagle': (['76309'],[-111.95,-257.75,-101.15,-235.45]),
         'corner': (['76699'],[-127., -238., -100., -205.]),
         'house': (['76402'], [-96., -258.5, -77., -206.5])}


def axis(a, b):
    direction = np.subtract(b, a)
    length = np.linalg.norm(direction)
    return direction / length, direction[::-1] * [-1, 1] / length, length


@contextmanager
def baker():
    cache, scene = MeshData(), Bake()
    try:
        levels = json.loads(Path('iprBank.json').read_text())
        for key, bias in [('14', 1.7), ('15', .81), ('16', .0)]:
            scene.add(cache.read, levels[key], bias)
        yield scene
    finally:
        scene.close()
        cache.close()


def elevation(scene, key):
    a, b = AXES[key]
    e, n, length = axis(a, b)
    top, bottom, step = {'H': (22.55, 3.0, .035), 'T': (18.22, 12.05, .023), 'W': (20., 4.2, .032), 'N': (20.15, 7.1, .038),
                         'X': (19.6,5.1,.034), 'Y': (13.7,3.9,.035), 'V': (11.52, 3.3, .032), 'R': (12.58, 3.2, .034), 'Q': (12.58, 3.2, .034)}[key[0]]
    if key=='V2':
        top=14.2
    if key.startswith('W'):
        top, bottom = {'W1': (19.6, 4.4), 'W2': (14.4, 6.7),
                       'W3': (14.4, 6.7), 'W4': (10.4, 6.9), 'W5': (19.6, 6.2), 'W6': (10.38, 6.8),
                       'W7': (14.43, 6.1), 'W8': (14.43, 7.1), 'W9': (19.6,7.4), 'W10': (19.6,7.4)}[key]
    w, h = round(length / step), round((top - bottom) / step)
    start = a + e * (.5 * length / w)
    base = [start[0], top - .5 * (top - bottom) / h, start[1]]
    patch = (base, [e[0], 0, e[1]], [0, -1, 0], [n[0], 0, n[1]],
             length / w, (top - bottom) / h, 1.19, 0, 0, w, h)
    bgr, score = scene.sample(w, h, [patch], False)
    valid = score < 99.
    if not np.any(valid):
        raise ValueError('No survey coverage for ' + key)
    # Extend the nearest observed texel only within its own façade.
    # No replacement elevations, shop ads, or unrelated house textures.
    idx = distance_transform_edt(~valid, return_distances=False, return_indices=True)
    bgr = bgr[tuple(idx)]
    return bgr, [0, top, round(float(length), 5), bottom], int(valid.sum())


def april_tile():
    """Spring Ortofoto Prahy, 7-8 April 2026. The 5 cm figure refers
    to the map grid. The nominal aerial acquisition resolution is 7 cm.
    """
    with ZipFile('April23.zip') as arc:
        entry = next(t for t in arc.namelist() if t.endswith('.jpg'))
        x0, y0 = map(float, arc.read(entry[:-3]+'jgw').split()[-2:])
        pixels = cv.imdecode(np.frombuffer(arc.read(entry), np.uint8), 1)
        return pixels, x0, y0


def spring_sample(x, z, tile):
    from survey import TO_GRID, convert
    pixels, x0, y0 = tile
    a, b = convert(x, z, TO_GRID)
    address = np.dstack([a-x0, y0-b])/.05
    return cv.remap(pixels, address.astype('f4'), None, cv.INTER_CUBIC)


def winter_eave(colour, x, z):
    # Dormer side edges (metres along V1) on the summer and spring scans.
    # The last north corner still touches the tree, even in April. Keep
    # only the portion where the bare-branch view resolves actual tiles.
    a, b = AXES['V1']
    e, n, length = axis(a, b)
    points = np.stack([x-a[0],z-a[1]], axis=-1)
    u, v = points@e, points@n
    bounds = (u>.32)&(u<length-.18)&(v> -4.75)&(v<.14)
    y0,x0 = np.where(bounds)
    rect = np.s_[y0.min():y0.max()+1,x0.min():x0.max()+1]
    du = np.median(np.subtract([2.16,4.92,9.,11.84],[2.48,5.32,9.4,12.24]))
    dv = np.median(np.subtract([-1.2,-1.28],[-.64,-.76]))
    dx, dz = du*e + dv*n
    winter = spring_sample(x[rect]+dx, z[rect]+dz, april_tile()).astype('f4')
    summer = colour[rect].astype('f4')
    # Luminance tie on the first (unobstructed) dormer. Don't transplant
    # a neighbouring slope into the portions that are hidden on both dates.
    tie = (u[rect]>2.76)&(u[rect]<5.05)&(v[rect]< -1.)&(v[rect]> -2.94)
    gain = np.median(summer[tie],axis=0) / np.median(winter[tie],axis=0)
    s = cv.GaussianBlur(summer,(0,0),2.35)
    leaves = ((s[:,:,1]+9.>s[:,:,2])|(s.mean(2)<61)).astype('f4')
    bare = ((winter[:,:,2]>winter[:,:,1]+4.)&(winter.mean(2)>44.)).astype('f4')
    select = leaves*bare*bounds[rect]
    reach = cv.GaussianBlur(cv.dilate(select,np.ones((3,3),'u1')),(0,0),1.6)
    reach *= np.clip((-v[rect]+.077)/.229,0.,1.)
    reach *= np.clip((v[rect]+4.548)/.708,0.,1.)
    reach *= np.clip((13.89-u[rect])/.53,0.,1.)
    colour[rect] = np.uint8(np.clip(summer+(winter*gain-summer)*reach[:,:,None],0,255))
    print('V1: delta',round(du,3),round(dv,3),'m, mapped area m2',round(float(reach.sum())*RES*RES,2))


def roofs(code):
    patches = geometry('roofs', code)
    if str(code)=='77227':
        # West/south pitched surfaces stored in two wall sheets. Keep
        # them in scan order, omit a repeated 0.016 m² collinear sliver.
        rows=[]
        for key in ('roofs','wall5','wall6'):
            t=geometry(key,code)
            up=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,1]
            rows.append(t[(t[:,:,1].min(1)>9.)&(up>.05)])
        assert list(map(len,rows))==[32,2,8]
        return np.concatenate(rows)
    if str(code) != '77645':
        return patches
    # One pitched face over the restaurant door is in the wall atlas.
    # Include it in the surface fit, plan mask and seam measurements.
    corner = geometry('wall7', code)
    n = np.cross(corner[:,1]-corner[:,0], corner[:,2]-corner[:,0])
    add = corner[(corner[:,:,1].min(1)>9.3) & (n[:,1]>8.6)]
    assert len(add) == 1 and np.allclose(np.sort(add[0,:,1]), [9.59,9.86,11.51])
    return np.concatenate((patches, add))

def plan(image, area):
    codes, (x, z, X, Z) = AREAS[area]
    w, h = round((X - x) / RES), round((Z - z) / RES)
    row, col = np.indices((h, w), dtype='f4')
    i = ((col + .5) * (X - x) / w + x - BOUNDS[0]) / RES - .5
    j = ((row + .5) * (Z - z) / h + z - BOUNDS[1]) / RES - .5
    bgr = cv.remap(image, i, j, cv.INTER_CUBIC)
    if area == 'old':
        winter_eave(bgr, col * (X - x) / w + x, row * (Z - z) / h + z)
    mask = np.zeros((h, w), 'u1')
    for code in codes:
        for face in roofs(code):
            uv = (face[:, [0, 2]] - [x, z]) * [w / (X - x), h / (Z - z)]
            cv.fillConvexPoly(mask, np.rint(uv).astype('i4'), 1)
    mask = cv.dilate(mask, np.ones((19, 19), 'u1'))
    bgr[mask == 0] = 0
    return bgr, [x, z, X, Z], int(mask.sum())


def rebalance(key, bgr):
    # Compensate for the sunny east and shaded west walls. Preserve the
    # local luminance differences, roof seams and actual hue of each pitch.
    img = bgr.astype('f4')
    low = cv.GaussianBlur(img, (0, 0), 3.85)
    light = low.mean(2, keepdims=True)
    if key == 'old':
        # Recover the contact shadow under the steep and nearly black west
        # eave. Use that side's *observed* hue on its sunlit upper slope
        # to constrain achromatic pixels in shade. Leave joints in place.
        base = np.array([.786, .932, 1.282], dtype='f4')
        hue = np.clip(low / np.maximum(light, 6.), .491, 1.47)
        bias = np.clip((87.-light)/43., 0., .88)
        # Narrow bleached line along the plaster at the east eaves.
        edge = np.maximum(0., 1.-np.abs(low[:,:,2:3] - low[:,:,:1])/46.)
        bias = np.maximum(bias, np.clip((light-165.)/28., 0., 1.)*edge)
        value = np.clip(129.+(light-129.)*.46, 46., 171.)
        albedo = value * (hue*(1.-bias) + base*bias)
        return np.uint8(np.clip((albedo+(img-low)*1.66)*[.897, .906, 1.018], 0, 255))
    if key in AREAS:
        gain = np.clip(((light + 11.) / 142.) ** -.35, .79, 1.82)
        return np.uint8(np.clip((low + (img - low) * 1.31) * gain, 0, 255))
    if key[0] in ('Q','R','V','W','N','X','Y') or key in ('H5','H6'):
        # The survey records furniture, vines, banner shadows and holes
        # near the foot of the wall. Isolate the bright, unsaturated
        # mineral render on each individual elevation. Suppress stretching
        # at missing coverage. Model the openings and base separately.
        court = key.startswith('Q')
        hue = np.array([193., 224., 235.] if not court else [187., 215., 227.])
        if key.startswith('V') or key in ('H5','H6'):
            hue = np.array([198.,215.,222.])
        if key.startswith('W'):
            # The ochre and pink render in the municipal day panorama
            # are almost white in the summer-on-summer aerotriangulation.
            hue = np.array([87.,187.,218.] if key in ('W1','W5','W9','W10') else [147.,154.,230.])
        if key.startswith(('N','X','Y')):
            hue=np.array([180.,214.,234.])
        peak = max(35.,float(np.percentile(light, 91)))
        valid = (light > peak * .73) & (light < peak * 1.17)
        rel = np.clip((light / peak - .61) * 3., 0., 1.)
        fit = (img - low) * .87 + np.clip(light - peak*.93, -28., 23.) * .53
        patch = hue + np.clip(fit, -29., 19.) * valid * rel
        return np.uint8(np.clip(patch, 0, 255))
    if key.startswith('T'):
        gain = np.clip(((light + 16.) / 145.) ** -.35, .78, 1.875)
    else:
        gain = np.clip(((light + 16.) / 181.) ** -.39, .74, 1.88)
    return np.uint8(np.clip((low + (img - low) * 1.53) * gain, 0, 255))


def pack(out):
    out.mkdir(exist_ok=True, parents=True)
    image = cv.imread('iprBank.png')
    pages = {k: plan(image, k) for k in AREAS}
    with baker() as scene:
        for k in AXES:
            pages[k] = elevation(scene, k)
    write_atlas(out, pages, AXES, 3968, "survey", "atlas")


def write_atlas(out, pages, axes, width, image_name, json_name, colour=rebalance):
    pad = 11
    heights = np.zeros(width, 'i4')
    data, strips = {}, []
    for k in sorted(pages, key=lambda a: -max(pages[a][0].shape)):
        raw, rect, count = pages[k]
        h, w = raw.shape[:2]
        img = colour(k, raw)
        masked = cv.copyMakeBorder(img, pad, pad, pad, pad, cv.BORDER_REPLICATE)
        best = None
        for turn, iw, ih in [(0, w, h), (1, h, w)]:
            span = iw + pad * 2
            for left in range(0, width - span + 1, 4):
                edge = heights[left:left + span]
                y = int(edge.max())
                score = (max(y + ih + pad * 2, heights.max()), y, int(y * span - edge.sum()), left)
                if best is None or score < best[0]:
                    best = score, left, y, span, ih, turn
        _, x, y, span, ih, turn = best
        heights[x:x + span] = y + ih + pad * 2
        strips.append((x, y, masked.transpose(1, 0, 2) if turn else masked))
        data[k] = [x + pad, y + pad, w, h, turn, *rect, count]
    height = int(heights.max())
    assert height <= 4096
    atlas = np.zeros((height, width, 3), 'u1')
    marked = np.zeros((height, width), 'u1')
    for x, y, img in strips:
        h, w = img.shape[:2]
        assert not marked[y:y + h, x:x + w].any()
        atlas[y:y + h, x:x + w] = img
        marked[y:y + h, x:x + w] = 1
    Image.fromarray(atlas[:, :, ::-1]).save(out / (image_name + '.webp'), format='WEBP', quality=92, method=6)
    (out / (json_name + '.json')).write_text(json.dumps(dict(width=width, height=height, axes=axes,
                                                   patches=data), separators=(',', ':')) + '\n')
    print(len(strips), 'panels', width, height, 'packed', round(100 * marked.mean(), 1), '%')


def check():
    heights = np.load('heightBank.npz')['y'] * .001
    def sample(x, z):
        return heights[round((z - BOUNDS[1]) / RES - .5), round((x - BOUNDS[0]) / RES - .5)]
    assert 19.69 < sample(-62.838, -173.444) < 19.85
    for k in ['R1', 'R2', 'R3', 'R4', 'H1']:
        a, b = AXES[k]
        e, n, length = axis(a, b)
        section = np.arange(-10., 1., .04)[:, None]
        pos = a + np.arange(1., length, 1.)[None, :, None] * e + section[:, :, None] * n
        x, z = np.rint((pos - BOUNDS[:2]) / RES - .5).astype(int).transpose(2, 0, 1)
        top = np.max(heights[z, x], 0)
        print(k, 'median, maximum', np.round([np.median(top), top.max()], 3))
        if k == 'H1':
            assert 26.42 < np.median(top) < 26.69 and 27.26 < top.max() < 27.58
        elif k == 'R4':
            # Past the short horizontal ridge the hip slopes down north.
            assert 14.98 < np.median(top[:3]) < 15.21 and top[-1] < 12.32
        elif k == 'R3':
            assert 19.55 < top.max() < 19.85
        else:
            assert 14.91 < np.median(top) < 15.21


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=['fetch', 'check', 'pack'])
    parser.add_argument('out', nargs='?', type=Path)
    args = parser.parse_args()
    if args.mode == 'fetch':
        fetch('Bank', BOUNDS)
    elif args.mode == 'check':
        check()
    else:
        if not args.out:
            parser.error('supply target directory')
        pack(args.out)
