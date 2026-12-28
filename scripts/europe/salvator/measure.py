"""Rebuild the 4 cm overhead reference and query 2023 IPR Praha heights.

Shares the Prague cache read-only. Missing tiles are requested individually
and held in a separate bounded temporary cache. No city asset is changed.
"""
from pathlib import Path
import json
import sqlite3
import sys
import os
import cv2
import numpy as np

HERE=Path(__file__).resolve().parent
ROOT=Path('/tmp/ai-runs/home/europe')
OUT=ROOT/'domes/salvator'
sys.path.insert(0,str(HERE.parent/'prague'))
from sources import MeshData
from photos import Bake, decompress

NODES=[1647441,1647442,1647443,1647444,1647422,1647424,1647425,1647426,1647427,1647428,
       1647433,1647436,1647437,1647438,1647439,1647440,1647445,1647447,1647449,1647450,1647451]


def capture():
    db=ROOT/'prague/cache.sqlite'
    shared=sqlite3.connect(f'file:{db}?mode=ro',uri=True,check_same_thread=False) if db.exists()else None
    cache=MeshData()
    def read(key):
        if shared:
            old=shared.execute('SELECT b FROM data WHERE id=?',(key,)).fetchone()
            if old:return old[0]
        return cache.download(key)
    try:
        nodes={}
        for page in sorted(set(i//64 for i in NODES)):
            data=json.loads(read(f'nodepages/{page}?f=json'))
            nodes.update({n['index']:n for n in data['nodes']})
        near=[nodes[i]for i in NODES]
        tris=[]
        for n,p,uv,index,img in decompress(read,near):
            x,y,z=p[index].mean(1).T
            keep=(x>212)&(x<289)&(z>25)&(z<55)
            if keep.any():tris.append(p[index[keep]])
        bake=Bake()
        try:
            bake.add(read,near,0)
            rgb,data,valid=bake.overhead(209,22,.04,2100,888)
        finally:bake.close()
        assert cv2.imwrite('aerial.jpg',rgb)
        np.save('height.npy',data)
        return np.vstack(tris)
    finally:
        cache.close()
        if shared:shared.close()


def measure(tri):
    points=np.unique(tri.reshape(-1,3),axis=0)
    x,y,z=points.T
    print('Source',len(NODES),'nodes',len(tri),'triangles',len(points),'unique vertices')
    sample={}
    def highest(label,mask):
        p=points[mask]
        if not len(p):raise ValueError('No data for '+label)
        sample[label]=p[p[:,1].argmax()].round(4).tolist()
    for name,a,b,limit in [('towerN',280.15,32.4,5),('towerS',279.73,48.7,5),('octagon',259.31,40.13,8)]:
        mask=np.hypot(x-a,z-b)<limit
        highest(name,mask)
        for h in [34,36,38,40,42,44,46,48]:
            q=points[mask&(y>=h)&(y<h+1)]
            if len(q)>3:print(name,h,len(q),'half-span XZ',np.round(np.ptp(q[:,::2],axis=0)*.5,3))
    front=(x>215.88)&(x<217.46)&(y>18.57)
    west=(x>218.8)&(x<221.24)&(y>23.01)
    for line,mask,bounds in [
        ('rail',front,[(27.34,29),(29.7,31.3),(32.1,33.92),(33.95,35.68),(37.76,38.94),
                       (41.01,42.94),(42.97,44.67),(45.4,46.8),(47.89,49.49)]),
        ('west',west,[(26.9,29.11),(32.12,33.677),(33.82,35.5),(37.36,39.32),
                      (41.9,42.91),(43.,44.11),(47.56,49.87)])]:
        for i,(a,b) in enumerate(bounds):
            highest(line+str(i),mask&(z>=a)&(z<=b))
    print(json.dumps(sample,indent=1))
    return sample


if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    os.chdir(OUT)
    result=measure(capture())
    target=HERE/'survey.json'
    if '--write' in sys.argv:target.write_text(json.dumps(result,indent=2)+'\n')
    else:assert result==json.loads(target.read_text()),'IPR elevation sample changed; review before regenerating'
