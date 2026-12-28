"""Rectify the clear courses between the arched lantern and four dormers.

Run with the original 8623 × 3281 photograph of 30 April 2017. See
web/europe/prague/roofline/CREDITS.txt for the image and derivative terms.
The colour tile comes from a clear patch of Mostecká 46/18.
--convex samples the ribbed relief of Mostecká 276/17 separately.
"""
from hashlib import sha256
from pathlib import Path
import argparse
import cv2
import numpy as np
from PIL import Image

SOURCE = '023e6a57f3cd29d014857b03ae86f7f533efc0f9a2c3c6890efefb961b730d60'
# Project the east plane at (u, run) = (7..21, 0..7.8) metres into V29.
# The intermediate raster takes 48 samples per horizontal metre. In it the
# dominant Fourier periods of the left and middle patches are 121/1024 and
# 90/1024 cycles per sample. Run times sqrt(1+.81²) gives the pitch length.
PLANE = [[3688.894,2296.417], [4744.765,2287.926],
         [5029.119,2874.866], [3874.435,2929.343]]


def rectify(photo):
    if sha256(photo.read_bytes()).hexdigest() != SOURCE:
        raise ValueError('Expected the full-resolution Uoaei1 image')
    img = cv2.imread(str(photo))
    to_photo = cv2.getPerspectiveTransform(
        np.float32([[0,0], [672,0], [672,374.4], [0,374.4]]), np.float32(PLANE))
    u,v = np.meshgrid((np.arange(480)+.5)/480, (np.arange(192)+.5)/192)
    def sample(a,b):
        # Small skew measured along the side joints. Thirty tiles by
        # eight courses. Keep the hatch, roof rail and shadows out.
        x = 182.2 + 254.05*a + 3.1*b
        y = 97.2 + 90.96*b - .67*a
        xy = cv2.perspectiveTransform(np.dstack([x,y]).astype('f4'), to_photo)
        return cv2.remap(img, xy, None, cv2.INTER_CUBIC).astype('f4')
    # Continue across each cut with its corresponding row or side joint.
    # Only the outer 4% blends. The rest of the measured tooth is retained.
    def around(a,b):
        t = np.clip((.04-np.minimum(a,1-a))/.08,0,.5)[...,None]
        return (1-t)*sample(a,b)+t*sample(a+np.where(a<.5,1.,-1.),b)
    weight = np.clip((.04-np.minimum(v,1-v))/.08,0,.5)[...,None]
    crop = around(u,v)*(1-weight)+weight*around(u,v+np.where(v<.5,1.,-1.))
    # The tower reference is backlit. Remove this one exposure offset,
    # keeping the photographed dirt, joints and local colour variation.
    return np.clip(crop*[1.41,1.37,1.53]+[3.,2.,1.],0,255).round().astype('u1')


def convex(photo):
    # 77974 east pitch, V29. The vertical ribs in the clear rectangle
    # (1260,2250)–(1889,2396) measure 153/2048 cycles per pixel and
    # drift by 10/1024 across rows. The lap period is 65/1024 cycles.
    if sha256(photo.read_bytes()).hexdigest()!=SOURCE:
        raise ValueError('Expected the full-resolution Uoaei1 image')
    pic=cv2.imread(str(photo))
    u,v=np.meshgrid((np.arange(416)+.5)/416,(np.arange(128)+.5)/128)
    def at(a,b):
        x=1359+401.57*a-16.45*b
        y=2258+3.35*a+125.94*b
        return cv2.remap(pic,np.dstack([x,y]).astype('f4'),None,cv2.INTER_CUBIC).astype('f4')
    def transverse(a,b):
        f=np.clip((.05-np.minimum(a,1-a))/.10,0,.5)[...,None]
        return at(a,b)*(1-f)+at(a+np.where(a<.5,1.,-1.),b)*f
    h=np.clip((.04-np.minimum(v,1-v))/.08,0,.5)[...,None]
    crop=(1-h)*transverse(u,v)+h*transverse(u,v+np.where(v<.5,1.,-1.))
    # Encode light/dark relief only. Colour stays on its measured owner.
    y=cv2.cvtColor(crop.astype('f4'),cv2.COLOR_BGR2GRAY)
    return np.clip(y*(128/y.mean()),0,255).round().astype('u1')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--convex',action='store_true')
    args = parser.parse_args()
    tile = convex(args.source) if args.convex else rectify(args.source)
    Image.fromarray(tile if tile.ndim==2 else tile[:,:,::-1]).save(args.output, format='WEBP', quality=94, method=6)
    print('Mostecká · 30 × 8', sha256(args.output.read_bytes()).hexdigest())
