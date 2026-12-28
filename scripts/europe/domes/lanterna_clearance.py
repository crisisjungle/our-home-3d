"""Check the Duomo's viewing gallery against both meshes of the existing
HSRD-100 visitors in all 48 resting poses. No model downloads or exports.
The distance to the nearest solid uses conservative pier and rail boxes.
"""
from pathlib import Path
import argparse
import ast
import zlib

import numpy as np


def read_scans(file):
    binary=zlib.decompress(file.read_bytes())
    offset=0
    def block(fmt,size):
        nonlocal offset
        a=np.frombuffer(binary,dtype=fmt,count=size,offset=offset)
        offset+=(a.nbytes+3)&~3
        return a
    for _ in range(block('<u4',1)[0]):
        key=int(block('<u4',1)[0])
        block('<f4',3)
        # The JS shader builds a matrix from four consecutive columns.
        poses=block('<f2',8*16*80).astype('f').reshape(80,8,4,4)[32:]
        for far in [False,True]:
            n,tris=map(int,block('<u4',2))
            xyz=block('<i2',n*3).reshape(n,3).astype('f')/12000
            block('i1',n*3)
            block('u1',n*3)if far else block('<u2',n*2)
            links=block('u1',n*4).reshape(n,4)
            weights=block('u1',n*4).reshape(n,4).astype('f')/255
            block('<u2',tris)
            xyz=np.c_[xyz,np.ones(n,dtype='f')]
            result=np.zeros((len(poses),n,3),dtype='f')
            for j in range(8):
                weight=(weights*(links==j)).sum(axis=1)
                used=weight>0
                result[:,used]+=(xyz[used]*weight[used,None])@poses[:,j,:,:3]
            assert np.isfinite(result).all()
            yield key,far,result
    assert offset==len(binary)


def clearances(person,body):
    face,r,t,_,turn,scale,*_=person
    a=np.radians(turn)
    x,y,z=(body.reshape(-1,3)*scale).T
    x,z=r-x*np.sin(a)+z*np.cos(a),t-x*np.cos(a)-z*np.sin(a)
    if face%1:
        # The local +X axis runs along this corner rather than its face.
        x,z=np.cos(np.pi/8)*x-np.sin(np.pi/8)*z,np.sin(np.pi/8)*x+np.cos(np.pi/8)*z
    radius=np.hypot(x,z)
    angle=np.abs((np.arctan2(z,x)+np.pi/8)%(np.pi/4)-np.pi/8)
    gap=7.36*np.cos(np.pi/8)-.026-radius*np.cos(angle)
    u,v=radius*np.cos(np.pi/8-angle),radius*np.sin(np.pi/8-angle)
    pier=np.maximum(np.abs(u-6.163)-.467,v-.553)
    wall=radius-4.293
    bottom=body[:,:,1].min(axis=1)*scale+.012
    h=y.max()+.012
    return np.array([gap.min(),pier.min(),wall.min(),bottom.min(),bottom.max(),h])


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--domes',type=Path,default=Path(__file__).resolve().parents[3]/'web/europe/domes')
    args=p.parse_args()
    rows=ast.literal_eval((args.domes/'lanterna-visitors.js').read_text().split('const group=')[1].split('export function')[0].strip())
    out=[]
    gaps={}
    poses=[]
    def location(person):
        f,r,t=person[:3]
        return (r+1j*t)*np.exp(1j*np.pi*f/4)
    centers=np.asarray([location(r)for r in rows])
    for key,far,body in read_scans(args.domes.parent/'people/visitors.bin'):
        delta=np.linalg.norm(body-np.roll(body,1,axis=0),axis=2)
        poses.append((delta[1:].max(),delta[0].max()))
        for n,person in enumerate(rows):
            if person[3]!=key:continue
            result=clearances(person,body)
            if min(result[:3])<.031:print('Tight fit',n,person,'far',far,result.round(3))
            out.append(result)
            f,_,_,_,turn,scale,*_=person
            yaw=np.radians(90-45*f+turn)
            x,_,z=body.reshape(-1,3).T
            offset=(x+1j*z)*np.exp(-1j*yaw)*scale
            delta=centers-centers[n]
            # The separating axis is checked on the entire swept mesh,
            # not just on the origins or on the first frame.
            for j in np.where((abs(delta)<1.19)&(abs(delta)>0))[0]:
                d=delta[j]/abs(delta[j])
                dotted=offset.real*d.real+offset.imag*d.imag
                gaps[n,j]=max(gaps.get((n,j),0),dotted.max())
    assert len(out)==2*len(rows)
    values=np.stack(out)
    print('Visitors, 48 frames in each mesh',len(rows))
    print('Min. clearance in m: rail / pier envelope / inner body',values[:,:3].min(axis=0).round(4))
    print('Floor offset and vertex height ranges m',values[:,3].min(),values[:,4].max(),values[:,5].min(),values[:,5].max())
    pairs=[(abs(centers[j]-centers[i])-w-gaps[j,i],i,j)for (i,j),w in gaps.items()if j>i]
    print('Minimum pair clearance',float(min(pairs)[0]),'max pose step and loop seam',np.max(poses,axis=0))
    assert min(pairs)[0]>.02 and np.max(poses)<.01
    assert values[:,:3].min()>.015 and values[:,3].min()>=0 and values[:,4].max()<.04
    assert values[:,5].max()<2.1


if __name__=='__main__':
    main()
