"""Measure the palace above the Vltava from the cached Prague 2023 mesh.

Use a temporary Prague workspace containing cache.sqlite and nodes.json.
The two plate extents overlap at the bend south of the cathedral. Units
are metres on the city axes, Y relative to the river. No network access.
"""
from pathlib import Path
from functools import lru_cache
import json
import zlib
import struct
import numpy as np
import cv2
from photos import Bake
from sources import visible,MeshData

ROOT=Path(__file__).resolve().parents[3]
WEB=ROOT/'web/europe/prague'
OUT=WEB/'hill'
FRONT=Path('hill')
RES=.04
BBOX={'west':(-946,-471,-749,-319),'east':(-772,-506,-581,-366)}

def sheet(zone):
    x,z,x1,z1=BBOX[zone]
    def cover(reader,tex):
        im,y,mask=tex.overhead(x,z,RES,round((x1-x)/RES),round((z1-z)/RES))
        cv2.imwrite(str(FRONT/f'{zone}.png'),im,[cv2.IMWRITE_PNG_COMPRESSION,4])
        # 2 mm quantization preserves the ridge profiles. This is not an
        # assertion of sub-centimetre accuracy for the measured building.
        np.savez_compressed(FRONT/f'{zone}.npz',y=np.uint16(np.where(mask>0,np.clip(np.rint(y*500),0,65535),0)))
    bake((x-3,z-3,x1+3,z1+3),cover)

def bake(area,fn):
    nodes=json.loads(Path('nodes.json').read_text())
    reader=MeshData()
    tex=Bake()
    try:
        for lvl,bias in [('core',1.7),('fine',.81),('detail',.04),('closeup',.0)]:
            use=[n for n in nodes[lvl] if visible(n,area)]
            print(lvl,len(use),flush=True)
            tex.add(reader.read,use,bias)
        return fn(reader,tex)
    finally:
        tex.close()
        reader.close()

@lru_cache(2)
def load(zone):
    return (cv2.imread(str(FRONT/f'{zone}.png')),
            np.load(FRONT/f'{zone}.npz')['y'].astype('f4')*.002)

def xy(zone,x,z):
    left,top,*_=BBOX[zone]
    return np.stack([(x-left)/RES-.5,(z-top)/RES-.5],axis=-1).astype('f4')

@lru_cache
def data():
    raw=zlib.decompress((WEB/'data/city.bin').read_bytes())
    n=struct.unpack('<I',raw[:4])[0]
    return raw,json.loads(raw[4:n+4]),(n+7)&~3

@lru_cache
def geometry(key='roofs',code='70087'):
    raw,meta,start=data()
    owner=next(i for i,f in enumerate(meta['features']) if f[0]==str(code))
    g=meta['meshes'][key]
    def read(name,dtype,count):
        return np.frombuffer(raw,dtype,count=count,offset=start+g[name])
    p=read('pos','<i2',3*g['count']).reshape(3,-1).cumsum(1,dtype=np.int16).T
    ind=read('ind','<u4',g['length']).cumsum(dtype='u4').reshape((-1,3))
    return p[ind[read('owner','<u2',len(ind))==owner]]/[g['scale'],100,g['scale']]

def keys(q):
    return np.rint(np.sum(q,axis=1)*[20,100,20]).astype(int).tolist()

def used():
    content=json.loads((WEB/'vitus/royal/roof.json').read_text())
    return {tuple(x) for tris in content.values()for x in tris}

lines={
    'W1':([-919.95,-322.35],[-905,-332.45]),'W2':([-892.3,-334.7],[-876.15,-344.55]),
    'S0':([-878.75,-347.65],[-860.8,-356.3]),'S1':([-860.8,-356.3],[-838.35,-355.1]),
    'S2':([-838.35,-355.1],[-787.6,-356.95]),'S3':([-787.6,-356.95],[-746.,-392.25]),
    'S4':([-746.,-392.25],[-736.05,-404.]),'S5':([-742.35,-409.8],[-735.6,-417.9]),
    'S6':([-735.6,-417.9],[-727.7,-424.4]),
    'S7':([-727.7,-424.4],[-722.2,-427.75]),'S8':([-722.2,-427.75],[-718.35,-431.5]),
    'LW':([-718.35,-431.5],[-711.85,-413.25]),
    'ST':([-736.05,-404.],[-742.35,-409.8]),
    'L0':([-711.85,-413.25],[-700.,-417.5]),'L1':([-700,-417.5],[-709.1,-440.7]),
    'H0':([-709.4,-441.4],[-663.15,-458.45]),'H1':([-663.15,-458.45],[-640.,-467.])
}
def axes(k):
 a,b=lines[k]
 d=np.subtract(b,a)
 w=np.linalg.norm(d)
 return np.asarray(a),np.array([d,[-d[1],d[0]]])/w,w
def zone(k):return 'west'if k[0]=='W'or k in ['S0','S1','S2','S3']else'east'
def world(k,u,d):
 a,R,_=axes(k)
 x,z=R.T
 return a[0]+u*x[0]+d*x[1],a[1]+u*z[0]+d*z[1]
def read(k,left=-4,north=-20,right=4,south=3,step=.035):
 a,R,w=axes(k)
 u,d=np.meshgrid(np.arange(left,w+right,step),np.arange(north,south,step))
 im,y=load(zone(k))
 uv=xy(zone(k),*world(k,u,d))
 return u,d,cv2.remap(im,uv,None,cv2.INTER_LINEAR),cv2.remap(y,uv,None,cv2.INTER_LINEAR)

def wall_sheet(key,names=None,bounds=None):
    def panel(reader,tex):
        for name in names or lines:
            if zone(name)!=key:continue
            a,R,w=axes(name)
            cols,rows=round((w+2)/.035),1200
            x,z=a-R[0]
            quad=([x,93,z],[R[0,0],0,R[0,1]],[0,-1,0],[R[1,0],0,R[1,1]],.035,.035,2.26,0,0,cols,rows)
            rgb,d=tex.sample(cols,rows,[quad])
            cv2.imwrite(str(FRONT/f'{name}wall.jpg'),rgb,[1,99])
            np.savez_compressed(FRONT/f'{name}.npz',depth=np.clip(np.round(d*1000),-32000,32000).astype('i2'))
    bake(bounds or BBOX[key],panel)

if __name__=='__main__':
    if Path.cwd().is_relative_to(ROOT):
        raise RuntimeError('Place generated plates in the temporary workspace')
    FRONT.mkdir(exist_ok=True)
    for key in BBOX:
        sheet(key)
        wall_sheet(key)
