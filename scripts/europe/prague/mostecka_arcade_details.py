"""Register seven small fittings of 272/1 from Martin Strachoň's E2.

Pass a copy of the 3840-pixel E2 source pinned in mostecka_media.json.
Coordinates are upper left, upper right, lower left and lower right.
Use the same homography and WebP encoder as mostecka_art.py without
rebuilding its facade images. Derivative map licensed CC BY-SA 4.0.
"""
import argparse
import hashlib
import json
from pathlib import Path
import cv2
import numpy as np
import mostecka_art as art

# A narrow duplicated border prevents unrelated signs bleeding together.
FRAGMENTS = {
    'arrow': ([4,4,64,72], [2385,1638,2435,1640,2387,1700,2437,1702]),
    'motor': ([78,4,90,90], [2380,1707,2448,1708,2384,1795,2452,1795]),
    'except': ([4,86,64,44], [2394,1798,2442,1797,2396,1834,2446,1834]),
    'zone': ([78,104,90,90], [2388,1837,2451,1837,2391,1900,2455,1900]),
    'street': ([178,4,136,70], [2899,1587,2998,1582,2900,1641,3000,1637]),
    'change': ([180,86,70,150], [3094,1794,3142,1794,3103,1924,3152,1925]),
    'glass': ([260,86,104,160], [3627,1847,3709,1846,3635,2072,3713,2073]),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('photo', type=Path)
    parser.add_argument('--output', type=Path, default=art.OUT)
    args = parser.parse_args()
    if hashlib.sha256(args.photo.read_bytes()).hexdigest() != '30fcb3ff193379045c0b96d25a691815727cf2f84b775550271f1060cb915bdf':
        raise ValueError('Expected the registered E2 photograph, 3840 by 2560')
    row = json.loads(art.BOOK.read_text())['photographs']['e2']
    assert row['license'] == 'CC BY-SA 4.0'
    art.SOURCES['e2'] = {**row, 'file': str(args.photo.resolve())}
    art.OUT = args.output
    sheet = np.zeros((256, 384, 3), np.uint8)
    for (x, y, w, h), quadrilateral in FRAGMENTS.values():
        u, v = np.meshgrid((np.arange(w)+.5)*(1000/w), (np.arange(h)+.5)*(1000/h))
        patch = art.take('e2', u, v, quadrilateral)
        sheet[y-4:y+h+4, x-4:x+w+4] = cv2.copyMakeBorder(patch, 4, 4, 4, 4, cv2.BORDER_REPLICATE)
    art.save('arcDetails', 'e2', sheet, q=96)
    bounds = {key: rect for key, (rect, _) in FRAGMENTS.items()}
    (art.OUT/'arcDetails.json').write_text(json.dumps(bounds, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()
