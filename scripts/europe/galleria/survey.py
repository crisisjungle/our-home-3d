"""Extract the Piazza del Duomo subset from Comune di Milano DBT 2020.

Input directory: UN_VOL.shp and UN_VOL.dbf, EPSG:7791. The zip may be
opened locally or the two members extracted before running. No network.
Output: centimetres relative to the entrance sill and piazza grade.
Requires pyshp, shapely >= 2.1, numpy and scipy.
"""
import argparse
import json
from math import cos, sin
from pathlib import Path

import numpy as np
import shapefile
from scipy.spatial import Voronoi, QhullError
import shapely as S
from shapely.affinity import affine_transform
from shapely.geometry import shape, Polygon, MultiPoint, box, Point
from shapely.geometry.polygon import orient

# In UN_VOL_67258 the centre of the west wall is the midpoint of its
# west edge. UN_VOL_67988 marks the octagon at the crossing. Their line
# defines the local axis. No adjustment of the metre scale.
UTM_EAST = 514903.701
UTM_NORTH = 5034535.108
ANGLE = -.00536
GRADE = 120.25
c, s = cos(ANGLE), sin(ANGLE)
MATRIX = [c, s, s, -c, -c*UTM_EAST-s*UTM_NORTH, -s*UTM_EAST+c*UTM_NORTH]
OUT = Path(__file__).resolve().parents[3] / 'web/europe/galleria/survey.json'

# Street-front loggias sit over pedestrian routes. They are built as
# actual arches in Three, not as occupied ground-floor footprints.
ARCHE = {58499,58502,58504,58506,58508,58520}
OVERHANG = {58495,58500,58509,58511,58512,68285,70957,71899,57436}
EAST_FRONT = {58511,68285,70957}
BRIDGES = {58509,71899}
TOWERS = {58472,56857,58445,58480,98099}
ROYAL = {4565, 4635, 14168, 14192}
SOUTH = {4765, 13460}
CHAPEL = {13924,14512}
FRONT_LOWER = {60275,67173,67945,60277,60279,60287}
NORTH_CLIP = S.union_all([box(-161,-103,14,-59), box(-109,-179.3,8,-98),
                          box(-104,-248,5,-178), box(-108,-270.8,-37,-247.9),
                          box(13.55,-151.34,53.9,-65)])
# Clip only at the boundary of the original piazza district. The west
# courtyards continue into a river in the combined Prague/Milan model.
PERIMETER = {
    4831: ('carminati', box(-205,-58,-162,37)),
    4621: ('orefici', box(-205,68,-162,98)),
    3092: ('rinascente', box(54,-134,125,-60)),
    4913: ('corso', box(130,-110,206,-60)),
    4815: ('fabbrica', box(166,-68,225,41)),
    1877: ('fabbrica', box(166,-68,225,41)),
    4644: ('arcivescovado', box(118,58,224,131)),
}
ALLOWED = {4893} | ROYAL | SOUTH | CHAPEL | PERIMETER.keys()


def polygons(g):
    if g.is_empty or g.area < .015:
        return
    if isinstance(g, Polygon):
        yield orient(g, sign=1)
    else:
        for sub in g.geoms:
            yield from polygons(sub)


def classify(building, item, g, h):
    if building in PERIMETER:
        return PERIMETER[building][0]
    if building == 4893:
        if item in {60537,71316,61501,93524}:
            return 'scala'
        if item in ARCHE:
            return 'arch'
        if item in BRIDGES:
            return 'loggia'
        if item in OVERHANG:
            return 'frontE' if item in EAST_FRONT else 'frontW'
        if g.centroid.y < -165:
            return 'backN'
        if g.centroid.x > 12:
            return 'backE'
        return 'backW' if g.centroid.x < -50 else 'backC'
    if building == 4765:
        return 'towerW' if item in TOWERS else 'frontS' if item == 57436 else 'backS'
    if building == 13460:
        return 'towerE'
    if building == 14512:
        return 'campanile'
    if building == 13924:
        return 'chapel'
    if item in FRONT_LOWER:
        return 'palace'
    if building == 4635:
        return 'museum'
    if g.centroid.x < -11:
        return 'novecento'
    return 'court'


def surfaces(path):
    rows = shapefile.Reader(shp=str(path / 'UN_VOL.shp'),
                            dbf=str(path / 'UN_VOL.dbf'), encoding='latin1')
    bbox = (UTM_EAST-215, UTM_NORTH-220, UTM_EAST+234, UTM_NORTH+275)
    for rec in rows.iterShapeRecords(bbox=bbox):
        name = rec.record['CEDIUV']
        if not name.startswith('EDIFC_'):
            continue
        building = int(name[6:])
        if building not in ALLOWED:
            continue
        uid = int(rec.record['CLASSID'][7:])
        g = affine_transform(shape(rec.shape.__geo_interface__), MATRIX)
        if not g.is_valid:
            g = S.make_valid(g)
        if building == 4893:
            g = g.intersection(NORTH_CLIP)
        elif building in PERIMETER:
            g = g.intersection(PERIMETER[building][1])
        h = round(rec.record['UN_VOL_QE'] - GRADE, 2)
        for piece in polygons(S.set_precision(g, .01)):
            if piece.area < 1:
                continue
            tag = classify(building, uid, piece, h)
            yield dict(id=uid, b=building, top=h, tag=tag, g=piece)


def roof_class(tag, p, h):
    # Material and pitches from overhead references. DBT gives the
    # extrusion levels and footprints, not the ridge line or tile rows.
    if tag.startswith('tower') or tag == 'arch' or tag in ('campanile','scala'):
        return 'separate'
    if tag in ('palace', 'museum', 'chapel', 'court', 'carminati','orefici','arcivescovado','fabbrica'):
        return 'tile' if h > 13 else 'lead'
    if tag.startswith('front'):
        return 'tile' if tag in ('frontW','frontS') else 'zinc'
    if tag == 'loggia':
        return 'terrace'
    if tag == 'novecento':
        return 'lead'
    if h < 15:
        return 'zinc'
    if tag in ('backW','backS') and h < 31.9:
        return 'tile'
    return 'lead' if p.area < 90 else 'zinc'


def ridges(poly):
    """Interior medial points approximate hipped roofs above the DBT eave."""
    boundary = poly.boundary
    points = S.get_coordinates(poly.segmentize(1.05))
    try:
        construction = Voronoi(np.unique(points, axis=0))
    except QhullError:
        return []
    inside = []
    for x,y in construction.vertices:
        q = Point(x,y)
        if poly.contains(q) and boundary.distance(q) > .62:
            inside.append(q)
    keep = []
    for v in sorted(inside, key=lambda q:-boundary.distance(q)):
        if not any(v.distance(w) < 1.88 for w in keep):
            keep.append(v)
    return keep


def roof_mesh(poly, kind):
    """Return local X,Z and rise in centimetres plus CCW triangle indices."""
    if kind == 'separate':
        return [[], []]
    ridge = ridges(poly) if kind in ('tile','zinc') and poly.area > 17 else []
    border = poly.boundary
    coords, faces, index = [], [], {}

    def point(x,y):
        k = (round(x*100), round(y*100))
        if k not in index:
            slope = .34 if kind == 'tile' else .225
            cap = 3.24 if kind == 'tile' else 1.58
            dz = min(cap, slope*border.distance(Point(x,y))) if ridge else 0
            index[k] = len(index)
            coords.extend([*k,round(dz*100)])
        return index[k]

    def add(tri):
        ids = [point(x,y) for x,y in list(tri.exterior.coords)[:3]]
        if len(set(ids)) == 3:
            faces.extend(ids)

    if ridge:
        cloud = MultiPoint([*S.get_coordinates(poly), *[p.coords[0] for p in ridge]])
        for tri in S.delaunay_triangles(cloud).geoms:
            if poly.covers(tri):
                add(tri)
            else:
                for piece in polygons(poly.intersection(tri)):
                    for t in S.constrained_delaunay_triangles(piece).geoms:
                        add(t)
    else:
        for tri in S.constrained_delaunay_triangles(poly).geoms:
            add(tri)
    return coords, faces


def outline(poly):
    return [[round(v*100) for p in list(ring.coords)[:-1] for v in p]
            for ring in [poly.exterior,*poly.interiors]]


def export(path):
    records = sorted(surfaces(path), key=lambda r:r['id'])
    payload = {'source':'Comune di Milano / DBT 2020 UN_VOL (CC BY)', 'volumes':[]}
    for r in records:
        poly = r['g']
        tag = r['tag']
        key = roof_class(tag, poly, r['top'])
        vs, fs = roof_mesh(poly, key)
        payload['volumes'].append([r['id'], r['b'], tag, round(r['top']*100),
                                   outline(poly), key, vs, fs])
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(',',':'))+'\n')
    print(len(records), 'DBT volumes,', sum(len(v[7]) for v in payload['volumes'])//3,
          'roof triangles,', OUT.stat().st_size, 'bytes')
    for tag in sorted({r['tag'] for r in records}):
        selected = [r['g'] for r in records if r['tag']==tag]
        print(tag, len(selected), tuple(round(x,2) for x in S.union_all(selected).bounds))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('shapes', type=Path)
    export(parser.parse_args().shapes)
