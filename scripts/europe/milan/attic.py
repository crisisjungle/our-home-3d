"""Build the upper pier, drapery, iron deposits and registered aisles and falconatura.

The primary images remain under the caller's temporary directory. Only the
WebP atlas is needed at runtime. Sources are by Josef Moser and Zairon, both
CC BY-SA 4.0. See web/europe/milan/CREDITS.txt for author and file links.
"""
import argparse
import hashlib
from pathlib import Path
import subprocess

import cv2 as cv
import numpy as np
import screen_assets

OUT = Path(__file__).resolve().parents[3] / 'web/europe/milan/attic.webp'
COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/'
THUMB = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/'
DACH_B = 'Mail%C3%A4nder_Dom_Dachaufgang_b.jpg'
DACH_D = 'Mail%C3%A4nder_Dom_Dachaufgang_d.jpg'
TEN = 'Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Strebewek_10.jpg'
SOURCES = [
    ('flyers/MoserB.jpg', COMMONS+'8/8f/'+DACH_B,
     'e50a2284e6403674daa8662306b42988774d333fb2ac542febf71b82ae761136'),
    ('Roof_details126-1920.jpg', THUMB+'5/5f/'+DACH_D+'/1920px-'+DACH_D,
     '60704fafbec77493e44dd44aac80fb8c33c1e517ec4055806ba4e579ccbf2c43'),
    ('close176-3840.jpg', THUMB+'0/0e/'+TEN+'/3840px-'+TEN,
     '6dc6df9c4a021fd8ac48c68b09813368cfa6150ef248c52905f34f133205d75a'),
]


def obtain(base, relative, url, checksum):
    file = base / relative
    if not file.is_file():
        file.parent.mkdir(exist_ok=True, parents=True)
        subprocess.run(['curl', '--fail', '--location', '--max-time', '240',
                        url, '-o', str(file)], check=True)
    if hashlib.sha256(file.read_bytes()).hexdigest() != checksum:
        raise ValueError(f'Image changed. Verify coordinates before rebuilding {file}')
    return cv.imread(str(file))


def sample(image, x, y):
    return cv.remap(image, x.astype('f'), y.astype('f'), cv.INTER_LANCZOS4).astype('f')


def patch(atlas, x, y, piece, rim=6):
    h, w = piece.shape[:2]
    tile = cv.copyMakeBorder(np.uint8(np.clip(piece, 12, 252)), rim, rim,
                             rim, rim, cv.BORDER_REPLICATE)
    atlas[y-rim:y+h+rim, x-rim:x+w+rim] = tile


def blocks(atlas, image):
    # A pier is seen foreshortened and partly obscured by the console. The
    # intact right and left returns are extended behind the figure. No face,
    # hanging ornament or drainpipe is baked onto the back wall.
    stone = image[2270:3270, 1770:2250]
    y, x = np.mgrid[0:992, 0:416].astype('f')
    t = x/415.
    v = 26.+y*(917./991.)
    left = 77.+61.*np.minimum(t/.355, 1.)
    right = 312.+134.*np.maximum((t-.304)/.696, 0.)
    # The mortar is almost horizontal on the right. Its beds disappear
    # behind the console in the middle. Blend across this unobserved strip
    # instead of repeating the drain, rosette and hanging brackets.
    blend = np.clip((t-.295)/.104, 0., 1.)[:, :, None]
    def behind(depth):
        l = sample(stone, left, depth+15.-(left-70.)*.068)
        r = sample(stone, right, depth-(right-316.)*.05)
        # The return at the far left is in deep shadow. Limit its
        # contribution to the diffuse pass on the exposed face.
        l = .36*l+.64*sample(stone, 316.+(left-76.)*1.95, depth+4.)
        return l*(1.-blend)+r*blend
    hi = np.clip((v-344.)/34., 0., 1.)[:, :, None]
    lo = np.clip((751.-v)/52., 0., 1.)[:, :, None]
    region = behind(v)*hi*lo+behind(np.minimum(v+366., 735.))*(1.-hi)
    region += behind(np.maximum(v-343., 330.))*(1.-lo)
    region = cv.bilateralFilter(region.astype('f'), 5, 11., 3.)
    tone = cv.GaussianBlur(region, (0, 0), 6.)
    patch(atlas, 8, 8, 186.+(tone-164.)*.72+(region-tone)*.925)


def robe(atlas, image):
    # The x guides follow the outer pleats down from the shoulder. The
    # original head is inclined. Keep that inclination and shift the guide
    # rather than horizontally centring the face on every scanline.
    photo = image[2580:3000, 1880:2060]
    outline = np.float64([
        [0., 356, 60, 164, .113], [.037, 347, 69, 166, .149],
        [.11, 324, 70, 160, .149], [.28, 270, 63, 165, .14],
        [.454, 215, 62, 168, .134], [.527, 190, 56, 168, .137],
        [.59, 168, 46, 167, .165], [.64, 151, 42, 165, .171],
        [.70, 132, 48, 151, .167], [.754, 113, 61, 146, .156],
        [.79, 96, 75, 138, .129], [.82, 90, 89, 119, .046],
        [.85, 81, 82, 114, .033], [.884, 70, 79, 117, .054],
        [.928, 54, 75, 116, .061], [.967, 43, 80, 114, .055],
        [1., 36, 89, 104, .018]
    ])
    y, x = np.mgrid[0:480, 0:204].astype('f')
    v, l, r, w = (np.interp(1-y/479, outline[:, 0], column) for column in outline.T[1:])
    t = (x/203.-.5)*.22/w+.5
    u = l+(r-l)*np.clip(t, .017, .983)
    tone = cv.cvtColor(sample(photo, u, v), cv.COLOR_BGR2GRAY)
    # Keep the fast variations in the folds. The main illumination, back,
    # ears and the unseen side of the cloak come from the stone shader.
    hi = tone-cv.GaussianBlur(tone, (0, 0), 14.)
    relief = np.clip((tone-132.)*.36+hi*.866, -110., 58.)
    # Keep the original folds only. The hands, sandals, hair and face
    # are separate meshes, so their shading is not printed over the toga.
    mask = np.clip(12.*np.minimum(t, 1.-t), 0., 1.)
    mask *= np.clip((v-85.)/32., 0., 1.)*np.clip((344.-v)/30., 0., 1.)
    for a, b, rx, ry in [(74., 137., 43., 35.), (131., 183., 28., 25.)]:
        mask *= np.clip(((u-a)/rx)**2+((v-b)/ry)**2-.65, 0., 1.)
    relief *= mask*.702
    patch(atlas, 444, 8, np.repeat((184.+relief[:, :, None]), 3, axis=2))


def stains(atlas, image):
    # Register the first part of the upper retaining wall to the sloping
    # coping. Stop above the nearer arch in the foreground.
    y, x = np.mgrid[0:256, 0:848].astype('f')
    u = x/847.
    px = 280.+(683.-615.*u)*1270./979.
    py = 1410.+(302.-215.*u+159.*y/255.)*1270./979.
    piece = sample(image, px, py)
    patch(atlas, 674, 8, 178.+(piece-78.)*.786)


# Local pixels within the 1360 × 600 observation below. These are seam
# intersections at the two ends of each course, from the palace inwards.
ROWS = [
    (114, 220, [110,202,286,377,473,561,649,738,828,916,1009,1098,1178],
     [91,187,274,367,465,561,649,742,837,925,1022,1110,1196]),
    (221, 333, [90,187,294,391,487,587,691,790,893,995,1094,1196],
     [67,172,281,377,482,584,695,798,903,1008,1110,1216]),
    (333, 449, [67,181,294,394,501,609,704,807,926,1039,1144,1218],
     [45,167,276,383,493,608,705,814,932,1048,1154,1240]),
    (449, 569, [45,150,242,347,449,552,649,746,843,949,1043,1144,1242],
     [26,133,229,336,441,549,647,753,853,960,1061,1154,1263]),
]
# Limit the sample to visible stone where direct sunlight, a bag, rope,
# lamp or ladder obscures part of a tile. Coordinates are relative to it.
PARTS = {
    (0, 4): (.092, .52, .641, .873), (0, 5): (.572, .066, .886, .235),
    (0, 6): (.098, .684, .457, .899), (0, 7): (.095, .526, .437, .877),
    (0, 8): (.625, .061, .862, .249), (0, 9): (.649, .08, .866, .287),
    (0, 10): (.061, .56, .429, .849), (0, 11): (.145, .335, .513, .595),
    (1, 0): (.68, .11, .96, .84), (1, 8): (.041, .46, .218, .853),
    (1, 9): (.158, .615, .725, .90), (1, 10): (.575, .09, .83, .32),
    (2, 9): (.096, .435, .26, .91), (3, 10): (.119, .16, .375, .897),
    (3, 11): (.465, .473, .845, .952)
}


def roof(atlas, picture):
    visible = picture[2190:2790, 1260:2620]
    y, x = np.mgrid[0:124, 0:84].astype('f')
    for j, (a, b, lo, hi) in enumerate(ROWS):
        assert len(lo) == len(hi)
        for i in range(len(lo)-1):
            if (j, i) == (2, 10):
                # A temporary box completely covers this one slab. Reuse
                # the same course's last unobstructed interval for that gap.
                patch(atlas, 512+84*i, 516+124*j,
                      atlas[516+124*j:516+124*(j+1), 512+84*8:512+84*9], 0)
                continue
            l, t, r, d = PARTS.get((j, i), (.069, .061, .927, .949))
            u, v = l+(r-l)*x/83., t+(d-t)*y/123.
            px = (lo[i]+(lo[i+1]-lo[i])*u)*(1-v)+(hi[i]+(hi[i+1]-hi[i])*u)*v
            py = a+(b-a)*v+(px-130.)*.00925
            raw = sample(visible, px, py)
            luma = cv.cvtColor(raw, cv.COLOR_BGR2GRAY)
            # Suppress cast shadows but preserve the measured colours of
            # discoloured stone and the much lighter replacement slabs.
            base = cv.bilateralFilter(luma, 13, 31., 7.)
            lit = np.clip((base-145.)/38., 0., 1.)
            flatten = cv.GaussianBlur(lit, (0, 0), 1.24)*(.59 if j == 0 else .325)
            grain = luma-base
            corrected = raw*(1.-flatten[:, :, None]) + grain[:, :, None]*.41
            mid = corrected.mean(axis=(0, 1))
            saturation = (mid-mid.mean())*.26
            corrected = 182.+(corrected-128.)*.667-saturation
            if (j, i) in [(1, 0), (1, 1), (1, 6), (1, 8),
                           (2, 6), (2, 8), (3, 0), (3, 1), (3, 9)]:
                corrected += max(0., 214.-corrected.mean())
            patch(atlas, 512+84*i, 516+124*j, corrected, 0)


def build(base):
    b, d, ten = [obtain(base, *s) for s in SOURCES]
    atlas = np.full((2048, 1536, 3), 171, np.uint8)
    blocks(atlas, b)
    robe(atlas, b)
    stains(atlas, d)
    roof(atlas, ten)
    screen_assets.add(atlas, base, obtain)
    assert cv.imwrite(str(OUT), atlas, [cv.IMWRITE_WEBP_QUALITY, 90])
    print('attic.webp', OUT.stat().st_size, 'bytes,', sum(len(a)-1 for _, _, a, _ in ROWS),
          'slabs,', len(PARTS), 'partially observed, one occluded')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('sources', type=Path)
    build(cli.parse_args().sources)
