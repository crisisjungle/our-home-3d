"""Independent west-side camera and tower diagnostics.

No main camera is changed. The supplementary full frames are constrained by
the low openings, high windows, stone corbels and westernmost pinnacles.
G59/G86 and the intermediate courses on G12/G17 never enter the camera fit.
Only the Skarkkai and Pe5 tower sections enter the joint height estimates.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

ROOT = Path(__file__).parent
f = runpy.run_path(str(ROOT/'west-needles-fit.py'))
g = f['GABLES']
old = {'Sk19': ['Sk19', *g['WEST'][1:]],
       'Pe5': g['fit']('Pe5')[0], 'Pa8': g['fit']('Pa8')[0]}
# Coordinates in the full 1920-wide views. G12 through G17 are the outer
# pair and four central spires. Pe5 cuts off G12 but includes G18.


POSTS = {
    'Pe5': [(13,304.5,120),(14,421,122),(15,890,106),(16,1011,99),(17,1400,335),(18,1857,607)],
    'Pa8': [(12,332,295),(13,676.5,27),(14,785,32),(15,1213,36),(16,1321,36),(17,1666.5,304)],
    'Sk19': [(12,573,180),(13,745,33),(14,801.5,35),(15,1020.5,36),(16,1076,36),(17,1247,182)]}
PINS = {12:(53.17,-18.66), 13:(62.77,-9.18), 14:(62.77,-6.13), 15:(62.77,6.13),
        16:(62.77,9.18), 17:(53.17,18.66), 18:(44.08,28.52)}
FRONT = runpy.run_path(str(ROOT/'calibrate.py'))['PHOTO']


def high(k):
    return [(-1.87, *PINS[n], a, b) for n, a, b in POSTS[k]]


def mid(k):
    if k == 'Sk19':
        return [(*xyz,u*2,v*2) for *xyz,u,v in FRONT[15:19]]
    _, xyz, uv, _ = g['SITES'][k]
    return [(*p,u*2,v*2) for p,(u,v) in zip(xyz,uv)]


def low(k):
    if k == 'Sk19':
        return [(*xyz,u*2,v*2) for *xyz,u,v in FRONT[:15]]
    # Positions picked on 71% and 69% crops, in native full-image coordinates
    # after adding back the offset of the corresponding crop.
    if k == 'Pa8':
        marks = [
            (-.16,6.9,-13.819,193,668), (-.16,10.30,0,620,562), (-.16,6.9,13.659,1055,652),
            (-.464,12.964,-13.819,201,493), (-.464,20.094,0,612,287), (-.464,12.964,13.659,1024,478),
            (-.22,18.137,-13.819,200,349), (-.22,26.64,0,608,121), (-.22,18.137,13.659,1018,338),
            (-.426,31.318,0,606,0)]
        return [(*xyz,180+u/.71,1030+v/.71) for *xyz,u,v in marks]
    return [(-.426,31.318,0,32+357/.69,350+546/.69), (-.22,26.64,0,32+347/.69,350+700/.69)]


def pair(k):
    return [(11.2,51.067,s*19.25,u,v) for t,s,u,v in f['TRAIN']+f['TEST'] if t == k]


def peaks(k):
    out, raw = [], {}
    if k == 'Sk19':
        for zone,(x,y,pts) in g['FRONT'].items():
            raw[zone[2]] = [(x+u/3,y+v/3) for u,v in pts]
    else:
        for zone,pts in g['PEAKS'].items():
            key,x,y = g['ZOOM'][zone]
            if key == k:
                raw[zone[2]] = [(x+u/2,y+v/2) for u,v in pts]
    for side,pts in raw.items():
        if k == 'Sk19' and side == 'S':
            pts = pts[::-1]
        for i,(u,v) in enumerate(pts):
            # Same slots as upper() in west-arcade.js. Measure stone
            # crowns, excluding the narrow iron pin at the middle apex.
            if side == 'C':
                j = abs(i-3)
                axis = -.044+(i-3)*1.226
                y = 49.036+1.158*(2-j)+4.516+.099*(12/7-j)
            else:
                j = i+1 if side == 'N' else 4-i
                axis = (1 if side == 'S' else -1)*(13.816+1.3564*(2.5-j))
                y = 34.42+1.264*j+4.798+.077*(j-2.5)
            out.append((.059,y-.064+3.239*.331,axis,u,v))
    return out

def solve(k):
    # Keep the original eye heights. A robust pinhole fit avoids adding
    # a distortion polynomial to absorb the scale errors of the building.
    eye = old[k][1][1] if k != 'Sk19' else .30
    groups = (low(k), mid(k), high(k))
    anchors = np.array(sum(groups, []))
    guess = {'Sk19': [84.59, 0, 26, 2.45, 839, .007],
             'Pe5': [41.84, 5.576, 43.5, 8.25, 1290, -.04],
             'Pa8': [58.3, -3.527, 24.88, -1.9, 1278, .02]}[k]
    h = f['PHOTOS'][k][1]

    def camera(t):
        d, z, y, q, focal, roll = t
        pos = np.array([-d, eye, z])
        a = np.array([d, y-eye, q-z])
        a /= np.linalg.norm(a)
        xr = np.cross(a, [0., 1., 0.])
        xr /= np.linalg.norm(xr)
        yu = np.cross(xr, a)
        right = xr*np.cos(roll)+yu*np.sin(roll)
        up = yu*np.cos(roll)-xr*np.sin(roll)
        v = [k, pos.tolist(), (pos+a*72.).tolist(),
             np.rad2deg(2*np.arctan(h/(4*focal))), 0, up.tolist()]
        r = anchors[:, :3]-pos
        points = np.column_stack([960+focal*2*(r@right)/(r@a), h/2-focal*2*(r@up)/(r@a)])
        return v, points-anchors[:, 3:]

    res = least_squares(lambda t: camera(t)[1].ravel(), guess, loss='soft_l1', f_scale=6)
    view, _ = camera(res.x)
    print(k, 'low, window, spire, all anchors, held gables, held first bay (RMS px)')
    for label, v in [('prior', old[k]), ('full', view)]:
        project, _ = f['lens'](v)
        delta = lambda pts: np.array([project(*p)-[u,w] for *p,u,w in pts])
        errors = [delta(a) for a in [*groups, anchors, peaks(k), pair(k)]]
        print(' ', label, ' '.join('%.2f' % f['rms'](e) for e in errors),
              'first bay signed xy', errors[-1].round(2).tolist())
    return view


def disagreement(views):
    cameras = {k:f['lens'](v)[0] for k,v in views.items()}
    source = [q for q in f['TRAIN'] if q[0] in cameras]

    def error(xyz, marks):
        x, y, z = xyz
        return np.array([cameras[k](x, y, s*z)-[u,v] for k,s,u,v in marks])

    grid = [11.2,51.067,19.25]
    free = least_squares(lambda p:error(p,source).ravel(), grid).x
    y = least_squares(lambda p:error([11.2,p[0],19.25],source).ravel(), [grid[1]]).x[0]
    for tag, xyz in [('existing',grid), ('height only',[11.2,y,19.25]), ('unconstrained',free)]:
        print(' ', tag, np.round(xyz,3), 'fit and Pa8 %.2f %.2f px' %
              (f['rms'](error(xyz,source)),f['rms'](error(xyz,f['TEST']))))


DRUM = [
 ('Sk19',17,[182,1273,527,503,497,463,449,439,391,386,377,362,353,349,332,307,282,263,246,223,215]),
 ('Sk19',12,[180,550,522,500,494,461,448,436,388,383,377,361,353,347,328,305,278,261,244,219,212]),
 ('Pe5',17,[335,1515,1024,969,956,884,850,820,733,716,699,657,648,638,601,544,521,474,457,405,387]),
 ('Pa8',12,[295,281,958,905,895,834,806,777,703,681,664,637,622,607,573,516,490,444,423,373,361]),
 ('Pa8',17,[304,1770,952,902,891,830,805,777,699,682,668,640,625,611,576,521,495,448,423,382,366])]
# Depth from the west plane. Tier faces step inward successively.
DEPTH = [2.978,2.60,2.60,2.9,2.978,2.978,2.813,2.68,2.68,2.813,2.813,2.79,2.78,2.72,2.459,2.39,2.183,2.058]
def tier(v, site, marks):
    project, inverse = f['lens'](v)
    head, _, bottom, *rows = marks
    z = PINS[site][1]
    t = project(-1.87,53.17,z)[1]
    u = project(-2.974,32.415,z)[1]
    out = []
    for row,d in zip(rows,DEPTH):
        height = t+(u-t)*(row-head)/(bottom-head)
        u0 = project(-d,41,z)[0]
        for _ in range(3):
            level = inverse(u0,height,-d)[1]
            u0 = project(-d,level,z)[0]
        out.append(level)
    return np.array(out)


names = 'sill feet top arch pitch peak 2base 2foot 2head 2arch 2plate 3base 3arch cap 4plinth 4arch peg end'.split()

def compare(photos,target):
    # Same rectangular crop for the old and new renders. Do not optimise
    # the crop on model pixels, registered or otherwise. Lower trefoil and
    # sculpture, then the two small upper openings in one separate patch.
    print('fixed-pixel grayscale correlation',target.name)
    for k,site,marks in DRUM:
        source = cv.imread(str(photos/f['PHOTOS'][k][0]),cv.IMREAD_GRAYSCALE)
        model = cv.imread(str(target/('full'+k+'.jpg')),cv.IMREAD_GRAYSCALE)
        assert model.shape == source.shape
        top,x,bottom,*rows = marks
        axis = next(u for n,u,v in POSTS[k] if n==site)

        def measure(y0,y1,ratio):
            mid = (y0+y1)*.5
            u = round(np.interp(mid,[top,bottom],[axis,x]))
            r = round((bottom-top)*ratio)
            box = np.s_[y0:y1,u-r:u+r+1]
            a,b = source[box],model[box]
            return np.corrcoef(a.ravel(),b.ravel())[0,1]
        first = measure(rows[4],rows[0],.05)
        second = measure(rows[12],rows[6],.051)
        whole = measure(rows[13],rows[0],.083)
        print(k,site,'lower %.3f upper %.3f whole %.3f' % (first,second,whole))

def sections(views):
    # For each photograph and tier use the front face of that tier.
    # Interpolate the image residual between the tip and base of the same
    # pier. The section heights therefore check relative proportions only.
    train, held = [], []
    for k,site,marks in DRUM:
        heights = tier(views[k],site,marks)
        print(k,site,'section y (m)', heights.round(3))
        (held if k=='Pa8' else train).append(heights)
    print('sections',names)
    mean = np.mean(train, axis=0)
    print('fit mean', mean.round(3))
    print('Pa8 RMS by row (m)', np.sqrt(((np.array(held)-mean)**2).mean(0)).round(3))
    return mean


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--views',type=Path,help='supplementary calibration only')
    parser.add_argument('--plates',type=Path)
    parser.add_argument('--render',type=Path,action='append',default=[])
    args = parser.parse_args()
    if args.plates:
        for k in old:
            file,_,digest=f['PHOTOS'][k]
            assert sha256((args.plates/file).read_bytes()).hexdigest()==digest,file
    views = {k:solve(k) for k in old}
    print('G59/G86 using original views')
    disagreement(old)
    print('G59/G86 using full views')
    disagreement(views)
    mean = sections(views)
    if args.views:
        args.views.write_text(json.dumps([['full'+k,*v[1:]] for k,v in views.items()],indent=2)+'\n')
    for target in args.render:
        if not args.plates:
            parser.error('--render requires --plates')
        compare(args.plates,target)
