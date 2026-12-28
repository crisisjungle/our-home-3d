"""Extract the Duomo steps and three surveyed levels in the portal's metre frame.

Use unpacked Comune di Milano DBT 2020 SHAPE data (EPSG 7791), AATT + PT_QUO.
The perimeter has two open polylines. Keep the unequal returns on each side.
The perimeter Z's follow the street below the platform. Use the spot heights,
not those perimeter vertices, to set the floor of the raised churchyard.
"""
import argparse
import json
from pathlib import Path
import shapefile
from survey import UTM_EAST, UTM_NORTH, c, s, GRADE

def local(xy,z):
    u,v=xy[0]-UTM_EAST,xy[1]-UTM_NORTH
    return [round(a,3) for a in (u*c+v*s,u*s-v*c,z-GRADE)]

def extract(folder):
    obj={}
    for layer,keys in [('AATT',['55349']),('PT_QUO',['70489','70557','70619'])]:
        with shapefile.Reader(str(folder / (layer+'.shp'))) as src:
            for key in keys:
                rid=layer+'_'+key
                i=int(key)-1
                if src.record(i)['CLASSID']!=rid:
                    i=next(j for j,r in enumerate(src.iterRecords()) if r['CLASSID']==rid)
                g=src.shape(i)
                obj[rid]=[local(a,b) for a,b in zip(g.points,g.z)]
    ring=obj['AATT_55349']
    assert len(ring)==13 and ring[0]==ring[-1]
    assert ring[0][1]<-32 and ring[6][1]>30
    assert all(.94<obj[k][0][2]<1.01 for k in obj if 'QUO' in k)
    return dict(outer=[ring[i] for i in (0,11,10,9,8,7)],inner=ring[1:7],
                spots={k:p[0] for k,p in obj.items() if k.startswith('PT_QUO')})

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('shapes',type=Path)
    data=extract(ap.parse_args().shapes)
    out=Path(__file__).resolve().parents[3]/'web/europe/milan/apron.json'
    out.write_text(json.dumps(data,separators=(',',':'))+'\n')
    print(out)
