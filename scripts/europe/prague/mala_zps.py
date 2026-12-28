"""Prague 1, ZPS 2026-11-30. Read only the local topside of streets.

Only use 2D boundaries of polygons. For vertical checks use the individual
KR survey stations in metres above the original Baltic datum, not the Z
coordinates GEOS interpolates at intersections of unrelated survey lines.
"""
from pathlib import Path
import numpy as np
import sqlite3,shapely
import cv2
from survey import convert,TO_GRID,RIVER
from mala_survey import TEMP,SHEET,plan,plan_at

KINDS={
    53:'platform',24:'tram',5:'road',7:'walk',11:'park',13:'island',15:'median',320:'side',
    168:'wall',166:'stair',189:'yard',201:'sign',199:'fence',186:'pole',323:'sublines',
    304:'curbs',215:'green',338:'bowl',162:'railings',1:'wallhouse',163:'base',202:'misc'
}
PALETTE={
   'platform':(36,192,255),'tram':(150,30,147),'walk':(44,154,37),'road':(165,70,39),
   'park':(248,132,29),'island':(74,234,245),'median':(165,185,50),'side':(220,178,165),
   'curbs':(0,0,255),'sublines':(0,255,255),'sign':(245,5,203),'fence':(234,223,17),
   'pole':(4,21,236),'railings':(120,255,120),'stair':(176,212,225),
}

def rows(group,bounds=SHEET,kinds=None):
    src=Path('zps')/f'ZPS_{group}.gpkg'
    db=sqlite3.connect('file:'+str(src)+'?mode=ro',uri=True)
    x,z,e,s=bounds
    ring=shapely.box(*bounds)
    left,bottom,right,top=shapely.transform(ring,lambda v,w:convert(v,w,TO_GRID),interleaved=False).bounds
    try:
        for name,shape in db.execute('select table_name,column_name from gpkg_geometry_columns'):
            code=int(name.split('#')[-1].split('_')[0][4:-2])
            label=KINDS.get(code)
            if not label or kinds and label not in kinds:continue
            cols=['ID',shape,'TridaPresnostiPoloha','TridaPresnostiVyska','DatumZmeny']
            fields=[v[1] for v in db.execute(f'pragma table_info([{name}])')]
            # The linear stair records lack both accuracy columns.
            cols=[col if col in fields else 'NULL' for col in cols]
            surf='PrevazujiciPovrch'
            cols+=([surf] if surf in fields else ['NULL'])
            where=' where UrovenUmisteniObjektuZPS=0' if 'UrovenUmisteniObjektuZPS'in fields else ''
            for ident,b,h,v,d,face in db.execute(f'select {",".join(cols)} from [{name}]'+where):
                if not b:continue
                assert b[:2]==b'GP'
                n=(0,32,48,48,64)[(b[3]>>1)&7]
                if n:
                    l,r,t,u=np.frombuffer(b,dtype='<f8',count=4,offset=8)
                    if l>right or t>top or r<left or u<bottom:continue
                g=shapely.from_wkb(b[8+n:])
                if g.has_z:
                    g=shapely.transform(g,lambda a,b,c:(*convert(a,b),c-RIVER),interleaved=False,include_z=True)
                else:g=shapely.transform(g,convert,interleaved=False)
                if g.intersects(ring):yield label,ident,g,(face,h,v,d)
    finally:db.close()

def parts(g):
    if g.is_empty:return
    if g.geom_type.startswith('Multi')or g.geom_type=='GeometryCollection':
        for r in g.geoms:yield from parts(r)
    else:yield g

def plot(mark=False):
    import collections
    counts=collections.Counter()
    img=plan();img=(img*.76).astype('u1')
    if not mark:
        a=img.copy()
        for k,i,g,p in rows('OPL',kinds=PALETTE):
            counts[k]+=1
            for r in parts(g.intersection(shapely.box(*SHEET))):
                if r.geom_type!='Polygon':continue
                u=[np.int32(plan_at(np.asarray(j.coords)[:,:2]))for j in [r.exterior,*r.interiors]]
                cv2.fillPoly(a,u,PALETTE[k])
                cv2.polylines(img,u,True,(230,230,246),1,cv2.LINE_AA)
                v=tuple(np.int32(plan_at(np.asarray(r.representative_point().coords)[0,:2])))
                if r.area>15:
                    cv2.putText(img,f'{k[0:3]}{i%10000}/{p[0]or 0}',v,0,.44,(255,255,255),1,cv2.LINE_AA)
                if k=='platform':print(k,i,p,round(g.area,2),str(g)[:370])
        img=cv2.addWeighted(img,.71,a,.49,0)
    else:
        for k,i,g,p in rows('KR',kinds=['sublines','curbs','sign','pole','railings','fence']):
            counts[k]+=1
            for r in parts(g):
                u=np.int32(plan_at(np.asarray(r.coords)[:,:2]))
                if len(u)<2:
                    cv2.circle(img,tuple(u[0]),6,PALETTE[k],2,cv2.LINE_AA)
                else:cv2.polylines(img,[u],False,PALETTE[k],2 if k in ['railings','fence']else 1,cv2.LINE_AA)
    print(counts)
    cv2.imwrite(str(TEMP/('kr.jpg' if mark else 'opl.jpg')),img,[1,97])

if __name__=='__main__':plot();plot(True)
