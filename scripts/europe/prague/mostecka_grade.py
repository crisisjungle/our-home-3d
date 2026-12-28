"""Fit the Mostecká paving to Prague's measured terrain, including kerb faces.

Run with NumPy and Shapely >= 2.1. Source is the existing, quantised city
mesh. Do not add an artificial step to the footpath: the survey already
contains the lip, the exposed edge and the curved returns at each alley.
"""
from collections import defaultdict
from pathlib import Path
import json
import math
import struct
import zlib

import numpy as np
import shapely as shp

BASE=Path(__file__).resolve().parents[3]/'web/europe/prague'
OUT=BASE/'mostecka'
KEYS=('setts','saxonGrid','diamond','cross','kerb','arcFloor','laneBlocks','laneLozenge','laneLight')


def terrain(bounds=(-543,-149,-327,-57)):
    data=zlib.decompress((BASE/'data/city.bin').read_bytes())
    size,=struct.unpack_from('<I',data)
    origin=(size+7)&~3
    desc=json.loads(data[4:4+size])['meshes']['terrain']
    positions=np.frombuffer(data,dtype='<i2',count=desc['count']*3,offset=origin+desc['pos'])
    points=positions.reshape(3,-1).cumsum(axis=1,dtype=np.int16).T
    points=points/[desc['scale'],100,desc['scale']]
    indices=np.frombuffer(data,dtype='<u4',count=desc['length'],offset=origin+desc['ind'])
    faces=points[indices.cumsum(dtype=np.uint32).reshape(-1,3)]
    x0,z0,x1,z1=bounds
    return faces[(faces[:,:,0].min(1)<x1)&(faces[:,:,0].max(1)>x0)&
                 (faces[:,:,2].max(1)>z0)&(faces[:,:,2].min(1)<z1)]


# X,Z in the same frame as city.bin. Follow the top edge of each survey
# breakline. An open end denotes the actual return into the adjoining lane.
NORTH_W=[
    (-499.2,-132.55),(-499.5,-131.75),(-499.45,-131.05),(-499.1,-130.1),(-498.6,-129.2),
    (-497.9,-128.6),(-481.05,-124.05),(-466.1,-119.5),(-445.15,-113.35),(-439.5,-111.65),
    (-438.9,-111.55),(-438.25,-111.5),(-437.65,-111.55),(-437.05,-111.6),(-436.45,-111.75),
    (-435.9,-111.95),(-435.35,-112.2),(-434.85,-112.5),(-434.4,-112.85),(-433.95,-113.2),
    (-433.45,-113.7),(-433.05,-114.3),(-432.65,-114.9),(-432.3,-115.5),(-432.05,-116.15)]
NORTH_E=[
    (-429.3,-110.35),(-429.15,-110),(-429,-109.65),(-428.75,-109.25),(-428.5,-108.9),
    (-428.2,-108.6),(-427.8,-108.3),(-427.4,-108.1),(-427,-107.9),(-426.55,-107.75),
    (-418.25,-105.75),(-402.65,-101.5),(-388.55,-97.55),(-376.2,-94.05),(-366.05,-91.15),
    (-352.55,-88.7),(-346.85,-89.65),(-342.75,-90.15),(-341.75,-90.4),(-341.1,-90.8),
    (-340.65,-91.55)]
SOUTH_W=[(-486.4,-118.65),(-478.95,-116.15),(-475.65,-115),(-475.65,-111.3)]
SOUTH_C=[(-472.5,-110.3),(-470.8,-113.35),(-454.4,-107.9),(-441.65,-103.9),
         (-432.2,-101.15),(-432.93,-97.65)]
SOUTH_B=[(-429.6,-97.25),(-428.7,-100.05),(-424.35,-98.7),(-408.45,-93.7),
         (-391.05,-88.25),(-388.45,-87.15),(-387.1,-86.2),(-386.9,-85.75),
         (-386.7,-85.3),(-386.6,-84.85),(-386.6,-84.4),(-386.7,-83.65),(-386.85,-83.3)]
SOUTH_E=[(-383.7,-81.5),(-383.35,-82.3),(-383.05,-83.05),(-382.85,-83.55),
         (-382.55,-83.95),(-382.2,-84.30),(-381.8,-84.65),(-381.4,-84.85),
         (-381.05,-85),(-380.6,-85.1),(-379.25,-84.85),(-367.6,-82.8),
         (-362.25,-82.45),(-340.9,-79.3),(-338.15,-78.95),(-329,-78.5)]
# The west corner is a continuous run of arcades. The street edge runs
# directly beneath its projecting outer wall.
ARC=[(-537.75,-127.35),(-522.85,-125.35),(-515.05,-124.25),(-499.8,-121.35),(-491.65,-120),(-490.4,-119.7),(-486.4,-118.65)]
RELIEF=[(-537.75,-138.0),(-524.55,-135),(-523.7,-134.8),(-522.25,-134.9),(-520.55,-135.05),
        (-516.1,-136.15),(-511.8,-137.75),(-510.1,-138.6),(-508.65,-139.7),(-506.8,-141.4)]
UPPER=[(-537.75,-137.5),*RELIEF[1:3],(-519,-134.65),(-499.5,-132.11),(-489,-130),
       (-488.44,-128.25),(-467.07,-122.4),(-449.86,-118.59),(-432.31,-115.9),
       (-429.3,-110.55),(-427.98,-110.48),(-417.59,-107.47),(-407.43,-104.56),
       (-395.35,-101.24),(-394.97,-101.85),(-387.38,-99.53),(-380.76,-97.55),
       (-375.48,-96.14),(-364.59,-93.23),(-361.83,-92.55),(-358.88,-91.08),
       (-353.68,-90.11),(-348.11,-90.49),(-340.47,-91.5),(-337.45,-84.57),(-329.,-83.78)]
LOWER=[(-537.75,-126.4),(-522.46,-124.19),(-507.27,-121.83),(-487.83,-118.76),
       (-486.8,-113.25),(-483.24,-112.5),(-475.85,-111.16),(-471.63,-110.32),
       (-464.57,-108.01),(-460.26,-106.59),(-452.31,-103.96),(-441.83,-100.52),
       (-421.41,-94.25),(-406.72,-89.78),(-394.4,-86.03),(-387.35,-83.87),
       (-382.53,-82.52),(-338.18,-76.75),(-329,-77.27)]


def painted():
    """Visible outlines transcribed from IPR 2023 textured mesh, 5 cm/sample."""
    def trace(x0,z0,line):
        for a,b,c,d in line:
            yield shp.LineString([(x0+a*.05,z0+b*.05),(x0+c*.05,z0+d*.05)]).buffer(.0515,cap_style='square')
    yellow=shp.union_all(list(trace(-480,-120.95,[
        (80,112,90,81),(90,81,135,134),(135,134,203,114),(203,114,193,144)])))
    white=list(trace(-480,-120.95,[(430,176,449,181),(437,187,485,235),(473,216,519,218),(523,241,534,215),(534,215,551,220)]))
    white+=list(trace(-447,-109.2,[
        (0,29,41,59),(0,51,65,47),(72,82,83,43),(91,85,171,78),(96,56,166,106),
        (177,117,192,73),(188,76,203,81),(199,87,271,131),(194,115,278,111),
        (283,111,292,112),(283,146,296,111),(359,152,382,143),(377,174,389,140),(397,142,411,147),
        (401,155,469,196),(395,180,471,176),(476,206,490,169),(489,171,503,175),
        (501,182,558,222),(498,205,562,201),(571,234,579,200)]))
    # The zebra crossing opposite the arcade survives in both the 3-D
    # aerial survey and the summer orthophoto. Its bars follow the grade.
    for j in range(9):
        a=(-520.43-.131*j,-134.77+.997*j)
        white.append(shp.LineString([a,(a[0]+3.99,a[1]+.496)]).buffer(.235,cap_style='flat'))
    white+=list(trace(-545,-147,[
        (573,231,535,226),(527,225,491,222),(397,237,356,243),(356,243,385,225),
        (434,363,455,365),(462,367,472,369),(544,380,562,389),(579,396,590,399),
        (679,409,709,408),(723,406,742,402),(782,397,801,388),(825,378,840,367),
        (857,348,870,335),(885,323,905,302)]))
    return yellow,shp.union_all(white)


def regions():
    whole=shp.Polygon(UPPER+LOWER[::-1])
    def station(u,d):
        k=math.hypot(49.12,7.62)
        return (-487.83+(-49.12*u-7.62*d)/k,-118.96+(-7.62*u+49.12*d)/k)
    # The original city orthophoto sees the roof above this covered
    # footway. Project the measured paving over the original walk mesh.
    sheltered=shp.Polygon([station(u,d) for u,d in [
        (-2.26,2.05),(-1.95,-.192),(-.18,-.24),(49.87,-.33),(49.87,5.44),(-2.4,5.44)]])
    whole=whole.union(sheltered)
    assert whole.is_valid
    areas=[]
    walks=shp.Polygon()
    for lip,side in [(NORTH_W,-1),(NORTH_E,-1),(SOUTH_W,1),(SOUTH_C,1),(SOUTH_B,1),(SOUTH_E,1)]:
        edge=shp.LineString(lip)
        panel=shp.Polygon(lip+[(lip[-1][0],side*200),(lip[0][0],side*200)]).buffer(0).intersection(whole)
        panel=panel.difference(sheltered)
        lip_area=panel.intersection(edge.buffer(.238,cap_style='flat',join_style='mitre'))
        areas.append(('kerb',lip_area,0,edge))
        walks=walks.union(panel)
        if side<0:
            layout=[(-500,-450.,'diamond'),(-450.,-432.06,'cross'),(-432.06,-354,'diamond'),(-354,-340,'cross')]
        else:
            layout=[(-488,-456.8,'arcFloor'),(-456.8,-432.11,'cross'),(-432.11,-404.49,'saxonGrid'),
                    (-404.49,-394.02,'cross'),(-394.02,-386.51,'diamond'),
                    (-383.91,-337.97,'saxonGrid'),(-337.97,-327.8,'kerb')]
        for a,b,key in layout:
            part=panel.difference(lip_area).intersection(shp.box(a,-170,b,-65))
            if part.area>1e-7:areas.append((key,part,0,None))
    areas.append(('arcFloor',sheltered,0,None))
    # Small edge fragments not assigned a sample retain the carriageway.
    walks=shp.union_all([row[1] for row in areas])
    road=whole.difference(walks)
    yellow,white=painted()
    for ink,area in [(-1,yellow),(1,white)]:
        areas.append(('setts',road.intersection(area),ink,None))
        road=road.difference(area)
    areas.append(('setts',road,0,None))
    area=sum(q.area for key,q,_,_ in areas)
    assert abs(area-whole.area)<.003,(whole.area,area)

    # Return into Lázeňská to the far end of the Saxon wing. Each curb
    # follows the high breakline of the IPR terrain. Retain the adjoining
    # street's triangular apron where it already covers the intersection.
    side=shp.Polygon([(-387.35,-84.07),(-394.56,-65.4),(-397.02,-58.91),
                      (-390.35,-58.99),(-382.53,-82.72),(-383.11,-83.14)])
    side=side.difference(whole)
    whole=whole.union(side)
    strips=[
        ('laneLight',[(-386.85,-83.3),(-390.35,-74.1),(-393.35,-66.3),(-395.25,-61.2),
                      (-396.05,-59.),(-396.25,-58.)],[(-399,-57.),(-399,-87.)]),
        ('laneLozenge',[(-383.35,-82.3),(-383.7,-81.5),(-387.1,-71.1),(-390.55,-60.55),
                        (-391.35,-58.)],[(-380.,-57.),(-380.,-87.)]),
    ]
    carriage=side
    for detail,lip,close in strips:
        edge=shp.LineString(lip)
        slab=side.intersection(shp.Polygon(lip+close).buffer(0))
        kerb=slab.intersection(edge.buffer(.231,cap_style='flat',join_style='mitre'))
        areas.append(('kerb',kerb,0,edge))
        areas.append((detail,slab.difference(kerb),0,None))
        carriage=carriage.difference(slab)
    areas.append(('laneBlocks',carriage,0,None))
    area=sum(q.area for key,q,_,_ in areas)
    assert abs(area-whole.area)<.003,(whole.area,area)
    return whole,areas


def frame(x,z):
    # Match the two long axes over a short transition at Lázeňská. The
    # continuous integral avoids a phase jump over the bend in the road.
    a=x+382.53
    t=min(1,max(0,(a+3.)/6.))
    rot=.284-.14*t
    prefix=.284*a-.14*(3.*t*t+max(0,a-3.))
    b=x+486.
    t=min(1,max(0,(b+3.)/6.))
    prefix+=.125*(3.*t*t+max(0.,b-3.)-b)
    rot-=.125*(1.-t)
    return a,(z+90.85)-prefix,rot


def surface(key,x,y,z,edge,steep,ink):
    a,w,yaw=frame(x,z)
    u=a*1.035+w*yaw
    v=-w*.965
    light=.86
    if key=='setts':
        u,v=u/3.31,v/2.86
        light=.771 if abs(w)>3.06 else .852
    elif key=='saxonGrid':
        depth=(z+82.72-.131*a) if x>-384 else (z+82.56-.305*a)
        u,v=u/1.889,.074-depth/1.858
        light=.856
    elif key=='arcFloor':
        if x< -486.:
            k=math.hypot(49.12,7.62)
            ax=(-49.12*(x+487.83)-7.62*(z+118.96))/k
            d=(-7.62*(x+487.83)+49.12*(z+118.96))/k
            light=.886-.242*min(1,max(0,(d-.19)/1.92))
        else:
            ax=-u+106.
            d=-v-1.
            light=.834
        u,v=(ax-d*.58)/.678,(ax*.625+d)/.713
    elif key=='diamond':
        # This photograph already contains the checker and its return.
        u,v=w/.465,u/2.89
        light=.906
    elif key=='cross':
        u,v=u/1.38,v/1.38
        light=.933
    elif key.startswith('lane'):
        along=(z+82.72)*.9494-(x+382.53)*.314
        across=-(x+382.53)*.9494-(z+82.72)*.314
        light=.841
        if key=='laneBlocks':
            u,v=across/2.593,along/1.089
        elif key=='laneLozenge':
            u,v=along/1.472,1.-across/.705
        else:
            u,v=(across-.066*along)/.539,along/.893
    elif key=='kerb':
        if steep:
            u,v=(x+.27*z)/3.37,y/.237
            light=.662
        elif edge is not None:
            point=shp.Point(x,z)
            u,v=edge.project(point)/3.37,edge.distance(point)/.238
            light=.853
        else:
            u,v=u/3.37,v/.238
    return (round(x,5),round(y,5),round(z,5),round(u,5),round(v,5),round(255*light),ink)


def main():
    whole,areas=regions()
    tris=terrain()
    footprints=shp.polygons(tris[:,:,::2])
    tree=shp.STRtree(footprints)
    # Subdivision only controls light interpolation. Every piece remains
    # on its source plane, even at the steep returns outside the cinema.
    spacing=1.36
    lower=np.array(whole.bounds[:2])
    sx,sz=np.meshgrid(np.arange(lower[0],-327,spacing),np.arange(lower[1],whole.bounds[3],spacing))
    cuts=shp.box(sx,sz,sx+spacing,sz+spacing).ravel()
    cuts=cuts[shp.intersects(cuts,whole)]
    tiles=shp.STRtree(cuts)
    polies=defaultdict(list)
    for key,area,ink,edge in areas:
        if area.is_empty:continue
        chosen=tiles.query(area,predicate='intersects')
        small=shp.intersection(cuts[chosen],area)
        i,j=tree.query(small,predicate='intersects')
        plan=shp.intersection(footprints[j],small[i])
        mask=shp.area(plan)>1e-8
        for idx,fragment in zip(j[mask],plan[mask]):
            polies[int(idx)].append((key,ink,edge,fragment))
    points={k:{} for k in KEYS}
    faces={k:[] for k in KEYS}
    def put(key,triangle,edge=None,steep=False,ink=0):
        indices=[]
        for x,y,z in triangle:
            v=surface(key,x,y,z,edge,steep,ink)
            indices.append(points[key].setdefault(v,len(points[key])))
        if len(set(indices))!=3:return
        if np.cross(triangle[1]-triangle[0],triangle[2]-triangle[0])[1]<0: indices.reverse()
        faces[key].append(indices)
    measured=0
    total=0.
    for i in sorted(tree.query(whole,predicate='intersects')):
        tri=tris[i]
        normal=np.cross(tri[1]-tri[0],tri[2]-tri[0])
        if np.linalg.norm(normal)<1e-7:continue
        if np.linalg.norm(normal[::2])>.3*abs(normal[1]):
            # A vertical face has zero footprint and cannot be cut in XZ.
            # Preserve the complete edge triangle, including its short lip.
            if whole.buffer(.05).covers(shp.Point(tri[:,::2].mean(0))):
                put('kerb',tri,steep=True)
                measured+=1
            continue
        for key,ink,edge,part in polies[int(i)]:
            for item in shp.get_parts(shp.constrained_delaunay_triangles(part)):
                if item.area<1e-8:continue
                flat=shp.get_coordinates(item)[:3]
                y=tri[0,1]-((flat-tri[0,::2])@normal[::2])/normal[1]
                put(key,np.column_stack([flat[:,0],y,flat[:,1]]),edge=edge,ink=ink)
                total+=item.area
    data=bytearray()
    for key in KEYS:
        count=len(points[key])
        if not 0<count<65536:raise ValueError((key,count))
        data.extend(struct.pack('<II',count,len(faces[key])*3))
        coords=np.array(list(points[key]))
        data.extend(coords[:,:5].astype('<f4').tobytes())
        data.extend(coords[:,5].astype('u1').tobytes())
        data.extend(coords[:,6].astype('i1').tobytes())
        data.extend(np.asarray(faces[key],dtype='<u2').tobytes())
        while len(data)%4:data.append(0)
        print(key,count,len(faces[key]))
    print('Mapped %.2f of %.2f m² and %d breakline faces'%(total,whole.area,measured))
    (OUT/'paving.bin').write_bytes(zlib.compress(data,9))


if __name__=='__main__':
    main()
