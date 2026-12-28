"""Extract Via San Raffaele using the Milan DBT reference frame.

Map source © OpenStreetMap contributors, ODbL 1.0
https://api.openstreetmap.org/api/0.6/map?bbox=9.1905,45.4646,9.1923,45.46634
2026-12-27 extract SHA256
8cc74ecfe9f9ab102af53409f37be53457890fd0e6ebc55e41ae5f91776c89ba
Use a local OSM XML extract and an output directory.
"""
import argparse
import math
import json
from pathlib import Path
from xml.etree import ElementTree as etree
from pyproj import Transformer

transform=Transformer.from_crs(4326,7791,always_xy=True)
a=-.00536
def local(node):
    q,r=transform.transform(float(node.get('lon')),float(node.get('lat')))
    q-=514903.701
    r-=5034535.108
    return (q*math.cos(a)+r*math.sin(a),q*math.sin(a)-r*math.cos(a))

def extract(path):
    root=etree.parse(path)
    nodes={p.get('id'):local(p) for p in root.iter('node')}
    ways={int(w.get('id')):[nodes[p.get('ref')] for p in w.findall('nd')] for w in root.iter('way')}
    def points(ring,d=5):
        return [[round(x,d),round(z,d)] for x,z in ring]
    def ring(i):
        poly=ways[i]
        assert poly[0]==poly[-1],i
        return points(poly[:-1])
    church=ways[207099939]
    assert len(church)==11 and church[0]==church[-1]
    zone={'front':points([church[0],church[8]],6),'church':points(church[:-2])}
    rel=next(r for r in root.iter('relation') if r.get('id')=='2221145')
    assert {m.get('role'):int(m.get('ref')) for m in rel.findall('member')}=={'outer':503252704,'inner':503252703}
    zone.update(battisti=ring(340720397),berchet=[ring(503252704),ring(503252703)],
                agnello=ring(44449505),radegonda=ring(44602946),
                ciro=points(ways[165419179]),street=points(ways[165419180][1:]+ways[23227445][1:]))
    # Connect the covered passage to Via Santa Radegonda and close
    # the narrow interpolation strip at the eastern edge of the DBT.
    zone.update(court=ring(340720473),behind=ring(503252710),pizza=ring(503252707),
                north=ring(81657243),ciroSouth=points(ways[1266211836]),
                ciroMiddle=points(ways[1266211838]),crossing=points(ways[10753880]))
    return zone
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('osm',type=Path)
    cli.add_argument('dest',type=Path)
    opts=cli.parse_args()
    (opts.dest/'via.json').write_text(json.dumps(extract(opts.osm),separators=(',',':'))+'\n')
