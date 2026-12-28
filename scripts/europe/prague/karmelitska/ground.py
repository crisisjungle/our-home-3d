"""South continuation of the two tracks from the square. Run from the
external Prague survey folder, with grading/tram26.png and ZPS/OPL data.
All elevation data are inherited from the current city triangles.
"""
import argparse
from pathlib import Path
import sys
import struct
import zlib
from collections import defaultdict

import numpy as np
import shapely as sh
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from mala_floor import nearest,triangulate,ribbons
from mala_rails import fitted,normals,GAUGE,HEAD
from mala_terrain import patch
from mala_zps import rows
from setts import paving_uv
from crossing import courses
from mostecka_grade import regions as mostecka

LIMIT=(-571.94,-123.597,-539.25,-38.9)
KEYS=['track','lane','checker','broad','pale','kerb','kerbFace','arcFloor','paleRim','mosaic','curve']

# Relative to mala_railways.json station. Fit orthophoto steel glints
# 5 cm/px; where only one rail is legible, use its nominal head centre.
# The bright line between the two tracks at s>238 on the right is paint.
OFFSETS=[
    [(199.5,-.06),(202.5,-.16),(205.5,-.18),(208.5,-.16),(211.5,-.06),
     (214.5,.12),(217.5,.22),(220.5,.30),(223.5,.30),(226.5,.30),(229.5,.26),
     (235.5,.26),(238.5,.28),(241.5,.32),(247.5,.35),(256.5,.32)],
    [(199.5,-.23),(202.5,-.16),(205.5,-.06),(208.5,.06),(214.5,.254),
     (217.5,.20),(220.5,.14),(223.5,.14),(226.5,.18),(229.5,.26),(232.5,.34),
     (238.5,.39),(245.,.448),(254.,.46)]]
TEST=[[(232.5,.26),(244.5,.34),(250.5,.34),(253.5,.34)],[(217.5,.26),(220.5,.22),(223.5,.14),(226.5,.22),(229.5,.22)]]

def axis(i):
    original,f=fitted(i)
    s=np.arange(180.,263.01,.25)
    a,d=np.array(OFFSETS[i]).T
    correction=np.interp(s,np.r_[190.,a],np.r_[0.,d])
    def smooth(a):
        return np.convolve(np.pad(a,9,'edge'),np.hanning(19)/9,mode='valid')
    traced=f(s)+normals(f(s,1))*smooth(correction)[:,None]
    blend=np.clip((s-194.)/4.,0.,1.)
    blend=(blend**2*(3-2*blend))[:,None]
    g=CubicSpline(s,original(s)*(1-blend)+traced*blend)
    h,v=np.array(TEST[i]).T
    err=np.sum((g(h)-f(h))*normals(f(h,1)),axis=1)-v
    assert np.max(abs(err))<.103
    assert np.linalg.norm(g(194)-original(194))<.0001
    print('centre',i,'comparison cm',np.round(100*err,2))
    return g

def strips(road):
    f,g=axis(0),axis(1)
    a=np.arange(194.,259.,.38)
    b=a.copy()
    for _ in range(6):b=nearest(g,b,f(a))
    assert np.all(np.diff(b)>.2)
    p=f(a);q=g(b)
    separation=np.linalg.norm(p-q,axis=1)
    print('track spacing',separation.min(),separation.max())
    assert np.min(separation)>2.58
    m=(p+q)*.5
    left=p-1.7*normals(f(a,1))
    right=q+1.66*normals(g(b,1))
    out=[]
    for num,(l,r,c,h,s)in enumerate([(left,m,f,p,a),(m,right,g,q,b)]):
        # Continue sett courses at the same longitudinal density.
        prior=fitted(num)[0]
        init=np.arange(4,s[0],.32)
        length=np.linalg.norm(np.diff(prior(np.r_[init,s[0]]),axis=0),axis=1).sum()
        tree=cKDTree(h)
        arc=length+np.r_[0,np.cumsum(np.linalg.norm(np.diff(h,axis=0),axis=1))]
        def uv(xz,F=c,basis=s,lookup=tree,dist=arc):
            t=basis[lookup.query(xz)[1]]
            for _ in range(3):t=nearest(F,t,xz)
            return np.c_[np.sum((xz-F(t))*normals(F(t,1)),axis=1),np.interp(t,basis,dist)]
        polys=sh.polygons(np.stack([l[:-1],l[1:],r[1:],r[:-1]],axis=1))
        assert sh.is_valid(polys).all()
        out.append(('track',triangulate(sh.intersection(polys,road)),uv))
        # Clip only along the ends. Any side cut through a steel head
        # signals an incorrectly aligned track or a changed island.
        for side in [-1,1]:
            steel=h+normals(c(s,1))*side*(GAUGE*.5+HEAD)
            part=sh.LineString(steel).intersection(sh.box(-572,-123,-539,-39.15))
            assert part.difference(road.buffer(.005)).length<.011,(num,side,part.difference(road).wkt)
    return sh.Polygon([*left,*right[::-1]]).intersection(road),out

def bend():
    # At 270/3 the projection on the bare ground contains the turret's
    # roof. Join the two existing covers exactly at the open west arch.
    box=(-543.73,-127.54,-536.556,-119.856)
    rows270={i:sh.force_2d(g) for k,i,g,t in rows('OPL',box,{'road','walk','wallhouse'})}
    floor=rows270[1000424557447]
    foot=rows270[1000424557487]
    road=rows270[1000424557482]
    prior=mostecka()[0]
    gap=sh.box(box[0],box[1],box[2],LIMIT[1])
    apron=foot.intersection(gap).difference(prior)
    curb=apron.intersection(road.boundary.buffer(.217,join_style='mitre'))
    xz=np.array([-539.632,-126.289])
    v=np.array([-5.941,26.713])
    v=v/np.linalg.norm(v)
    normal=v[::-1]*[-1,1]
    extent=sh.Polygon([xz+v*u+normal*d for u,d in [
        (-1.23,.09),(5.842,.09),(5.842,-1.239),(4.435,-2.973),(-1.23,-2.973)]])
    aisle=extent.intersection(floor).difference(prior)
    assert prior.intersection(aisle.union(apron)).area<1e-6
    def uv(p):
        a,d=((p+[487.83,118.96])@np.array([[-49.12,-7.62],[-7.62,49.12]])/np.hypot(49.12,7.62)).T
        return np.column_stack(((a-d*.58)/.678,(a*.625+d)/.713))
    edge=sh.line_merge(sh.boundary(sh.intersection(foot,sh.box(*box))))
    print('270/3 elbow',round(aisle.area,3),'walk',round(apron.area,3))
    return [('arcFloor',triangulate(aisle),uv),
            ('broad',triangulate(apron.difference(curb)),lambda p:((p+[549.69,77.36])@np.array([[.997,.077],[-.077,.997]]))/.996),
            ('kerb',triangulate(curb),lambda p:np.c_[sh.line_locate_point(edge,sh.points(p))/3.37,sh.distance(road.boundary,sh.points(p))/.217])]
def split_head(geometry,pad,head):
    # The crossing itself is flush. Stop the increase in kerb relief
    # before the first pedestrian stripe, with matching seam vertices.
    front=geometry.intersection(head)
    middle=front.intersection(sh.box(-564,-69.75,-560,-69.0024))
    end=front.difference(middle)
    other=geometry.difference(front)
    return [other,middle,end]

def blocks():
    area=sh.box(*LIMIT)
    records=list(rows('OPL',LIMIT,{'road','walk'}))
    road=sh.union_all([sh.force_2d(g) for k,i,g,t in records if k=='road']).intersection(area)
    walk={i:sh.force_2d(g).intersection(area) for k,i,g,t in records if k=='walk'}
    former=ribbons(road)[0]
    track,out=strips(road)
    lane=road.difference(sh.union_all([former,track]))
    out.append(('lane',triangulate(lane),paving_uv))
    pad=walk[1000424557488]
    west=sh.union_all([walk[1000423761706],walk[1000424557480],walk[1000277368134]])
    east=walk[1000424557487]
    foot=sh.union_all([pad,east,west])
    curb=foot.intersection(road.boundary.buffer(.217,join_style='mitre'))
    head=pad.intersection(sh.box(-564,-69.75,-560,-66.8))
    kr=next(g for k,i,g,t in rows('KR',LIMIT,{'curbs'}) if i==100021742043)
    assert sh.force_2d(kr).difference(pad.boundary.buffer(.0002)).length<1e-5
    # The three bands in V85 and V157 have different stones.
    bead=pad.intersection(road.boundary.buffer(.343,join_style='mitre')).difference(curb)
    bead=bead.intersection(head)
    out.append(('paleRim',triangulate(split_head(bead,pad,head)),lambda p:(p+[561,70])/.791))
    angle=np.array([[.97661,.21502],[-.21502,.97661]])
    out.append(('checker',triangulate(west.difference(curb)),
                lambda p:((p+[566.716,73.315])@angle)/.637))
    out.append(('broad',triangulate(east.difference(curb)),
                lambda p:((p+[549.69,77.36])@np.array([[.997,.077],[-.077,.997]]))/.996))
    out.append(('pale',triangulate(split_head(pad.difference(curb).difference(bead),pad,head)),lambda p:(p+[561,70])/.734))
    lines=sh.get_parts(sh.line_merge(foot.boundary))
    tree=sh.STRtree(lines)
    def strip_uv(p):
        pts=sh.points(p)
        return np.c_[sh.line_locate_point(lines[tree.nearest(pts)],pts)/3.37,sh.distance(road.boundary,pts)/.217]
    out.append(('kerb',triangulate(split_head(curb,pad,head)),strip_uv))
    q=patch().raw
    n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])
    high=(np.linalg.norm(n[:,::2],axis=1)>=.36*np.abs(n[:,1]))&(np.linalg.norm(n,axis=1)>1e-7)
    risers=q[high]
    risers=risers[sh.contains_xy(curb.buffer(.122),*risers[:,:,::2].mean(1).T)]
    out.append(('kerbFace',risers,None))
    print('m²',dict(zip(['ground','new tracks','walk','clock island','kerbs'],[round(g.area,2)for g in [road,track,foot,pad,curb]])))
    return out

def crossing():
    # 100021466311 was surveyed on 9 March 2008, shortly after V28.
    # 1000423761710, the occupied track ribbons, Mostecká and the west
    # part of 9731 are built separately. Keep all their seams intact.
    box=(-548.349,-146.326,-531.207,LIMIT[1])
    rec={i:sh.force_2d(g) for k,i,g,t in rows('OPL',(-558.,*box[1:]),{'road','walk'})}
    window=sh.box(*box)
    road=sh.union_all([rec[1000423761736],rec[1000424557482]])
    previous=mostecka()[0]
    track,curves=ribbons(road)
    foot=rec[1000423769731].intersection(window).difference(previous)
    lane=road.intersection(window).difference(previous).difference(track)
    for other in [track,previous,rec[1000423761710]]:
        assert other.intersection(sh.union_all([foot,lane])).area<1e-6
    edge=sh.line_merge(sh.boundary(foot))
    curb=foot.intersection(road.boundary.buffer(.217,join_style='mitre'))
    margin=foot.intersection(road.boundary.buffer(.364,join_style='mitre')).difference(curb)
    mosaic=foot.difference(sh.union_all([curb,margin]))
    steep=patch().raw
    n=np.cross(steep[:,1]-steep[:,0],steep[:,2]-steep[:,0])
    high=(np.linalg.norm(n[:,::2],axis=1)>=.36*np.abs(n[:,1]))&(np.linalg.norm(n,axis=1)>1e-7)
    steep=steep[high]
    mid=steep[:,:,::2].mean(1)
    risers=steep[sh.contains_xy(curb.buffer(.116).intersection(window),*mid.T)]
    def kerb_uv(p):
        points=sh.points(p)
        return np.c_[sh.line_locate_point(edge,points)/3.37,sh.distance(road.boundary,points)/.217]
    # Use the same UV chart as the actual steel ribbons. Split the two
    # banks before interpolation so their different arc lengths cannot
    # shear the joint beside the track. Subdivide long terrain faces.
    banks=[]
    for shape in sh.get_parts(lane):
        if shape.area<1e-6:continue
        rigid=sh.get_coordinates(shape)
        bank=int(curves[0][1](rigid)[:,0].mean()>0)
        coords=curves[bank][1]
        assert np.min(abs(coords(rigid)[:,0]))>1.5
        left,top,right,bottom=shape.bounds
        xx,zz=np.mgrid[left:right:.85,top:bottom:.85]
        cells=sh.box(xx,zz,xx+.85,zz+.85).ravel()
        faces=triangulate(sh.intersection(cells,shape))
        banks.append(('curve',faces,coords))
    assert len(banks)==2
    print('V28 m²',dict(zip(['mosaic','margin','curb','road'],
        [round(a.area,3)for a in [mosaic,margin,curb,lane]])))
    return [('mosaic',triangulate(mosaic),courses),('kerb',triangulate(curb),kerb_uv),
        ('kerbFace',risers,None),('pale',triangulate(margin),lambda p:(p+[539.,140.])/.746),
        *banks]

def write(out):
    entries=defaultdict(list)
    for key,q,fn in blocks()+bend()+crossing():
        p=q.reshape(-1,3)
        uv=fn(p[:,::2]) if fn else np.c_[(p[:,0]+p[:,2]*.42)/3.37,p[:,1]/.217]
        entries[key].append(np.column_stack((p,uv)))
    data=bytearray()
    for key in KEYS:
        a=np.concatenate(entries[key])
        assert np.isfinite(a).all()
        pos,idx=np.unique(a.round(6).astype('<f4'),axis=0,return_inverse=True)
        assert 0<len(pos)<65536
        t=idx.reshape(-1,3)
        t=t[np.all(np.diff(np.sort(t,axis=1),axis=1)>0,axis=1)]
        print(key,len(pos),len(t))
        data.extend(struct.pack('<II',len(pos),t.size))
        data.extend(pos.tobytes())
        data.extend(t.astype('<u2').tobytes())
        while len(data)%4:data.append(0)
    out.write_bytes(zlib.compress(data,9))
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    write(parser.parse_args().out)
