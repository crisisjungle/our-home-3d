"""Prague Castle 70087. Reproject IPR I3S for the western roof, read municipal LoD2 triangles.

Run from the scratch directory with the existing nodes.json and I3S cache.
There are no network requests. The 5.5 cm view is for measurement only.
Local u follows each eave. Positive d is towards the Third Courtyard.
"""
from pathlib import Path
import argparse
import json
import struct
import zlib
import cv2
import numpy as np
from vitus_royal_match import LINES
from vitus_west_art import VITUS
from photos import Bake
from sources import visible,MeshData

OUT=Path('vri/palace')
def survey():
    nodes=json.loads(Path('nodes.json').read_text())
    sc=MeshData()
    tex=Bake()
    try:
        for level,bias in [('core',1.7),('fine',.8),('detail',.12),('closeup',0.)]:
            tex.add(sc.read,[n for n in nodes[level] if visible(n,(-888,-494,-734,-352))],bias)
        img,depth,_=tex.overhead(-888,-490,.055,2509,2455)
        cv2.imwrite(str(OUT/'pragueTop.png'),img)
        np.save(OUT/'pragueTopY',depth)
        # The wall survey is used for axes, depth and blind bays. The
        # eave sample and shuttered windows overlay different depths.
        for k,(name,reach) in enumerate(zip(('West','S1','S2','S3','S4'),(2.76,3.8,1.6,2.8,6.6))):
            a,b=LINES[k]
            w=np.linalg.norm(np.subtract(b,a))
            x,z=np.subtract(b,a)/w
            m,h=round(w/.035),round(22/.035)
            quad=([a[0],93,a[1]],[x,0,z],[0,-1,0],[-z,0,x],.035,.035,reach,0,0,m,h)
            plate,dist=tex.sample(m,h,[quad])
            cv2.imwrite(str(OUT/f'p{name}.png'),plate)
            np.save(OUT/f'p{name}Depth',dist)
    finally:
        tex.close()
        sc.close()

def inspect_ridge():
    img=cv2.imread(str(OUT/'pragueTop.png'))
    depth=np.load(OUT/'pragueTopY.npy')
    for k in [0,1,2,5,6]:
        a,b=LINES[k]
        w=np.linalg.norm(np.subtract(b,a))
        x,z=np.subtract(b,a)/w
        d,u=np.mgrid[-23:7:.04,-4:w+4:.04]
        uv=np.float32((np.stack([a[0]+x*u-z*d,a[1]+z*u+x*d],-1)-[-888,-490])/.055-.5)
        pic=cv2.remap(img,uv,None,cv2.INTER_CUBIC)
        y=cv2.remap(depth,uv,None,cv2.INTER_LINEAR)
        cv2.imwrite(str(OUT/f'r{k}.jpg'),pic)
        np.save(OUT/f'r{k}',y)
        if k==0:
            # Compare the two lines of white zinc covers with the
            # domestic flues above the balcony. Gaps in the line are real.
            bright=(pic.min(-1)>171)&(np.ptp(pic,axis=2)<46)&(y>91.5)
            n,tags,stats,_=cv2.connectedComponentsWithStats(bright.astype('u1'))
            points=[]
            for i,(_,_,w0,h0,count) in enumerate(stats):
                if not i or count<700:continue
                p=tags==i
                q=[u[p].mean(),d[p].mean(),w0*.04,h0*.04,np.median(y[p])]
                points.append([round(float(v),2) for v in q])
            print('West stack bounds [u,d,w,h,Y]',sorted(points))
            if len(points)!=21:raise ValueError('Recheck stack locations against the municipal image')

def faces():
    # The fixed IPR survey is indexed per owner. Record the sum of
    # vertex coordinates at 5 cm in X/Z and 1 cm in Y. Runtime checks
    # this signature, never relying on decoder order or a numeric id.
    raw=zlib.decompress((VITUS.parent/'data/city.bin').read_bytes())
    n=struct.unpack('<I',raw[:4])[0]
    data=json.loads(raw[4:n+4])
    owner=next(i for i,f in enumerate(data['features']) if f[0]=='70087')
    g=data['meshes']['roofs']
    start=(n+7)&~3
    def read(name,dtype,count):
        return np.frombuffer(raw,dtype,count=count,offset=start+g[name])
    p=read('pos','<i2',3*g['count']).reshape(3,-1).cumsum(1,dtype=np.int16).T
    ind=read('ind','<u4',g['length']).cumsum(dtype='u4').reshape((-1,3))
    tri=p[ind[read('owner','<u2',len(ind))==owner]]/[g['scale'],100,g['scale']]
    # Measured surfaces in the eave frames above. Back pitches which
    # cannot be distinguished in the gallery photos retain the IPR map.
    groups={
        'west':[3,7,8,16,17,18], 'westRear':[246,247,248,249,254,374],
        'short':[4,6], 'corner':[0,1,2,5,236,237,238,239],
        'low':[191,192,*range(199,204)], 'lowRear':[*range(154,162)],
        'wing':[*range(194,199),205,206,*range(207,212),222,375],
        'tail':[204,216,*range(217,222)],
        'south':[*range(212,216),*range(223,236),*range(240,246)],
    }
    keys=np.rint(tri.sum(1)*[20,100,20]).astype(int).tolist()
    selected={}
    for k,idx in groups.items():
        selected[k]=[]
        for i in idx:
            if np.ptp(tri[i,:,1])<.01:continue
            if keys.count(keys[i])>1:
                raise ValueError('Coincident centroids',k,i)
            selected[k].append(keys[i])
    dest=VITUS/'royal'/'roof.json'
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(json.dumps(selected,separators=(',',':'))+'\n')
    print('IPR roof planes by pitch',[(k,len(v))for k,v in selected.items()])
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reuse',action='store_true')
    if Path.cwd().is_relative_to(VITUS.parents[3]):
        raise ValueError('Run from scratch directory, not repository')
    OUT.mkdir(exist_ok=True,parents=True)
    if not parser.parse_args().reuse:survey()
    inspect_ridge()
    faces()
