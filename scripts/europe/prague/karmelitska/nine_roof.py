"""Malostranské náměstí 262/9 · offline reconstruction check.

Run python -B nine_roof.py WORK WORK/prague/nineRoof with the same
Prague cache as cupola/inn.py. Optional --frames compares the day
views guest111/112.jpg under OUT/{before,final}. The checks operate on
the actual rendered triangles and L16 overhead returns. Grid spacing is
not the survey accuracy. No public service or original photo is updated.
"""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(HERE.parent))
from photos import Bake

ROW = json.loads((ROOT/'web/europe/prague/karmelitska/arcades.json').read_text())[4]
assert ROW['id'] == '77211'
P = 64


def field(work):
    # Same tangent axes and L16 mesh as innRoof, but t is positive
    # behind the parapet. Use only the pre-existing SQLite rows.
    cache = work/'prague/cupola'
    nodes = json.loads((cache/'quad/side.json').read_text())['16']
    db = sqlite3.connect((cache/'cache.sqlite').as_uri()+'?mode=ro&immutable=1', uri=True)
    mesh = Bake()
    try:
        def read(key):
            row = db.execute('SELECT b FROM data WHERE id=?', (key,)).fetchone()
            if not row:
                raise FileNotFoundError(key)
            return row[0]
        mesh.add(read, nodes, 0.)
        origin = np.array(ROW['start'])
        axis = np.subtract(ROW['end'], origin)
        dx, dz = axis/np.linalg.norm(axis)
        d, u = np.mgrid[-16*P:2*P, -2*P:17*P].astype('f')/P
        x = origin[0] + dx*u - dz*d
        z = origin[1] + dz*u + dx*d
        left, top = float(x.min())-.25, float(z.min())-.25
        x = ((x-left)*P-.5).astype('f')
        z = ((z-top)*P-.5).astype('f')
        tile, heights, _ = mesh.overhead(left, top, 1/P, round(x.max())+4, round(z.max())+4)
        return tuple(cv2.remap(a, x, z, cv2.INTER_LINEAR) for a in (tile, heights))
    finally:
        mesh.close()
        db.close()


def courses(im):
    # Two separate main-roof patches and all four shed roofs. Only
    # the two narrow transposed strips on the gable are used there.
    patches = [(.84, 6.9, 6.36, 7.73), (8.98, 13.32, 5.85, 7.2),
               (1.97, 3.39, 2.38, 5.91), (4.49, 5.92, 2.45, 5.91),
               (9.97, 11.29, 2.19, 5.46), (12.88, 14.08, 2.28, 5.33),
               (7.23, 7.88, 1.65, 3.79), (8.35, 8.81, 1.68, 3.57)]
    def period(src):
        spec = np.abs(np.fft.rfft(src*np.hanning(src.shape[1]), n=P*P, axis=1)).mean(0)
        return float(P/(110+spec[110:625].argmax()))
    across, down = [], []
    for k, (x, X, t, T) in enumerate(patches):
        sub = im[round((16-T)*P):round((16-t)*P), round((2+x)*P):round((2+X)*P)].mean(2)
        sub -= cv2.GaussianBlur(sub, (31, 31), 7)
        across.append(period(sub if k < 6 else sub.T))
        if 2 <= k < 6:
            down.append(period(sub.T))
    assert min(across) > .2 and max(across) < .211
    return dict(seams_m=np.round(across, 4).tolist(), shed_plan_rows_m=np.round(down, 4).tolist())


def raster(polygons):
    # Barycentric upper envelope at the exact grid nodes sampled above.
    grid = np.zeros((9*P, 17*P))
    for a, z, c in np.asarray(polygons):
        b, d = z-a, c-a
        det = b[0]*d[2]-b[2]*d[0]
        if abs(det) < 1.e-6:
            continue
        x, _, t = np.stack([a, z, c]).T
        l, r = max(0, round((x.min()+1)*P)), min(grid.shape[1], round((x.max()+1)*P)+1)
        top, bot = max(0, round(t.min()*P)), min(grid.shape[0], round(t.max()*P)+1)
        if top >= bot or l >= r:
            continue
        j, i = np.mgrid[top:bot, l:r]
        u, v = i/P-1-a[0], j/P-a[2]
        A, B = (u*d[2]-v*d[0])/det, (v*b[0]-u*b[2])/det
        inside = (A >= -1.e-5) & (B >= -1.e-5) & (A+B <= 1.00001)
        view = grid[top:bot, l:r]
        view[:] = np.maximum(view, np.where(inside, a[1]+A*b[1]+B*d[1], 0))
    return grid


def elevations(h):
    run = subprocess.run(['node', str(HERE/'check.cjs'), '--roof9'], cwd=ROOT,
                         check=True, stdout=subprocess.PIPE, text=True)
    m = json.loads(next(line[6:] for line in run.stdout.splitlines() if line.startswith('roof9 ')))
    # Recreate the old dressSouth edge correction from the original
    # municipal triangles. Keep the sloping ridge and old details.
    old = np.array(m['roofs'])
    old[old[:, :, 2] < .1, 1:] = [ROW['height']+.021, .115-ROW['d']]
    prior = raster(old.tolist()+m['relief']+m['ridge'])
    current = raster(m['model']+m['ridge'])
    ref = h[16*P:7*P:-1, P:18*P]
    j, i = np.indices(ref.shape)
    u, t = i/P-1, j/P
    area = (u > .4) & (u < 14.32) & (t > 1.49) & (t < 7.86)
    assert min(ref[area].min(), prior[area].min(), current[area].min()) > 26

    def stats(z):
        residual = (z-ref)[area]
        return dict(rmse_m=round(float(np.mean(residual**2)**.5), 4),
                    mae_m=round(float(np.mean(abs(residual))), 4),
                    median_bias_m=round(float(np.median(residual)), 4))
    # Fit only the centres of the four shed roofs. The oblique mesh
    # interpolates the eave and the cheeks, so exclude the edges.
    pitches = []
    for x in (2.62, 5.2, 10.65, 13.46):
        ok = (abs(u-x) < .52) & (t > 2.34) & (t < 5.6)
        xyz = np.column_stack([u[ok], t[ok], np.ones(ok.sum())])
        fit = least_squares(lambda p: xyz@p-ref[ok], [0., .2, 28.], loss='soft_l1', f_scale=.033)
        pitches.append(round(float(fit.x[1]), 4))
    before, after = stats(prior), stats(current)
    assert after['rmse_m'] < before['rmse_m'] and after['mae_m'] < before['mae_m']
    return dict(plan_m2=round(float(area.sum()/P**2), 3), nodes=int(area.sum()),
                shed_rises=pitches, previous=before, model=after)


def photos(work, frames):
    sources = json.loads((HERE/'origins.json').read_text())
    sources.update({v['key']: v['photo'] for v in json.loads((HERE.parent/'cupola/inn.json').read_text())})
    report = {}
    for name in ('s9', 's9rear', 's117', 'guest111', 'guest112'):
        s = sources[name]
        p = work/s['file']
        assert sha256(p.read_bytes()).hexdigest() == s['sha256'], name
        if name == 's9':
            # Centres in the uncropped source at 1920 px. Reuse the
            # independent corner and floor registration in arcades.py.
            w = np.linalg.norm(np.subtract(ROW['end'], ROW['start']))
            z, lo, hi = ROW['datum']
            M = cv2.getPerspectiveTransform(np.float32(ROW['marks']), np.float32([[0,z],[w,z],[w,hi],[0,lo]]))
            points = np.float32([[130,365],[181,364],[230,363],[283,363],[335,364],
                                 [387,361],[440,359],[491,360],[545,360],[596,359]])
            uv = cv2.perspectiveTransform(points[None]*558/1920, M)[0]
            report['east_eye_u_m'] = np.round(uv.astype(float)[:, 0], 3).tolist()
        if not frames or not name.startswith('guest'):
            continue
        # Sky is overcast in the photos and blue in the westward
        # reconstruction. Fixed bands follow the coping in each plate.
        ref = cv2.imread(str(p))
        h, w = ref.shape[:2]
        i, j = np.ogrid[:h, :w]
        band = ((j<391)&(i>1038-.09*j)&(i<1099-.09*j) if name=='guest111'
                else (j<209)&(i>478+.56*j)&(i<568+.56*j))
        truth = ref[band].min(1)>212
        report[name] = {}
        for key in ('before', 'final'):
            im = cv2.resize(cv2.imread(str(Path(key)/(name+'.jpg'))), (w, h))[band].astype(float)
            sky = im[:, 0]>im[:, 2]+17 if name=='guest111' else im.min(1)>188
            report[name][key] = dict(sky_mismatch=round(float((sky^truth).mean()), 4),
                                     sky_iou=round(float((sky&truth).sum()/(sky|truth).sum()), 4))
    return report


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('work', type=Path)
    ap.add_argument('out', type=Path)
    ap.add_argument('--frames', action='store_true')
    args = ap.parse_args()
    work, out = args.work.resolve(), args.out.resolve()
    if out == ROOT or ROOT in out.parents:
        ap.error('Use the external working directory for survey images')
    out.mkdir(exist_ok=True, parents=True)
    os.chdir(out)
    im, h = field(work)
    assert cv2.imwrite('roof.png', im)
    print(json.dumps(dict(photos=photos(work, args.frames), tiles=courses(im),
                          height=elevations(h)), indent=2))
