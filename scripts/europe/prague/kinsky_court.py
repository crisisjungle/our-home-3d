"""IPR Praha 78900 eastern court, 2023 mesh and Falk2 K36.

Run under the temporary Prague workspace after kinsky_roof.py. The
optional --bake uses the local I3S cache only. The optional --check
compares seven original-size rendered samples to the source photograph.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares

from kinsky_courses import measure, read
from kinsky_ipr import Bake, MeshData, ROOT, visible

ORIGIN=np.array([767.,-209.8])
ALONG=np.array([782.45,-171.85])-ORIGIN
ALONG/=np.linalg.norm(ALONG)
OUT=ALONG[::-1]*[-1.,1.]
STACKS=np.array([
    [4.77,-.14,30.02],[8.54,-.10,30.02],[11.71,-.10,30.08],[15.79,-.05,29.94],
    [19.19,-.13,30.01],[26.15,-.16,30.05],[30.06,-.17,30.04],[31.84,-.18,30.04],
    [34.04,-.20,29.95],[38.19,-.27,30.05],
])
WINDOWS=np.array([
    [12.37,7.09,25.93],[19.79,7.01,25.87],[26.43,6.87,25.92],[31.17,6.91,25.82],
    [5.,-7.08,25.90],[15.30,-7.14,25.89],[26.35,-7.14,25.97],[35.78,-7.12,25.93],
])
DISHES=[(1794,451),(1814,442),(1831,432),(1853,462),(1836,497)]
SAMPLES=[(1940,593),(2070,573),(2200,587),(2360,580),(2541,601),(2230,547),(2486,579)]


def bake():
    nodes=json.loads(Path('nodes.json').read_text())
    extent=[729.,-217.,795.,-141.]
    cache,scene=MeshData(),Bake()
    try:
        for key,bias in [('fine',.8),('detail',0),('closeup',0)]:
            scene.add(cache.read,[n for n in nodes[key] if visible(n,extent)],bias)
        roof,height,valid=scene.overhead(*extent[:2],.05,1320,1520)
        cv2.imwrite(str(ROOT/'yard23.jpg'),roof,[1,96])
        np.savez_compressed(ROOT/'yard23.npz',height=height,valid=valid)
    finally:
        scene.close()
        cache.close()


def local(x,z):
    delta=np.stack([x,z],-1)-ORIGIN
    return delta@ALONG,delta@OUT


def survey():
    grid=np.load(ROOT/'yard23.npz')
    y=grid['height']
    x,z=np.meshgrid(729+(np.arange(y.shape[1])+.5)*.05,-217+(np.arange(y.shape[0])+.5)*.05)
    u,d=local(x,z)
    # Exclude the edges shared with the other wings, all four gables,
    # the cap rail and high residuals. The matching underside of the
    # eave remains on the original city boundary in the viewer.
    m=(u>9.2)&(u<31.32)&(d>.9)&(d<7.42)&(np.abs(y-(28.676-.6801*d))<.21)
    for a in WINDOWS[:4,0]:
        m&=np.abs(u-a)>1.63
    A=np.c_[np.ones(m.sum()),u[m],d[m]]
    abc=np.linalg.lstsq(A,y[m],rcond=None)[0]
    print('samples',len(A),'plane',abc,'median / p90',np.percentile(np.abs(y[m]-A@abc),[50,90]))
    if len(A)!=27539 or max(abs(abc-[28.7549646,-.00378895,-.68123056]))>.001:
        raise ValueError('Recheck IPR source and plane limits')
    for rows,name in [(STACKS,'stack'),(WINDOWS,'gable')]:
        for a,b,target in rows:
            if name=='gable':
                q=(abs(u-a)<1.55)&(d*np.sign(b)>4.97)&(d*np.sign(b)<8.3)
            else:
                q=(abs(u-a)<.845)&(abs(d-b)<.601)
            h=np.max(y[q])
            print(name,a,b,'cap / IPR',target,h.round(3))
            # A, B at 30.06 / 31.84 are a merged high island in the
            # reconstruction. The lower side of A is about 0.16 m down.
            if abs(h-target)>(.18 if a==30.06 else .045):
                raise ValueError(f'Check {name} {a}, {b}')
    return abc


def lattice(image):
    """Two local tile vectors, plus the perspective denominator."""
    x,y=np.meshgrid(np.arange(1955.,2467.),np.arange(541.,597.,2.))
    x=x.ravel()
    y=y.ravel()+.063*(x-2200)
    source=map_coordinates(image,[y,x],order=1)
    def loss(v):
        a,b=v[4:]
        i,j=np.linalg.solve(np.array([[v[0],v[1]],[v[2],v[3]]]),np.array([x-2200,y-579]))
        c=1-a*i-b*j
        residual=[]
        for du,dv in [(1,0),(0,1),(3,0),(0,3),(7,0),(8,2),(-4,5),(17,0),(12,3),(-11,-3)]:
            s,t=i/c+du,j/c+dv
            w=1+a*s+b*t
            px=2200+(v[0]*s+v[1]*t)/w
            py=579+(v[2]*s+v[3]*t)/w
            residual.append(source-map_coordinates(image,[py,px],order=1))
        return np.concatenate(residual)
    seed=[6.31,-4.89,.385,8.508,-.00078,.0015]
    return least_squares(loss,seed,loss='soft_l1',f_scale=.15,max_nfev=25).x


def metric(camera,plane,v):
    eye=np.array(camera['eye'])
    f=np.subtract(camera['target'],eye)
    f/=np.linalg.norm(f)
    right=np.cross(f,camera['up'])
    right/=np.linalg.norm(right)
    down=np.cross(f,right)
    focal=1280/np.tan(np.deg2rad(camera['fov'])/2)
    u0,d0=local(eye[0],eye[2])
    a,b,c=plane
    def cast(x,y):
        ray=f+(right*(x-1920)+down*(y-1280))/focal
        i,j=ray[::2]@ALONG,ray[::2]@OUT
        t=(a+b*u0+c*d0-eye[1])/(ray[1]-b*i-c*j)
        return np.array([u0+t*i,d0+t*j,eye[1]+t*ray[1]])
    anchor=cast(2200,579)
    basis=[]
    for k in (0,1):
        dx,dy=v[[k,k+2]]/(1+v[k+4])
        basis.append(cast(2200+dx,579+dy)-anchor)
    dims=np.linalg.norm(basis,axis=1)
    print('reference',anchor,'lengths',dims,'inverse',np.linalg.inv(np.array(basis).T[:2]))
    if max(abs(dims-[.17469,.32059]))>.0005:
        raise ValueError('Check east court pitch and current camera')


def check(rear,source):
    deltas=[]
    for x,y in SAMPLES:
        seed=[6.32,.3,-4.83,8.58]
        a=measure(source,x,y,seed)
        b=measure(rear,x-1282,y-293,seed)
        print('raw',x,y,a.round(3).tolist(),'render',b.round(3).tolist())
        deltas.extend(np.linalg.norm(a-b,axis=1))
    print('K36 local vector errors, median / max',np.median(deltas).round(4),max(deltas).round(4))
    if len(deltas)!=14 or max(deltas)>.62:
        raise ValueError('Recheck east court tile scale')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--bake',action='store_true')
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    if args.bake:bake()
    abc=survey()
    camera=json.loads((ROOT/'cals.json').read_text())['K36']
    source=read(ROOT/'src/k36-3840.jpg')
    v=lattice(source)
    print('lattice',v)
    metric(camera,abc,v)
    if args.check:check(read(ROOT/'qa/rear.jpg'),source)
