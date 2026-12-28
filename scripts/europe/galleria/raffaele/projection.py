"""Calibrated rectilinear cameras used to resample stone, wood and windows.
Y up, X along the front to the observer's right, Z into Via San Raffaele.
Input is unrotated original JPEG: do not apply a second EXIF rotation.
"""
import json, os, hashlib, math
from pathlib import Path
from functools import lru_cache
import numpy as np
import cv2 as cv

here=Path(__file__).parent
sources={int(k):v for k,v in json.loads((here/'poses.json').read_text()).items()}
folder=Path(os.environ.get('SAN_RAFFAELE_SOURCES','rf'))
def rotation(v):
    roll,el,az=np.deg2rad(v[:3])
    f=np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)])
    r=np.array([np.cos(az),0,np.sin(az)])
    d=np.cross(f,r)
    return np.stack([r*np.cos(roll)+d*np.sin(roll),-r*np.sin(roll)+d*np.cos(roll),f])

@lru_cache
def camera(i):
    v=np.array(sources[i]['pose'])
    return v[:3],rotation(v[3:]),v[6],v[7:9],v[9],v[10]

def project(i,p):
    o,m,f,c,k1,k2=camera(i)
    r=(np.asarray(p)-o)@m.T
    q=r[...,:2]/r[...,2:]
    z=np.sum(q*q,-1,keepdims=True)
    r2=z
    for _ in range(5):
        s=1+r2*(k1+r2*k2)
        r2=z*s*s
    return (q*s)*f+c

def flat(i,xy,depth):
    o,m,f,c,k1,k2=camera(i)
    q=(np.asarray(xy)-c)/f
    r2=np.sum(q*q,-1,keepdims=True)
    q/=1+r2*(k1+r2*k2)
    ray=np.concatenate([q,np.ones_like(r2)],axis=-1)@m
    return ray*((np.asarray(depth)-o[2])/ray[...,2])[...,None]+o

@lru_cache(maxsize=5)
def photograph(i):
    raw=(folder/(str(i)+'.jpg')).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==sources[i]['sha256'],sources[i]['info']
    im=cv.imdecode(np.frombuffer(raw,np.uint8),cv.IMREAD_COLOR|cv.IMREAD_IGNORE_ORIENTATION)
    assert list(im.shape[1::-1])==sources[i]['size']
    return im

def sample(i,xyz):
    return cv.remap(photograph(i),project(i,xyz).astype('f'),None,cv.INTER_CUBIC,borderMode=cv.BORDER_CONSTANT)
def rectangle(bounds,w,h):
    x0,y0,x1,y1=bounds
    return np.meshgrid(np.linspace(x0,x1,w),np.linspace(y1,y0,h))
def plane(i,bounds,w,h,depth):
    x,y=rectangle(bounds,w,h)
    return sample(i,np.stack((x,y,x*0+depth),axis=-1))
