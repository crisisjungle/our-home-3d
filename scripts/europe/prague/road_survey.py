"""Prague DTM, ZPS 2, municipal surface boundaries, 30 November 2026.
Use S-JTSK planimetry only. Height, stone grain and lighting are independent.
Run with the cached official district packages and OSM query. No network IO.
"""
import argparse
import hashlib
import json
import sqlite3
from collections import Counter
from pathlib import Path
from zipfile import ZipFile

import cv2 as cv
import numpy as np
import shapely
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import transform

from survey import convert, FROM_GRID, WORLD

here=Path(__file__).resolve().parent
web=here.parents[2]/'web/europe/fabric'
W,H,STEP=4096,2560,.625
# The level-zero objects are sometimes present in two packages at once.
# Do not cap unexamined areas with a generic road.
MUNICIPALITIES={
    1:(500054,'bd72f5af911e03f66e8d0017a0aacc779e472e11494c28bf6a4ec7ef0b6244f0'),
    5:(500143,'b17e6192f0091804929b96b9e1bdce7d6e1bc8fe4a7b19847e31c55c353df595'),
    6:(500178,'748a1a506140089ea7890639dd97719319b28b60e8efd55c38c66f602ee3b5bd'),
    7:(500186,'1d6371345b204f220fe129154f17eb927fef9aec533e93b8aeeabd491462c582'),
}
# Roads, walkways, cycleways, car parks, access ramps, stops and aprons.
traffic={5,7,9,11,17,53,55,320}
# Gardens and yards may contain narrow paths missing in the surface layer.
unmapped={189,209,211,213,215}
clip=shapely.box(-1280,-800,1280,800)

def geometries(blob):
    assert blob[:2]==b'GP'
    count=(0,4,6,6,8)[(blob[3]>>1)&7]
    return shapely.from_wkb(blob[8+count*8:])

def district(work,number):
    code,digest=MUNICIPALITIES[number]
    f=work/f'VS_CZ010_MOMC_{code}_20261130_ZPS_OPL.gpkg.zip'
    if hashlib.sha256(f.read_bytes()).hexdigest()!=digest:
        raise ValueError(f'{f.name} does not match the registered November package')
    cn=sqlite3.connect(':memory:')
    try:
        with ZipFile(f) as src:cn.deserialize(src.read('ZPS_OPL.gpkg'))
        for t,col,srs in cn.execute('select table_name,column_name,srs_id from gpkg_geometry_columns order by table_name'):
            assert srs==5514, srs
            kind=int(t.split('#')[-1][6:10])
            cols={q[1] for q in cn.execute(f'pragma table_info([{t}])')}
            stamp='PrevazujiciPovrch' if 'PrevazujiciPovrch' in cols else '99'
            q=f'select ID,{stamp},TridaPresnostiPoloha,[{col}] from [{t}] where UrovenUmisteniObjektuZPS=0 order by ID'
            for obj,material,quality,blob in cn.execute(q):
                g=geometries(blob)
                x0,y0,x1,y1=g.bounds
                x,z=convert((x0+x1)/2,(y0+y1)/2)
                r=(x1-x0+y1-y0)*.501
                if abs(x)-r>1280 or abs(z)-r>800:continue
                p=shapely.transform(g,lambda p:np.column_stack(convert(*p.T,FROM_GRID)))
                if not p.is_valid:p=shapely.make_valid(p)
                p=p.intersection(clip)
                if p.area>.0001:
                    yield str(obj),kind,int(material or 99),int(quality or 0),p
    finally:
        cn.close()

def registration(work):
    objects={}
    counts=Counter()
    duplicates=0
    for n in MUNICIPALITIES:
        for obj,k,m,q,g in district(work,n):
            if obj in objects:
                # Some municipalities receive a clipped piece of one object.
                old=objects[obj]
                assert old[1:4]==(k,m,q),(obj,old[1:4],(k,m,q))
                if not old[-1].equals(g):objects[obj]=(*old[:-1],old[-1].union(g))
                duplicates+=1
                continue
            objects[obj]=(n,k,m,q,g)
            counts[n]+=1
    print('ZPS source polygons in extent',dict(counts),'repeated IDs',duplicates)
    # Exclude building footprints, stairs, rails, water, islands and walls.
    # If surfaces overlap, the non-walkable outline has priority.
    def rank(obj):
        k=objects[obj][1]
        return 0 if k in unmapped else 1 if k in traffic else 2
    data=[None]
    geometries=[]
    for obj in sorted(objects,key=rank):
        n,k,m,q,g=objects[obj]
        if k in traffic:
            data.append([obj,k,m,q,n])
            code=len(data)-1
        elif k in unmapped:
            code={189:65534,209:65533,215:65533}.get(k,65532)
        else:
            code=65535
        geometries.append((g,code))
    assert len(data)<65532
    # Rasterio has no half-pixel bias. Local Z points south.
    ids=rasterize(geometries,out_shape=(H,W),transform=from_origin(-1280,-800,STEP,-STEP),dtype='uint16')
    print('valid road IDs / no data',len(data)-1,int((ids==0).sum()),'cells')
    return data,ids

def exclusions(src):
    # Query in nonstone.ql. This is a set of negative samples, not a layer
    # of assumed stone materials. No new line is drawn from these records.
    raw=json.loads(src.read_text())
    out={}
    for e in raw['elements']:
        t=e['tags']
        if 'bridge' in t or 'tunnel' in t or t.get('layer','0')!='0':continue
        if t['surface'] in ('paved','stone','stepping_stones','pebblestone'):continue
        v=e.get('geometry',[])
        if len(v)<2 or t['highway'] in ('construction','elevator','steps'):continue
        x,y=transform('EPSG:4326',WORLD,[i['lon'] for i in v],[i['lat'] for i in v])
        out[e['id']]=[t['highway'],t['surface'],[[round(a,2),round(-b,2)]for a,b in zip(x,y)]]
    print(raw['osm3s']['timestamp_osm_base'],'OSM exclusions',len(out))
    return out

def main():
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    a=p.parse_args()
    data,ids=registration(a.folder)
    omitted=exclusions(a.folder/'nonstone.json')
    # Blue and green store the low and high bytes. Set the third channel
    # to zero, with no alpha, so Canvas retains all 16 bits on readback.
    packed=np.dstack([ids&255,ids>>8,np.zeros_like(ids)]).astype('u1')
    assert cv.imwrite(str(web/'plots.webp'),packed,[cv.IMWRITE_WEBP_QUALITY,101])
    def compact(name,obj):
        name.write_text(json.dumps(obj,separators=(',',':'))+'\n')
    compact(web/'plots.json',data)
    compact(here/'exclude.json',omitted)

if __name__=='__main__':main()
