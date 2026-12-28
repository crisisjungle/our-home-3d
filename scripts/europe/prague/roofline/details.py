"""Project the IPR gallery and dormer fronts, then sample the masonry.

Run after ipr.py fetch, giving the V29 original and the target WebP.
The tile source checksum also identifies the weathered masonry image.
"""
import json
from pathlib import Path
from hashlib import sha256
import argparse
import numpy as np
import cv2
from PIL import Image
from tile import SOURCE
from ipr import ROOT
from photos import Bake
from sources import MeshData,visible


def projections():
    scene=Bake()
    cache=MeshData()
    try:
        for tag in ['West','']:
            nodes=json.loads(Path('ipr'+tag+'.json').read_text())['16']
            use=[n for n in nodes if visible(n,[-497,-146,-386,-41])]
            scene.add(cache.read,use,0.)
        def strip(a,b,lo,hi,d,reach,scale,flip=1):
            f=np.subtract(b,a)
            length=np.linalg.norm(f)
            f/=length
            n=f[::-1]*[-flip,flip]
            p=a+n*d
            w,h=round(length*scale),round((hi-lo)*scale)
            wall=([p[0],hi,p[1]],[f[0],0,f[1]],[0,-1,0],[n[0],0,n[1]],
                  length/w,(hi-lo)/h,reach,0,0,w,h)
            return scene.sample(w,h,[wall])[0]
        tran=([-457.65,-69.7],[-447.35,-68.05])
        long=([-493.35,-64.25],[-473.30,-62.20])
        return [
            strip(*tran,24.9,28.8,5.2,1,60),
            strip(*tran,24.9,28.8,5.4,1,60,-1),
            strip([-486.,-95.4],[-464.,-92.3],25,31,0,1.8,38),
            strip(*long,21.,25.1,7.02,1.1,36,-1),
            strip(*long,21.,25.1,6.4,1.1,36),
            strip([-475.75,-44.7],[-474.25,-54.72],20.8,25,3.2,1.2,46)]
    finally:
        cache.close()
        scene.close()


def build(photo,target):
    if sha256(photo.read_bytes()).hexdigest()!=SOURCE:
        raise ValueError('Use the unscaled Uoaei1 file')
    src=projections()+[cv2.imread(str(photo))]
    img=np.full((416,1040,3),[93,94,95],np.uint8)
    def cell(i,j,x,y,u,v,gain=1.):
        samp=src[j][y:v,x:u].astype('f4')
        samp=cv2.resize(samp,(96,96),interpolation=cv2.INTER_CUBIC)
        samp=np.clip(samp*gain,0,255).round().astype('u1')
        l,t=i%10*104,i//10*104
        img[t:t+104,l:l+104]=cv2.copyMakeBorder(samp,4,4,4,4,cv2.BORDER_REPLICATE)
    for i,(l,r) in enumerate([(79,145),(186,252),(310,377),(485,545)]):
        cell(i,1,l,86,r,144,1.28)
    for i,(l,r) in enumerate([(101,160),(225,279),(353,404),(474,528)]):
        cell(i+4,0,l,85,r,140,1.31)
    for i,x in enumerate([77,231,385,542,690]):
        cell(10+i,2,x-52,57,x+52,129,1.12)
    for i,x in enumerate([393,503,609]):
        cell(20+i,3,x-37,39,x+37,95,1.31)
    for i,x in enumerate([68,218]):
        cell(23+i,4,x-40,39,x+40,103,1.23)
    for i,x in enumerate([78,222,377]):
        cell(25+i,5,x-47,47,x+47,131,.97)
    # Viewed faces of the 46/18 stacks and a clear patch of the white gable.
    cell(30,6,3248,2268,3384,2319,1.48)
    cell(31,6,3768,2259,3875,2325,1.46)
    cell(32,6,5176,2229,5291,2280,1.52)
    cell(33,6,3074,2554,3247,2682,1.52)
    Image.fromarray(img[:,:,::-1]).save(target,format='WEBP',quality=92,method=6)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    build(args.source,args.output)
