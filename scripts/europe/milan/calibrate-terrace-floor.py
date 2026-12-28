"""Register the 46 slabs visible through the two southern raking rails.

The input is Zairon's 3840 x 3007 Strebewek 10 photo. The coordinates use
the same crop and four-to-one comparison as attic.py and the rake fit.
Keep the camera, aisle slope, walkway and wall axes fixed. Fit the course
edges from points away from the vertical joints. For each stone use its
far joint only. Never use the near corners for the recovered widths.

The last line across the image is the foreground parapet blocking the
view. Continue the final row behind it at the preceding course interval.
Do not score its hidden lower edge as a measured floor seam.

Use --write to emit the layout, then run without options to verify it.
"""
import argparse
import importlib
import json
from pathlib import Path

import numpy as np

from attic import ROWS

HERE = Path(__file__).resolve().parent
MODEL = HERE.parents[2] / 'web/europe/milan/south-roof.json'
CAMERA = json.loads((HERE / 'terrace-fit.json').read_text())
EYE = np.array(CAMERA['eye'])
FORWARD = np.subtract(CAMERA['target'], EYE)
FORWARD /= np.linalg.norm(FORWARD)
RIGHT = np.cross(FORWARD, CAMERA['up'])
RIGHT /= np.linalg.norm(RIGHT)
ROT = np.stack([RIGHT, np.cross(FORWARD, RIGHT), FORWARD])
CENTRE = np.array([480., 376.*(1-CAMERA['shift'])])
FOCAL = 376./np.tan(np.deg2rad(CAMERA['fov']/2))
GRADE = 1.959/10.551
TREAD = 27.617

# Crop in attic.py. Stations are local image pixels. Each v is the peak
# of the vertical gradient in a 20-pixel strip parallel to the long edge.
STRIPS = [
    [[327,114],[512,116],[974,121]],
    [[129,220],[325,224],[519,227],[860,230],[958,229]],
    [[136,333],[343,336],[531,339],[856,342],[983,344]],
    [[202,450],[317,452],[518,455],[1008,460]]
]
# Near-end intersections on the first three rows, with y read at that
# corner on the enlarged source. Skip the ladder, equipment, and corners
# within 13 original pixels of a far-end or course mark on the next
# course, or of any earlier camera fit mark (including the old nominal
# centre at 478,603). The same photograph supplied slab colours,
# so this is not an independent second view.
HELD = [
    {2:222,3:224,4:225,5:226,7:228,8:229,10:231},
    {3:336,4:337,5:339,8:343,9:344},
    {1:450,2:452,3:453,4:454,5:455,6:457,7:458,8:460}
]
OLD = [28.902,27.928,26.868,25.808,24.748]


def frame(points):
    return (np.asarray(points)+[1260.,2190.])/4


def project(xyz):
    q=(xyz-EYE)@ROT.T
    return q[..., :2]/q[..., 2:]*FOCAL+CENTRE


def intercept(pixels,slope):
    q=np.column_stack([pixels-CENTRE,np.full(len(pixels),FOCAL)])@ROT
    h,g=(25.36+29.78*GRADE+.029,GRADE) if slope else (25.8405,0.)
    distance=(h-EYE[1]-g*EYE[2])/(q[:,1]+g*q[:,2])
    return EYE+distance[:,None]*q


def station(z):
    return 25.8405 if z>=TREAD else 25.36+(29.78-z)*GRADE+.029


def course(x,z):
    return np.stack(np.broadcast_arrays(x,station(z),z),-1)


def solve():
    z=[round(float(intercept(frame(q),i>=2)[:,2].mean()),4) for i,q in enumerate(STRIPS)]
    # Keep the 19 mm lip and 7 mm rebate on the flat tread.
    z[1]=max(z[1],TREAD+.0165)
    z.append(round(2*z[-1]-z[-2],4))
    joints=[]
    for i,(_,_,far,_) in enumerate(ROWS):
        # Solve the horizontal projection at the fitted course line.
        # The extreme intervals are clipped by the walls. Carry them
        # underneath the side stones up to the two actual pier axes.
        u=((1260.+np.array(far[1:-1]))/4-CENTRE[0])/FOCAL
        normal=RIGHT-u[:,None]*FORWARD
        delta=course(EYE[0],z[i])-EYE
        x=EYE[0]-(normal@delta)/normal[:,0]
        joints.append([40.,*x.round(4).tolist(),30.4])
    # Separate row between the first broad slabs and the outer sill.
    # Short joints seen only on a single edge are excluded.
    edge=intercept(frame([[198,90],[364,92],[558,94],[701,95],[936,97],[1066,99]]),False)
    return dict(courses=z,joints=joints,margin=[40.,*edge[:,0].round(4).tolist(),30.4])


def held_errors(data):
    out=[]
    for i,row in enumerate(HELD):
        end=ROWS[i][3]
        control=frame([[end[j],y] for j,y in row.items()])
        columns=[data['joints'][i][j] for j in row]
        out.append(project(course(columns,data['courses'][i+1]))-control)
    return np.concatenate(out)


def rms(delta):
    return np.sqrt(np.mean(np.sum(delta**2,axis=1)))


def report(data):
    # Compare actual shader layouts, not the .8 m nominal spacing used
    # as a soft constraint by the earlier photo registration.
    old=dict(courses=OLD,joints=[np.linspace(39.24,31.128,len(row[2])) for row in ROWS])
    camera_marks=importlib.import_module('calibrate-terrace-rake').MARKS[:,3:5]
    for i,row in enumerate(HELD):
        pts=frame([[ROWS[i][3][j],y] for j,y in row.items()])
        assert np.min(np.linalg.norm(pts[:,None,:]-camera_marks,axis=-1))*4>13
        used=np.r_[np.array(STRIPS[i+1])[:,0],ROWS[i+1][2]]
        assert all(np.min(abs(ROWS[i][3][j]-used))>13 for j in row)
    for key,d in [('Previous rendering',old),('Registered rendering',data)]:
        held=held_errors(d)
        print(f'{key}  {len(held)} held corners  RMS {rms(held):.3f} px  '
              f'peak {np.linalg.norm(held,axis=1).max():.3f} px')
        # Revisit the four genuine transverse marks in the original
        # camera report. The sighted x=478 is only a nominal centre.
        anchors=np.array([[478,576],[478,603],[478,631],[478,660]])
        middle=project(np.array([course(35.2,z) for z in d['courses'][:4]]))-anchors
        print(f'  Four original courses  RMS {rms(middle):.3f} px  '
              f'vertical RMS {np.sqrt(np.mean(middle[:,1]**2)):.3f} px')
        u=[365,386,409,433,455,478,500,522,544,567,589]
        outer=project(course(d['joints'][0][1:-1],d['courses'][0]))-np.c_[u,[576]*len(u)]
        print(f'  Eleven original first-row cuts  RMS {rms(outer):.3f} px')
    assert rms(held_errors(data))<1.5
    assert all(np.all(np.diff(q)<-.3) for q in data['joints'])
    assert [len(q)-1 for q in data['joints']]==[12,11,11,12]


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write',action='store_true')
    args=parser.parse_args()
    proposal=solve()
    report(proposal)
    if args.write:
        MODEL.write_text(json.dumps(proposal,separators=(',',':'))+'\n')
    assert proposal==json.loads(MODEL.read_text())
