"""Texture sheets and compact triangle storage for the monument.

No posed people from the plaza are included. Work on cached Commons
photographs only. Check each digest before extracting a detail.
"""
from pathlib import Path
from math import sin, cos, pi
import hashlib
import json
import struct
import zlib
import cv2
import numpy as np
from PIL import Image, ImageOps

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'web/europe/cross'
RECORDS=json.loads((HERE/'photographs.json').read_text())


class Photos:
    def __init__(self, cache, reference):
        self.cache=cache
        self.reference=reference
        self.checked=set()

    def locate(self,key):
        for folder in [self.cache,self.reference]:
            file=folder/(key+'.jpg')
            if file.is_file():
                if key not in self.checked:
                    digest=hashlib.sha256(file.read_bytes()).hexdigest()
                    if digest!=RECORDS[key]['sha256']:
                        raise ValueError(f'{key} changed. Recheck the original image and the attribution.')
                    self.checked.add(key)
                return file
        raise FileNotFoundError(key+' is required. See '+RECORDS[key]['page'])

    def load(self,key):
        with Image.open(self.locate(key)) as source:
            return np.asarray(ImageOps.exif_transpose(source).convert('RGB'))


def patina(im, amount=1):
    # Different exposures and reflected sky in the 2006-2020 sets. Match
    # tonal range, retaining the local highlights and original patination.
    im=im.astype(np.float32)
    y=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY)
    lo,hi=np.percentile(y,[3,97.5])
    f=np.clip((y-lo)/max(hi-lo,40),0,1.25)**.93
    chroma=im-y[:,:,None]
    shadow=np.float32([22,28,29])
    light=np.float32([128,159,149])
    out=shadow+(light-shadow)*f[:,:,None]+.29*(chroma-np.mean(chroma,axis=(0,1)))
    return np.uint8(np.clip(out*amount,0,255))


class Patch:
    def __init__(self, sheet, rect, pixels, pos):
        self.rect=rect
        self.x,self.y=pos
        self.h,self.w=pixels.shape[:2]
        self.gray=cv2.cvtColor(pixels,cv2.COLOR_RGB2GRAY)
        self.width,self.height=sheet.size
        c=6
        area=sheet.image[self.y-c:self.y+self.h+c,self.x-c:self.x+self.w+c]
        assert not area.any(),(pos,pixels.shape)
        area[:]=cv2.copyMakeBorder(pixels,c,c,c,c,cv2.BORDER_REPLICATE)

    def at(self,u,v):
        l,t,r,b=self.rect
        x=np.clip((np.asarray(u)-l)/(r-l),0,1)
        y=np.clip((np.asarray(v)-t)/(b-t),0,1)
        return x*(self.w-1),y*(self.h-1)

    def light(self,u,v):
        a,b=self.at(u,v)
        return self.gray[b.astype(int),a.astype(int)]/255

    def uv(self,u,v):
        a,b=self.at(u,v)
        return np.stack([(a+self.x+.5)/self.width,1-(b+self.y+.5)/self.height],axis=-1)


class Sheet:
    def __init__(self,photos,w,h):
        self.photos=photos
        self.size=(w,h)
        self.image=np.zeros((h,w,3),np.uint8)
        self.regions={}

    def put(self,label,pixels,pos,rect=(0,0,1,1)):
        area=Patch(self,rect,pixels,pos)
        self.regions[label]=[area.x,area.y,area.w,area.h]
        return area

    def add(self,key,frame,rect,shape,pos,finish=None,label=None):
        src=self.photos.load(key)
        l,t,r,b=np.rint(np.array(rect)*([src.shape[1]/frame[0],src.shape[0]/frame[1]]*2)).astype(int)
        c=src[t:b,l:r]
        pixels=cv2.resize(c,shape,interpolation=cv2.INTER_AREA)
        if finish=='patina':pixels=patina(pixels)
        if callable(finish):pixels=finish(pixels)
        return self.put(label or key,pixels,pos,rect)

    def export(self,directory,stem,quality=90):
        Image.fromarray(self.image).save(directory/(stem+'.webp'),quality=quality,method=5)


class Mesh:
    def __init__(self):
        self.vertices=[]
        self.faces=[]
        self.count=0

    def patch(self,pts,uv,gain=1):
        verts=np.c_[pts,uv,np.ones(len(pts))*gain]
        assert np.isfinite(verts).all()
        assert np.all((verts[:,3:5]>=0)&(verts[:,3:5]<=1)),verts[:,3:5].max(0)
        first=self.count
        self.vertices.append(verts)
        self.count+=len(pts)
        return np.arange(first,self.count)

    def strip(self,rows):
        r=np.asarray(rows)
        a,b,c,d=r[:-1,:-1],r[:-1,1:],r[1:,1:],r[1:,:-1]
        self.faces.extend([np.stack(t,axis=-1).reshape(-1,3) for t in [(a,d,b),(b,d,c)]])

    def relief(self,front,mid,rear,faces,uv,h,standing,side_photo):
        a=self.patch(front,uv,1.10 if standing else 1.01)
        f=a[faces[:,::-1]]
        self.faces.append(f)
        edges=np.vstack([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
        _,idx,n=np.unique(np.sort(edges,1),return_index=True,return_counts=True,axis=0)
        edge=edges[idx[n==1]]
        border,inverse=np.unique(edge.ravel(),return_inverse=True)
        # The returns have their own photographs. A single duplicated
        # pixel strip here stretches a sleeve across the whole side view.
        base=self.back.uv(.5+.47*np.sin(front[:,0]*5),.5+.47*np.cos(front[:,1]*3))
        c=self.patch(rear,base,.57)
        self.faces.append(c[faces])
        arc=inverse.reshape(-1,2)
        first=front[border];middle=mid[border];end=rear[border]
        last=None
        for step in range(6):
            t=step/5
            pts=first*(1-t)**2+middle*(2*t*(1-t))+end*t**2
            image=side_photo(border,t)
            nxt=self.patch(pts,image,.925-.181*t)
            if last is not None:
                i,j=arc.T
                self.faces.extend((np.c_[last[i],last[j],nxt[i]],np.c_[last[j],nxt[j],nxt[i]]))
            last=nxt

    def export(self,directory):
        p=np.concatenate(self.vertices)
        idx=np.vstack(self.faces)
        used,ix=np.unique(idx,return_inverse=True)
        p=p[used]
        assert len(p)<65536,len(p)
        xyz=np.rint(p[:,:3]*3000).astype('<i2')
        uv=np.rint(p[:,3:5]*65535).astype('<u2')
        intensity=np.rint(np.clip(p[:,5]*160,0,255)).astype('u1')
        data=struct.pack('<II',len(p),len(idx))+xyz.tobytes()+uv.tobytes()+ix.astype('<u2').tobytes()+intensity.tobytes()
        (directory/'figures.bin').write_bytes(zlib.compress(data,9))
        print(len(p),'vertices',len(idx),'triangles')
