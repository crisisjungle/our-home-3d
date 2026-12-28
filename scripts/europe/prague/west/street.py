"""West side of the narrow street in the S23 / S26 views.

Run in the same ZPS workspace as mala_floor.py. The north footway
meets Letenská at x = -524.5. The painted area follows the visible
2026 diagonal hatching, not a new zebra crossing across the street.
"""
from pathlib import Path
import argparse
import struct
import sys
import zlib
import numpy as np
import shapely as sh
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from mala_floor import rows,triangulate,course,ribbons,patch

OUT=HERE.parents[3]/'web/europe/prague/mala/west'
EDGE=-524.5


def markings():
    # Pixel coordinates on grading/tram26.png (local grid, .05 m).
    def world(x,y):return np.array([-572.,-259.])+np.array([x+.5,y+.5])*.05
    region=sh.Polygon([world(432,668),world(578,672),world(576,702),world(431,696)])
    paint=[]
    for j in range(6):
        x=453+28.34*j
        bar=sh.Polygon([world(x-48,661),world(x-34,661),world(x+10,706),world(x-4,706)])
        paint.append(bar.intersection(region))
    paint.append(sh.LineString([world(432,669),world(432,695),world(521,701)]).buffer(.076,cap_style='flat'))
    paint.append(sh.LineString([world(577,680),world(576,702)]).buffer(.074,cap_style='flat'))
    return sh.union_all(paint)


def shapes():
    box=sh.box(-563.4,-234.104,EDGE,-222.4)
    rec=list(rows('OPL',kinds=['road','walk']))
    road=sh.force_2d(sh.union_all([g for k,i,g,t in rec if k=='road']))
    north=sh.force_2d(next(g for k,i,g,t in rec if i==1000262664969))
    reserve=sh.force_2d(ribbons(road)[0])
    street=road.intersection(box)
    foot=north.intersection(box)
    assert street.intersection(reserve).area<1e-6 and foot.intersection(street).area<1e-6
    lip=foot.intersection(road.boundary.buffer(.216,cap_style='flat',join_style='mitre'))
    paint=markings().intersection(street)
    def kerb(p):
        pts=sh.points(p)
        return np.c_[(p[:,0]+.082*p[:,1])/3.37,sh.distance(road.boundary,pts)/.216]
    q=patch().raw
    n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])
    take=(np.linalg.norm(n[:,::2],axis=1)>=.36*np.abs(n[:,1]))&(np.linalg.norm(n,axis=1)>1e-7)
    take&=sh.contains_xy(foot.buffer(.086),*q[:,:,::2].mean(1).T)&(q[:,:,0].max(1)<=EDGE)
    print('road',round(street.area,3),'walk',round(foot.area,3),'marks',round(paint.area,3))
    yield 'lane',triangulate(street),lambda p:p@np.array([[.995,-.097],[.097,.995]])/[2.84,1.76]
    yield 'checker',triangulate(foot.difference(lip)),course('W')
    yield 'kerb',triangulate(lip),kerb
    yield 'kerbFace',q[take],None
    yield 'paint',triangulate(paint),lambda p:p/.734


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,default=OUT)
    args=parser.parse_args()
    buf=bytearray()
    for name,q,fn in shapes():
        points=q.reshape(-1,3).copy()
        if name=='paint':points[:,1]+=.007
        uv=fn(points[:,::2]) if fn else np.c_[(points[:,0]+.42*points[:,2])/3.37,points[:,1]/.223]
        a=np.column_stack([points,uv]).astype('<f4')
        assert np.isfinite(a).all() and (a[:,0]<=EDGE).all()
        buf.extend(struct.pack('<I',len(a)))
        buf.extend(a.tobytes())
        print(name,len(a)//3)
    (args.out/'street.bin').write_bytes(zlib.compress(buf,9))


if __name__=='__main__':
    main()
