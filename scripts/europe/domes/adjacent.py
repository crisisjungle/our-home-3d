"""Independent plan checks on the original IPR, OSM and clipped footprints.

Measure in the same local metre system as the application, with a 1 cm
polygon grid to avoid seams between independently quantized roof vertices.
No internet or transfer of photographs is needed for this exercise.
"""
import json
import struct
import zlib

import numpy as np
import shapely as sh
from shapely.affinity import translate

from edge_sections import DOORS,SITES,WEB,WAYS


def source():
    raw = zlib.decompress((WEB/'prague/data/city.bin').read_bytes())
    size = struct.unpack_from('<I',raw)[0]
    head = json.loads(raw[4:4+size])
    base = (size+7)&~3
    m = head['meshes']['roofs']
    read = lambda k,d,n:np.frombuffer(raw,d,n,base+m[k])
    ids = read('owner','<u2',m['length']//3)
    faces = read('ind','<u4',m['length']).cumsum(dtype='uint32').reshape(-1,3)
    xyz = read('pos','<i2',m['count']*3).reshape(3,-1).cumsum(axis=1).astype('<i2').T
    xyz = xyz/[m['scale'],100,m['scale']]
    def footprint(key):
        who, = [i for i,f in enumerate(head['features']) if f[0]==key]
        triangles = xyz[faces[ids==who]][:,:,[0,2]]
        polygons = sh.polygons(triangles)
        return sh.union_all(sh.set_precision(polygons[sh.area(polygons)>.001],.01))
    return footprint


def halfspace(a,b,c):
    base = c*np.array([a,b])/(a*a+b*b)
    v = np.array([b,-a])*640
    normal = np.array([a,b])*640
    return sh.Polygon([base+v,base-v,base-v+normal,base+v+normal])


def measure():
    model = json.loads((WEB/'place/returns.json').read_text())
    blocks = json.loads((WEB/'domes/blocks.json').read_text())
    streets = json.loads((WEB/'place/street-objects.json').read_text())
    def path(key,which):
        data = WAYS[key]['ways']+streets[key]
        segment = next(q for q in data if str(q.get('id','')).split('/')[-1]==which)
        return sh.LineString(np.array(segment['line'])+DOORS[key])
    crossings = [path('loreto',str(i)) for i in (1044774783,1197185096)]
    routes = [path('fiore',str(i)) for i in (772990936,1188117812)]
    piazza = path('fiore','491889287')
    house = sh.Polygon(np.array(blocks['fiore']['491923446']['outer'])+DOORS['fiore'])
    before = source()
    areas = []
    for key,plane in model['planes'].items():
        original = sh.set_precision(before(key),0)
        rome = key not in model['offset']
        clip = sh.box(*SITES[int(rome)])
        motion = model['offset'].get(key,[0,0])
        final = translate(original.intersection(halfspace(*plane)),*motion)
        lengths = [p.distance(final) for p in (crossings if rome else routes)]
        print(key,'whole / overlap / retained %.3f / %.3f / %.3f m², nearest axis %.3f m'%(
            original.area,original.intersection(clip).area,final.area,min(lengths)))
        assert final.intersection(clip).area<.0001 and min(lengths)>1.58
        if rome:
            areas.append(final.area)
        else:
            assert abs(final.area-original.area)<.001
            assert abs(np.hypot(*motion)-11.4)<.0001
            assert final.distance(house)>5
        if key=='74591':
            print('UPM vs way 491923446, original overlap %.3f m², new separation %.3f m'%(
                original.intersection(house).area,final.distance(house)))
    conflict = sh.set_precision(before('75206'),0).intersection(piazza).length
    assert conflict>0
    print('Five east envelopes %.3f m² in total'%sum(areas))
    print('Omitted 75206: conflict with pedestrian way 491889287 over %.3f m'%conflict)


if __name__=='__main__':
    measure()
