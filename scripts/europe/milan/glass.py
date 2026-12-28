"""Photographic glazing plates, viewed from inside the Milan choir.

The photographs have individual CC BY-SA 3.0/4.0 licences. See
web/europe/milan/CREDITS.txt for the terms of each derivative plate.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import cv2 as cv
import numpy as np

OUT = Path(__file__).resolve().parents[3]/'web/europe/milan'
SOURCES = json.loads(Path(__file__).with_suffix('.json').read_text())
W, H = 768, 1536
# Corpus Vitrearum gives 23.70 x 11.40 m, 10 rectangular lights 1.2 m
# high plus one 0.86 m trefoil in the central row. Align the springing
# of the upper tracery at the measured boundary between those registers.
BODY = round(H * (1. - (10 * 1.2 + .86) / 23.7))
# Four points on the vertical envelope of the twelve lancets, measured
# at the inspection resolutions below. The rows are in clockwise order.
CONTROL = {
    'choir61': ((376, 505), [(99,224), (256,157), (262,472), (67,495)], 114),
    'choir62': ((394, 302), [(111,73), (282,72), (355,294), (32,299)], 117),
    'choir64': ((368, 505), [(116,218), (245,150), (259,439), (89,464)], 108),
    'art19': ((500, 750), [(112,307), (365,195), (386,698), (65,739)], 45),
}
# Photographed cross-bars in the projected planes, from the top of the
# ten rectangular registers down to the sill. The two oblique views
# would otherwise be a few pixels out at the side mullions and up to
# half a pane out at the trefoil. Retain the actual painted panes.
BARS = {
    'choir62': (769,844,919,994,1069,1146,1227,1304,1382,1459,1528),
    'choir64': (807,881,954,1032,1101,1175,1249,1320,1392,1465,1535),
    'art19': (774,851,928,1005,1080,1160,1234,1309,1385,1461,1535),
}
EDGES = {'choir62':(-4,769), 'choir64':(-13,782), 'art19':(-13,781)}


def read(root, key, sources=SOURCES):
    meta = sources[key]
    file = root/meta['file']
    if not file.is_file():
        partial = file.with_suffix('.part')
        subprocess.run(['curl','-fsSL','--max-time','900','-C','-',meta['thumbnail'],'-o',str(partial)], check=True)
        partial.replace(file)
    if hashlib.sha256(file.read_bytes()).hexdigest() != meta['sha256']:
        raise ValueError('Source changed. Check landmarks before rebuilding ' + key)
    photo = cv.imread(str(file))
    assert list(photo.shape[:2][::-1]) == meta['size']
    return photo


def rectify(root, key):
    """Project the panes and rose through the same photographed plane."""
    size, points, top = CONTROL[key]
    photo = read(root,key)
    h, w = photo.shape[:2]
    points = np.float32(points)/np.float32(size)*np.float32([w,h])
    dst = np.float32([[0,BODY],[W,BODY],[W,H],[0,H]])
    transform = cv.getPerspectiveTransform(dst,points)
    y,x = np.indices((H,W),dtype=np.float32)
    y = np.where(y < BODY, top+y*((BODY-top)/BODY), y)
    if key in BARS:
        left,right = EDGES[key]
        x = x+(left+(right-W-left)*x/W)*np.clip(y/BODY,0,1)
        levels = H*(1.-np.arange(10,-1,-1)*1.2/23.7)
        y = np.interp(y,[0,*levels],[0,*BARS[key]]).astype(np.float32)
    uv = cv.perspectiveTransform(np.dstack((x,y)),transform)
    plate = cv.remap(photo,uv,None,cv.INTER_LANCZOS4)
    if key=='art19':
        # The unobstructed shot has a magenta cast and red veiling
        # glare from below. Reference the shaded stone at both heights.
        floor = np.linspace([35,27,42],[36,40,69],H,dtype=np.float32)
        glass = np.clip((plate-floor[:,None,:])/191.,0.,1.)
        plate = np.uint8(6+249*glass**.925)
    return plate


def write(key, glass):
    # Preserve the lead lines. Any stone outside the opening will be
    # clipped by the measured arch in the two window models.
    path = OUT/('apse-'+key+'.webp')
    assert cv.imwrite(str(path),glass,[cv.IMWRITE_WEBP_QUALITY,90])
    print(path.name,path.stat().st_size)


def main(root):
    root.mkdir(parents=True,exist_ok=True)
    # The current axial plate is made by ambulatory/viscontiBake.py.
    # Keep the corrected exposure and the eight inclining panels intact.
    write('old',rectify(root,'choir64'))
    write('new',rectify(root,'art19'))


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('path',type=Path)
    main(parser.parse_args().path)
