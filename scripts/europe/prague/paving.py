"""Conform the Prague stone overlays to the registered municipal polygons.

None of the IPR surface codes implies a particular block size or pattern.
The tile motifs remain photographic samples. Byte 0 of the chart stores
32 * sample family + provenance, byte 1 the axial angle and byte 2 the
edge attenuation. The unchanged 4096 x 2560 disk texture is also readable
at the crosshair. Version and attribution are described in the module notes.
"""
from pathlib import Path
import json

import cv2 as cv
import numpy as np
from scipy.spatial import cKDTree

here=Path(__file__).resolve().parent
web=here.parents[2]/'web/europe/fabric'
names=['no_detail','osm_polygon','osm_width','estimated_width','ipr_court',
       'ipr_road_osm_line','ipr_road_osm_polygon','ipr_stone']
walk=('footway','path')
step=.625

def load_survey(folder=web):
    records=json.loads((folder/'plots.json').read_text())
    img=cv.imread(str(folder/'plots.webp'))
    ids=img[:,:,0].astype('u2')+(img[:,:,1].astype('u2')<<8)
    assert ids.shape==(2560,4096) and not img[:,:,2].any()
    assert np.all((ids<len(records))|(ids>=65532))
    kind,material=np.zeros((2,65536),'u2')
    kind[1:len(records)]=[v[1] for v in records[1:]]
    material[1:len(records)]=[v[2] for v in records[1:]]
    return records,ids,kind,material

def samples(records,blocked,segments,photographed):
    # Capture directions on the actual centrelines, without buffering them
    # across narrow pavements, building entrances or neighbouring streets.
    runs=[]
    def add(key,road,xy,tile,width):
        # Distance caps limit the reach of a material label at an intersection,
        # even when both branches happen to be one municipal polygon.
        limit=3.1 if road in walk else 3.2 if road=='cycleway' else 6.2
        if width:limit=max(limit,width*.5+.5)
        typ=1 if road in walk else 2 if road=='pedestrian' else 3
        for j,a,b,angle in segments(xy):
            n=int(np.ceil(np.hypot(b[0]-a[0],b[1]-a[1])/.238))
            if not n:continue
            t=(np.arange(n)+.5)/n
            x,z=a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])
            k=5 if int(key) in photographed and j==2 else tile
            u=np.empty((n,6),'f')
            u[:,0]=x;u[:,1]=z;u[:,2:]=[k,angle,typ,limit]
            runs.append(u)
    for key,(road,stone,area,width,q,_) in records.items():
        if not area:
            tile=3 if stone=='paving_stones' else 4 if road in walk else 1
            add(key,road,q,tile,width)
    for key,(road,_,q) in blocked.items():add(key,road,q,0,None)
    v=np.concatenate(runs)
    return v[(abs(v[:,0])<1279.9999)&(abs(v[:,1])<799.9999)]

def split(ids,values):
    order=np.argsort(ids,kind='stable')
    locs=np.flatnonzero(np.diff(ids[order]))+1
    return {int(ids[j[0]]):values[j] for j in np.split(order,locs)}

def centrelines(road,ids,kind,material,old,obs):
    select=ids.ravel()
    part=np.flatnonzero((select>0)&(select<len(road)))
    grouped=split(select[part],part)
    y=np.floor((obs[:,1]+800.)/step).astype(int)
    x=np.floor((obs[:,0]+1280.)/step).astype(int)
    pins=split(ids[y,x],obs)
    a=old.reshape(-1,3)
    out=a.copy()
    out[(select==65535)|(select==65532)]=0
    out[part]=0
    # Only an observed OSM path can put street samples inside a garden.
    out[(select==65533)&(a[:,2]==1)]=0
    out[(select==65533)&(a[:,0]==1)]=0
    for obj,idx in grouped.items():
        k,m=kind[obj],material[obj]
        if m not in (3,99):continue
        area=a[idx,2]==1
        xy=(np.column_stack((idx%4096,idx//4096))+.5)*step-[1280,800]
        seed=pins.get(obj)
        if seed is not None:
            # Foot crossings do not turn a whole carriageway into pavement.
            # A road centre line cutting a corner does not recolour a sidewalk.
            if k in (5,11,17,55,320):seed=seed[seed[:,4]!=1]
            elif k in (7,53):seed=seed[seed[:,4]!=3]
        if seed is not None and len(seed):
            dist,which=cKDTree(seed[:,:2]).query(xy)
            tile,angle,_,limit=seed[which,2:].T
            ok=(tile>0)&(dist<=limit)
            if k==7:ok&=dist<=np.where(tile==5,1.10,4.2)
            if k==5:ok&=dist<=np.where(tile==5,1.10,7.5)
            keep=idx[ok]
            out[keep,0]=tile[ok]
            out[keep,1]=angle[ok]
            out[keep,2]=5
            # A square must not turn a mapped asphalt through-road to stone.
            area&=(tile>0)|(dist>limit)
        # Restrict the large plaza overlays to walks and pedestrian space.
        # The old town runs across several separate municipal boundaries.
        if k in (5,7,53):
            keep=idx[area]
            out[keep]=a[keep]
            out[keep,2]=6
        if m==3:
            # The municipal label is a prevailing surface. Retain the
            # nearest surveyed direction, never invent a new orientation.
            live=out[idx,0]>0
            holes=~live
            if seed is not None and len(seed):
                holes&=(tile>0)|(dist>limit)
            if live.any() and holes.any():
                d,j=cKDTree(xy[live]).query(xy[holes])
                safe=d<4.
                around=idx[live][j[safe]]
                keep=idx[holes][safe]
                out[keep]=out[around]
                out[keep,2]=7
            out[idx[out[idx,0]>0],2]=7
    return out.reshape(old.shape)

def render(records,base,segments,photo,folder=web):
    plates,ids,k,m=load_survey(folder)
    blocked=json.loads((here/'exclude.json').read_text())
    obs=samples(records,blocked,segments,photo)
    chart=centrelines(plates,ids,k,m,base,obs)
    # Registration of the third courtyard was made on an orthoimage.
    # Exclude the separately modelled steps, statuary and palace walls.
    yard=(base[:,:,0]==6)&(ids==65534)
    chart[yard]=base[yard]
    edge=cv.distanceTransform((chart[:,:,0]!=0).astype('u1'),cv.DIST_L2,5)
    packed=chart.copy()
    packed[:,:,0]=chart[:,:,0]*32+chart[:,:,2]
    packed[:,:,2]=(edge*159).clip(0,255).astype('u1')
    return packed

def area(cells):
    return round(int(cells)*step**2,2)

def stats(raw):
    sources=raw[:,:,0]%32
    family=raw[:,:,0]//32
    bins=np.bincount(sources.ravel(),minlength=len(names))
    assert len(bins)==len(names)
    assert np.array_equal(family==0,sources==0) and np.array_equal(raw[:,:,2]>0,family>0)
    n=int(bins[1:].sum())
    return dict(step_m=step,mask_m2=area(n),family_counts=np.bincount(family.ravel()).tolist(),
                extent_sources={key:dict(pixels=int(bins[j]),m2=area(bins[j]),pct=round(100*bins[j]/n,3))
                                for j,key in enumerate(names) if j})

def audit(packed,base,folder=web):
    refs,ids,k,m=load_survey(folder)
    src=packed[:,:,0]%32
    was=base[:,:,0]>0
    applied=src>0
    mapped=(ids>0)&(ids<len(refs))
    assert not (applied&(ids==65535)).any()
    assert np.array_equal(mapped&applied,src>=5)
    assert np.all((m[ids[applied&mapped]]==3)|(m[ids[applied&mapped]]==99))
    assert np.array_equal(src==7,applied&(m[ids]==3))
    assert not ((src==4)&(ids!=65534)).any()
    before=base[:,:,0]*32+base[:,:,2]
    old=base.copy()
    old[:,:,0]=before
    report=stats(packed)
    report['original']=stats(old)
    uncertain=base[:,:,2]==3
    changes=dict(
        old_blocked=was&(ids==65535),old_conflict=was&mapped&(m[ids]!=3)&(m[ids]!=99),
        old_estimate_retained=uncertain&(src==3),old_estimate_clipped=uncertain&~applied,
        old_estimate_registered=uncertain&(src>=5),retracted=was&~applied,
        added=(~was)&applied,overlap=was&applied,traffic_mask=applied&mapped)
    report['change_m2']={key:area(mask.sum()) for key,mask in changes.items()}
    report['municipal']={'records':len(refs)-1,'drawable':len(np.unique(ids[mapped])),
                         'with_detail':len(np.unique(ids[mapped&applied])),
                         'surface_codes':{str(v):area((applied&mapped&(m[ids]==v)).sum())for v in (3,99)}}
    assert not (uncertain&applied&(src!=3)&(src<5)).any()
    return report

def publish(records,base,segments,photo,folder=web):
    packed=render(records,base,segments,photo,folder)
    report=audit(packed,base,folder)
    chart=folder/'streets.webp'
    assert cv.imwrite(str(chart),packed[:,:,::-1],[cv.IMWRITE_WEBP_QUALITY,101])
    assert np.array_equal(cv.imread(str(chart))[:,:,::-1],packed)
    print(json.dumps(report,indent=2))
