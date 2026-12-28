"""Reproject checked OSM building outlines and walkable areas into local metres.

Source: © OpenStreetMap contributors, ODbL 1.0. See CREDITS.txt.
With cached squares, surfaces, navbuild and navroad Overpass responses, no
network is used. Keep samples and intermediate responses outside the repo.
"""
from pathlib import Path
from math import cos, radians
import argparse
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[3] / 'web/europe/domes'
STREET_BOXES = ('41.89775,12.47179,41.89950,12.47369', '43.7721,11.25355,43.77385,11.25760',
                '41.8951,12.4820,41.89765,12.4855')
BLOCK_BOXES = ('41.8979,12.4716,41.89977,12.47388','43.7721,11.25355,43.77385,11.25785')
BUDGET = {'fiore': (-86,-87,239,88), 'agnese': (-96,-174,47,175), 'loreto': (-132,-55,122,123)}
# Lon, lat, offsets from survey point to the church threshold, axis cos/sin.
FRAMES = {
    'fiore': (11.2557,43.7731,-7.35,-5.53,.9997,.0248),
    'agnese': (12.4728,41.8988,-3.87,1.82,-.998,.0593),
    'loreto': (12.4840,41.8959,-18.62,.51,-.474,-.88045),
}
BUILDINGS = {
    'agnese': [
        413459,52332561,1710626,1710634,1709796,1710627,125988152,52333244,
        1710631,1710630,1710632,1710629,125988157,220589071,220589072,
        220589074,1710628,220589076,220589075,125988192,125988189,
    ],
    'fiore': [
        114220146,114220149,114369700,166821304,306381521,306381525,307544530,
        456578417,456578419,477257657,477257658,477257659,477257667,477257671,
        477257672,477257680,477257681,477257683,477257684,477257685,477749413,
        477749439,477749507,477749514,480206291,480206292,480206295,480206299,
        480206300,491889292,491923432,491923433,491923445,491923446,491923450,
        491923451,491923453,1594403,7225172,6748304,477257661,477257663,477257678,477749482,
        477749523,477749534,491889266,
    ],
}

def get_data(directory, endpoint, kind, boxes, filters):
    path=directory/(kind+'.json')
    if not path.exists():
        directory.mkdir(parents=True,exist_ok=True)
        query='[out:json][timeout:56];('+''.join(
            f'{part}({box});'for box in boxes for part in filters)+');out geom;'
        with tempfile.NamedTemporaryFile(dir=directory,delete=False) as tmp:
            partial=Path(tmp.name)
        try:
            subprocess.run(['curl','-fsSL','--get','--data-urlencode','data='+query,
                            '--max-time','180',endpoint,'-o',str(partial)],check=True)
            if not json.loads(partial.read_text()).get('elements'):
                raise ValueError('No geometry returned')
            partial.rename(path)
        finally:
            partial.unlink(missing_ok=True)
    return json.loads(path.read_text())['elements']

def parts(f):
    if f['type']=='way':
        return [f] if f.get('geometry') else []
    return [m for m in f.get('members',[]) if m.get('type')=='way' and m.get('geometry')]

def local(site,w):
    lon,lat,ox,oz,c,s=FRAMES[site]
    result=[]
    for p in w['geometry']:
        x=(p['lon']-lon)*111320*cos(radians(lat))-ox
        z=(lat-p['lat'])*111111-oz
        result.append([round(c*x+s*z,2),round(-s*x+c*z,2)])
    return result

def rings(chains):
    result=[]
    while chains:
        v=chains.pop()
        while v[0]!=v[-1]:
            for i,w in enumerate(chains):
                if v[-1]==w[0]:
                    v.extend(w[1:])
                    break
                if v[-1]==w[-1]:
                    v.extend(w[::-1][1:])
                    break
            else:
                raise ValueError(f'Unclosed ring near {v[-1]}')
            chains.pop(i)
        result.append(v[:-1])
    return result

def polygon(site,f):
    paths=parts(f)
    outer,=rings([local(site,m) for m in paths if m.get('role','outer')=='outer'])
    holes=rings([local(site,m) for m in paths if m.get('role')=='inner'])
    return dict(outer=outer,holes=holes)

def buildings(data):
    res={}
    lookup={f['id']:f for f in data}
    for site,ids in BUILDINGS.items():
        res[site]={}
        for key in ids:
            f=lookup[key]
            tags=f['tags']
            obj=dict(source=f['type']+'/'+str(key),**polygon(site,f))
            if 'building:levels' in tags:
                obj['levels']=int(tags['building:levels'])
            if 'name' in tags:
                obj['name']=tags['name']
            if site=='agnese' and 'layer' in tags:
                obj['layer']=int(tags['layer'])
            res[site][key]=obj
    return res

def streets(data):
    res={site:{'areas':[],'ways':[]} for site in BUDGET}
    for f in data:
        if not f.get('tags')or not parts(f):
            continue
        tags=f['tags']
        if not any(k in tags for k in ('highway','area:highway','place','area')):
            continue
        lon=parts(f)[0]['geometry'][0]['lon']
        site='fiore' if lon<12 else 'agnese' if lon<12.48 else 'loreto'
        pts=[p for w in parts(f) for p in local(site,w)]
        if len(pts)<2:
            continue
        x,z=zip(*pts)
        l,n,r,s=BUDGET[site]
        if min(x)>r or min(z)>s or max(x)<l or max(z)<n:
            continue
        kind=tags.get('highway',tags.get('area:highway',tags.get('place','')))
        info=dict(id=f['type']+'/'+str(f['id']),name=tags.get('name',''),kind=kind,surface=tags.get('surface'))
        if site=='agnese' and tags.get('tunnel')=='building_passage':
            info['tunnel']=tags['tunnel']
        if len(pts)>2 and (f['type']=='relation' or pts[0]==pts[-1]):
            if f['id'] in (4247138,456602573,713360712):
                continue
            if (max(x)-min(x))*(max(z)-min(z))<30:
                continue
            if f['id']==310423:
                info['name']='Piazza San Giovanni'
            if f['id']==18858270:
                info['name']='Piazza Navona'
            res[site]['areas'].append(dict(info,**polygon(site,f)))
        else:
            if 'width' in tags:
                try:
                    info['width']=float(tags['width'])
                except ValueError:
                    pass
            res[site]['ways'].append(dict(info,line=pts))
    for obj in res.values():
        obj['areas'].sort(key=lambda r:-len(r['outer']))
    return res

def write(data,name):
    entries=[]
    for site,items in data.items():
        obj=[]
        for k,v in items.items():
            encode=lambda val: json.dumps(val,ensure_ascii=False,separators=(',',':'))
            text='[\n      '+',\n      '.join(map(encode,v))+'\n    ]' if isinstance(v,list) else encode(v)
            obj.append('    "'+str(k)+'": '+text)
        entries.append('  "'+site+'": {\n'+',\n'.join(obj)+'\n  }')
    (ROOT/name).write_text('{\n'+',\n'.join(entries)+'\n}\n')

def main():
    args=argparse.ArgumentParser()
    args.add_argument('cache',type=Path)
    args.add_argument('--endpoint',default='https://overpass.openstreetmap.fr/api/interpreter')
    opt=args.parse_args()
    bfilter=['way[building]','rel[building]']
    rfilter=['nwr["area:highway"]','nwr["place"="square"]','nwr["surface"]','nwr["highway"="pedestrian"]']
    blocks=get_data(opt.cache,opt.endpoint,'squares',BLOCK_BOXES,bfilter)
    roads=get_data(opt.cache,opt.endpoint,'surfaces',STREET_BOXES,rfilter)
    blocks+=get_data(opt.cache,opt.endpoint,'navbuild',['41.89764,12.47203,41.90024,12.47390'],bfilter)
    roads+=get_data(opt.cache,opt.endpoint,'navroad',['41.8972,12.4720,41.90041,12.47398'],rfilter)
    roads=list({(f['type'],f['id']):f for f in roads}.values())
    write(buildings(blocks),'blocks.json')
    write(streets(roads),'piazzas.json')

if __name__=='__main__':
    main()
