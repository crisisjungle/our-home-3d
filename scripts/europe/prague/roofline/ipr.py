"""IPR Praha, Mostecká roof measurements and UV sheet.

Run inside a dated scratch directory, using the Prague Python environment.
'fetch' reads only the I3S footprints needed for the two survey strips.
'pack OUT' writes the derived orthophoto, without any site-wide image.
'measure' reports the independent 2023 horizontal sections in metres.
"""
from pathlib import Path
import sys
import json
import argparse
import cv2
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[4]
sys.path.insert(0,str(ROOT/'scripts/europe/prague'))
DATA=ROOT/'web/europe/prague/roofline'
RES=.034
STRIPS=[('West',[-500.,-153.,-411.,-31.]),('',[-466.,-153.,-327.,-39.])]


def fetch(name,extent):
    from photos import Bake
    from sources import MeshData,visible,parallel
    if Path.cwd().is_relative_to(ROOT):
        raise ValueError('Use an external Prague temporary directory')
    cache=MeshData()
    scene=Bake()
    try:
        def page(i):
            return json.loads(cache.download(f'nodepages/{i}?f=json'))['nodes']
        todo=[0]
        levels={}
        for level in range(20):
            pages=sorted(set(i//64 for i in todo))
            nodes={n['index']:n for chunk in parallel(page,pages) for n in chunk}
            use=[nodes[i] for i in todo if visible(nodes[i],extent)]
            if level>=14:levels[level]=use
            todo=[j for n in use for j in n.get('children',[])]
            if not todo:break
        Path('ipr'+name+'.json').write_text(json.dumps(levels))
        def read(node):
            for key,path in [('geometry','geometries/1'),('material','textures/0')]:
                i=node['mesh'][key]['resource']
                cache.download(f'nodes/{i}/{path}')
        for level,nodes in sorted(levels.items()):
            print(name,level,len(nodes),flush=True)
            parallel(read,nodes,4)
            scene.add(cache.read,nodes,{14:1.7,15:.81,16:.02}.get(level,0.))
        x,z,X,Z=extent
        bgr,y,valid=scene.overhead(x,z,RES,round((X-x)/RES),round((Z-z)/RES))
        cv2.imwrite('ipr'+name+'.png',bgr,[cv2.IMWRITE_PNG_COMPRESSION,3])
        mm=np.clip(np.rint(y*1000),0,65535).astype('u2')
        np.savez_compressed('height'+name+'.npz',y=mm,v=valid)
    finally:
        scene.close()
        cache.close()


def pack(target):
    bgr=cv2.imread('iprWest.png')
    assert bgr.shape[:2]==(3588,2618)
    layout=json.loads((DATA/'courts.json').read_text())
    img=np.full((2048,2048,3),[66,91,146],np.uint8)
    used=np.zeros((2048,2048),np.uint8)
    for key,[x,z,X,Z,px,pz,rot,_] in layout.items():
        w,h=np.rint(np.array([X-x,Z-z])/.043).astype(int)
        xx,zz=np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h)
        uv=np.dstack([((x+500)+xx*(X-x))/RES-.5,
                      ((z+153)+zz*(Z-z))/RES-.5]).astype('f4')
        q=cv2.remap(bgr,uv,None,cv2.INTER_CUBIC).astype('f4')
        # Softly compress the shadow/highlight range of the sunny aerial.
        # The high frequencies are sampled from this pitch, never from
        # the 46/18 tower photograph or from another building.
        lo=cv2.GaussianBlur(q,(17,17),2.8)
        light=np.mean(lo,axis=2,keepdims=True)
        gain=np.clip(((light+10)/132.)**-.34,.685,1.9)
        gain*=np.where(light>157,.924,1.)
        q=(lo+1.31*(q-lo))*gain
        q=np.clip(q,0,255).round().astype('u1')
        if rot:q=q.transpose((1,0,2))
        h,w=q.shape[:2]
        assert not used[pz:pz+h,px:px+w].any(),key
        used[pz:pz+h,px:px+w]=1
        img[pz:pz+h,px:px+w]=q
    Image.fromarray(img[:,:,::-1]).save(target,format='WEBP',quality=92,method=6)
    print('courts',len(layout),'tiles',round(100*used.mean(),2),'percent used')


def section(image,xz,a,b,u,v):
    axis=np.subtract(b,a)
    axis=axis/np.linalg.norm(axis)
    uv=np.array(a)+np.asarray(u)[...,None]*axis+np.asarray(v)[...,None]*axis[::-1]*[-1,1]
    return cv2.remap(image,((uv-xz)/RES-.5).astype('f4'),None,cv2.INTER_LINEAR)


def measure():
    west=np.load('heightWest.npz')['y'].astype('f4')*.001
    origin=STRIPS[0][1][:2]
    cross=([-457.65,-69.7],[-447.35,-68.05])
    ridge=section(west,origin,*cross,np.arange(.2,9,.05)[None,:],0.)
    print('77974 central ridge median',round(float(np.median(ridge)),3))
    assert 29.30<np.median(ridge)<29.43
    for v,us in [(-5.2,[1.78,3.81,5.86,8.66]),(4.75,[2.03,4.08,6.15,8.21])]:
        y=section(west,origin,*cross,np.array([us]),v)
        print('77974 window fronts',v,np.round(y[0],2))
        assert np.all((y>27.28)&(y<28.65))
    east=np.load('height.npz')['y'].astype('f4')*.001
    origin=STRIPS[1][1][:2]
    axis=([-406.45,-111.95],[-403.35,-144.65])
    crest=section(east,origin,*axis,np.array([[11.675,15.96,21.095,24.19]]),5.07)
    print('77503 dormer crests',np.round(crest[0],3))
    assert np.all((crest>27)&(crest<27.6))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode',choices=['fetch','measure','pack'])
    parser.add_argument('out',type=Path,nargs='?')
    args=parser.parse_args()
    if args.mode=='fetch':
        for tag,region in STRIPS:fetch(tag,region)
    elif args.mode=='measure':
        measure()
    else:
        if not args.out:parser.error('give an output .webp path')
        pack(args.out)

