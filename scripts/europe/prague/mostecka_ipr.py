"""Orthographic elevations of the IPR Praha mesh used on Mostecká.

The I3S layer is the same one used by photos.py.  Use these strips to
measure sill heights and register perspective images. Only obstructions
and places no photograph covers are filled from the corresponding strip.
The cache belongs in the Prague scratch directory alongside nodes.json.
"""
from pathlib import Path
import json
import cv2
import numpy as np
from photos import Bake
from sources import MeshData, refine_window, visible

PLATES = {
    'lane3': [(-382.53,-82.72),(-390.35,-59.07)],
    'lane5': [(-394.56,-65.4),(-387.35,-84.07)],
    'house3': [(-338.18,-76.93),(-382.53,-82.72)],
    'house24': [(-449.86,-118.38),(-432.31,-115.71)],
    'house21': [(-460.26,-106.79),(-464.57,-108.22),(-471.63,-110.55),
                (-475.85,-111.37),(-483.24,-112.7),(-486.81,-113.35)],
    'house28': [(-488.44,-128.02),(-467.07,-122.26),(-449.98,-117.66)],
    'bank': [(-488.21,-145.11),(-489.26,-129.15)],
    'return': [(-486.81,-113.35),(-487.83,-118.96)],
    'arcade': [(-487.83,-118.96),(-507.27,-122.),(-522.46,-124.38),(-536.95,-126.58)],
}
CACHE=Path('most/strips')
TOP=39.
STEP=.05


def extract(tex, name):
    line=PLATES[name]
    parts=[]
    width=0
    height=664
    for (x,z),(X,Z) in zip(line,line[1:]):
        d=np.hypot(X-x,Z-z)
        dx,dz=(X-x)/d,(Z-z)/d
        w=round(d/STEP)
        parts.append(([x,TOP,z],[dx,0,dz],[0,-1,0],[-dz,0,dx],STEP,STEP,2.45,width,0,w,height))
        width+=w
    pixels,depth=tex.sample(width,height,parts)
    if np.mean(depth<12)<.15:raise ValueError('No projection at '+name)
    if not cv2.imwrite(str(CACHE/(name+'.png')),pixels):raise OSError(name)


def export(keys=PLATES):
    CACHE.mkdir(parents=True,exist_ok=True)
    zone=np.asarray([p for name in keys for p in PLATES[name]])
    extent=[*(zone.min(axis=0)-7),*(zone.max(axis=0)+7)]
    nodes=json.loads(Path('nodes.json').read_text())
    sc=MeshData()
    tex=Bake()
    try:
        refine_window(sc,nodes,extent)
        for group,bias in [('fine',.8),('detail',0),('closeup',0)]:
            tex.add(sc.download,[n for n in nodes[group] if visible(n,extent)],bias)
        for name in keys:extract(tex,name)
    finally:
        tex.close()
        sc.close()


def plate(name,u,v,floor,eave,x0=0,x1=None):
    path=CACHE/(name+'.png')
    if not path.exists():export([name])
    image=cv2.imread(str(path))
    x=x0+u*.001*((x1 or image.shape[1])-x0)
    y=(TOP-eave+(eave-floor)*v*.001)/STEP
    maps=np.stack(np.broadcast_arrays(x,y),axis=2).astype('f4')-.5
    return cv2.remap(image,maps,None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)


if __name__=='__main__':
    export()
