"""Register surveyed street finishes to the Prague imagery.
Run with the Prague interpreter in repo root. With no arguments, use the
included local-coordinate extraction. To refresh, pass a directory holding
paving.json and named.json from the two Overpass queries below.
Street extraction / mask: © OpenStreetMap contributors, ODbL 1.0.
https://www.openstreetmap.org/copyright
"""
import json,sys,re,math
from pathlib import Path
import cv2 as cv
import numpy as np
p=Path(__file__).with_suffix('.json')
target=Path(__file__).resolve().parents[2]/'web/europe/fabric'
queries=[
 '[out:json][timeout:60];way["highway"]["surface"~"sett|paving_stones|cobblestone|flagstones|paved"](50.079,14.393,50.094,14.430);out geom;',
 '[out:json][timeout:60];(way["place"="square"](50.080,14.393,50.094,14.430);way["area:highway"](50.080,14.393,50.094,14.430);nwr["name"~"Valdštejnská|Staroměstské náměstí|Pálffy|Fürstenber|Pražský poledník|Mariánský sloup|Jan Hus|Jana Husa|sv. Víta|Malostranské náměstí|Hradčanské náměstí|III. nádvoří"](50.08,14.393,50.094,14.43););out geom;'
]
def refresh(work):
    from rasterio.warp import transform
    world='+proj=aeqd +lat_0=50.0865 +lon_0=14.4115 +datum=WGS84 +units=m +type=crs'
    def coords(q):
        x,y=transform('EPSG:4326',world,[j['lon'] for j in q],[j['lat'] for j in q])
        return [[round(a,2),round(-b,2)] for a,b in zip(x,y)]
    def ring(items):
        seg=[coords(s['geometry']) for s in items if s['role']=='outer']
        pts=seg.pop(0)
        while seg:
            for j,line in enumerate(seg):
                if line[0]==pts[-1]:pts+=line[1:]
                elif line[-1]==pts[-1]:pts+=line[:-1][::-1]
                elif line[0]==pts[0]:pts=line[1:][::-1]+pts
                elif line[-1]==pts[0]:pts=line[:-1]+pts
                else:continue
                seg.pop(j);break
            else:raise ValueError('Incomplete outline')
        assert pts[0]==pts[-1]
        return pts
    result={}
    for name in ['paving','named']:
        data=json.loads((work/(name+'.json')).read_text())
        for w in data['elements']:
            t=w.get('tags',{});ref=str(w['id'])
            road=t.get('highway',t.get('area:highway'))
            surface=t.get('surface')
            if w['type']=='node' or road in ['construction','steps','elevator']:continue
            if 'bridge' in t or 'tunnel' in t or t.get('layer','0')!='0':continue
            area=t.get('area')=='yes' or t.get('place')=='square' or 'area:highway' in t
            if ref in ('2362716','6750981','4270084'):area=True
            elif surface not in ('sett','paving_stones','unhewn_cobblestone','cobblestone'):continue
            if not road and not area:continue
            if w['type']=='relation':
                q=ring(w['members'])
                holes=[coords(v['geometry']) for v in w['members'] if v['role']=='inner']
            else:
                q=coords(w['geometry']);holes=[]
            if area and q[0]!=q[-1]:continue
            if len(q)<2:continue
            width=t.get('width','')
            result[ref]=[road,surface,area,float(width) if re.fullmatch('[0-9.]+',width) else None,q,holes]
    p.write_text('{\n'+',\n'.join('"'+k+'":'+json.dumps(q,separators=(',',':')) for k,q in result.items())+'\n}\n')
w,h,step=4096,2560,.625
photo={1034445348}
widths={'living_street':4.4,'pedestrian':4.25,'residential':5.7,'path':1.4,'service':3.28,'cycleway':1.85,'tertiary':6.4,'secondary':7.1,'footway':1.96}
def pixels(q):
    return np.int32(np.round((np.array(q)+[1280,800])/step-.5))
def angle(axis):
    return round((math.atan2(*axis[::-1])%math.pi)/math.pi*255)
def segments(q):
    axis=np.subtract(q[-1],q[0])
    length=np.linalg.norm(axis)
    for j,(a,b) in enumerate(zip(q,q[1:])):
        delta=np.subtract(b,a)
        if np.linalg.norm(delta)<.002:continue
        # Use a shared direction along straight runs to avoid changing tile
        # phase at every intermediate OSM node.
        local=axis if length>0 and abs(np.dot(axis,delta))/length>.988*np.linalg.norm(delta) else delta
        yield j,a,b,angle(local)
def scan(im,ident,rec):
    road,material,area,width,q,holes=rec
    small=material=='paving_stones' or road in ['footway','path']
    kind=(3 if material=='paving_stones' else 4 if small else 1)
    pts=pixels(q)
    if area:
        vectors=np.diff(q,axis=0)
        axis=vectors[np.argmax(np.linalg.norm(vectors,axis=1))]
        # The paving at the meridian runs across the north-south brass line.
        if ident=='2362716':kind=2;axis=(1,.02379)
        if ident=='6750981':kind=4
        cv.fillPoly(im,[pts]+[pixels(r) for r in holes],(kind,angle(axis),1))
        return
    u=width or widths.get(road,3.1)
    for j,_,_,theta in segments(q):
        style=5 if int(ident) in photo and j==2 else kind
        cv.line(im,pts[j],pts[j+1],(style,theta,2 if width else 3),max(1,round(u/step)-1))
# Squares with photo evidence override centre lines crossing them. Aerial
# colour remains undisturbed wherever no surface evidence was found.
def priority(item):
    k,(road,_,area,*rest)=item
    return 9 if k=='2362716' else 0 if area else 4 if road in ['footway','path'] else 1
# Third Courtyard at Prague Castle. Digitised in the 5 cm IPR ortho
# image whose 30% contact proof has six pixels per metre, north at top.
court=[(179,252),(273,120),(330,272),(799,109),(913,69),(928,161),
       (849,236),(808,317),(863,441),(605,717),(464,765),(386,738)]
def original(records):
    """Family, bearing and provenance on the original street-width grid."""
    im=np.zeros((h,w,3),'u1')
    for key,r in sorted(records.items(),key=priority):scan(im,key,r)
    cv.fillPoly(im,[pixels(np.array(court)/6+[-885,-510])],(6,angle((.7392,.6734)),4))
    return im

if __name__=='__main__':
    from prague.paving import publish
    if len(sys.argv)>1:refresh(Path(sys.argv[1]))
    rows=json.loads(p.read_text())
    publish(rows,original(rows),segments,photo,target)
