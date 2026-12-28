"""Clip Malostranské náměstí platform surfaces against original city faces.

OPL 2026-11-30 classifies both platforms as Chodník, not Nástupiště.
The physical tram alignment is measured separately. No simulated grade,
vehicle, rail projection onto houses or second kerb is added here.
"""
from collections import defaultdict
import struct,zlib
import numpy as np
import shapely as sh
from scipy.spatial import cKDTree
from mala_zps import rows
from mala_rails import fitted,normals
from mala_survey import TEMP,BASE
from mala_terrain import patch
from mostecka_grade import regions

# Checker frequencies on the axes X (east) and Z (south). The two image
# diagonals run at approximately 2.26 cycles/m. Fractions are registered
# at X=-510 and Z=-175. See mala_phase.py for the independent fits.
COURSES={
    'W':([1.5975,.1235,-.1189,1.6048],[.096,-.098]),
    'W1':([1.5828,.1200,-.1274,1.5959],[-.295,.043]),
    'W2':([1.5882,.1099,-.1118,1.5921],[-.312,-.066]),
    'C':([1.4057,.7603,-.7571,1.4122],[.412,-.109]),
    'E1':([1.5829,.1191,-.1253,1.5954],[-.453,-.065]),
    'E2':([1.5849,.1218,-.1286,1.5973],[-.400,-.146]),
    'E3':([1.5869,.1151,-.122,1.5963],[-.244,-.054]),
    'T':([1.6028,.1202,-.1126,1.6001],[.237,-.228])}
def course(k):
    matrix,phases=COURSES[k]
    u,v=phases
    uv=np.array(matrix).reshape(2,2)
    return lambda p:(p+[510.,175.])@uv.T+[(u+v)/2,(u-v)/2]

def nearest(f,s,p):
    q=f(s)
    v=f(s,1)
    return s+np.sum((p-q)*v,axis=1)/(np.sum(v*v,axis=1)-np.sum((p-q)*f(s,2),axis=1))

def ribbons(road):
    f=fitted(0)[0];g=fitted(1)[0]
    a=np.arange(4.,204.1,.32)
    b=a.copy()
    for _ in range(5):b=nearest(g,b,f(a))
    assert np.all(np.diff(b)>.18)
    p=f(a);q=g(b)
    mid=(p+q)*.5
    # The wider strip ends at the pavement. The parallel lane is separate.
    # Shared centre vertices avoid slivers between two arcs of unequal radii.
    left=p-normals(f(a,1))*np.interp(a,[12,38,60,127,147,176,205],[1.50,1.91,2.48,2.5,2.36,1.71,1.69])[:,None]
    right=q+normals(g(b,1))*np.interp(b,[12,32,50,72,115,133,152,180,205],[1.44,1.72,1.83,2.24,2.24,2.02,1.84,1.62,1.66])[:,None]
    edge=sh.Polygon([*left,*right[::-1]])
    assert edge.is_valid
    result=[]
    for l,r,m,h,values in [(left,mid,f,p,a),(mid,right,g,q,b)]:
        polygons=sh.polygons(np.stack([l[:-1],l[1:],r[1:],r[:-1]],axis=1))
        assert sh.is_valid(polygons).all()
        # Geodesic station based on traced length, not the spline parameter.
        length=np.r_[0,np.cumsum(np.linalg.norm(np.diff(h,axis=0),axis=1))]
        tree=cKDTree(h)
        def coords(xz,axis=m,points=h,basis=values,look=tree,arc=length):
            s=basis[look.query(xz)[1]]
            for _ in range(3):s=nearest(axis,s,xz)
            t=axis(s)
            u=np.sum((xz-t)*normals(axis(s,1)),axis=1)
            return np.c_[u,np.interp(s,basis,arc)]
        result.append((sh.intersection(road,polygons),coords))
    return edge.intersection(road),result

def by_line(geo,p0,p1,below=True):
    p0=np.array(p0);p1=np.array(p1)
    v=(p1-p0)/np.linalg.norm(p1-p0)
    a=p0-300*v;b=p0+300*v
    w=300*np.array([-v[1],v[0]])*(1 if below else -1)
    return geo.intersection(sh.Polygon([a,b,b+w,a+w]))

def triangulate(source,max_grade=.36):
    face=patch()
    src=np.atleast_1d(source)
    idx,j=face.look.query(src,predicate='intersects')
    ok=np.linalg.norm(face.dy[j],axis=1)<max_grade
    idx=idx[ok];j=j[ok]
    clips=sh.intersection(face.polys[j],src[idx])
    keep=sh.area(clips)>1e-8
    clips=clips[keep];j=j[keep]
    if not len(j):return np.empty((0,3,3))
    tris,owners=sh.get_parts(sh.constrained_delaunay_triangles(clips),return_index=True)
    xz=sh.get_coordinates(tris).reshape(-1,4,2)[:,:3]
    owners=j[owners]
    y=np.sum(xz*face.dy[owners,None],axis=2)+face.intercept[owners,None]
    q=np.stack([xz[...,0],y,xz[...,1]],axis=-1)
    rev=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])[:,1]<0
    q[rev]=q[rev,::-1]
    return q

def geometry():
    rec=list(rows('OPL',kinds=['road','walk']))
    road=sh.union_all([g for k,i,g,t in rec if k=='road'])
    walk={i%10000:g for k,i,g,t in rec if k=='walk'}
    old=regions()[0]
    reserve,rails=ribbons(road)
    out=[]
    for stripes,coords in rails:
        out.append(('track',triangulate(stripes),coords))
    print('tram',round(reserve.area,3),'road overlap at Mostecká',round(reserve.intersection(old).area,3))
    # Asphalt roadway east of the curved platform. Stop before the area
    # already restored below the arcades of Malostranské náměstí.
    lanes=sh.Polygon([(-501.49,-203.05),(-498.45,-208.12),(-495.1,-213),(-487.5,-212.2),
       (-484.6,-205),(-488,-180),(-489.5,-155),(-489.5,-141),(-499,-130),(-505,-129.4),
       (-521.6,-136.72),(-509.1,-144),(-502.43,-155),(-501.5,-170)])
    area=road.intersection(lanes).difference(reserve).difference(old)
    out.append(('lane',triangulate(area),lambda p:(p@np.array([[-.071,-.997],[.997,-.071]]))/[2.84,1.76]))
    west=walk[9731].intersection(sh.Polygon([(-522,-221.6),(-500.8,-219.1),(-500,-174),(-510,-142),
        (-531,-141),(-528,-154),(-525,-174),(-517.22,-175.94),(-515.7,-186.9),(-513.72,-210)]))
    west=west.difference(old)
    boards=walk[7493].difference(old)
    east=walk[6360].intersection(sh.Polygon([(-496,-201.1),(-481,-200.4),(-483,-184.6),(-494,-185.9)]))
    footprint=sh.union_all([west,boards,east])
    boundary=road.boundary
    kerb=footprint.intersection(boundary.buffer(.223,cap_style='flat',join_style='mitre'))
    parts=[]
    for key,walk0 in [('W',west),('E',boards),('T',east)]:
        slab=walk0.difference(kerb)
        if key=='W':
            cut=by_line(slab,[-518.7,-168.29],[-513.3,-166.12])
            north=slab.difference(cut)
            tactile=by_line(north,[-518.68,-169.24],[-513.3,-167.23])
            far=by_line(north,[-516,-201.5],[-502,-200.3],False)
            upper=north.difference(far).difference(tactile)
            first=by_line(upper,[-516,-184.2],[-502,-183.1],False)
            extension=tactile.intersection(sh.box(-530.,-180.,-518.6,-156.))
            cut=cut.union(extension)
            tactile=tactile.difference(extension)
            parts+=[('W',far),('W1',first),('W2',upper.difference(first)),('C',cut)]
            out.append(('pale',triangulate(tactile),lambda p:p@np.array([[.997,-.076],[.076,.997]])/.734))
        elif key=='E':
            first=by_line(slab,[-514,-186],[-502,-185.1],False)
            bend=by_line(slab,[-514,-159.7],[-502,-158.8])
            parts+=[('E1',first),('E2',slab.difference(first).difference(bend)),('E3',bend)]
        else:parts.append(('T',slab))
    for key,p in parts:out.append(('checker',triangulate(p),course(key)))
    def edge_uv(pts):
        pt=sh.points(pts)
        line=sh.line_merge(footprint.boundary)
        seg=sh.get_parts(line)
        q=seg[sh.STRtree(seg).nearest(pt)]
        return np.c_[sh.line_locate_point(q,pt)/3.37,sh.distance(boundary,pt)/.223]
    out.append(('kerb',triangulate(kerb),edge_uv))

    # Vertical faces including the lip itself already exist in the survey.
    # The zero-area side has to be kept, not cut in horizontal coordinates.
    q=patch().raw
    n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])
    m=(np.linalg.norm(n[:,::2],axis=1)>=.36*np.abs(n[:,1]))&(np.linalg.norm(n,axis=1)>1e-7)
    risers=q[m]
    m=sh.contains_xy(footprint.buffer(.086),*risers[:,:,::2].mean(1).T)
    risers=risers[m]
    out.append(('kerbFace',risers,None))
    from letenska_floor import extend
    extend(out,road,walk,reserve,area,footprint,triangulate,course)
    print('verticals',len(risers),'zones',len(parts),'road',round(area.area,3),'platforms',round(footprint.area,3))
    return out

def write():
    arrays=defaultdict(list)
    for name,faces,fn in geometry():
        points=faces.reshape(-1,3)
        if not len(points):continue
        uv=fn(points[:,::2]) if fn else np.c_[(points[:,0]+.42*points[:,2])/3.37,points[:,1]/.223]
        t=np.column_stack([points,uv])
        assert np.isfinite(t).all()
        arrays[name].append(t)
    buf=bytearray()
    for label in ['track','lane','checker','pale','kerb','kerbFace','portico','broad','boxes','tomRoad']:
        a=np.concatenate(arrays[label],axis=0)
        p,ind=np.unique(np.round(a,6).astype('<f4'),axis=0,return_inverse=True)
        assert 0<len(p)<65536
        ind=ind.reshape(-1,3)
        iv=np.sort(ind,axis=1)
        ind=ind[np.all(np.diff(iv,axis=1)!=0,axis=1)]
        print(label,len(p),len(ind),p.min(0).round(2),p.max(0).round(2))
        buf.extend(struct.pack('<II',len(p),ind.size))
        buf.extend(p.tobytes())
        buf.extend(ind.astype('<u2').tobytes())
        while len(buf)%4:buf.append(0)
    (BASE/'surface.bin').write_bytes(zlib.compress(buf,9))
if __name__=='__main__':write()
