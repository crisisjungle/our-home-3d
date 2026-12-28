"""Tie the St Thomas pavements to IPR terrain, east of letenska_floor.py.

Run from the Prague reference workspace, with city.bin, OPL and the same
tram alignment as mala_floor.py. This only exports the front pavements.
"""
import argparse
from pathlib import Path
import sys
import struct
import zlib

import numpy as np
import shapely as sh

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from mala_zps import rows
from mala_terrain import Patch
from mala_floor import ribbons
from letenska_floor import plane

OUT=HERE.parents[3]/'web/europe/prague/mala/thomasFront/pavement.bin'
BOUNDS=(-458.25,-259.,-426.,-227.)
W,west=plane([-452.8,-251.],[-451.25,-237.65])
S,east=plane(west([0.,0.]),west([0.,-40.]))


def intersect(face,src):
    items=np.atleast_1d(src)
    i,j=face.look.query(items,predicate='intersects')
    ok=np.linalg.norm(face.dy[j],axis=1)<.36
    i,j=i[ok],j[ok]
    clips=sh.intersection(face.polys[j],items[i])
    select=sh.area(clips)>1.e-7
    pieces,parents=sh.get_parts(sh.constrained_delaunay_triangles(clips[select]),return_index=True)
    uv=sh.get_coordinates(pieces).reshape(-1,4,2)[:,:3]
    m=j[select][parents]
    y=(uv*face.dy[m,None]).sum(axis=2)+face.intercept[m,None]
    # Same plane as the source terrain, 8 mm offset as in the arcade.
    q=np.stack([uv[:,:,0],y+.008,uv[:,:,1]],axis=-1)
    rev=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])[:,1]<0
    q[rev]=q[rev,::-1]
    return q,i[select][parents]


def paving(path):
    area=sh.box(*BOUNDS)
    frame=sh.Polygon(west([[-5.433,-24.64],[20.84,-24.64],[20.84,2.918],[-5.433,2.918]]))
    data=list(rows('OPL',BOUNDS,['road','walk']))
    road=sh.union_all([sh.force_2d(g) for k,i,g,t in data if k=='road'])
    ids={1000424566357,1000262664975,1000417664663,1000417664664}
    walk={i:sh.force_2d(g)for k,i,g,t in data if k=='walk' and i in ids}
    if ids!=walk.keys():
        raise ValueError('The walk survey has changed')
    reserve,_=ribbons(road)
    foot=sh.union_all(list(walk.values())).intersection(area).intersection(frame).difference(road)
    if foot.intersection(reserve).area>1e-7 or foot.bounds[0]<=-458.25:
        raise ValueError('Track or Tomášská pavement overlap')
    edge=foot.intersection(road.boundary.buffer(.216,cap_style='flat',join_style='mitre'))
    slab=foot.difference(edge)
    turn=sh.Polygon(west([[-6.,-1.25],[16.37,-1.25],[21.,3.13],[-6.,3.13]]))
    face=Patch(BOUNDS)
    slabs=[]
    rims=[]
    for fn,un,mask in [(W,west,turn),(S,east,area.difference(turn))]:
        for kerb in [False,True]:
            region=(edge if kerb else slab).intersection(mask)
            points=fn(sh.get_coordinates(region))
            length=3.37 if kerb else 1.906
            width=3. if kerb else 1.11
            step=np.array([length,width])
            # Retain the local azimuth and size of Malá Strana's existing
            # box pattern. Its phase is approximate on these two streets.
            shift=np.array([.104,.08 if fn is W else .386])
            tile=np.floor((points-shift)/step).astype(int)
            p,q=tile.min(0)
            x,y=tile.max(0)
            base=np.array([(i,j)for i in range(p,x+1)for j in range(q,y+1)])*step+shift
            rect=base[:,None]+np.array([[0,0],[length,0],step,[0,width]])
            cuts=sh.intersection(region,sh.polygons(un(rect)))
            xyz,indices=intersect(face,cuts)
            st=(fn(xyz[:,:,[0,2]])-base[indices,None])/step
            if kerb:
                st[:,:,1]=sh.distance(road.boundary,sh.points(xyz[:,:,[0,2]]))/.216
            else:
                st=st[:,:,::-1]
            block=np.concatenate([xyz,np.clip(st,0,1)],axis=2)
            (rims if kerb else slabs).append(block)
    # Keep the original vertical kerb faces. They can project to lines
    # rather than polygons. Do not invade the road or fill a crossing.
    p=face.raw
    n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
    norm=np.linalg.norm(n,axis=1)
    steep=(np.linalg.norm(n[:,::2],axis=1)>=.36*np.abs(n[:,1]))&(norm>1.e-6)
    near=edge.buffer(.083)
    valid=steep&sh.contains_xy(near,*p[:,:,::2].mean(1).T)&(p[:,:,0].min(1)>-458.25)
    valid &= np.ptp(p[:,:,1],axis=1)<.285
    curb=p[valid]+.008*n[valid,None]/norm[valid,None,None]
    st=np.empty((*curb.shape[:2],2))
    if len(st):
        u0=curb[:,:,0]+curb[:,:,2]
        st[:,:,0]=(u0-u0.min(1,keepdims=True))/3.37
        st[:,:,1]=.847-(curb[:,:,1]-curb[:,:,1].min(1,keepdims=True))/.224
        rims.append(np.concatenate([curb,np.clip(st,0,1)],axis=2))
    print('Walk m²',round(foot.area,3),'kerb m²',round(edge.area,3),
          'tram overlap m²',round(foot.intersection(reserve).area,6),'steep',len(curb))
    buf=bytearray()
    for rows0 in (slabs,rims):
        a=np.concatenate(rows0,axis=0).astype('<f4')
        n=np.cross(a[:,1,:3]-a[:,0,:3],a[:,2,:3]-a[:,0,:3])
        a=a[np.linalg.norm(n,axis=1)>2.e-6]
        if not len(a) or not np.isfinite(a).all():
            raise ValueError('Missing or invalid paving')
        buf+=struct.pack('<I',len(a))
        buf+=a.tobytes()
        print(len(a),'triangles, X',a[:,:,0].min(),a[:,:,0].max())
    path.write_bytes(zlib.compress(buf,9))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,default=OUT)
    paving(parser.parse_args().out)
