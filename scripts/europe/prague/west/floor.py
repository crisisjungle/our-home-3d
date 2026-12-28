"""Intersect the two arcaded walks with the unmodified IPR terrain.

All vertices inherit the plane of a single city terrain triangle. The
8 mm offset is the same as the adjoining four-bay walk. Tile seams are
cut with the ground mesh to keep both samples inside their atlas regions.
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
from mala_terrain import patch

OUT=HERE.parents[3]/'web/europe/prague/mala/west'
FRONT=np.array([[-562.81,-233.96],[-559.91,-233.62],[-555.13,-233.05],[-547.48,-232.21],
    [-535.68,-231.66],[-528,-231.36],[-527.4,-230.38],[-526.12,-230.17],
    [-525.15,-231.054],[-525.322,-232.303],[-524.813,-232.201],[-521.49,-231.99],[-520.52,-231.91],[-517.47,-231.82]])
REAR=[(-517.04,-236.24),(-532.17,-236.96),(-545.70,-237.65),(-550.02,-237.94),
      (-554.62,-238.44),(-562.75,-239.03),(-563.56,-238.9),(-563.45,-235.33)]


def tiles():
    # The seam ends on u=0 in the four-bay frontage frame.
    d=np.array([19.3,1.45])
    right=np.array([-517.45,-230.85])+np.array([1.45,-19.3])*.774/np.linalg.norm(d)
    outline=sh.Polygon([*FRONT,right,*REAR])
    stone=sh.Polygon([(-535.75,-231.46),(-532.41,-231.317),(-532.12,-237.23),(-535.36,-237.45)])
    # Ground-projected corners of the two crops from S29. Their long
    # axes cross the arcade and the entrance setts turn through 90°.
    for name,area,w,h,slope,anchor in [
        ('flag',outline.difference(stone),1.995,1.691,.164,[-540.612,-236.275]),
        ('setts',outline.intersection(stone),2.165,2.482,.074,[-535.417,-236.087])]:
        normal=np.array([1.,slope])/np.hypot(1.,slope)
        step=np.array([-normal[1],normal[0]])
        base=np.array(anchor)
        control=sh.get_coordinates(area)-base
        def span(q):
            return range(int(np.floor(q.min())),int(np.ceil(q.max())))
        rows=[]
        for i in span(control@step/w):
            for j in span(control@normal/h):
                p=base+step*w*i+normal*h*j
                box=sh.Polygon([p,p+w*step,p+w*step+h*normal,p+h*normal])
                part=box.intersection(area)
                if part.area<.00001:continue
                rows.append((p,part))
        assert abs(sum(a.area for _,a in rows)-area.area)<.001
        yield name,rows,step/w,normal/h


def triangulate(rows,horiz,vert):
    m=patch()
    data=[]
    order=np.argsort(FRONT[:,0])
    for p,material in rows:
        for i in m.look.query(material,predicate='intersects'):
            if np.linalg.norm(m.dy[i])>.46:continue
            area=m.polys[i].intersection(material)
            if area.area<1e-7:continue
            for part in sh.get_parts(sh.constrained_delaunay_triangles(area)):
                if part.area<1e-7:continue
                plan=sh.get_coordinates(part)[:3]
                y=plan@m.dy[i]+m.intercept[i]+.008
                s,t=(plan-p)@horiz,(plan-p)@vert
                z=np.interp(plan[:,0],FRONT[order,0],FRONT[order,1])
                brightness=.763+.196*np.exp(-np.maximum(.0,z-plan[:,1])*.732)
                data.append(np.stack([plan[:,0],y,plan[:,1],s,t,brightness],axis=1))
    out=np.array(data)
    assert np.isfinite(out).all()
    assert np.max(np.abs(out[:,:,3:5]-.5))<.5001
    return out.astype('<f4')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,default=OUT)
    args=parser.parse_args()
    raw=bytearray()
    for name,rows,horiz,vert in tiles():
        data=triangulate(rows,horiz,vert)
        print(name,len(data),'terrain triangles')
        raw.extend(struct.pack('<I',len(data)))
        raw.extend(data.tobytes())
    (args.out/'westFloor.bin').write_bytes(zlib.compress(raw,9))


if __name__=='__main__':
    main()
