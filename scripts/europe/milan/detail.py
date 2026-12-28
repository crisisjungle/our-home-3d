"""Build the close-view Candoglia stone atlas, G54 plate and north lintel.

From Daniel Case's View through buttresses on roof of Milan Duomo and
DimiTalen's Looking down the rooftop walkway, Duomo, Milan, 2010 (CC0).
This atlas is distributed under CC BY-SA 3.0. See the module's CREDITS.txt.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import cv2 as cv
import numpy as np

NAME = 'View_through_buttresses_on_roof_of_Milan_Duomo.jpg'
URL = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/' + NAME + '/3840px-' + NAME
HASH = '7ce272fbc683e566ba1078719222443bf02f67c70d6a6eec7747905fef97a2ae'
OUT = Path(__file__).resolve().parents[3] / 'web/europe/milan/weather.webp'
WIDTH = 352
HEIGHT = 880


def north_lintel(path, atlas):
    # The central part of the lintel is in the shadow of the next arch.
    # Local contrast carries the leaf veins without baking an opaque patch
    # of direct shadow into the material. Relief is estimated from luminance.
    file = path / 'Roof22-detail.jpg'
    url = ('https://upload.wikimedia.org/wikipedia/commons/e/e3/'
           'Looking_down_the_rooftop_walkway%2C_Duomo%2C_Milan%2C_2010.jpg')
    if not file.exists():
        subprocess.run(['curl', '-fsSL', '--max-time', '360', url, '-o', str(file)], check=True)
    if hashlib.sha256(file.read_bytes()).hexdigest() != '0dd62c8b4792534dfb8e6841e3566176b1d5894da8a989a4461b04ebd72b4348':
        raise ValueError('North gallery source changed, check the registration')
    plate = cv.imread(str(file), cv.IMREAD_GRAYSCALE)[221:454, 1248:1707].astype(np.float32)
    ratio = cv.GaussianBlur(plate, (0, 0), 9)
    edges = 17. * np.arcsinh((plate - ratio) * .115)
    depth = cv.GaussianBlur(plate, (0, 0), 2.86)
    contrast = (depth - ratio) + .06 * (ratio - 180)
    surface = cv.resize(contrast, (51, 27), interpolation=cv.INTER_AREA)
    h = np.uint8(np.clip(117 + 143 * np.tanh(surface * .055), 0, 255))
    OUT.with_name('lintel-relief.json').write_text(json.dumps(h.tolist(), separators=(',', ':')) + '\n')
    shade = np.clip(212 + 1.61 * edges + .14 * (ratio - 199), 60, 253)
    stone = cv.resize(np.uint8(shade), (326, 166), interpolation=cv.INTER_AREA)
    atlas[:176, 368:] = cv.copyMakeBorder(stone, 5, 5, 5, 5, cv.BORDER_REPLICATE)[:, :, None]


def main(path):
    path.mkdir(parents=True, exist_ok=True)
    file = path / 'm3_3-3840.jpg'
    if not file.exists():
        subprocess.run(['curl', '--fail', '--location', '--max-time', '960', URL, '-o', str(file)], check=True)
    if hashlib.sha256(file.read_bytes()).hexdigest() != HASH:
        raise ValueError('Source changed, check the projected coordinates before regenerating')
    image = cv.imread(str(file))
    assert image.shape == (2820, 3840, 3)
    atlas = np.full((HEIGHT, 2 * WIDTH, 3), 182, np.uint8)

    def part(q, size=(WIDTH, WIDTH)):
        w, h = size
        transform = cv.getPerspectiveTransform(4 * np.float32(q),
                                               np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
        return cv.warpPerspective(image, transform, size, flags=cv.INTER_LANCZOS4).astype(np.float32)

    # Two undamaged areas of masonry, the rain shadow on the vertical face
    # beneath the cusp, and oxidation around the underside of the arch.
    for i, (crop, gain, strength) in enumerate([
        ([(32, 461), (104, 459), (105, 563), (31, 565)], 1.62, .28),
        ([(36, 581), (98, 579), (104, 673), (36, 677)], 1.64, .34),
        ([(858, 419), (953, 463), (953, 561), (846, 551)], .89, .9),
        ([(236, 20), (339, 43), (335, 105), (235, 86)], 1.12, .52)
    ]):
        p = part(crop)
        base = cv.GaussianBlur(p, (0, 0), 12)
        p = 182. + gain * (p - base + (base - p.mean(axis=(0, 1))) * strength)
        if i < 2:
            # Remove the residual directional shade from the corner of the pier.
            p -= .86 * (p.mean(axis=0, keepdims=True) - 182.)
        # Feather the four boundaries into their mirrored neighbours. The
        # middle of each patch retains the photograph's original sampling.
        for axis in [0, 1]:
            strip = p[:18].copy()
            w = np.linspace(.5, 1., 18).reshape(-1, 1, 1)
            p[:18] = strip * w + p[:-19:-1] * (1 - w)
            p[:-19:-1] = p[:-19:-1] * w + strip * (1 - w)
            p = np.swapaxes(p, 0, 1)
        x, y = (i % 2) * WIDTH, HEIGHT - (i // 2 + 1) * WIDTH
        # Four mip levels of wrap padding prevent seams at grazing angles.
        p = cv.resize(np.uint8(np.clip(p, 16, 253)), (WIDTH - 32, WIDTH - 32), interpolation=cv.INTER_AREA)
        atlas[y:y + WIDTH, x:x + WIDTH] = cv.copyMakeBorder(p, 16, 16, 16, 16, cv.BORDER_WRAP)
    plate = part([(25.5, 321), (84, 319.5), (84.5, 362.7), (26.5, 364.2)], (232, 170))
    atlas[:176, :238] = cv.copyMakeBorder(plate, 3, 3, 3, 3, cv.BORDER_REPLICATE)
    # A detached source rectangle contains the foliate panel in the
    # projecting corner of the balustrade. Convert its photographed
    # shading to a low-relief proxy. This is not a depth measurement.
    plaque = part(np.float32([(1274, 2510), (1421, 2490), (1419, 2716), (1270, 2690)]) / 4, (120, 170))
    gray = cv.cvtColor(plaque, cv.COLOR_BGR2GRAY)
    height = cv.resize(cv.GaussianBlur(gray, (0, 0), 4), (16, 23), interpolation=cv.INTER_AREA)
    height = np.uint8(np.clip((height - 18.) * 2.2, 0., 255.))
    OUT.with_name('rail-relief.json').write_text(json.dumps(height.tolist(), separators=(',', ':')) + '\n')
    relief = np.uint8(np.clip(72 + plaque * 1.51, 0., 239.))
    atlas[:176, 242:368] = cv.copyMakeBorder(relief, 3, 3, 3, 3, cv.BORDER_REPLICATE)
    north_lintel(path, atlas)
    assert cv.imwrite(str(OUT), atlas, [cv.IMWRITE_WEBP_QUALITY, 93])
    print(OUT.name, OUT.stat().st_size)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('path', type=Path)
    main(parser.parse_args().path)
