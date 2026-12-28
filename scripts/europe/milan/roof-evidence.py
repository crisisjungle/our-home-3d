"""Revisit archived pixel annotations. This never reads or recreates video.

Use calibrate-guard.py for tracking when the exact original preview is
available. Here the 352690805 test uses only the angles between marked
points within one frame. Pan and roll cancel for a fixed optical centre.
Other clips have only a single annotated pose each. Node checks geometry.
"""
import argparse
import contextlib
from hashlib import sha256
import io
from itertools import combinations
import json
from pathlib import Path
import runpy
import subprocess

import numpy as np
from scipy.optimize import minimize_scalar

ROOT = Path(__file__).resolve().parent
guard = runpy.run_path(str(ROOT/'calibrate-guard.py'))
scene = runpy.run_path(str(ROOT/'calibrate.py'))
photo = runpy.run_path(str(ROOT/'west-aisle-profile.py'))
eye = next(row[1] for row in json.loads((ROOT/'close.json').read_text()) if row[0]=='Dfilm')
marks = guard['MARKS']
xyz = np.array([guard['BASE']+guard['HEIGHT']*np.array([-z,y,x]) for _,_,x,y,z,*_ in marks])
uv = np.array([p[-2:] for p in marks])-[320,180]


def distances():
    # Keep frame groups intact. Hundreds of tracked features and the
    # inter-frame rotations from the preview are unavailable here.
    pairs = np.array([(a,b) for a,b in combinations(range(len(marks)),2)
                      if marks[a][0]==marks[b][0]])
    frames = np.array([marks[a][0] for a,b in pairs])

    def angles(v):
        a,b = v[pairs].transpose((1,0,2))
        return np.arctan2(np.linalg.norm(np.cross(a,b),axis=1),np.sum(a*b,axis=1))

    target = angles(xyz-eye)
    def residual(f):
        return f*(angles(np.column_stack((uv,np.full(len(marks),f))))-target)

    print('352690805 archived marks, fixed Dfilm eye only, yaw/pitch/roll invariant')
    print('omit frame, pairs, focal from other frames, pair-separation RMS (px-equivalent)')
    for k in sorted(set(frames)):
        loss = lambda f: np.mean(residual(f)[frames!=k]**2)
        fit = minimize_scalar(loss,bounds=(500,3500),method='bounded')
        assert fit.success
        print('%3d %2d %8.2f %6.2f' % (k,sum(frames==k),fit.x,
                                        np.sqrt(np.mean(residual(fit.x)[frames==k]**2))))
    print('456 and 600 have one mark each. 696 has none. 352698113 has no pixel marks.')


def stations(plates):
    views = []
    with contextlib.redirect_stdout(io.StringIO()):
        for key,group,w,h,a,b in [
            ('west1270','WEST',640,360,20,28), ('south016','SOUTH',942,530,1,11),
            ('skarkkai','PHOTO',960,640,.25,2.15)
        ]:
            tips = scene[group+'_CHECK']
            lens = scene['fit'](key,scene[group],tips,w,h,a,b)
            views.append(dict(view=lens,w=w,h=h,tips=tips,windows=[12,17] if group=='WEST' else []))
        calibrated = json.loads((ROOT/'flank/wide.json').read_text())
        for key in ['Sk19','Pa8','Pe5']:
            filename,h,digest = photo['F']['PHOTOS'][key]
            if plates and sha256((plates/filename).read_bytes()).hexdigest()!=digest:
                raise ValueError('Unexpected photograph '+filename)
            slots = [s for s in photo['UPPER']+photo['HOOD_TEST'] if s[0]==key]
            q = next(row for row in calibrated if row['key'] == key)
            lens = [key+'-registered', q['eye'], q['target'], q['fov'], 0,
                    q['up'], q['hShift'], q['shift']]
            for shot in (photo['M']['solve'](key), lens):
                views.append(dict(view=shot,w=1920,h=h,tips=[],
                    windows=[s[1] for s in slots],heads=[p for s in slots for p in s[3:5]]))
    return views


def check(options):
    views = stations(options.plates)
    # The step and the canopy are separate instances from the sculpture.
    records = [[name,k<=166 and name!='front step',p.tolist()] for (k,name,*_),p in zip(marks,xyz)]
    args = json.dumps(dict(eye=eye,marks=records,views=views))
    tiers = json.loads(subprocess.check_output(['node',ROOT/'roof-evidence.mjs'],text=True,input=args))
    if options.report:
        options.report.write_text(json.dumps(dict(references=views,measurements=tiers),
                                               ensure_ascii=False,indent=2)+'\n')
    print('352690805 geometric support at LOD2, mm to designated mesh / first-hit range minus mark')
    for row,(name,mm,hit,object_name,delta) in zip(marks,tiers[2]['guard']):
        print('%3d %-15s %5.1f' % (row[0],name,1000*mm),
              ('%+7.1f' % (1000*delta)) if delta is not None else 'miss',
              'same' if hit else object_name)
    print('Native px. Static annotated tip errors, or full-frame hood apex errors.')
    print('Each slit pair is left/right, front span / clear span, followed by')
    print('rays out of 41 blocked by other parts of the cathedral at mid-height.')
    for j,ref in enumerate(views):
        print(ref['view'][0],ref['windows'])
        for level,tier in enumerate(tiers):
            data = tier['views'][j]
            assert ref['view'][0]==data['key']
            if ref['tips']:
                delta = np.array([p for p,_ in data['crowns']])-np.array(ref['tips'])[:,3:]
                for i,(_,blocker) in enumerate(data['crowns']):
                    if blocker:
                        print('  other stone in front of tip',i,blocker)
            else:
                delta = np.array([p for p,*_ in data['slits']])-ref['heads']
            err = np.linalg.norm(delta,axis=1)
            spans = ' '.join('%.2f/%.2f' % (width,clear)+(str(other) if other else '')
                             for _,width,clear,other in data['slits'])
            print(' LOD%d RMS %.2f' % (level,np.sqrt(np.mean(err**2))),err.round(2),spans)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plates',type=Path,help='verify original still image hashes, if available')
    parser.add_argument('--report',type=Path,help='optional JSON of projected geometry, with no images')
    options = parser.parse_args()
    distances()
    check(options)
