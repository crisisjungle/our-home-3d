"""Project the pale and basalt pavement bands onto the original terrain.

Run from the temporary Prague folder with the two ZPS GeoPackages.
The southern edge is the existing Tomášská overlay's triangular seam.
"""
import argparse
from pathlib import Path
import sys
import zlib,struct
import numpy as np
import shapely as sh

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from mala_zps import rows
from mala_terrain import Patch
from letenska_floor import plane
from thomasFront.pavement import intersect

WEB=HERE.parents[3]/'web/europe/prague/mala'
BOUNDS=(-476.,-295.766,-469.8,-247.5)
W,P=plane([-470.985,-268.266],[-472.519,-247.662])


def earlier():
    raw=zlib.decompress((WEB/'surface.bin').read_bytes())
    offset=0
    for key in ['track','lane','checker','pale']:
        n,count=map(int,np.frombuffer(raw,'<u4',2,offset))
        offset+=8
        p=np.frombuffer(raw,'<f4',n*5,offset).reshape(-1,5)
        offset+=n*20
        ids=np.frombuffer(raw,'<u2',count,offset).reshape(-1,3)
        offset=(offset+count*2+3)//4*4
    g=p[ids]
    ok=((g[:,:,0]>-477.)&(g[:,:,0]<-470.)&(g[:,:,2]<-247.815)).all(1)
    assert ok.sum()==22
    return sh.union_all(sh.polygons(g[ok,:,:3:2].astype('f8')))


def build(output):
    B=sh.box(*BOUNDS)
    data=list(rows('OPL',BOUNDS,['road','walk']))
    road=sh.union_all([sh.force_2d(g) for k,i,g,t in data if k=='road'])
    walk=next(sh.force_2d(g) for k,i,g,t in data if i==1000424566356)
    northern=B.intersection(sh.box(-476.,-296.,-469.,float(np.float32(-257.4))))
    north=walk.intersection(northern).difference(road)
    kerb=north.intersection(road.boundary.buffer(.216,cap_style='flat',join_style='mitre'))
    old=earlier()
    slab=north.difference(kerb).union(old)
    assert slab.intersection(road).area<1.e-5
    assert slab.intersection(kerb).area<1.e-5
    face=Patch(BOUNDS)
    result=bytearray()
    for isKerb,area in [(False,slab),(True,kerb)]:
        # D4 shows pairs of pale rectangular panels at each door. Their
        # pitch is ~1.2 m from the photographed door axes and curb.
        pitch=3.37 if isKerb else 1.176
        phase=.211
        cuts=np.arange(-13.7-14*pitch,23.,pitch)+phase
        regions=sh.intersection(sh.polygons(P(np.array([[[a,-1],[a,5],[b,5],[b,-1]]for a,b in zip(cuts,cuts[1:])]))),area)
        xyz,i=intersect(face,regions)
        xz=xyz[:,:,[0,2]]
        uv=W(xz)
        u=uv[:,:,0].copy()
        uv[:,:,0]=(u-cuts[i,None])/pitch
        if isKerb:
            uv[:,:,1]=sh.distance(road.boundary,sh.points(xz))/.216
        else:
            wall=np.maximum(0,uv[:,:,1]-np.interp(u,[-27.479,-15.759,-13.874,-12.634,0,4.936,10.107,10.128,14.363,20.661],
                [1.309,.536,.408,.326,0,-.066,-.09,.059,.061,0]))
            edge=np.maximum(0,sh.distance(road.boundary,sh.points(xz))-.216)
            uv[:,:,1]=wall/np.maximum(.01,wall+edge)
        out=np.concatenate([xyz,np.clip(uv,0,1)],-1)
        if isKerb:
            p=face.raw
            n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
            nz=np.linalg.norm(n,axis=1)
            steep=(np.linalg.norm(n[:,::2],axis=1)>=.36*np.abs(n[:,1]))&(nz>1.e-6)
            keep=steep&sh.contains_xy(kerb.buffer(.069),*p[:,:,::2].mean(1).T)
            keep&=(np.ptp(p[:,:,1],axis=1)<.28)&(p[:,:,2].max(1)<-257.4)
            q=p[keep]+.008*n[keep,None]/nz[keep,None,None]
            st=np.empty((*q.shape[:2],2))
            if len(q):
                st[:,:,0]=(q[:,:,2]-q[:,:,2].min(1,keepdims=True))/3.37
                st[:,:,1]=.873-(q[:,:,1]-q[:,:,1].min(1,keepdims=True))/.216
                out=np.concatenate([out,np.concatenate([q,np.clip(st,0,1)],-1)])
            print('vertical kerb triangles',len(q))
        out=out.astype('<f4')
        valid=np.linalg.norm(np.cross(out[:,1,:3]-out[:,0,:3],out[:,2,:3]-out[:,0,:3]),axis=1)>2e-6
        out=out[valid]
        assert np.isfinite(out).all()
        result+=struct.pack('<I',len(out))+out.tobytes()
        print('kerb' if isKerb else 'mosaic',len(out),round(area.area,3),'m²')
    print('old pale area',round(old.area,3),'m²')
    output.write_bytes(zlib.compress(result,9))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,default=WEB/'tomasskaNorth/paving.bin')
    build(parser.parse_args().out)
