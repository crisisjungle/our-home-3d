"""Compare fixed rectangular pavement patches in local, camera-matched renders.

Render with check.cjs --stations --inside fiore. The four original images
are local. A mean absolute error in sRGB luma is not a geometric score.
No mask follows people, furnishings, shadow or the contents of a render.
"""
from pathlib import Path
from argparse import ArgumentParser

import cv2
import numpy as np

PHOTOS = Path(__file__).resolve().parents[3] / 'web/europe/photographs/fiore'
AREAS = [
    ('c0_2', 'floor', (0, 156, 960, 640)),
    ('c0_2', 'porphyry', (0, 491, 552, 640)),
    ('c0_2', 'spandrel', (345, 278, 960, 351)),
    ('c0_2', 'west', (0, 140, 57, 244)),
    ('c0_4', 'floor', (0, 166, 960, 640)),
    ('c0_4', 'edge', (0, 308, 94, 431)),
    ('ficant_9', 'aisle', (0, 420, 649, 810)),
    ('fiFrame', 'barrier', (0, 1139, 720, 1280)),
    ('fiFrame', 'lancet', (260, 1155, 408, 1279)),
]


def luma(path):
    image = cv2.imread(str(path))
    if image is None:
        raise FileNotFoundError(path)
    return image @ np.array([.0722, .7152, .2126])


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('renders', nargs='+', type=Path)
    args = parser.parse_args()
    print('camera     patch       photo         render mean / MAE in', *args.renders)
    for name, patch, (x, y, end_x, end_y) in AREAS:
        source = luma(PHOTOS / (name+'.webp'))
        ref = source[y:end_y, x:end_x]
        scores = []
        for folder in args.renders:
            path = folder / ('view-'+name+'.jpg')
            image = luma(path if path.exists() else folder / (name+'.jpg'))
            assert image.shape == source.shape, (name, image.shape, source.shape)
            pane = image[y:end_y, x:end_x]
            scores.append(f'{pane.mean():6.2f} / {np.abs(ref-pane).mean():5.2f}')
        print(f'{name:10} {patch:10} {ref.mean():6.2f}', *scores)


if __name__ == '__main__':
    main()
