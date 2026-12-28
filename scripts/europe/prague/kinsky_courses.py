"""Recover the west tile pitch and independently check the rendered courses.

Run after kinsky_roof.py. --check compares clean patches of the 1:1
K36 render against the archived 3840 px source at original resolution.
"""
import argparse
import json

import cv2
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares

from kinsky_roof import ROOT

# Decoded vertices on the 5 cm municipal grid. Roof plates 26, 102 and
# 105 for 78900, not the more finely rounded rendering intersection.
points=np.array([[717.8,26.77,-178.1],[720.7,26.77,-162.35],[727.05,26.77,-141.7],
                 [726.95,32.59,-172.7],[732.60,32.67,-152.65]])
facets=points[[[1,2,4],[0,1,4],[3,0,4]]]
# Each seed gives centre x,y and two approximate repeat vectors (pixels).
samples=[
    (891,860,7.8,1.3,-11.,13.),(1198,710,8.,1.,-10.,14.),
    (1228,829,8.5,1.2,-10.,14.),(1431,688,8.8,.96,-9.8,14.),
    (1532,891,9.4,1.2,-9.5,15.),(1710,772,9.,.93,-9.,15.),
    (1914,821,10.,1.,-9.,15.),(1940,969,10.,1.,-9.,15.),
]


def intersection(camera):
    eye=np.array(camera['eye'])
    forward=np.subtract(camera['target'],eye)
    forward/=np.linalg.norm(forward)
    right=np.cross(forward,camera['up'])
    right/=np.linalg.norm(right)
    down=np.cross(forward,right)
    focal=1280/np.tan(np.deg2rad(camera['fov'])/2)
    def intersect(x,y):
        direction=forward+(right*(x-1920)+down*(y-1280))/focal
        for p in facets:
            u,v,d=np.linalg.solve(np.c_[(p[1:]-p[0]).T,-direction],eye-p[0])
            if min(u,v)>=0 and u+v<=1:
                return eye+direction*d
        raise ValueError(f'Outside the upper west roof at {x}, {y}')
    return intersect


def measure(image,x,y,seed):
    dx,dy=np.meshgrid(np.arange(-26.,26.),np.arange(-28.,28.))
    def patch(a,b):
        return map_coordinates(image,[dy+y+b,dx+x+a],order=1)
    fixed=patch(0,0)
    def shifted(q):
        return np.r_[(fixed-patch(*q[:2])).ravel(),(fixed-patch(*q[2:])).ravel()]
    return least_squares(shifted,seed).x.reshape(2,2)


def read(path):
    image=cv2.imread(str(path),cv2.IMREAD_GRAYSCALE)
    if image is None:raise ValueError(f'Missing {path}')
    image=image.astype(float)
    return (image-cv2.GaussianBlur(image,(0,0),2.3))/30


def main(check):
    camera=json.loads((ROOT/'cals.json').read_text())['K36']
    source=read(ROOT/'src/k36-3840.jpg')
    cast=intersection(camera)
    dims=[]
    for x,y,*seed in samples:
        across,down=measure(source,x,y,seed)
        a=cast(x,y)
        r=cast(x+across[0],y+across[1])-a
        s=cast(x+down[0],y+down[1])-a
        dims.append([np.linalg.norm(r),np.linalg.norm(s),-s[1]])
        print(x,y,'axis',np.round(across,3),'row',np.round(down,3),'metres',np.round(dims[-1],4))
    med=np.round(np.median(dims,axis=0),4)
    print('median',med)
    if np.max(np.abs(med-[.2025,.3633,.2079]))>.004:
        raise ValueError('Recheck the tile dimensions against the current sources')
    if not check:return
    diffs=[]
    for key,X,Y in [('nvent',429,438),('mvent',1321,551),('svent',1588,539)]:
        other=read(ROOT/('qa/'+key+'.jpg'))
        for x,y,*seed in samples:
            if min(x-X,y-Y,other.shape[1]-x+X,other.shape[0]-y+Y)<44:continue
            original=measure(source,x,y,seed)
            result=measure(other,x-X,y-Y,seed)
            diffs.extend(np.linalg.norm(original-result,axis=1))
            print(key,x,y,'render',result.round(3).tolist())
    print('local vectors',len(diffs),'median absolute / largest error in pixels',
          np.median(diffs).round(3),np.max(diffs).round(3))
    if len(diffs)!=16 or np.median(diffs)>1.35 or np.max(diffs)>3.8:
        raise ValueError('Recheck rendered course direction and spacing')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    main(parser.parse_args().check)
