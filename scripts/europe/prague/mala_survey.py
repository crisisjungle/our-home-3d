"""Register the tram reserve and carriageway across Malostranské náměstí.

Run in the temporary Prague workspace. The raw OSM download contains
unrelated objects and user names. Retain only the relevant point and way
geometry, IDs and surface measurements in the ODbL derivative.
"""
from pathlib import Path
import xml.etree.ElementTree as ET
import cv2
import numpy as np
import json
from scipy.interpolate import CubicSpline
from survey import project
from ortho import mosaic
from hill_ipr import data
from shapely import LineString,Point

HERE=Path(__file__).resolve().parent
BASE=HERE.parents[2]/'web/europe/prague/mala'
TEMP=Path('grading')
OSM='https://api.openstreetmap.org/api/0.6/map?bbox=14.40255,50.08661,14.40547,50.08899'
SHEET=(-572,-259,-458,-25)
ORDER=[
    [904493868,1197761077,550955133],
    [-904493871,-1197761076,-1204048479,-1197761078,-476172748]]
PLATFORMS=[904503230,904503234]
STOPS=[4699488958,7002486683]

def records(path):
    doc=ET.parse(path)
    nodes=doc.findall('node')
    lonlat=np.array([[float(q.get('lon')),float(q.get('lat'))] for q in nodes])
    x,z=project(*lonlat.T,src='EPSG:4326')
    pos={q.get('id'):[round(a,3),round(c,3)] for q,a,c in zip(nodes,x,z)}
    for k in ['node','way']:
        for q in doc.findall(k):
            key=int(q.get('id'))
            props={r.get('k'):r.get('v') for r in q.iter('tag')}
            if not props:continue
            geom=[pos[r.get('ref')]for r in q.iter('nd')]if k=='way'else[pos[str(key)]]
            yield k,key,props,np.asarray(geom)

def railways():
    kept={}
    for k,key,p,g in records(TEMP/'refs/mala.osm'):
        if key in STOPS:kept[key]=dict(kind='stop',p=g[0].tolist())
        if key in PLATFORMS:kept[key]=dict(kind='platform',surface=p.get('surface'),p=g.tolist())
        if key in {abs(k) for track in ORDER for k in track}:
            assert p.get('railway')=='tram'and p['gauge']=='1435'
            kept[key]=dict(kind='tram',gauge=1435,p=g[g[:,1]<32].tolist())
    result=dict(source=OSM,rights='© OpenStreetMap contributors, ODbL 1.0',
                licence='https://opendatacommons.org/licenses/odbl/1-0/',
                snapshot=ET.parse(TEMP/'refs/mala.osm').find('meta').get('osm_base')
                if ET.parse(TEMP/'refs/mala.osm').find('meta')is not None else '2026-12-21T01:26:41Z',
                crs='WGS84 AEQD 14.4115 E 50.0865 N, metres east and south',features=kept)
    (HERE/'mala_railways.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    return kept

def path(track,features):
    points=[]
    for key in track:
        row=features[abs(key)]['p'][::(1 if key>0 else -1)]
        if points:
            if points[-1]!=row[0]:raise ValueError('Discontinuous tram geometry at '+str(key))
            row=row[1:]
        points.extend(row)
    return np.array(points)

def curve(row):
    s=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(row,axis=0),axis=1))]
    a=CubicSpline(s,row,bc_type='natural')
    # Reparameterise by physical length for equally spaced observations.
    u=np.linspace(0.,s[-1],round(s[-1]/.047))
    p=a(u)
    v=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    return CubicSpline(v,p,bc_type='natural'),v[-1]

def plan():
    file=TEMP/'tram26.png'
    if not file.exists():
        im,ok=mosaic(SHEET,.05,reduced=1)
        if ok.mean()<.9999:raise ValueError('Missing summer plan')
        cv2.imwrite(str(file),im,[16,3])
    return cv2.imread(str(file))

def terrain():
    raw,header,start=data()
    g=header['meshes']['terrain']
    pos=np.frombuffer(raw,'<i2',3*g['count'],offset=start+g['pos']).reshape(3,-1)
    pts=pos.cumsum(1,dtype=np.int16).T/[g['scale'],100,g['scale']]
    ids=np.frombuffer(raw,'<u4',g['length'],offset=start+g['ind']).cumsum(dtype='u4').reshape(-1,3)
    return pts,ids

def plan_at(xz):
    return np.asarray((xz-SHEET[:2])*20.-.5,'f4')

def normals(v):return np.stack([v[...,1],-v[...,0]],axis=-1)/np.linalg.norm(v,axis=-1,keepdims=True)

def strips():
    info=railways()
    im=plan()
    for i,t in enumerate(ORDER):
        p=path(t,info)
        f,length=curve(p)
        s=np.arange(0,length,.05)
        q=f(s);r=normals(f(s,1))
        u=np.arange(-10,10,.025)
        xy=plan_at(q[:,None]+r[:,None]*u[:,None])
        plate=cv2.remap(im,xy,None,cv2.INTER_CUBIC)
        cv2.imwrite(str(TEMP/f'raw{i}.jpg'),plate,[1,99])
        print(i,len(p),length,q[0],q[-1])
        for key in STOPS:
            j=np.argmin(np.linalg.norm(q-info[key]['p'],axis=1))
            print(key,s[j],q[j])
        cv2.polylines(im,[np.int32(plan_at(q))],False,(5,82,246) if i else (255,181,27),1,cv2.LINE_AA)
        for key in PLATFORMS:
            cv2.polylines(im,[np.int32(plan_at(np.array(info[key]['p'])))],True,(2,242,221),1,cv2.LINE_AA)
    cv2.imwrite(str(TEMP/'lines.jpg'),im,[1,96])

if __name__=='__main__':strips()
