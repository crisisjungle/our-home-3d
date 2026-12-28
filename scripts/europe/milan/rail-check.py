"""Measure the tracery and the three figures from the locked gallery cameras.

The lower screen used to share its section with the upper one. The unscaled
upper section still gives that baseline in the image regions below, before
the palm or cross begins. Rasterise each object alone. No colour, background
or indirect occlusion participates in the silhouette comparison.

Optional --plates DIR verifies the original photographs listed in
screen_assets.py and reproduces the stone samples in material.js.
"""
import argparse
import hashlib
import json
import subprocess
from functools import lru_cache
from pathlib import Path

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SOURCES = {'FZ2': (0, 4537, 3211, 44.8), 'FMc': (5, 4128, 3096, 64.)}
CAMERAS = {k: rest for k, *rest in json.loads((HERE/'lowerGallery.json').read_text())}
SCALE = 3

# The unscaled local geometry, looking out from the north walk. Verify
# the six axes and use the actual instance matrices for the three statues.
NODE = """
import {elements} from './web/europe/milan/church.js'
import {fromBay,scale,z as northZ,sill} from './web/europe/milan/north-frame.js'
import {strict as assert} from 'node:assert'
import {Vector3} from 'three'
const {templates}=elements(2)
function send(g,at,centre){
  const p=g.attributes.position,out=new Float32Array(g.index.count*3),q=new Vector3()
  for(const [j,i] of g.index.array.entries()){
    q.fromBufferAttribute(p,i)
    if(at){
      q.applyMatrix4(at)
      q.set(centre+(q.x-centre)/scale,25.835+(q.y-sill)/scale,-29.791+(q.z-northZ)/scale)
    }
    else q.set(-q.x,q.y,-q.z)
    q.toArray(out,3*j)
  }
  process.stdout.write(Buffer.from(new Uint32Array([out.length]).buffer))
  process.stdout.write(Buffer.from(out.buffer))
}
for(const [name,x] of [['上层山花石栏',null],['下层山花石栏',44.8],['下层山花石栏 北七',64.]]){
  const {geometry:g,matrices:m}=templates.get(name)
  if(x!==null){
    const row=m.filter(t=>t.elements[14]<0&&Math.abs(t.elements[12]-x)<4.)
    assert.equal(row.length,6)
    for(const [j,t] of row.entries()){
      const [u,y,z]=t.elements.slice(12)
      const p=fromBay([x+(2.5-j)*1.274,25.835,-29.791],x)
      assert(Math.hypot(u-p[0],y-p[1],z-p[2])<1e-5)
    }
  }
  send(g)
}
for(const [pose,x] of [['robe lowRobe',40.585],['soldier lowCloak',49.015],['robe lowShawl',68.306]]){
  const {geometry:g,matrices}=templates.get('雕像 '+pose)
  const centre=x>60?64:44.8,X=fromBay([x,0,0],centre)[0]
  const m=matrices.filter(t=>t.elements[14]<0&&Math.abs(t.elements[12]-X)<1e-5)
  assert.equal(m.length,1)
  send(g,m[0],centre)
}
"""

# Each triple is the left edge, y and right edge of a through opening.
# Signed half-bay indices. ±1 were used while refining the section.
# ±3 were marked after freezing the profile, independently of ±1.
MARKS={
    ('FZ2',-1): ((1726,1835,522,784), [
        [262,234,265],[248,288,277],[235,326,291],[248,371,280],[212,420,316],
        [201,452,334],[210,481,323],[232,520,303],[229,554,308],[165,577,370],[125,607,405]]),
    ('FZ2',1): ((2246,1836,522,784), [
        [266,248,270],[244,301,284],[233,338,295],[241,374,282],[210,422,320],
        [191,454,334],[201,486,317],[221,529,302],[214,556,307],[151,580,374],[116,612,402]]),
    ('FMc',-1): ((1588,1801,312,470), [
        [144,165,146],[136,192,154],[130,221,165],[137,244,162],[114,278,182],
        [108,295,191],[119,318,181],[127,337,175],[123,351,177],[87,362,217],[62,385,239]]),
    ('FMc',1): ((1882,1810,316,474), [
        [148,163,151],[137,199,161],[130,225,168],[134,247,161],[110,279,185],
        [106,299,188],[114,321,180],[126,339,170],[123,355,173],[82,364,205],[61,389,229]]),
    ('FZ2',-3): ((1206,1834,522,784), [
        [260,244,267],[251,291,280],[240,332,300],[250,382,294],[234,417,323],
        [211,454,346],[214,481,345],[246,512,319],[244,553,321],[190,578,388],[157,608,421]]),
    ('FZ2',3): ((2767,1836,524,786), [
        [257,274,260],[246,306,269],[239,331,274],[244,375,262],[217,411,287],
        [188,450,310],[195,481,300],[222,514,274],[224,551,274],[149,578,338],[112,608,369]]),
    ('FMc',-3): ((1301,1793,308,464), [
        [127,174,130],[121,199,148],[116,220,155],[123,244,148],[107,264,162],
        [91,291,180],[97,310,174],[139,325,159],[139,350,160],[101,359,193],[71,380,235]]),
    ('FMc',3): ((2183,1818,320,480), [
        [139,176,142],[128,201,151],[121,229,160],[127,248,151],[116,274,157],
        [96,296,181],[98,317,176],[116,334,160],[114,360,160],[79,373,185],[48,393,216]])
}


# FZ2 and FMc. Raw left and right silhouette boundaries of the lower
# figures. Work in the original plates, at the same fixed camera.
FIGURES = {
    'lowRobe': ('FZ2', (0,1350,544,730), [
        (141,160,215),(133,190,218),(124,219,207),(120,240,202),
        (119,280,235),(128,320,255),(136,347,268),(143,361,306),
        (163,382,283),(175,401,279),(182,440,286),(192,479,293),
        (196,522,317),(203,560,310),(211,600,298),(214,642,285)]),
    'lowCloak': ('FZ2', (3993,1350,544,730), [
        (301,94,384),(285,109,383),(297,121,381),(288,143,375),
        (299,163,372),(282,193,383),(262,230,391),(258,266,388),
        (250,302,385),(255,331,379),(247,365,371),(236,406,362),
        (219,471,354),(253,497,348),(266,558,346),(270,584,343)]),
    'lowShawl': ('FMc', (2760,1650,544,370), [
        (286,28,344),(283,46,348),(290,57,348),(285,77,342),
        (278,94,346),(276,111,348),(270,139,344),(267,156,341),
        (268,179,339),(247,188,339),(256,201,336),(256,216,335),
        (255,240,334),(262,263,331),(267,284,327),(270,305,326)])
}

def profiles(level=2):
    assert level in (1, 2)
    js = NODE.replace('elements(2)', f'elements({level})')
    buf = subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT)
    start = 0
    for _ in range(3+len(FIGURES)):
        length = int(np.frombuffer(buf, dtype=np.uint32, count=1, offset=start)[0])
        start += 4
        a = np.frombuffer(buf, dtype=np.float32, count=length, offset=start)
        yield a.reshape(-1, 3)
        start += 4*length
    assert start == len(buf)


@lru_cache
def camera(k):
    eye, target, fov, _, up, crop = CAMERAS[k]
    _, width, height, origin = SOURCES[k]
    eye = np.array(eye)
    view = np.array(target)-eye
    view /= np.linalg.norm(view)
    right = np.cross(view, up)
    right /= np.linalg.norm(right)
    matrix = np.stack([right, np.cross(view, right), view])
    focal = height/(2*np.tan(np.deg2rad(fov)/2))
    centre = np.array([width, height])*(.5-np.array(crop))
    return eye-[origin, 25.835, -29.791], matrix, focal, centre


def project(k, xyz):
    eye, matrix, focal, centre = camera(k)
    q = (xyz-eye) @ matrix.T
    return centre+focal*q[..., :2]/q[..., 2:3]


def raster(k, mesh, crop):
    x, y, w, h = crop
    q = project(k, mesh)-[x, y]
    mask = np.zeros((h*SCALE, w*SCALE), np.uint8)
    for tri in np.int32(np.rint(q*SCALE)).reshape(-1, 3, 2):
        cv.fillConvexPoly(mask, tri, 1)
    return mask


def statue(name, mesh, level):
    k, crop, marks = FIGURES[name]
    origin = [SOURCES[k][3], 25.835, -29.791]
    mask = raster(k, mesh-origin, crop)
    left, y, right = np.array(marks).T
    lines = mask[y*SCALE]
    assert np.all(np.any(lines, axis=1)), name
    lo = np.argmax(lines, axis=1)
    hi = lines.shape[1]-1-np.argmax(lines[:, ::-1], axis=1)
    delta = np.stack([lo, hi])/SCALE-[left, right]
    rms = np.sqrt(np.mean(delta**2))
    # Mean displacement is a diagnostic, never applied to the camera
    # or used to move a figure off its support.
    bias = delta.mean()
    shape = delta.std()
    print(f'{k} {name} level {level}, 32 x edges, RMS {rms:.2f} px, mean {bias:+.2f}, centred RMS {shape:.2f}')
    assert rms < (6 if name == 'lowShawl' else 9), (name, level, rms)
    return delta


def errors(mesh, key):
    k, j = key
    crop, points = MARKS[key]
    rock = mesh.copy()
    rock[:, 0] += j*.637
    mask = raster(k, rock, crop)
    h, w = mask.shape
    # The stone stops at the spring line over the metal tie. Clip below
    # the last landmark so the side openings stay out of the central one.
    stop = (points[-1][1]+15)*SCALE
    mask[stop:] = 1
    _, labels = cv.connectedComponents(1-mask)
    middle = labels[int(.64*h), w//2]
    assert middle, f'No clear aperture in {key}'
    region = np.uint8(labels == middle)
    edge = cv.morphologyEx(region, cv.MORPH_GRADIENT, np.ones((2, 2), np.uint8))
    edge[stop-1:] = 0  # The temporary crop boundary is not stone.
    dist = cv.distanceTransform(1-edge, cv.DIST_L2, cv.DIST_MASK_PRECISE)/SCALE
    return np.array([dist[row*SCALE, u*SCALE] for left, row, right in points for u in (left, right)])


def samples(k, plates):
    from screen_assets import SOURCES as images
    i, width, height, _ = SOURCES[k]
    name, _, digest = images[i]
    path = plates/name
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, path
    gray = cv.cvtColor(cv.imread(str(path)), cv.COLOR_BGR2GRAY)
    assert gray.shape == (height, width)
    radius = 16 if k == 'FZ2' else 8

    def stone(x, h, z=.166):
        u, v = np.rint(project(k, np.array([x, h, z]))).astype(int)
        return np.median(gray[v-radius:v+radius, u-radius:u+radius])

    bands = ((.228, 2.78), (.152, 3.15), (.092, 3.49))
    sides = [[int(np.median([stone(x+s*r, h) for r, h in bands]))
              for s in (-1, 1)] for x in np.arange(-2.5, 3)*1.274]
    print(k, 'six pairs', sides)
    if k == 'FZ2':
        print(k, 'seven posts', [int(stone(x, 1.482, .226)) for x in np.arange(-3, 4)*1.274])


def report(plates):
    shared, lower, seventh, *figures = profiles()

    def rms(a):
        return np.sqrt(np.mean(a*a, axis=-1))

    for group, name in ((1, 'fit'), (3, 'neighbours')):
        summary = []
        for key in MARKS:
            if abs(key[1]) != group:
                continue
            a = np.array([errors(g, key) for g in (shared, seventh if key[0] == 'FMc' else lower)])
            summary.append(a)
            before, after = rms(a)
            worst, peak = a.max(axis=1)
            print(f'{name} {key} RMS {before:.2f} -> {after:.2f} px, max {worst:.2f} -> {peak:.2f}')
            # One neighbour still has slightly higher RMS. Do not pool
            # it with the improvements in the other three openings.
            assert after <= before+(0 if group == 1 else 1.), key
            assert peak < worst, key
        result = np.hstack(summary)
        before, after = rms(result)
        print(f'{name} {result.shape[1]} points, RMS {before:.2f} -> {after:.2f} px')
    # Report the two projections independently of the current
    # distance switch. The nearest 32 edges also constrain the
    # medium geometry, so these are fitting errors, not a holdout.
    _, _, _, *medium = profiles(1)
    for name, near, mid in zip(FIGURES, figures, medium, strict=True):
        a = statue(name, near, 2)
        b = statue(name, mid, 1)
        jump = np.sqrt(np.mean((a-b)**2))
        print(f'{name} level change RMS {jump:.2f} px')
        assert jump < 7, name
        assert len(mid)//3 <= (427 if name == 'lowCloak' else 330), name
    if plates:
        for k in SOURCES:
            samples(k, plates)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plates', type=Path)
    report(parser.parse_args().plates)
