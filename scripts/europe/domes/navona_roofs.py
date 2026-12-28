"""Compile separate roof planes around Piazza Navona from the local survey.

Dimensions are in the Sant'Agnese entrance frame (+Z to the north, +X to
the west). The boundary and the small courts are OSM. Review the 2014 and
2023 Regione Lazio / AGEA flights as *references*, never as albedo. See
surface_checks.py --orthos and comparisons() below. Neither flight is a
height survey. Main eaves are tied to individual street photographs.
"""
import argparse
from dataclasses import dataclass
import json
from math import hypot
from pathlib import Path

import shapely as sh
from shapely.geometry import Point, Polygon, box

ROOT = Path(__file__).resolve().parents[3] / 'web/europe/domes'
BLOCKS = json.loads((ROOT/'blocks.json').read_text())['agnese']
DEST = ROOT/'navona-roofs.json'
# Tinted variants use only the two measured strips from the Eitch eave,
# with flatter renders for the sheltered roof terrace and its stone rim.
COPPI, PALE, OCHRE, RED, TERRACE, STONE, LEAD = range(7)


def ring(vertices, inside=False):
    """Match urban.js. Avoid stand-off between a wall and its replacement roof."""
    v = vertices[:]
    if sh.is_ccw(sh.LinearRing(v)) != inside:
        v.reverse()
    for i in range(len(v)-1, -1, -1):
        if len(v) <= 3:
            break
        x,z = v[i]
        a,b = v[i-1]
        u,t = v[(i+1)%len(v)]
        if abs((x-a)*(t-b) - (z-b)*(u-a)) < .154*hypot(t-b,u-a):
            v.pop(i)
    return v


@dataclass
class Panel:
    area: Polygon
    kind: int
    # Height at (x,z) = y + dx*x + dz*z
    y: float
    dx: float
    dz: float

    def at(self, p):
        return self.y + self.dx*p[0] + self.dz*p[1]


def polys(g):
    if g.is_empty:
        return
    if g.geom_type == 'Polygon':
        if g.area > 1e-8:
            yield g
    elif g.geom_type in ('MultiPolygon','GeometryCollection'):
        for p in g.geoms:
            yield from polys(p)


class Roof:
    def __init__(self, bid, eave, wells=()):
        self.id = str(bid)
        self.base = eave
        self.wells = wells
        rec = BLOCKS[self.id]
        self.area = Polygon(ring(rec['outer']), [ring(h, True) for h in rec['holes']] + list(wells))
        assert self.area.is_valid, (bid,sh.is_valid_reason(self.area))
        self.left = self.area
        self.panels = []

    def cut(self, geometry, kind, y, dx=0., dz=0.):
        geom = box(*geometry) if isinstance(geometry,tuple) else geometry
        for p in polys(self.left.intersection(geom)):
            self.panels.append(Panel(p,kind,y,dx,dz))
        self.left = self.left.difference(geom)

    def deck(self, rect, y, kind=TERRACE):
        self.cut(rect,kind,y)

    def gable(self, rect, axis, y, high, kind=COPPI, ridge=None):
        """axis 0 pitches in X (long ridge facing the piazza), 1 in Z."""
        x,z,u,w = rect
        l,r = (z,w) if axis else (x,u)
        c = (l+r)/2 if ridge is None else ridge
        a,b = (high-y)/(c-l), (y-high)/(r-c)
        self.cut((x,z,u,c) if axis else (x,z,c,w), kind,high-c*a,0 if axis else a,a if axis else 0)
        self.cut((x,c,u,w) if axis else (c,z,u,w), kind,high-c*b,0 if axis else b,b if axis else 0)

    def hip(self, rect, axis, y, high, kind=COPPI, inset=None):
        """Folds meet on the same world-space ridge, with no overlapping skins."""
        if axis:
            x,z,u,w = rect[1],rect[0],rect[3],rect[2]
        else:
            x,z,u,w = rect
        c = (x+u)/2
        end = min(c-x,.44*(w-z)) if inset is None else inset
        assert end>0 and w-z>2*end
        a,b = (high-y)/(c-x), (high-y)/end
        p,q,r,s = (x,z),(u,z),(u,w),(x,w)
        m,n = (c,z+end),(c,w-end)
        for points,offset,dx,dz in [
                ([p,q,m],y-b*z,0,b), ([q,m,n,r],y+a*u,-a,0),
                ([s,r,n],y+b*w,0,-b), ([p,m,n,s],y-a*x,a,0)]:
            if axis:
                dx,dz = dz,dx
                points = [(v,t) for t,v in points]
            self.cut(Polygon(points),kind,offset,dx,dz)


    def range(self, points, depth, y, high, kind=PALE, extension=.14):
        """Follow connected surveyed eaves, mitering the changes in direction.

        The 2-D tangent points from left to right when seen from the street.
        The local inward normal is shared with urban.front(). Mitres make
        adjacent pitches continuous at the bends of the former stadium.
        """
        ends = list(points)
        normals = []
        for (x,z),(u,v) in zip(ends,ends[1:]):
            d = hypot(u-x,v-z)
            normals.append(((v-z)/d,(x-u)/d))
        vectors = [normals[0]]
        for (a,c),(u,v) in zip(normals,normals[1:]):
            k = 1+a*u+c*v
            vectors.append(((a+u)/k,(c+v)/k))
        vectors.append(normals[-1])
        for i,s in [(0,-extension),(-1,extension)]:
            x,z = ends[i]
            u,t = normals[i]
            ends[i] = (x-s*t,z+s*u)
        def p(i,d):
            x,z=ends[i]
            a,c=vectors[i]
            return x+a*d,z+c*d
        mid = depth/2
        for i,(a,c) in enumerate(normals):
            x,z = p(i,mid)
            for lo,hi,sign in [(-.031,mid,1),(mid,depth,-1)]:
                g = Polygon([p(i,lo),p(i+1,lo),p(i+1,hi),p(i,hi)])
                assert g.is_valid,(self.id,i,lo)
                delta=(high-y)/mid*sign
                self.cut(g,kind,high-delta*(x*a+z*c),a*delta,c*delta)

    def finish(self, y=None, kind=TERRACE):
        self.deck((-130,-195,65,195),self.base if y is None else y,kind)
        assert self.left.is_empty
        cells = [p.area for p in self.panels]
        union = sh.union_all(cells)
        missing = union.symmetric_difference(self.area).area
        overlap = sum(p.area for p in cells)-union.area
        assert missing < 1e-5 and overlap < 1e-5, (self.id,missing,overlap)
        return self

    def pack(self):
        # A single vertex pool for facets, mitres and returns. Split all
        # meetings including T-junctions before emitting a vertical face.
        v = {}
        def vertex(p,y):
            assert y>=self.base-.0001, (self.id,p,y,self.base)
            key = (round(p[0],4),round(y,4),round(p[1],4))
            if key not in v:
                v[key] = len(v)
            return v[key]
        faces,edges,walls = [],[],[]
        for p in self.panels:
            # Convex polygons permit full-length channel tiles. Decompose
            # the concave ones without ever crossing a court or a void.
            shapes = ([p.area] if p.area.convex_hull.area-p.area.area < 1e-8
                      else list(polys(sh.constrained_delaunay_triangles(p.area))))
            assert abs(sum(g.area for g in shapes)-p.area.area)<1e-6
            for g in shapes:
                contour = [vertex(q,p.at(q)) for q in g.exterior.coords[:-1]]
                contour = list(dict.fromkeys(contour))
                if len(contour)>=3:
                    faces.append([p.kind,round(p.dx,6),round(p.dz,6),*contour])
        boundaries = [p.area.boundary for p in self.panels]
        # Snap the overlay at 1 µm. Otherwise a mathematically shared
        # sloping edge may miss a T-junction by a floating-point ulp.
        for line in sh.get_parts(sh.union_all(boundaries,grid_size=1e-6)):
            for a,b in zip(line.coords,list(line.coords)[1:]):
                if hypot(a[0]-b[0],a[1]-b[1])<.0002:
                    continue
                midpoint = Point((a[0]+b[0])*.5,(a[1]+b[1])*.5)
                pair = [p for p,l in zip(self.panels,boundaries) if l.distance(midpoint)<.00001
                        and max(l.distance(Point(a)),l.distance(Point(b)))<.00001]
                assert 0<len(pair)<=2, (self.id,a,b,len(pair))
                top = pair[0]
                lo = pair[1] if len(pair)>1 else None
                if lo is None:
                    assert self.area.boundary.distance(midpoint)<.00001,(self.id,a,b)
                u,t = top.at(a),top.at(b)
                m,n = (lo.at(a),lo.at(b)) if lo else (self.base,self.base)
                if abs(u-m)<.0001 and abs(t-n)<.0001:
                    if lo and abs(top.dx-lo.dx)+abs(top.dz-lo.dz)>.02:
                        dx,dz = top.dx-lo.dx,top.dz-lo.dz
                        # Probe close to the seam. A centroid can lie on the
                        # wrong side when a polygon surrounds a courtyard.
                        q = Point(midpoint.x+dx*.0001,midpoint.y+dz*.0001)
                        is_hip = not top.area.contains(q)
                        edges.append([vertex(a,u),vertex(b,t),int(is_hip)])
                    continue
                def wall(a,b,u,t,m,n):
                    ids = [vertex(a,min(u,m)),vertex(b,min(t,n)),vertex(b,max(t,n)),vertex(a,max(u,m))]
                    ids = list(dict.fromkeys(ids))
                    if len(ids)>=3:
                        walls.append(ids)
                if (u-m)*(t-n)<-1e-7:
                    f = (u-m)/(u-m+n-t)
                    c = (a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)
                    y = top.at(c)
                    wall(a,c,u,y,m,y)
                    wall(c,b,y,t,y,n)
                else:
                    wall(a,b,u,t,m,n)
        print(self.id, 'surface', round(self.area.area,2), 'm²,', len(faces), 'facets,',
              len(walls),'returns,',len(edges),'ridges and valleys')
        return dict(base=self.base,wells=self.wells,v=list(v),faces=faces,walls=walls,edges=edges)


def cuore():
    # Hall church, three equal-height aisles (Churches of Rome, p. 2).
    # Both aerial views show a transverse band to the west and a narrow
    # inset between the two ochre slopes. Do not cut into the occupied nave.
    r = Roof(52333244,16.245)
    r.deck((-59.34,-80,-55,-50),18.358,STONE)
    r.deck((-86.6,-68.39,-65.64,-61.75),16.323,LEAD)
    r.gable((-65.64,-68.39,-59.34,-61.75),0,17.906,18.904,RED)
    r.gable((-81.65,-78.88,-59.34,-68.39),1,17.907,19.338,RED)
    r.gable((-81.65,-61.75,-59.34,-50.33),1,17.917,19.355,RED)
    return r.finish(18.116,STONE)


def moro():
    # Courtyard south of the church. An inset in both flights, not present
    # in the compound OSM block. The corner loggia narrows the northern arm.
    well = [[-81.39,-92.31],[-81.29,-79.94],[-76.46,-79.89],[-76.31,-84.14],
            [-69.66,-84.09],[-69.69,-92.29]]
    r = Roof(125988152,19.72,[ring(well,True)])
    r.hip((-64.23,-107.6,-55.51,-78.11),0,19.75,21.179,PALE)
    r.gable((-90.92,-106.47,-63.98,-97.62),1,19.763,21.11,OCHRE)
    r.gable((-90.92,-97.62,-81.45,-50.29),0,19.774,21.122,PALE)
    r.deck((-69.66,-96.94,-65.27,-79.4),20.517,STONE)
    r.deck((-77.14,-83.91,-68.34,-78.04),20.476,STONE)
    r.gable((-81.7,-97.62,-64.23,-92.27),1,19.81,20.691,COPPI)
    return r.finish(19.83)


def pamphilj():
    # The gallery is set back behind the raised middle of the front.
    # pam_57 shows the lower two wings with continuous pale parapets.
    # All elevations in this block precede the facade survey adjustment.
    r = Roof(413459,27.06)
    r.hip((-3.192,-86.92,6.514,-59.128),0,30.653,32.094,OCHRE)
    r.gable((6.514,-81.036,11.981,-67.66),0,28.287,29.41,RED)
    r.gable((6.514,-86.52,11.94,-59.38),0,27.175,28.136,PALE)
    for lo,hi in [(-110.947,-86.92),(-59.128,-33.88)]:
        r.deck((-3.25,lo,.903,hi),27.134)
        r.deck((.903,lo,6.333,hi),27.179,STONE)
    r.gable((6.33,-59.1,13.249,-33.79),0,27.377,28.402,PALE)
    r.gable((12,-67.763,25.891,-52.11),1,27.197,29.403,OCHRE)
    r.gable((25.711,-67.763,35.79,-52.11),1,27.201,29.403,OCHRE)
    r.gable((25.754,-112.17,38.27,-33.67),0,27.186,29.037,PALE)
    r.gable((-2.46,-112.17,25.754,-103.573),1,27.172,28.454,PALE)
    r.gable((10.412,-84.456,25.754,-81.149),1,27.175,27.842,OCHRE)
    r.deck((6.333,-103.58,10.412,-86.92),28.031,STONE)
    r.deck((11.215,-95.7,19.793,-88.497),27.861,STONE)
    r.deck((11.215,-88.497,24.111,-83.679),27.469,STONE)
    return r.finish(27.168)


def eastern():
    # 1710634 covers several distinct houses. The flat awning terrace
    # over no. 93 does not carry through the adjoining tiled end bays.
    r = Roof(1710634,18.596)
    r.gable((-68.76,-50.55,-55.42,-44.797),1,20.77,21.697,PALE)
    r.deck((-62.611,-44.797,-55.42,-34.718),20.746)
    r.deck((-60.65,-34.718,-55.42,-14.831),18.746)
    r.deck((-61.624,-14.831,-55.42,7.112),20.716)
    r.gable((-68.479,-38.253,-60.65,7.155),0,20.063,21.287,OCHRE)
    r.gable((-68.415,-44.797,-60.68,-38.253),1,19.731,20.806,PALE)
    r.gable((-90.02,-50.53,-81.443,6.369),0,20.878,22.19,PALE)
    r.hip((-81.6,-50.429,-69.462,-44.757),1,20.032,20.952,COPPI)
    r.gable((-81.45,-40.066,-68.37,-35.184),1,19.581,20.35,PALE)
    r.deck((-81.45,-28.6,-76.4,-8.834),20.37,STONE)
    r.deck((-77.07,-23.38,-75.01,-14.781),21.049,LEAD)
    r.gable((-81.455,-2.413,-72.371,7.411),0,20.627,22.019,OCHRE)
    r.deck((-73.72,8.808,-70.379,15.017),21.04,LEAD)
    r.deck((-76.291,7.36,-65.044,15.928),20.513,STONE)
    return r.finish(19.35)

def domiziano():
    r = Roof(1710626,18.319)
    r.hip((-64.92,6.6,-55.233,32.552),0,18.43,19.935,PALE)
    r.gable((-88.58,6.081,-81.401,32.712),0,20.762,21.851,PALE)
    r.gable((-81.56,25.541,-64.87,32.612),1,18.787,19.881,COPPI)
    r.deck((-75.67,16.059,-64.73,25.497),19.919,STONE)
    return r.finish(18.725)

def northern():
    # Façades 75, 71 and their stepped attics are visible in navP 151/152.
    r = Roof(1710631,16.827)
    r.deck((-60.72,37.012,-55.16,58.39),16.913)
    r.gable((-67.694,37.008,-60.72,58.39),0,19.095,20.251,PALE)
    r.deck((-59.686,58.39,-55.16,84.21),16.934)
    r.gable((-68.883,58.39,-59.686,68.703),0,19.14,20.515,PALE)
    r.gable((-68.883,72.891,-62.294,77.614),1,18.21,18.984,RED)
    r.deck((-65.136,68.703,-59.686,84.233),17.377)
    r.gable((-87.936,36.972,-78.427,83.694),0,20.334,21.817,PALE)
    r.gable((-78.432,36.972,-66.97,46.631),1,18.387,19.858,OCHRE)
    r.gable((-77.129,51.702,-67.692,56.776),1,18.332,19.15,RED)
    r.gable((-78.448,66.687,-68.629,72.451),1,18.351,19.078,PALE)
    r.gable((-78.416,77.578,-65.114,83.929),1,18.342,19.246,OCHRE)
    r.deck((-76.471,59.12,-70.857,62.867),18.099,STONE)
    return r.finish(17.357)


def school_end():
    r = Roof(1710632,18.701)
    # The photographed high three-window attic already has a separate
    # overhanging roof at no. 69. Do not run a second ridge through it.
    r.deck((-63.936,83.817,-55.475,90.951),18.768)
    r.hip((-65.058,90.951,-55.484,107.216),0,18.787,20.103,OCHRE)
    r.deck((-66.741,101.335,-63.12,105.729),19.171,STONE)
    r.gable((-76.794,96.255,-64.984,100.145),1,19.937,20.575,RED)
    r.gable((-87.985,85.415,-81.909,96.748),0,19.659,20.571,PALE)
    r.deck((-84.745,98.191,-78.381,102.293),20.169,LEAD)
    r.deck((-85.922,96.59,-77.016,105.494),19.402,STONE)
    r.gable((-81.881,83.076,-70.711,87.67),1,18.983,19.672,OCHRE)
    r.gable((-78.334,91.401,-67.665,95.681),1,19.457,20.063,PALE)
    return r.finish(18.849)


def school():
    r = Roof(1710629,20.304)
    # A strip of three rectangular enclosures at the south recess of
    # the school appears in both flights. Keep its perimeter clear.
    r.deck((-83.286,106.927,-74.193,118.651),20.559,LEAD)
    r.gable((-64.591,105.801,-52.725,132.807),0,20.421,22.253,PALE)
    r.gable((-91.429,105.83,-82.766,141.355),0,20.553,21.848,COPPI)
    r.gable((-83.166,118.651,-73.271,137.921),0,20.512,21.997,OCHRE)
    r.gable((-74.441,116.144,-64.538,118.97),1,20.556,21.1,PALE)
    r.gable((-71.556,106.406,-64.529,115.967),0,20.508,21.577,OCHRE)
    return r.finish(20.468)


def corsia():
    r = Roof(1710628,19.66)
    r.gable((-59.241,128.208,-49.209,151.287),0,19.756,21.17,PALE)
    r.deck((-77.39,144.792,-69.797,146.341),20.061,STONE)
    r.deck((-72.339,136.816,-65.428,144.492),20.354)
    r.gable((-86.517,140.414,-58.879,155.968),1,19.833,21.603,OCHRE,148.053)
    r.gable((-63.977,131.501,-59.201,139.162),1,19.842,20.824,PALE)
    return r.finish(19.869)


def cupis():
    r = Roof(1710630,22.663)
    # Existing deCupis() uses a separate measured hip across the front.
    # The rear part has four courts and a smaller collection of platforms.
    r.deck((-2.831,48.429,11.38,112.842),22.663,PALE)
    r.gable((22.054,48.836,32.467,113.951),0,22.804,24.193,PALE)
    r.gable((11.378,48.539,22.139,60.267),1,22.749,24.29,OCHRE)
    r.gable((11.371,103.165,22.154,113.757),1,22.789,24.276,PALE)
    r.gable((11.38,90.498,22.527,95.508),1,22.774,23.613,OCHRE)
    r.deck((12.262,67.17,17.585,73.58),23.436,STONE)
    r.deck((18.723,67.293,21.873,77.858),23.127,STONE)
    r.gable((11.378,78.363,20.507,81.674),1,23.711,24.273,RED)
    r.deck((16.584,81.665,21.127,85.945),23.018,STONE)
    return r.finish(22.799)


def braschi():
    # Trapezoidal outer block and the chamfered, smaller court. The four
    # lighter setbacks are evident around the larger court in both flights.
    r = Roof(1709796,31.895)
    r.deck((-12.711,-161.536,13.644,-129.971),32.008,STONE)
    r.range([(-25.83,-114.74),(42.11,-115.68)],9.04,32.063,33.412,PALE)
    r.range([(45.43,-118.51),(11.75,-171.76)],7.771,32.033,33.242,OCHRE)
    r.range([(-12.03,-171.96),(-27.8,-117.92)],8.097,32.027,33.367,PALE)
    r.range([(11.75,-171.76),(-12.03,-171.96)],8.853,32.067,33.39,PALE)
    r.deck((14.367,-133.93,21.696,-127.33),33.301,STONE)
    r.gable((-24.716,-152.174,-12.041,-124.071),0,32.075,33.693,OCHRE)
    r.gable((13.629,-156.113,30.087,-135.261),1,32.085,33.957,PALE)
    r.gable((29.225,-136.17,44.701,-124.318),0,32.028,33.641,COPPI)
    r.gable((-12.579,-130.117,12.712,-123.942),1,32.078,32.897,OCHRE)
    return r.finish(32.031)


def torres():
    r = Roof(1710627,19.925)
    r.deck((-56.407,-118.274,-46.91,-110.71),19.943)
    r.range([(-55.52,-110.79),(-31.16,-113.32)],8.014,20.048,21.227,OCHRE)
    r.range([(-31.16,-113.32),(-30.45,-143.88)],7.164,20.179,21.288,PALE)
    r.range([(-30.45,-143.88),(-40.63,-152.28)],5.28,20.276,21.033,COPPI)
    r.gable((-62.934,-155.732,-40.001,-147.619),1,20.287,21.376,OCHRE)
    r.deck((-57.329,-148.171,-47.807,-137.846),21.267,STONE)
    r.deck((-56.533,-137.836,-51.349,-120.712),21.025,STONE)
    r.gable((-51.614,-141.831,-47.341,-118.988),0,20.086,20.831,PALE)
    r.gable((-47.598,-140.192,-37.122,-129.018),1,20.667,22.118,PALE)
    r.deck((-47.822,-132.347,-42.286,-129.441),21.413,STONE)
    return r.finish(20.096)


def north_corner():
    r = Roof(125988157,18.529)
    r.range([(-2.16,115.11),(-3.21,122.0)],7.44,18.623,19.716,PALE)
    r.gable((4.161,115.873,12.672,124.177),1,18.858,20.119,OCHRE)
    r.deck((4.601,123.991,9.768,129.339),19.383,STONE)
    r.gable((5.178,130.312,11.423,137.893),0,18.606,19.547,PALE)
    return r.finish(18.674)


def north_return():
    r = Roof(220589072,18.529)
    r.range([(-3.21,122.0),(-5.2,129.68)],7.329,18.623,19.716,PALE)
    r.gable((-1.929,129.341,4.337,135.61),1,18.756,19.653,COPPI)
    return r.finish(18.619)


def lorenesi():
    # The square dome bay sits below neighbouring rooflines. The nave
    # roof meets the wedge of the street pediment at its west wall.
    r = Roof(220589071,9.124)
    r.deck((12.227,115.576,20.154,125.132),9.178,STONE)
    r.gable((24.127,118.381,26.397,122.694),1,13.032,13.509,OCHRE,120.567)
    r.gable((20.153,116.159,24.985,124.811),1,10.771,11.914,OCHRE,120.384)
    r.gable((24.985,116.413,30.619,124.942),1,11.334,12.835,PALE,120.812)
    return r.finish(10.337)


def north_rear():
    r = Roof(220589074,18.388)
    r.range([(30.11,124.86),(28.31,132.09),(20.39,148.312)],8.311,18.496,19.731,PALE)
    r.gable((13.21,124.109,21.732,132.256),0,18.519,19.79,OCHRE)
    r.deck((10.756,132.09,18.701,143.375),19.356,STONE)
    r.gable((5.639,130.081,10.894,142.507),0,18.456,19.294,PALE)
    return r.finish(18.544)


def north_curve():
    r = Roof(220589076,20.019)
    r.range([(-5.2,129.68),(-7.52,132.69),(-15.7,137.85),
             (-20.89,139.83),(-24.48,140.41)],8.771,20.163,21.529,OCHRE)
    r.gable((-2.391,141.679,11.982,149.907),1,20.143,21.32,PALE)
    r.deck((-24.54,146.408,-12.674,151.346),20.434,STONE)
    return r.finish(20.137)


def stadium_end():
    # vi1-hi: fit of the cornice and front corners with the fountain basin
    # in the foreground. See navona_cameras.py for the estimated heights.
    r = Roof(220589075,14.896)
    r.range([(-24.48,140.41),(-40.04,142.8)],7.462,15.016,16.107,COPPI)
    r.range([(-40.04,142.8),(-41.19,172.46)],7.83,15.024,16.270,PALE)
    r.range([(-41.19,172.46),(-20.21,173.43),(6.667,165.268),
             (14.386,157.23),(20.417,148.29)],7.349,15.031,16.144,OCHRE)
    r.deck((-33.783,153.2,-23.571,165.668),15.856,TERRACE)
    r.gable((.436,143.539,13.761,156.622),0,15.192,17.012,PALE)
    return r.finish(15.011)


def cinque_lune():
    # Via Agonale 1,3,5,7 and the return on Piazza delle Cinque Lune.
    # AGEA 2014/2023 show three principal strips, a small central light
    # well, and a raised belvedere behind the street corner. Its crown
    # is modelled separately so the openings below it can be seen through.
    r = Roof(125988192,15.353)
    r.deck((-58.181,157.18,-55.436,160.211),15.488,STONE)
    r.deck((-55.436,156.17,-52.726,159.017),15.690,STONE)
    r.range([(-64.94,171.32),(-47.54,172.35),(-45.96,153.77)],6.58,
            15.463,16.598,PALE)
    r.range([(-49.54,151.31),(-53.34,154.52),(-64.52,161.98)],5.661,
            15.463,16.557,OCHRE)
    r.range([(-45.96,153.77),(-49.54,151.31)],5.66,
            15.463,16.498,PALE)
    return r.finish(15.690,STONE)


def covered_way():
    # Layer 1 only, with the building passage below. The long slope
    # continues above the centre line of OSM way 31981718.
    r = Roof(125988189,15.353)
    r.range([(-64.25,155.95),(-64.52,161.98)],5.747,15.465,16.472,PALE)
    r.range([(-64.52,161.98),(-53.34,154.52)],4.36,15.442,16.186,OCHRE)
    return r.finish(15.580,STONE)


DEFINITIONS = [cuore,moro,pamphilj,eastern,domiziano,northern,school_end,school,corsia,cupis,
               braschi,torres,north_corner,north_return,lorenesi,north_rear,north_curve,stadium_end,
               cinque_lune,covered_way]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--write',action='store_true',help='refresh the compact roof geometry')
    args = cli.parse_args()
    roofs = [c() for c in DEFINITIONS]
    rendered = {r.id:r.pack() for r in roofs}
    print('total footprint',round(sum(r.area.area for r in roofs),2),'m²')
    output = '{\n'+',\n'.join('  '+json.dumps(key)+': '+json.dumps(value,separators=(',',':'))
                               for key,value in rendered.items())+'\n}\n'
    if args.write:
        DEST.write_text(output)
    elif json.loads(DEST.read_text())!=json.loads(output):
        raise RuntimeError('Recompile with --write and check roof geometry.')


if __name__ == '__main__':
    main()
