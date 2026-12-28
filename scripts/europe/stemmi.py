"""Register the three inlaid arms visible at the foot of Sant'Agata.

Input: external photo cache (reference/ and milan/aisle/).
No painting, mirroring or extrapolation of heraldic charges. Where the photo
stops, use the adjacent uncarved marble and leave the missing ornament out.
Run after photoplates and aisles. See plates.json and aisles/altars.json.
"""
import hashlib
import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1]/'web/europe/inside/stemmi.webp'
SIDE, GUTTER = 768, 12


def read(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Check the image revision of {path.name}')
    with Image.open(path) as src:
        return np.asarray(ImageOps.exif_transpose(src).convert('RGB'))


def inlay(im, corners, guide_width, backing, offset=0, softness=1.4):
    points = np.float32(corners).reshape(4, 2)*im.shape[1]/guide_width+[0, offset]
    h = cv.getPerspectiveTransform(np.float32(points), np.float32([[0, 0], [1, 0], [0, 1], [1, 1]]))
    y, x = np.mgrid[0:SIDE, 0:SIDE].astype('f')
    x, y = (x+.5)/SIDE, (y+.5)/SIDE
    u, v = (x-.073)/.854, (y-.073)/.854
    src = cv.perspectiveTransform(np.dstack([u, v]), np.linalg.inv(h))
    tint = np.float32([223, 211, 194])
    # One neutral sample from the uninscribed side field of the same slab.
    perimeter = np.minimum.reduce([u, 1-u, v, 1-v])
    a, b = ((np.minimum(q, m-1-q)) for q, m in zip(cv.split(src), im.shape[1::-1]))
    valid = np.minimum(a,b)
    marble = cv.remap(im, src, None, cv.INTER_CUBIC).astype('f')
    field = np.logical_and(perimeter>.014, valid>1.)
    light = np.percentile(marble[field], 81, axis=0)
    # Preserve both the silhouette of the hat and the fine gold lines.
    floor = np.maximum(0, np.percentile(marble[field], 1.1, axis=0)*.48)
    marble = np.maximum(0, (marble-floor)*tint/(light-floor))
    stone = np.clip(valid/softness,0,1)*np.clip(perimeter*SIDE,0,1)
    # The wedges at the sides fall outside the frame. Borrow plain stone
    # from the lower left of (169); never extend the tassels into the gap.
    value = cv.GaussianBlur(marble, (0,0), 18)
    stone *= np.clip(valid/(softness*3),0,1)
    fade = np.clip((valid-5.)/56.,0.,1.)[:,:,None]
    marble *= 1.+(1.-fade)*np.clip((tint-value)/(value+20),-.16,.25)
    img = marble*stone[:,:,None]+backing*(1.-stone[:,:,None])
    # Double fillet, measured at the top of the middle slab. The border
    # continues past the photographic edge. Only its profile is repeated.
    d = np.minimum.reduce([x, y, 1-x, 1-y])
    dark = np.maximum(np.clip((.0369-d)*SIDE,0,1), np.clip((.0091-np.abs(d-.065))*SIDE,0,1))
    img = img*(1.-dark[:,:,None])+(backing*.22-8.)*dark[:,:,None]
    out = np.uint8(np.clip(img,0,255)+.5)
    return np.pad(out, ((GUTTER,GUTTER),(GUTTER,GUTTER),(0,0)),mode='edge')


def main(root):
    a = json.loads((HERE/'plates.json').read_text())['floor10L']
    b = json.loads((HERE/'aisles/altars.json').read_text())['sources']['rn12']
    close = read(root/'reference/floor10L.jpg', a['sha256'])
    wide = read(root/'milan/aisle'/b['path'], b['sha256'])
    # The 1856 px guide shows the last 248 source pixels. The centre
    # and right files have only ~185 effective vertical samples each.
    blank = cv.resize(close[960:1180,80:444],(SIDE,SIDE)).astype('f')
    blank += np.float32([214,202,183])-blank.mean(axis=(0,1))
    plates = [
        inlay(close,[60,20,905,12,-92,615,1036,610],950,blank),
        inlay(wide,[770,37,1168,39,738,168,1206,170],1856,blank,4680,4),
        inlay(wide,[1470,37,1864,27,1550,135,2008,120],1856,blank,4680,6),
    ]
    Image.fromarray(np.hstack(plates)).save(OUT,quality=94,method=6)


if __name__ == '__main__':
    main(Path(sys.argv[1]))
