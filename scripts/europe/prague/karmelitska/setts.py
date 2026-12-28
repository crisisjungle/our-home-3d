"""Project a people-free paving sample from the April 2018 V157 photo.

Coordinates are in metres. UVs in ground.py use this same frame on the
paving beside the track. The tram curve has its own longitudinal UVs.
"""
from pathlib import Path
import argparse
import sys
from hashlib import sha256
import json
import numpy as np
import cv2
from PIL import Image

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from mala_terrain import Patch

ORIGIN=np.array([-558.626,-54.621])
ANGLE=-.349
ORIENTATION=np.array([[np.cos(ANGLE),-np.sin(ANGLE)],[np.sin(ANGLE),np.cos(ANGLE)]])
RES=.006
SIZE=np.array([406,652])
REPEAT=RES*SIZE
START=np.array([-1.21,-1.909])
def paving_uv(p):
    return ((p-ORIGIN)@ORIENTATION-START)/REPEAT

def periodic(sample,n):
    # Select low-contrast joints on either side of the measured swatch.
    # Mix a narrow margin inside the outer two courses to preserve the
    # positions of all stones in the main part of the photograph.
    inside=sample[:,n:-n].copy()
    for j in range(n):
        weight=.5*(1-j/n)**2
        inside[:,j]+=weight*(sample[:,j-n]-inside[:,j])
        inside[:,-j-1]+=weight*(sample[:,n-j-1]-inside[:,-j-1])
    return inside

def make(root,out):
    shot=json.loads((HERE/'c157.json').read_text())
    ref=json.loads((HERE/'origins.json').read_text())['v157']
    photo=root/ref['file']
    assert sha256(photo.read_bytes()).hexdigest()==ref['sha256']
    image=cv2.imread(str(photo))
    eye=np.array(shot['eye'])
    f=np.array(shot['target'])-eye
    f/=np.linalg.norm(f)
    up=np.array(shot['up'])
    right=np.cross(f,up)
    size=np.array([shot['w'],shot['h']])
    principal=size*.5*(1-np.array([shot['hShift'],shot['shift']]))
    focal=.5*size[1]/np.tan(.5*np.deg2rad(shot['fov']))
    margin=14
    width,height=SIZE
    v,u=np.mgrid[-margin:height+margin,-margin:width+margin]
    positions=START+RES*(np.stack((u,v),axis=-1)+.5)
    xz=positions@ORIENTATION.T+ORIGIN
    terrain=Patch((-565,-62,-553,-47))
    y=terrain.sample(xz)
    ray=np.stack((xz[...,0],y,xz[...,1]),axis=-1)-eye
    projection=principal+focal*np.stack([ray@right,-ray@up],axis=-1)/(ray@f)[...,None]
    # This rectangle is entirely below the crossing, outside the left
    # rail. The photographer's survey image is twice the review scale.
    print('V157 pixel extent',projection.min((0,1)),projection.max((0,1)))
    assert projection[...,0].min()>4 and projection[...,0].max()<455
    assert projection[...,1].min()>1154 and projection[...,1].max()<1280
    sample=cv2.remap(image,(projection*2).astype('f4'),None,cv2.INTER_CUBIC).astype('f4')
    sample=periodic(periodic(sample,margin).transpose(1,0,2),margin).transpose(1,0,2)
    fine=sample-cv2.GaussianBlur(sample,(0,0),1.42)
    # Allow for the Lambert material, lighting and paving shader.
    bright=(sample*1.671+.658*fine)*[1.071,1.027,.99]
    assert bright.shape==(height,width,3)
    Image.fromarray(np.clip(bright[...,::-1],0,255).round().astype('u1')).save(out,quality=94,method=6)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('out',type=Path)
    args=p.parse_args()
    make(args.root,args.out)

