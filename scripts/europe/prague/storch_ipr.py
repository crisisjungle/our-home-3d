"""Reproject the Prague 2023 integrated mesh around the southern arc.

Run inside the temporary Prague IPR work area. At 3.2 cm/px the red
barrel tiles and the crest ridges can be distinguished in sunlit areas,
but individual tiles on the shadowed pitches cannot be surveyed. Height
is stored in local millimetres to retain the original slope precision.
"""
import argparse
import json
import cv2
import numpy as np
from photos import Bake
from sources import MeshData,visible
from storch_register import ENDS,WIDTH,ROOT,axes,world

RES=.032
X=698.
Z=-101.
EXTENT=[X,Z,788.8,-36.]
FRONT=ROOT/'survey'
def pixel(x,z):
    return np.stack([(x-X)/RES-.5,(z-Z)/RES-.5],axis=-1).astype('f4')

def read():
    return (cv2.imread(str(FRONT/'roof.png')),
            np.load(FRONT/'height.npz')['y'].astype('f4')*.001)

BBOX=[690.,-121.,794.,-34.]
def summer():
    # Read Prah_* rectified summer sheets in the same local projection.
    from ortho import mosaic
    FRONT.mkdir(exist_ok=True,parents=True)
    rgb,valid=mosaic(BBOX,.05,reduced=1)
    assert valid.all()
    cv2.imwrite(str(FRONT/'aerial26.png'),rgb)

def air_pixel(x,y,z):
    # Non-true orthophoto. Elevated features are shifted to the NW,
    # with a slowly varying azimuth. See storch_match.py.
    s=np.maximum(y-7.6,0.)
    a=x+s*(-.1211861+.0005011*(x-745)+.0004265*(z+72))
    b=z+s*(-.1011811+.000235*(x-745)+.0006329*(z+72))
    return np.stack([(a-BBOX[0])*20-.5,(b-BBOX[1])*20-.5],axis=-1).astype('f4')

def bake(show=False):
    nodes=json.loads(open('nodes.json').read())
    FRONT.mkdir(exist_ok=True,parents=True)
    data=MeshData()
    scene=Bake()
    try:
        for key,bias in [('core',1.7),('fine',.81),('detail',.02),('closeup',0.)]:
            use=[n for n in nodes[key] if visible(n,EXTENT)]
            print(key,len(use))
            scene.add(data.read,use,bias)
        rgb,y,v=scene.overhead(X,Z,RES,round((EXTENT[2]-X)/RES),round((EXTENT[3]-Z)/RES))
        cv2.imwrite(str(FRONT/'roof.png'),rgb,[cv2.IMWRITE_PNG_COMPRESSION,3])
        np.savez_compressed(FRONT/'height.npz',y=np.clip(np.rint(y*1000),0,65535).astype('u2'),v=v)
        if not show:return
        for i,w in enumerate(WIDTH):
            o,u,d=axes(i)
            cols,rows=round(50*(w+2)),1600
            panel=(world(i,-1.,39.),[u[0],0,u[1]],[0,-1,0],[d[0],0,d[1]],.02,.02,1.25,0,0,cols,rows)
            raw,depth=scene.sample(cols,rows,[panel])
            cv2.imwrite(str(FRONT/f'wall{i}.jpg'),raw,[1,98])
            x,y=np.meshgrid(np.arange(-2.,w+2.,.025),np.arange(-8.,20.,.025))
            xyz=world(i,x,0,-y)
            p=pixel(xyz[...,0],xyz[...,2])
            out=cv2.remap(rgb,p,None,cv2.INTER_CUBIC)
            cv2.imwrite(str(FRONT/f'plan{i}.jpg'),out,[1,98])
    finally:
        data.close();scene.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--panels',action='store_true')
    parser.add_argument('--summer',action='store_true')
    args=parser.parse_args()
    if args.summer:summer()
    if not args.summer or args.panels:bake(args.panels)
