"""Optical witnesses kept separate from the architectural registration.

Read the three archived frames with the capture in --review. No images
are written. Sign witnesses do not participate in any of the camera fits.
"""
from pathlib import Path
import argparse
from hashlib import sha256
import json
import numpy as np
from PIL import Image
import shapely as sh
from scipy.optimize import least_squares
from tram import ground
from mala_zps import rows

HERE=Path(__file__).resolve().parent

def projectors(p):
    eye=np.array(p['eye'])
    aim=np.array(p['target'])-eye
    f=aim/np.linalg.norm(aim)
    up=np.array(p['up'])
    right=np.cross(f,up)
    right/=np.linalg.norm(right)
    up=np.cross(right,f)
    w,h=p['frame']
    focal=h*.5/np.tan(np.radians(p['fov']*.5))
    center=np.array([w*(1-p['hShift']),h*(1-p['shift'])])*.5
    def project(world):
        d=np.array(world)-eye
        return center+focal*np.stack([d@right,-d@up],axis=-1)/np.expand_dims(d@f,-1)
    def ray(u,v):
        return f+(right*(u-center[0])-up*(v-center[1]))/focal
    return eye,project,ray

def signs(a,b):
    e1,p1,r1=projectors(a)
    e2,p2,r2=projectors(b)
    a=r1(694,1314)
    b=r2(714,701)
    t,u=np.linalg.lstsq(np.column_stack([a,-b]),e2-e1,rcond=None)[0]
    left=e1+t*a
    right=e2+u*b
    far=np.array([-555.065,-126.886])
    print('B28 views',left.round(3),right.round(3),'mismatch m',round(np.linalg.norm(left-right),3))
    assert np.linalg.norm(left[[0,2]]-right[[0,2]])<.046
    assert np.linalg.norm((left+right)[[0,2]]/2-far)<.023
    # V28 P2. Fit image position and angular extent with a soft setback
    # from the independently surveyed road edge. The foot is a weaker
    # match than the plate. Preserve the measured pavement unaltered.
    bounds=(-560,-145,-531,-123)
    foot={i:sh.force_2d(g)for k,i,g,_ in rows('OPL',bounds,{'walk'})}
    path=foot[1000423769731]
    curve=next(g for k,i,g,_ in rows('KR',bounds,{'curbs'})if i==100021466311)
    assert curve.intersection(sh.box(*bounds)).difference(path.boundary.buffer(.0002)).length<.001
    marks=np.array([(790,997),(797,655),(798,610),(839,652),(795,704),(756,661)])
    def err(q):
        x,z,h,r,angle=q
        o=np.array([x,float(ground().sample([x,z])),z])
        side=np.array([-np.cos(angle),0.,-np.sin(angle)])
        up=np.array([0.,1.,0.])
        c=o+h*up
        pixels=p2([o,c,c+r*up,c+r*side,c-r*up,c-r*side])
        setback=sh.distance(sh.Point(x,z),path.boundary)
        return np.r_[(pixels-marks).ravel(),(setback-.476)*149,(r-.337)*8,(angle-.141)*10]
    q=least_squares(err,[-539.52,-139.817,2.64,.34,.214]).x
    delta=err(q)[:12].reshape(6,2)
    print('P2',q.round(4),'pixel errors',np.linalg.norm(delta,axis=1).round(1))
    assert np.linalg.norm(q[:2]-[-538.597,-139.876])<.001
    assert path.contains(sh.Point(*q[:2]))
    assert foot[1000423761710].contains(sh.Point(*far))

def compare(root,review):
    src=json.loads((HERE/'origins.json').read_text())
    for name,entry in src.items():
        assert sha256((root/entry['file']).read_bytes()).hexdigest()==entry['sha256'],name
    ref=np.asarray(Image.open(root/src['v28']['file']).convert('RGB').resize((960,1280),Image.Resampling.BICUBIC))
    capture=np.asarray(Image.open(review/'karmel28.jpg').convert('RGB'))
    assert capture.shape==ref.shape
    for name,x,y,w,h in [('sets1',95,1018,194,71),('sets2',72,1153,161,80),('walk',751,1145,206,110)]:
        def sample(src):return np.median(src[y:y+h,x:x+w],axis=(0,1))
        a,b=sample(ref),sample(capture)
        print(name,'reference',a,'render',b)
        assert np.max(abs(a-b))<14
    print(len(src),'source hashes checked')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('review',type=Path)
    args=parser.parse_args()
    signs(*json.loads((HERE/'views.json').read_text()))
    compare(args.root,args.review)
