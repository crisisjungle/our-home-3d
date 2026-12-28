"""Rasterise confidence in paving near the inserted Italian plan boundaries.

One field spans the Florence cathedral surroundings. A continuous second
field spans both Roman sections. Area polygons and way axes are from
piazzas.json, in their own church frames. The cross-fades outside measured
streets are a presentation convention for this composite city only.
"""
from argparse import ArgumentParser
from pathlib import Path
import gzip
import json
import cv2 as cv
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
WEB = ROOT/'web/europe'
WAYS = json.loads((WEB/'domes/piazzas.json').read_text())
IMPERIAL = json.loads((ROOT/'scripts/europe/imperiali.json').read_text())
DOORS = dict(fiore=(412,-500),agnese=(667,201),loreto=(847,195))
SITES = [(326,-587,651,-412),(715,140,969,318),(571,27,715,376)]
# Match the defaults and historical avenue recorded in italian.py.
DEFAULT = dict(tertiary=11.,residential=6.7,footway=2.1,steps=3.,pedestrian=5.1,service=4.8)
AVENUE = {203150441:21.,166261117:7.4,1544765581:8.3,1544765580:20.5,
          1119342183:2.5,1297716847:2.7,836548365:3.2,130193811:4.}
SCALE = 2
SHAPE = (1120,832)


def smooth(lo,hi,v):
    u = np.clip((v-lo)/(hi-lo),0.,1.)
    return u*u*(3-2*u)


def plan(xmin,zmin,w,h,sites):
    mask = np.zeros((h*SCALE,w*SCALE),np.uint8)
    for name in sites:
        def pixels(q):
            return np.int32(np.rint((np.asarray(q)+DOORS[name]-[xmin,zmin])*SCALE-.5))

        def line(q,width):
            if len(q)>1:
                cv.polylines(mask,[pixels(q)],False,255,max(1,round(width*SCALE)))

        for a in WAYS[name]['areas']:
            cv.fillPoly(mask,[pixels(q) for q in [a['outer'],*a['holes']]],255)
        for way in WAYS[name]['ways']:
            if name=='loreto' and way['id'].split('/')[-1] in IMPERIAL:
                continue
            line(way['line'],way.get('width',DEFAULT.get(way['kind'],4.9)))
        if name=='loreto':
            for number,width in AVENUE.items():
                line(IMPERIAL[str(number)]['line'],width)
    gap = cv.distanceTransform(255-mask,cv.DIST_L2,cv.DIST_MASK_PRECISE)/SCALE
    z,x = np.mgrid[:h*SCALE,:w*SCALE].astype(np.float32)
    x = xmin+(x+.5)/SCALE
    z = zmin+(z+.5)/SCALE
    if 'fiore' in sites:
        l,t,r,b = SITES[0]
        margin = np.minimum.reduce((x-l,r-x,z-t,b-z))
    else:
        left,top,right,bottom = SITES[1]
        l,t,r,b = SITES[2]
        neck = np.maximum(r-x,np.minimum(z-top,bottom-z))
        margin = np.minimum.reduce((x-l,right-x,z-t,b-z,neck))
    # Preserve square outlines and street widths, with room for kerbs.
    # The geometric join is at the marble/terrain height transition.
    sure = 1-smooth(1.5,7.8,gap)
    if 'fiore' in sites:
        # Piazza San Giovanni goes past the edge of the composite scene.
        # Ease the last courses towards the Vltava embankment.
        toe = 4.25+7*smooth(375,338,x)
    else:
        toe = np.full_like(x,4.5)
    width = toe*sure+(1-sure)*18.
    keep = smooth(.08,width,margin)*np.maximum(sure,smooth(11.2,34.,margin))
    return np.uint8(np.rint(255*keep))


def raster():
    result = np.zeros(SHAPE,np.uint8)
    result[:386,:696] = plan(315,-596,348,193,['fiore'])
    result[400:1118,:828] = plan(562,22,414,359,['agnese','loreto'])
    return result


if __name__=='__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--write',action='store_true')
    args = cli.parse_args()
    field = raster()
    out = WEB/'place/edge-field.gz'
    if args.write:
        out.write_bytes(gzip.compress(field.tobytes(),mtime=0))
    assert gzip.decompress(out.read_bytes())==field.tobytes()
    print('Edge mask, dimensions, number of samples, compressed bytes',
          field.shape,field.size,out.stat().st_size)
