"""Rectify the visible patches of Moser's Dachaufgang c onto individual stones.

Uses only the local original. The second line of panels ends outside the
image. Measure coverage against the last source pixel. Do not enlarge
that narrow sample to fill the missing length or put shadows in albedo.
The result replaces part of the shared attic atlas at load time.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
MILAN = HERE.parents[2] / 'web/europe/milan'
DATA = json.loads((MILAN/'north-bay.json').read_text())
WIDTH, HEIGHT = 4128, 3096
DIGEST = 'aedb61df28c2288e9a83cde26207404e641e20e1a9de7cd269efd99aaad50246'


def frame():
    views = json.loads((HERE/'lowerGallery.json').read_text())
    _, eye, target, fov, _, up, shift = next(a for a in views if a[0] == 'FMc')
    view = np.subtract(target, eye)
    view /= np.linalg.norm(view)
    right = np.cross(view, up)
    right /= np.linalg.norm(right)
    return (np.array(eye), np.stack([right, np.cross(view, right), view]),
            .5*HEIGHT/np.tan(np.deg2rad(.5*fov)), [WIDTH, HEIGHT]*(.5-np.array(shift)))


def edge(i, x):
    return DATA['courses'][i]+DATA['skew'][i]*(x-64.)


def joint(i, k, t):
    x = DATA['joints'][i][k]
    if k == 0 or k == 12:
        return x
    return x+((x-66.32)*.006*t if i else (x-65.91)*.0114*(t-.5))


def bed(z):
    end = DATA['courses'][2]
    h = 25.36+(29.78-end)*1.959/10.551+.002
    return 25.835+(h-25.835)*np.maximum(0, (27.617-z)/(27.617-end))


def project(x, z, rise=0):
    eye, rot, focal, centre = frame()
    xyz = np.stack(np.broadcast_arrays(x, bed(z)+rise, -z), axis=-1)
    v = (xyz-eye)@rot.T
    return centre+v[..., :2]*focal/v[..., 2:]


def stone(i, k, u, t):
    x = joint(i, k, t)*(1-u)+joint(i, k+1, t)*u
    z = edge(i, x)*(1-t)+edge(i+1, x)*t
    return project(x, z)


def patch(image, xy, margin=False):
    # Rectangular gutters are filled at the edges by clamping in world
    # coordinates. Remove the dark lacquer cast of the sky and retain
    # the coloured mineral veins as small deviations around that mean.
    data = cv.remap(image, np.float32(xy), None, cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)
    value = cv.cvtColor(data, cv.COLOR_BGR2GRAY)
    mean = cv.GaussianBlur(value, (0, 0), 7.8)
    # The shadow boundary near the return is illumination, not a change
    # of marble. Keep the low-frequency term deliberately weak there.
    micro = 16.*np.arcsinh((value-mean)*.156)
    low = 18.*np.tanh((mean-41.)/23.)
    tone = (115. if margin else 147.)+low+micro
    c = data-data.mean(axis=2, keepdims=True)
    rgb = tone[..., None]+.56*(c-c.mean(axis=(0, 1)))
    # No new markings beyond the edge of the frame. Blend back to the
    # unmarked local stone sampled by the shader in the unobserved part.
    weight = np.clip((HEIGHT-3.-xy[..., 1])/12., 0., 1.)
    rgb = 145.+(rgb-145.)*weight[..., None]
    return np.uint8(np.clip(rgb, 42., 219.))


def reveal_atlas(image, out):
    """Rectify the joints on the two returns and the sheltered west plinth.

    Only retain deviations about the broad light field on the sunlit
    side. The protruding brackets hide both bottom corners. Leave
    those areas neutral; sampling the figure would duplicate it.
    """
    atlas = np.full((216, 480, 3), 177, np.uint8)
    eye, rot, focal, center = frame()
    spec = [
        # sign, station interval, vertical bounds, canvas x/y, w/h
        (-1, 2.708, 3.804, 3.220, 6.651, 5, 5, 324, 104),
        ( 1, 3.227, 3.807, 3.526, 6.552, 5, 119, 324, 78),
        (-1, 3.548, 5.634, 1.086, 2.583, 339, 5, 136, 206)
    ]
    for k, (s, start, end, low, high, left, top, w, h) in enumerate(spec):
        i, j = np.mgrid[:h, :w]
        u = start+(end-start)*(i+.5)/h
        y = high-(high-low)*(j+.5)/w
        d = np.where(u < 3.8386, .399, .337) if k == 2 else .372
        point = np.stack(np.broadcast_arrays(64+s*(4.8-d), 25.36+y, u-31.18), axis=-1)
        q = (point-eye)@rot.T
        xy = center+focal*q[..., :2]/q[..., 2:]
        data = cv.remap(image, np.float32(xy), None, cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)
        grey = cv.cvtColor(data, cv.COLOR_BGR2GRAY)
        tone = cv.GaussianBlur(grey, (0, 0), 4.2)
        if k == 1:
            # Streaks of direct sunlight across the east face.
            value = 177.+2.3*(grey-tone)*127./np.maximum(89., tone)+8.*np.tanh((tone-122.)/24.)
        else:
            value = 177.+2.6*(grey-tone)+49.*np.tanh((tone-(61. if k == 0 else 34.))/(31. if k == 0 else 16.))
        chrome = data-data.mean(axis=2, keepdims=True)
        adjusted = value[..., None]+.57*(chrome-chrome.mean(axis=(0, 1)))
        alpha = np.clip((HEIGHT-2.-xy[..., 1])/24., 0., 1.)
        if k < 2:
            mask = np.maximum(u-(3.104 if k == 0 else 3.495), y-(3.936 if k == 0 else 4.213))
            alpha *= np.clip(mask/.096, 0., 1.)
        pixels = 177.+np.clip(adjusted-177., -106., 68.)*alpha[..., None]
        atlas[top-4:top+h+4, left-4:left+w+4] = cv.copyMakeBorder(
            np.uint8(pixels), 4, 4, 4, 4, cv.BORDER_REPLICATE)
    assert cv.imwrite(str(out), atlas, [cv.IMWRITE_WEBP_QUALITY, 95])


def build(original, out):
    if sha256(original.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Expected the unscaled 4128 x 3096 Moser plate')
    image = cv.imread(str(original)).astype('f')
    assert image.shape[:2] == (HEIGHT, WIDTH)
    atlas = np.full((320, 1536, 3), 145, np.uint8)
    v, u = np.mgrid[:116, :124]
    # Inset only the cut edges and grooves, whose geometry is separate.
    u = np.clip((u+.5-124*.036)/(124*.928), .069, .931)
    v = np.clip((v+.5-116*.036)/(116*.928), .026, .974)
    coverage = []
    for i in range(2):
        for k in range(12):
            xy = stone(i, k, u, v)
            x, y = 8+k*124, 8+i*116
            atlas[y:y+116,x:x+124] = patch(image, xy)
            if i:
                coverage.append(np.mean(xy[4:-4,:,1] < HEIGHT-3))
    # The strip along the apron is a single material, darkened where
    # dust accumulates over the small fillet against the outer sill.
    v, u = np.mgrid[:72, :1472]
    x = 59.2+9.6*np.clip((u-3)/1465., .053, .953)
    z = 29.59-(29.59-edge(0, x))*np.clip((v-3)/66., .194, .963)
    atlas[248:,8:1480] = patch(image, project(x,z), True)
    assert cv.imwrite(str(out), atlas, [cv.IMWRITE_WEBP_QUALITY, 96])
    reveal_atlas(image, out.with_name('north-reveals.webp'))
    print('Second course coverage %', np.rint(np.array(coverage)*100).astype(int))
    print('North walk', out.stat().st_size, 'bytes')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('original', type=Path)
    cli.add_argument('--out', type=Path, default=MILAN/'north-stones.webp')
    args = cli.parse_args()
    build(args.original, args.out)
