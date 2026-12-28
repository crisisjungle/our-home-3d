"""Two inserts in Prague's Old Town Square from the highest IPR 2023 LOD.
Run with the Prague scripts' scratch directory and interpreter after build.py.
The terrain edges are lowered into the local TIN to meet its older datum.
"""
from pathlib import Path
import json,sys,zlib,struct
import cv2 as cv,numpy as np
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here/'prague'))
from sources import MeshData,parallel
from photos import decompress,pack_atlas,PATCH
from landmarks import charts
out=here.parents[1]/'web/europe/statuary'

def records(db):
    nodes=json.load(open('nodes.json'))
    # 2023 I3S leaf nodes touching Jan Hus and Mariánský sloup, incl. the
    # eastern half of the column just outside the main old-town atlas.
    want={455343,455344,455346,455345,455351,455352}
    ids=[k for group in ['fine','districts'] for n in nodes[group] if n['index'] in want for k in n['children']]
    assert len(ids)==24
    entries=[n for j in sorted(set(i//64 for i in ids)) for n in json.loads(db.download('nodepages/%s?f=json'%j))['nodes'] if n['index']in ids]
    def fetch(n):
        for field,filename in [('geometry','geometries/1'),('material','textures/0')]:
            key=n['mesh'][field]['resource']
            db.download('nodes/%s/%s'%(key,filename))
    parallel(fetch,entries)
    return entries

def scan():
    db=MeshData();result=[]
    try:
        for n,p,uv,index,img in decompress(db.read,records(db)):
            x,y,z=p.T
            # Fence of the Jan Hus memorial, and outermost step of the column.
            a=np.hypot((x-689.35)*.968,z+135.21)
            c=np.maximum(np.abs(.949*(x-703.35)+.315*(z+96.54)),np.abs(.949*(z+96.54)-.315*(x-703.35)))
            k=((a[index].min(1)<12.04)|(c[index].min(1)<4.62))
            if not k.any():continue
            keep=index[k]
            # Terminate the plaza itself beneath the registered pavement.
            w=np.maximum(np.clip((13.26-a)/1.72,0,1),np.clip((5.16-c)/.82,0,1))
            p[:,1]-=(1.-w)*1.43
            good=np.max(p[keep,1],axis=1)>6.73
            keep=keep[good]
            pixels=cv.imdecode(np.frombuffer(img,'u1'),1)
            result.extend(charts(pixels,p[keep],uv[keep],np.zeros(len(keep)),1.))
    finally:db.close()
    pieces=np.zeros(len(result),PATCH)
    pieces['h'],pieces['w']=np.array([im.shape[:2] for im,*_ in result]).T
    pages,heights=pack_atlas(pieces,1024);assert len(heights)==1
    img=np.zeros((heights[0],1024,3),'u1')
    raw=[]
    for a,(im,tri,uv,k) in zip(pieces,result):
        x,y,w,h=(a[i] for i in ('x','y','w','h'))
        img[y:y+h,x:x+w]=im
        tex=((uv+[x,y])/[1024,heights[0]]*65535).round()
        points=((tri-[690,0,-117])*[780,1000,780]).round()
        assert np.abs(points).max()<32768
        raw.append(np.dstack((points,tex)).astype('<i2'))
    a=np.vstack(raw).reshape(-1,5)
    raw=np.ascontiguousarray(a).view('V10').ravel()
    _,first,idx=np.unique(raw,return_index=True,return_inverse=True)
    assert first.size<65536
    b=struct.pack('<I',first.size)+a[first].tobytes()+idx.astype('<u2').tobytes()
    (out/'square.bin').write_bytes(zlib.compress(b,9))
    cv.imwrite(str(out/'square.webp'),cv.addWeighted(img,1.42,cv.GaussianBlur(img,(5,5),.94),-.42,0),[cv.IMWRITE_WEBP_QUALITY,95])
    print(first.size,'textured vertices',len(idx)//3,'faces',heights)
if __name__=='__main__':scan()
