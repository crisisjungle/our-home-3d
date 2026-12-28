"""Cover party walls where the Italian sites remove a neighbouring building.

Never add a door or window where the 2023 survey has no direct observation.
Keep the same vertices, UVs, ownership and lighting path. A secondary atlas
only covers unobserved texels in the composed view. Run after build.py.
"""
import argparse
import json
from pathlib import Path
import zlib
import cv2
import numpy as np
import shapely as S

from build import SITES, TARGET, features
import landmarks
from photos import wall_charts, pack_atlas, PATCH

# Uninterrupted plaster and exposed masonry in the municipal oblique survey.
# Each sample: IPR id, page, known unoccupied region in the original atlas.
SAMPLES=[
    ('77526',0,(502,2372,642,2482)),
    ('79878',0,(3738,1427,3786,1495)),
    ('75563',3,(3769,3814,3802,3857)),
]
PITCH=.104
PAD=4
WIDTH=4096


def open_package(folder):
    data=zlib.decompress((folder/'city.bin').read_bytes())
    size=int.from_bytes(data[:4],'little')
    header=json.loads(data[4:4+size])
    base=(size+7)&~3
    def extract():
        for name,rec in header['meshes'].items():
            if 'owner' not in rec:continue
            n=rec['count']
            a=np.frombuffer(data,'<i2',3*n,base+rec['pos']).reshape(3,-1)
            a=a.cumsum(1,dtype='i2').T/[rec['scale'],100,rec['scale']]
            k=rec['length']
            i=np.frombuffer(data,'<u4',k,base+rec['ind']).cumsum(dtype='u4').reshape(-1,3)
            o=np.frombuffer(data,'<u2',len(i),base+rec['owner'])
            yield name,a,i,o
    return header,extract()


def removed(info,meshes):
    """Repeat survey.js's triangle / rectangle overlap on the shipped mesh."""
    builds=np.asarray([e[2]!='bridges' for e in info],bool)
    seen=np.zeros(len(info),bool)
    for name,x,t,owner in meshes:
        pos=x[t][:,:,[0,2]]
        a,b=pos[:,:,0],pos[:,:,1]
        lo,hi,left,right=a.min(1),a.max(1),b.min(1),b.max(1)
        for x0,z0,x1,z1,*_ in SITES:
            q=np.flatnonzero((~seen[owner])&builds[owner]&(hi>x0)&(lo<x1)&(right>z0)&(left<z1))
            if len(q)==0:continue
            pts=pos[q]
            dx=pts[:,:,1]-np.roll(pts[:,:,1],1,axis=1)
            dz=np.roll(pts[:,:,0],1,axis=1)-pts[:,:,0]
            d=dx*((x0+x1)/2-pts[:,:,0])+dz*((z0+z1)/2-pts[:,:,1])
            e=dx*(np.roll(pts[:,:,0],-1,axis=1)-pts[:,:,0])+dz*(np.roll(pts[:,:,1],-1,axis=1)-pts[:,:,1])
            r=.5*(abs(dx)*(x1-x0)+abs(dz)*(z1-z0))
            ok=((np.minimum(d,d-e)<=r+1e-8)&(np.maximum(d,d-e)>=-r-1e-8)).all(axis=1)
            seen[owner[q[ok]]]=True
    return seen


def neighbours(pos,group,seen,charts,points,count):
    # Keep the neighbouring id as a witness. A partial set of parcels or
    # a view of the original street must leave its party wall unchanged.
    lots=[]
    deleted=[]
    for idx in np.flatnonzero(seen):
        tri=pos[group==idx][:,:,[0,2]]
        polygons=S.polygons(tri)
        footprint=S.union_all(polygons[S.area(polygons)>.001])
        if not footprint.is_empty:
            lots.append(footprint)
            deleted.append(idx)
    contact=S.STRtree(lots)
    src=S.points(points.mean(1)[:,[0,2]])
    labels,d=contact.query_nearest(src,max_distance=14.,return_distance=True)
    closest=np.full(count,np.inf)
    mates=np.full(count,-1,int)
    for ix in np.argsort(d)[::-1]:
        k=charts[labels[0,ix]]
        mates[k]=deleted[labels[1,ix]]
        closest[k]=d[ix]
    return mates,closest


def height_grid(p,g,seen):
    # Visibility from the exposed wall to the remaining rooftops. Do not
    # bake direct sunlight or shadows from a particular time of day.
    grid=np.zeros((1620,2010),'f4')
    q=p[~seen[g]]
    mask=(q[:,:,0].min(1)<1090)&(q[:,:,0].max(1)>95)&(q[:,:,2].max(1)>-674)&(q[:,:,2].min(1)<605)
    q=q[mask]
    coords=np.rint((q[:,:,[0,2]]-[92,-680])*[2,1.25]).astype('i4')
    y=q[:,:,1].mean(1)
    for i in y.argsort():
        cv2.fillConvexPoly(grid,coords[i],float(y[i]))
    return grid


def occlusion(grid,base,along,normal,w,h,dx,dy):
    # Measured roofline angles at a fan of azimuths, each sampled outward
    # at six radii. For double-sided mesh faces take the brighter side.
    col=np.arange(w,dtype='f4')+.5
    row=np.arange(h,dtype='f4')+.5
    floor=base[1]-row*dy
    n=normal[[0,2]]
    u=along[[0,2]]
    points=base[[0,2]]+u*(col*dx)[:,None]
    angles=np.array([-1.09,-.53,0.,.53,1.09],'f4')
    dist=np.array([1.15,2.32,4.67,8.9,16.75,31.],'f4')
    answer=[]
    for sign in (-1.,1.):
        axis=np.cos(angles[:,None])*n*sign+np.sin(angles[:,None])*u
        coord=points+dist[:,None,None,None]*axis[None,:,None,:]
        x,z=np.moveaxis(np.rint((coord-[92,-680])*[2,1.25]).astype('i4'),-1,0)
        roofs=grid[z.clip(0,1619),x.clip(0,2009)]
        high=np.zeros((len(angles),h,w),'f4')
        for i,r in enumerate(dist):
            np.maximum(high,(roofs[i,:,None,:]-floor[None,:,None])/r,out=high)
        answer.append(np.average(np.arctan(high),axis=0,weights=np.cos(angles)))
    # Suppress hard stripes at the discretization edges of the height map.
    angle=cv2.GaussianBlur(np.minimum(*answer),(0,0),sigmaX=.52/dx,sigmaY=.46/dy)
    return 1.-.259*angle


def measure(head,seen,p,g,kind,info):
    heights,_,_=landmarks.prepare(p,g,info)
    ids,chart,probe,_=wall_charts(p,g,kind,.43,heights)
    mapping=np.full(len(p),-1,'i4')
    mapping[ids]=chart
    sheet=np.load('walls.npz')
    tiles=sheet['ids']
    page,uv=sheet['pages'],sheet['uv']
    ch=mapping[tiles]
    count=len(probe)
    assert ch.min()>=0
    owners=np.full(count,-1,'i4')
    owners[ch]=g[tiles]
    valid=~seen[owners]&(owners>=0)&np.asarray([e[2]!='bridges'for e in info],bool)[owners]
    surf=p[tiles]
    mates,distance=neighbours(p,g,seen,ch,surf,count)
    # Recessed party walls may stand at the back of a narrow light well.
    # Include the same building's unmeasured returns in that setback.
    main=(distance<4.8)&valid
    returns=(distance<14.)&np.isin(owners,np.unique(owners[main]))
    near=(main|returns)&valid
    lo=np.full((count,2),np.inf)
    hi=np.zeros((count,2))
    np.minimum.at(lo,ch,uv.min(axis=1))
    np.maximum.at(hi,ch,uv.max(axis=1))
    area=np.zeros(count)
    np.add.at(area,ch,np.linalg.norm(np.cross(surf[:,1]-surf[:,0],surf[:,2]-surf[:,0]),axis=1)*.5)
    pages=np.full(count,-1)
    pages[ch]=page
    elev=np.array(head['atlas']['wallPages'])
    uvsize=np.column_stack((np.full(count,4096),elev[pages]))
    lo[~valid]=0
    lo=np.floor(lo*uvsize+.0001).astype(int)
    hi=np.ceil(hi*uvsize-.0001).astype(int)
    # Find the physical frame of every patch. A second UV pass must
    # reconstruct the very same point in metres despite atlas padding.
    lower=np.full((count,2),np.inf)
    upper=np.full((count,2),-np.inf)
    for j,axis in enumerate(['along','down']):
        u=np.einsum('ijk,ik->ij',surf,probe[axis][ch])
        np.minimum.at(lower[:,j],ch,u.min(1))
        np.maximum.at(upper[:,j],ch,u.max(1))
    center=np.zeros((count,3),'f4')
    center[ch]=surf.mean(1)
    bases=probe['normal']*np.sum(probe['normal']*center,axis=1)[:,None]
    bases[valid]+=probe['along'][valid]*lower[valid,:1]+probe['down'][valid]*lower[valid,1:]
    return dict(valid=valid,near=near,main=main,mates=mates,owners=owners,area=area,pages=pages,
                lo=lo,hi=hi,probe=probe,span=upper-lower,bases=bases)


def read_materials(a,info):
    # Tone is per building. Filter dark shop windows, red roofs, trees and
    # edges of recesses out of the local plaster measurement.
    lo,hi,owners,valid,pages=[a[k] for k in ('lo','hi','owners','valid','pages')]
    mask={}
    samples=[]
    targets=np.unique(owners[a['near']])
    blobs={k:[] for k in targets}
    for i in range(1+pages.max()):
        raw=np.load(f'wall{i}.npz')
        color,w=raw['color'],raw['weight']
        for uid,page,(x,y,u,v) in SAMPLES:
            if page!=i:continue
            j,=np.flatnonzero((lo[:,0]<=x)&(lo[:,1]<=y)&(hi[:,0]>=u)&(hi[:,1]>=v)&(pages==page)&valid)
            if info[owners[j]][0]!=uid or (w[y:v,x:u]<254).mean()>.01:
                raise ValueError('Check material sample '+uid)
            crop=cv2.cvtColor(color[y:v,x:u],cv2.COLOR_BGR2GRAY).astype('f4')
            residual=crop-cv2.GaussianBlur(crop,(0,0),10.8)
            samples.append((residual/residual.std(),a['span'][j]/(hi[j]-lo[j])))
        for j in np.flatnonzero((pages==i)&valid&np.isin(owners,targets)):
            x,y=lo[j];u,v=hi[j]
            tile=color[y:v,x:u]
            weights=w[y:v,x:u]
            if not weights.size:continue
            if a['near'][j] and a['area'][j]>2. and weights.mean()<255*(.97 if a['main'][j] else .74) and abs(a['probe']['normal'][j,1])<.132:
                mask[j]=weights.copy()
            b,t,r=cv2.split(tile)
            bright=(weights==255)&(r>=99)&(r<244)&(t>r*.78)&(b>r*.60)&(b<t*1.13)&(t>95)
            if bright.any():blobs[owners[j]].append(tile[bright])
    result={}
    for owner,values in blobs.items():
        if not values:continue
        data=np.concatenate(values).astype('f4')
        result[owner]=np.mean(data,axis=0)
    return mask,samples,result


def render(j,piece,q,shade,samples,weight,tone):
    # Reuse only the unpatterned, monochrome surface variation of the
    # three measured fields. Their scale is measured in metres.
    w,h=int(piece['w'])-2*PAD,int(piece['h'])-2*PAD
    width,height=q['span'][j]
    dx=width/w;dy=height/h
    a=q['probe'][j]
    base=q['bases'][j]
    light=occlusion(shade,base,a['along'],a['normal'],w,h,dx,dy)
    station=np.dot(base,a['along'])+np.arange(w)*dx
    altitude=base[1]-np.arange(h)*dy
    relief=np.zeros((h,w),'f4')
    for (sample,spacing),amp in zip(samples,[5.2,5.7,3.6]):
        # Explicitly mirror the metres onto the finite source field.
        # Some remap backends clamp very large out-of-range coordinates
        # to a single texel before applying BORDER_REFLECT_101.
        def fold(t,n):
            r=n-1
            return np.abs(np.mod(t+r,2*r)-r)
        u,v=np.meshgrid(fold(station/spacing[0],sample.shape[1]),
                        fold(-altitude/spacing[1],sample.shape[0]))
        relief+=amp*cv2.remap(sample,u.astype('f4'),v.astype('f4'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT_101)
    if w>50 and h>50 and np.std(relief)<1.:
        raise RuntimeError(f'Flat material on exposed wall {j}')
    exposure=1.-.226*np.exp(-.78*(height-np.arange(h)*dy))
    base_light=light*exposure[:,None]
    ink=base_light[:,:,None]*(tone[None,None,:]+np.clip(relief,-28,28)[:,:,None])
    alpha=cv2.resize(255-weight,(w,h),interpolation=cv2.INTER_LINEAR)
    if float(np.mean(weight==255))<.085 and weight.shape[1]>6:
        # atlas.walls() uniformly filled these very sparse maps.
        alpha.fill(255)
    image=np.dstack((np.clip(ink,0,255).astype('u1'),alpha))
    return cv2.copyMakeBorder(image,PAD,PAD,PAD,PAD,cv2.BORDER_REPLICATE)


def build(folder,output):
    head,meshes=open_package(folder)
    p,g,kind,info=features()
    assert head['features']==info and head['refinedSites']==SITES
    seen=removed(info,meshes)
    q=measure(head,seen,p,g,kind,info)
    masks,samples,tones=read_materials(q,info)
    print('Removed buildings',int(seen.sum()),'wall maps with occlusions',len(masks),flush=True)
    shade=height_grid(p,g,seen)
    choices=sorted(masks)
    patches=np.zeros(len(choices),PATCH)
    patches['w'],patches['h']=(np.ceil(q['span'][choices]/PITCH)+2*PAD).T
    pages,heights=pack_atlas(patches,WIDTH)
    if pages.max():raise ValueError('Increase gable atlas size')
    out=np.zeros((heights[0],WIDTH,4),'u1')
    records={}
    keep=[]
    fallback=[]
    source={}
    for j,patch in zip(choices,patches):
        x,y,w,h=[int(patch[k])for k in ('x','y','w','h')]
        owner=q['owners'][j]
        uid=info[owner][0]
        key='wall'+str(q['pages'][j])
        if owner in tones:
            tone=tones[owner]
        else:
            # Should all observed pale walls be absent, retain the
            # original local atlas fill, including its measured hue.
            if key not in source:
                source[key]=cv2.imread(str(folder/(key+'.webp')))
            a,b=q['lo'][j];c,d=q['hi'][j]
            tone=np.median(source[key][b:d,a:c].reshape(-1,3),axis=0)
            fallback.append(uid)
        tone=tone*.898
        m=render(j,patch,q,shade,samples,masks[j],tone)
        out[y:y+h,x:x+w]=m
        keep.append(uid)
        records.setdefault(key,[]).append([int(owner),int(q['mates'][j]),*q['lo'][j].astype(int).tolist(),
            *q['hi'][j].astype(int).tolist(),x+PAD,y+PAD,w-2*PAD,h-2*PAD])
    output.mkdir(exist_ok=True,parents=True)
    name=output/'gable.webp'
    if not cv2.imwrite(str(name),out,[cv2.IMWRITE_WEBP_QUALITY,90]):raise OSError(name)
    (output/'gable.json').write_text(json.dumps(dict(size=[WIDTH,heights[0]],faces=records),
        separators=(',',':'),default=int)+'\n')
    print('Texture',WIDTH,heights[0],name.stat().st_size,'buildings',len(set(keep)),'unmeasured tones',sorted(set(fallback)))
    print('Old town control',[(uid,keep.count(uid))for uid in ['83612','84051']])


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--input',type=Path,default=TARGET)
    parser.add_argument('--output',type=Path,default=TARGET.parent/'streets')
    options=parser.parse_args()
    build(options.input,options.output)
