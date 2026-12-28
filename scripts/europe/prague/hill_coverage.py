"""Audit Prague source layers without rebuilding or editing the city.

The denominators differ and are not added. Counts refer to the source
atlases, original roof triangles and street masks, not screen coverage at
any single moment. The composite city replaces a subset of these meshes.
"""
from runpy import run_path
import json
from pathlib import Path
import cv2 as cv
import numpy as np
from hill_ipr import WEB, ROOT, data

def images():
    a=data()[1]['atlas']
    counts=a['counts']
    def layer(prefix):
        pick={i:q for i,q in counts.items()if i.startswith(prefix)}
        area=sum(q['total']for q in pick.values())
        enhanced=sum(a['registration'][i]['accepted']*q['total']for i,q in pick.items())
        return {'images':len(pick),'total':area,'observed':sum(q['survey']for q in pick.values()),
                'summer_confidence_gt_025_pct':round(100*enhanced/area,3)}
    x,y=layer('map'),layer('focus')
    walls={k:sum(q[k]for i,q in counts.items()if i.startswith('wall'))
           for k in ['total','observed','dilated','hidden']}
    return {'map':x,'focus':y,'details':len(a['details'][0]),'sides':walls}

def street_masks():
    # Read the two registered soil/road textures. The old untrimmed
    # paint order is evaluated for comparison, with no output writes.
    from paving import audit
    script=ROOT/'scripts/europe/streets.py'
    records=json.loads(script.with_suffix('.json').read_text())
    old=run_path(str(script))['original'](records)
    actual=cv.imread(str(WEB.parent/'fabric/streets.webp'))
    return audit(actual[:,:,::-1],old)

def original_slopes():
    # Use the same eligibility rule as fabric/index.js. These are sloping
    # surfaces, not all roofs. Exclude horizontal floor plates. Do not
    # include later replacement geometry or combine it with this result.
    raw,header,start=data()
    owners=set()
    out={}
    selected=[('roofs','overhead'),('wall','lateral'),('survey','3D_photo')]
    for prefix,name in selected:
        area=projection=0.
        triangles=0
        ids=set()
        for k,g in header['meshes'].items():
            if not k.startswith(prefix):continue
            def read(key,dtype,n):
                return np.frombuffer(raw,dtype,count=n,offset=start+g[key])
            p=read('pos','<i2',3*g['count']).reshape(3,-1).cumsum(1,dtype=np.int16).T
            ind=read('ind','<u4',g['length']).cumsum(dtype='u4').reshape((-1,3))
            u=read('owner','<u2',len(ind))
            t=p[ind]/[g['scale'],100,g['scale']]
            normals=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
            a=np.linalg.norm(normals,axis=1)
            b=np.abs(normals[:,1])
            ok=(a>=.001)&(b>=.172*a)&(b<=.967*a)
            area+=a[ok].sum()*.5
            projection+=b[ok].sum()*.5
            triangles+=int(ok.sum())
            ids.update(map(int,u[ok]))
        owners.update(ids)
        out[name]=dict(sloped_m2=round(area,2),sum_horizontal_m2=round(projection,2),
                       triangles=triangles,owners=len(ids))
    out['distinct_owners']=len(owners)
    return out

if __name__=='__main__':
    print(json.dumps({'source_atlases':images(),'street_masks':street_masks(),
                      'ipr_slopes':original_slopes()},indent=2))
