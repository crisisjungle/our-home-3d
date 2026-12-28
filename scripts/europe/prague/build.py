"""Rebuild the offline Prague mesh and registered imagery. See module docs."""
from pathlib import Path
from struct import pack
import argparse
import re
import json
import shutil
import zlib
import cv2
import numpy as np
from survey import buildings,tin,surface,TO_GRID
from photos import decompress
from sources import MeshData, REGION, SOURCES
import atlas
import landmarks
import bridge
import weir
import obelisk
import vitus
from junctions import conform

ROOT=Path(__file__).resolve().parents[3]
TARGET=ROOT/'web/europe/prague/data'

def parcels():
    """Read only the host's literal numeric rectangles. Never execute host JS."""
    source=(ROOT/'web/europe/city.js').read_text()
    found=re.search(r'export\s+const\s+parcels\s*=\s*(\[.*?\n\s*\])',source,re.S)
    if not found:
        raise ValueError('Expected export const parcels in web/europe/city.js')
    raw=re.sub(r'//[^\n]*','',found[1])
    items=json.loads(re.sub(r',\s*\]',']',raw))
    if not items or any(len(row) not in (4,5) or row[0]>=row[2] or row[1]>=row[3]
                        or not all(isinstance(v,(int,float)) for v in row) for row in items):
        raise ValueError('Bad parcel geometry')
    return items


SITES=parcels()


def intersects(tris,box,pad=0):
    return ((tris[:,:,0].min(axis=1)<box[2]+pad)&(tris[:,:,0].max(axis=1)>box[0]-pad)&
            (tris[:,:,2].min(axis=1)<box[3]+pad)&(tris[:,:,2].max(axis=1)>box[1]-pad))


def features():
    objects=[]
    for label in ('7-1','6-1','bridges'):
        name='mosty.zip' if label=='bridges' else 'BD3_Prah_'+label+'_mp.zip'
        for ident,date,tri in buildings(name,REGION):
            if intersects(tri,REGION).any():
                if ident=='70215':tri=vitus.open_portal(tri)
                if ident=='71723':tri=obelisk.stone(tri)
                objects.append([ident,date,label,tri])
    p=np.concatenate([t for i,d,s,t in objects])
    info=[[i,d,s] for i,d,s,t in objects]
    group=np.repeat(np.arange(len(info)),[len(t) for i,d,s,t in objects])
    kind=np.array([s=='bridges' for i,d,s in info])[group]
    return p,group,kind,info


class Package:
    def __init__(self):
        self.data=bytearray()
        self.images={}
        self.header={'meshes':{},'sources':SOURCES,'jtsk':TO_GRID.tolist()}

    def append(self,arr):
        self.data.extend(bytes((-len(self.data))%4))
        start=len(self.data)
        self.data.extend(np.ascontiguousarray(arr).tobytes())
        return start

    def image(self,name,color,quality):
        f=Path('cache-'+name+'.webp')
        assert cv2.imwrite(str(f),color,[cv2.IMWRITE_WEBP_QUALITY,quality])
        self.images[name]=f

    def mesh(self,key,tri,uv=None,owner=None,scale=20):
        # Delta-encode the 16-bit coordinates and _separate_ the attribute
        # channels to retain locality through zlib. Keep the public topology.
        xyz=tri.reshape(-1,3)
        pos=np.rint(xyz*[scale,100,scale])
        assert pos.min()>=-32768 and pos.max()<32768 and np.isfinite(pos).all(),key
        pos=pos.astype('<i2')
        if uv is not None:
            tex=np.rint(uv.reshape(-1,2).clip(0,1)*65535).astype('<u2')
            combined=np.column_stack((pos,tex.view('<i2')))
        else:combined=pos
        composite=np.ascontiguousarray(combined).view('V'+str(2*combined.shape[1])).reshape(-1)
        _,i,ids=np.unique(composite,return_index=True,return_inverse=True)
        order=np.argsort(i)
        first=i[order]
        m=len(first)
        dest=np.empty(m,'i4')
        dest[order]=np.arange(m)
        ind=dest[ids]
        vertices=pos[first]
        if uv is not None:tex=tex[first]
        if key=='terrain':
            vertices,tex,ind=conform(vertices,tex,ind)
            m=len(vertices)
        coord=vertices.T.copy()
        coord[:,1:]-=coord[:,:-1]
        index=ind.astype('<i4')
        index[1:]-=index[:-1]
        rec={'pos':self.append(coord),'count':m,'ind':self.append(index),
             'length':len(index),'scale':scale}
        if uv is not None:rec['uv']=self.append(tex.T)
        if owner is not None:rec['owner']=self.append(owner.astype('<u2'))
        if key.startswith('survey') and owner is not None:
            slots=np.zeros(len(owner),'u1')
            ident=next(k for k,item in enumerate(self.header['features']) if item[0]=='1000484')
            slots[owner==ident]=bridge.statue_slots(tri[owner==ident])
            if slots.any():rec['slots']=self.append(slots)
        self.header['meshes'][key]=rec
        print(key,len(tri),'triangles',m,'vertices',flush=True)

    def finish(self,target):
        target.mkdir(exist_ok=True,parents=True)
        header=json.dumps(self.header,separators=(',',':')).encode()
        encoded=zlib.compress(pack('<I',len(header))+header+bytes((-len(header))%4)+self.data,8)
        (target/'city.bin').write_bytes(encoded)
        for name,path in self.images.items():
            shutil.copyfile(path,target/(name+'.webp'))
        imports="import data from './city.bin'\n"
        imports+=''.join(f"import {name} from './{name}.webp'\n" for name in self.images)
        imports+='export { data }\nexport const images = { '+', '.join(self.images)+' }\n'
        (target/'index.js').write_text('// Derived from data base © IPR Praha, CC BY 4.0. See docs/modules/europe-prague.md.\n'+imports)
        print('Compressed',len(encoded),'bytes, imagery',sum(f.stat().st_size for f in self.images.values()))


def crop(tris,extent):
    t=tris
    for i,f,clip in [(0,1,extent[0]),(2,1,extent[1]),(0,-1,extent[2]),(2,-1,extent[3])]:
        inside=(t[:,:,i]-clip)*f>=0
        allin=inside.all(axis=1)
        crossing=t[(~allin)&inside.any(axis=1)]
        new=[]
        for p in crossing:
            out=[]
            for a,b in zip(p,p[[1,2,0]]):
                aa=(a[i]-clip)*f>=0
                bb=(b[i]-clip)*f>=0
                if aa:out.append(a)
                if aa!=bb:out.append(a+(b-a)*((clip-a[i])/(b[i]-a[i])))
            new.append(out[:3])
            if len(out)==4:new.append([out[0],out[2],out[3]])
        t=np.concatenate((t[allin],np.array(new).reshape(-1,3,3)))
    return t


def refine(tri):
    # Longest-edge midpoint splits near replacement piazzas. Restore
    # conformity at the quantised boundary in Package.mesh().
    saved=[]
    while len(tri):
        refine_here=np.logical_or.reduce([intersects(tri,b,19) for b in SITES])
        lengths=np.linalg.norm(tri[:,:,:3]-tri[:,[1,2,0],:3],axis=2)
        pick=refine_here&(lengths.max(axis=1)>3.2)
        saved.append(tri[~pick])
        keep=tri[pick]
        order=lengths[pick].argmax(axis=1)
        ids=(np.arange(3)[None,:]+order[:,None])%3
        a,b,c=keep[np.arange(len(keep))[:,None],ids].transpose(1,0,2)
        mid=(a+b)/2
        tri=np.concatenate([np.stack((a,mid,c),axis=1),np.stack((mid,b,c),axis=1)])
    return np.concatenate(saved)


def sample_grid(grid,x,z):
    return grid[np.rint(z+800).astype(int).clip(0,1600),np.rint(x+1280).astype(int).clip(0,2560)]


def terrain(pkg):
    from shapely.geometry import shape,box
    from rasterio.features import shapes
    from rasterio.transform import Affine
    from mapbox_earcut import triangulate_float64
    raw=np.concatenate([tin(p) for p in ('TER_Prah_7-1_shp.zip','TER_Prah_6-1_shp.zip')])
    tri=crop(raw,REGION)
    g=surface([raw],REGION)
    if (g<-100).any():raise ValueError('The selected TIN sheets do not completely cover the map')
    # Vltava levels differ by about a metre on opposite sides of the weir.
    z=np.arange(-800,801)[:,None]
    wet=(g<np.where(z<122,.44,1.39)).astype('u1')
    n,labels,stats,_=cv2.connectedComponentsWithStats(wet,8)
    wet=(labels==stats[1:,cv2.CC_STAT_AREA].argmax()+1).astype('u1')
    polygons=[shape(poly).simplify(.78) for poly,v in shapes(wet,mask=wet,transform=Affine.translation(-1280.5,-800.5))]
    water=[]
    for poly in polygons:
        xmin,zmin,xmax,zmax=poly.bounds
        for j in np.arange(zmin,zmax,35):
            for i in np.arange(xmin,xmax,45):
                clipped=poly.intersection(box(i,j,i+45,j+35))
                for ring in getattr(clipped,'geoms',[clipped]):
                    if ring.is_empty or ring.geom_type!='Polygon':continue
                    strings=[np.array(q.coords[:-1]) for q in [ring.exterior,*ring.interiors]]
                    xyz=np.concatenate(strings)
                    faces=triangulate_float64(xyz,np.cumsum(list(map(len,strings)),dtype='u4')).reshape(-1,3)
                    x,z=xyz.T
                    water.append(np.column_stack((x,weir.head(x,z),z))[faces[:,::-1]])
    water=weir.refine(np.concatenate(water))
    weir.crest(pkg)
    pkg.mesh('water',water)
    x,y,z=tri.transpose(2,0,1)
    onriver=sample_grid(cv2.dilate(wet,np.ones((3,3),"u1")),x,z).astype(bool)&(y<1.48)
    y[onriver]=np.minimum(y[onriver]-.68,-.12)
    return g,wet,tri[:,::-1]


def background(pkg,read,nodes):
    cols=14
    pitch=290
    geo=[];coords=[]
    data=np.zeros((((len(nodes)+cols-1)//cols)*pitch,cols*pitch,3),'u1')
    for j,(_,p,uv,i,img) in enumerate(decompress(read,nodes)):
        t=p[i]
        vis=intersects(t,(-4080,-3920,4080,3920))
        central=((np.abs(t[:,:,0])<1260)&(np.abs(t[:,:,2])<780)).all(axis=1)
        visible=vis&~central
        if not visible.any():continue
        a=cv2.imdecode(np.frombuffer(img,'u1'),cv2.IMREAD_COLOR)
        x,z=j%cols*pitch,j//cols*pitch
        data[z:z+pitch,x:x+pitch]=cv2.resize(a,(pitch,pitch),interpolation=cv2.INTER_AREA)
        geo.append(t[visible])
        coords.append(((uv[i[visible]])*pitch+[x,z])/[data.shape[1],data.shape[0]])
    pkg.mesh('distant',np.concatenate(geo),np.concatenate(coords),scale=5)
    pkg.image('horizon',data,75)


def vegetation_lods(nodes):
    from sources import bounds
    core = {n['index']:n for n in nodes['core']}
    fine = {n['index']:n for n in nodes['fine']+nodes.get('districts',[])}
    def expand(layer,more,near):
        out=[]
        for n in layer:
            children=n.get('children',[])
            x,z,r=bounds(n)
            if children and near(x,z) and all(k in more for k in children):
                out.extend(more[k] for k in children)
            else:out.append(n)
        return out
    first=expand(nodes['city'],core,lambda x,z: abs(x)<620 and abs(z)<495)
    return expand(first,fine,lambda x,z: -341<x<240 and -190<z<261)


def forest(pkg,read,nodes,meta,ground,wet,buildings):
    # Reuse the municipality's actual integrated mesh triangles for vegetation.
    # The DTM and surveyed roofs reject any parts of overlapping buildings.
    roof=surface([buildings],REGION)
    elevated=(roof>ground+1.3).astype('u1')
    exclusion=cv2.dilate(elevated,np.ones((3,3),'u1'))
    score=np.zeros_like(ground)
    height=np.zeros_like(ground)
    colors=np.zeros((*ground.shape,3),"u1")
    for i,(x,z,step,w,h) in enumerate(meta['tiles']):
        a=np.load('map'+str(i)+'.npz')
        im=a['photo']
        m=np.mgrid[:1601,:2561]
        u,v=(m[1]-1280-x)/step-.5,(m[0]-800-z)/step-.5
        view=cv2.remap(im,u.astype('f4'),v.astype('f4'),cv2.INTER_LINEAR).astype('f4')
        b,g,r=cv2.split(view)
        ok=(b+g+r)>0
        colors[ok]=view[ok]
        # Include deep olive shadows, reject patinated copper and grey stone.
        green=((g>1.05*b)&(g>r*.95)&(g>20)&(g-b>7)&(g>r+2)).astype('f4')
        score=np.maximum(score,cv2.GaussianBlur(green,(7,7),1.2))
        observed=cv2.remap(a['y'],u.astype('f4'),v.astype('f4'),cv2.INTER_LINEAR)
        height=np.maximum(height,observed-ground)
    plants=((score>.28)&(height>2.1)&(height<37)&(exclusion==0)&(wet==0)).astype('u1')
    plants=cv2.morphologyEx(plants,cv2.MORPH_CLOSE,np.ones((3,3),'u1'))
    _,label,stats,_=cv2.connectedComponentsWithStats(plants)
    plants[(stats[label,cv2.CC_STAT_AREA]<12)]=0
    # A canopy point keeps the observed colour and elevation of each sample.
    # Manually isolating individual trees would assume invisible trunk centres.
    z,x=np.nonzero(plants)
    select=((x+z)%2==0)&(score[z,x]>.28)&(height[z,x]>2.4)&(height[z,x]<36)
    x,z=x[select],z[select]
    y=height[z,x]+ground[z,x]-.32
    xyz=np.column_stack((x-1280,np.rint(y*100),z-800)).astype('<i2')
    rgb=colors[z,x,::-1]
    pkg.header['foliage']={'count':len(x),'pos':pkg.append(xyz.T),'color':pkg.append(rgb)}
    from ortho import mosaic
    crown,valid=mosaic([-195,180,-175,200],.05,1)
    b,g,r=cv2.split(crown.astype('f4'))
    xx,zz=np.meshgrid(np.arange(400),np.arange(400))
    dist=np.hypot((xx-222)/155,(zz-168)/161)
    alpha=((g-b-4)*.14).clip(0,1)*((g-50)*.045).clip(0,1)*((1.04-dist)*8).clip(0,1)
    value=(g*1.84).clip(25,255)
    shape=np.stack([value,value,value,alpha*255],axis=2).astype('u1')
    pkg.image('leaf',cv2.resize(shape[6:332,60:386],(160,160),interpolation=cv2.INTER_AREA),82)
    nearby=cv2.dilate(plants,np.ones((7,7),'u1')).astype(bool)
    trees=[]
    for _,xyz,uv,idx,src in decompress(read,nodes):
        p=xyz[idx]
        x,y,z=p.mean(axis=1).T
        isplant=sample_grid(nearby,x,z)
        h=y-sample_grid(ground,x,z)
        keep=isplant&(h>.45)&(h<39)&(sample_grid(elevated,x,z)==0)
        keep&=(np.abs(x)<1281)&(np.abs(z)<801)
        keep&=(np.ptp(p[:,:,0],axis=1)<14)&(np.ptp(p[:,:,2],axis=1)<14)
        if not keep.any():continue
        image=cv2.imdecode(np.frombuffer(src,'u1'),cv2.IMREAD_COLOR)
        q=uv[idx[keep]]
        # Reject isolated pieces of stone quays, red tile and painted walls.
        u,v=(q.mean(axis=1)*image.shape[1::-1]).astype(int).T
        b,g,r=image[v.clip(0,image.shape[0]-1),u.clip(0,image.shape[1]-1)].astype('f4').T
        core=(sample_grid(plants,x[keep],z[keep])>0)
        ok=(core|((g>b*.98)&(g>r*.9)))&(r<g*1.4)
        if ok.any():
            trees.extend(landmarks.charts(image,p[keep][ok],q[ok],np.zeros(ok.sum()),.49))
    landmarks.write_pages(pkg,trees,'canopy',77)


def build(args):
    cache=MeshData()
    nodes=json.loads(Path('nodes.json').read_text())
    pkg=Package()
    if args.draft:
        nodes['districts']=[n for n in nodes.get('districts',[]) if cache.db.execute('SELECT 1 FROM data WHERE id=?',
            (f"nodes/{n['mesh']['geometry']['resource']}/textures/0",)).fetchone()]
    p,group,kind,info=features()
    pkg.header['features']=info
    obelisk.pyramid(pkg,p,group,info)
    heights,objects,bridge_id=landmarks.prepare(p,group,info)
    ground,wet,land=terrain(pkg)
    if args.reuse:
        meta=json.loads(Path('atlas.json').read_text())
        for key in ['map'+str(i) for i in range(len(meta['tiles']))]+['focus'+str(i) for i in range(len(meta.get('focus',[])))]+['detail','quay']+['wall'+str(i) for i in range(len(meta['wallPages']))]:
            pkg.images[key]=Path('cache-'+key+'.webp')
    else:
        meta=atlas.build(cache,nodes,p,group,kind,pkg.image,heights,land,next(i for i,item in enumerate(info) if item[0]=="79878"),draft=args.draft)
    pkg.header['atlas']=meta
    sheets=np.load('walls.npz')
    ids,uv,pages=sheets['ids'],sheets['uv'],sheets['pages']
    mask=np.ones(len(p),bool)
    mask[ids]=False
    deck,side=bridge.extract(pkg,p,group,info,ids,args.draft,land)
    mask&=~deck
    pkg.mesh('roofs',*landmarks.cut_below(p[mask,::-1],None,group[mask],heights))
    for i,_ in enumerate(meta['wallPages']):
        lateral=(pages==i)&side[ids]
        faces=ids[lateral]
        if len(faces):
            pkg.mesh('archFace'+str(i),p[faces,::-1],uv[lateral,::-1],group[faces])
        use=(pages==i)&(~deck[ids])
        select=ids[use]
        pkg.mesh('wall'+str(i),*landmarks.cut_below(p[select,::-1],uv[use,::-1],group[select],heights))
    if side.sum()!=side[ids].sum():
        raise ValueError('Arch sides missing in the wall charts')
    landmarks.inserts(pkg,cache.read,nodes['detail'],objects,bridge_id,scale=1.)
    # Subdivide the survey's UVs and ground positions together. Changing the
    # host's rectangles does not invalidate a cached retaining-wall atlas.
    uv=np.load('cliff.npy')
    if uv.shape[:2]!=land.shape[:2]:
        raise ValueError('Terrain atlas mismatch. Rebuild once without --reuse.')
    detailed=refine(np.concatenate([land,uv],axis=2))
    pkg.header['refinedSites']=SITES
    pkg.mesh('terrain',detailed[:,:,:3],detailed[:,:,3:])
    background(pkg,cache.read,nodes['distant'])
    if nodes.get('outlook'):
        from outlook import outlook
        outlook(pkg,cache.read,nodes['outlook'])
    forest(pkg,cache.read,vegetation_lods(nodes),meta,ground,wet,p)
    cache.close()
    pkg.finish(args.output)


if __name__=='__main__':
    if Path.cwd().is_relative_to(ROOT):
        raise SystemExit('Run in the scratch directory specified in the module docs.')
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=TARGET)
    parser.add_argument('--draft',action='store_true',help='Skip unavailable higher LODs and aerial registration')
    parser.add_argument('--reuse',action='store_true',help='Reuse existing intermediate atlases for local QA')
    build(parser.parse_args())
