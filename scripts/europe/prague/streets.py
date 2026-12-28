"""Oblique street frontages registered against the original IPR walls.

The façade bake selects material within 1.88 to 2.35 m of each wall.
Projecting arcades, café tents and church porches are deeper and need
their actual vertices. Keep their own IPR UVs in a separate atlas.
"""
import argparse
import json
from pathlib import Path
import cv2
import numpy as np
from build import Package
from sources import MeshData, parallel, refine_window, visible
from photos import decompress
from landmarks import charts, write_pages

AREAS=[[692,-88,777,-39],[136,0,239,65],[-355,-98,-304,-56]]
FRONT=[[781.61,-83.41],[759.46,-80.64],[749.80,-78.22],[735.82,-74.55],
       [724.46,-69.45],[715.86,-63.06],[705.52,-56.11]]
WEB=Path(__file__).resolve().parents[3]/'web/europe/prague'


def tiles(db):
    nodes=json.loads(Path('nodes.json').read_text())
    first=len(nodes['closeup'])
    for area in AREAS:
        refine_window(db,nodes,area)

    def fetch(n):
        mesh=n['mesh']['geometry']['resource']
        for part in ['geometries/1','textures/0']:
            db.download(f'nodes/{mesh}/{part}')
    print('Extra IPR nodes',len(nodes['closeup'])-first,flush=True)
    parallel(fetch,nodes['closeup'][first:],3)
    return [n for n in nodes['detail']+nodes['closeup']
            if any(visible(n,area) for area in AREAS)]


def frontage(faces):
    x,y,z=faces.mean(axis=1).T
    chosen=np.zeros(len(x),bool)
    for (a,b),(c,d) in zip(FRONT,FRONT[1:]):
        w=np.hypot(c-a,d-b)
        u=((x-a)*(c-a)+(z-b)*(d-b))/w
        v=((z-b)*(c-a)-(x-a)*(d-b))/w
        chosen|=(u>-.44)&(u<w+.44)&(v>-.06)&(v<10.4)&(y<13.4)&(y>7.68+(x-709)*.011)
    # The loggia of the Church of the Holy Saviour stands forward of
    # the 2009 frontage. The figure group belongs to this same survey.
    chosen|=(x>202.)&(x<220.98)&(z>27.)&(z<50.78)&(y>6.19)
    return chosen


def awnings(faces):
    # Two distinct peaks are resolved beneath the tall Lesser Town
    # tower. The 2009 envelope is one solid box aligned to this pair.
    x,y,z=faces.mean(axis=1).T
    inside=(x>-326.44)&(x<-321.02)&(z>-93.54)&(z<-84.29)
    return inside&(y>9.63)&(y<11.49)&(faces[:,:,1].min(1)>9.17)


def build(db,output):
    result=[]
    canvas=[]
    selected=tiles(db)
    for n,points,uv,index,image in decompress(db.read,selected):
        faces=points[index]
        keep=frontage(faces)
        shelter=awnings(faces)
        if not keep.any() and not shelter.any():continue
        a=cv2.imdecode(np.frombuffer(image,'u1'),cv2.IMREAD_COLOR)
        if keep.any():
            result.extend(charts(a,faces[keep],uv[index[keep]],np.zeros(int(keep.sum()),'i4'),1.))
        if shelter.any():
            canvas.extend(charts(a,faces[shelter],uv[index[shelter]],np.zeros(int(shelter.sum()),'i4'),1.))
    pkg=Package()
    pkg.header['foliage']={'count':0,'pos':0,'color':0}
    write_pages(pkg,result,'frontage',95)
    write_pages(pkg,canvas,'awning',96)
    pkg.finish(output)


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--output',type=Path,default=WEB/'streets')
    opt=args.parse_args()
    if Path.cwd().is_relative_to(WEB.parents[2]):
        raise SystemExit('Run this script in the scratch directory')
    db=MeshData()
    try:build(db,opt.output)
    finally:db.close()
