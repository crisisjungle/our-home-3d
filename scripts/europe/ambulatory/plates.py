#!/usr/bin/env python3
"""Rectify separate painted surfaces, tablets, monuments and portal facets.

Usage: python -B scripts/europe/ambulatory/plates.py /path/to/europe
Inputs and permissions are enumerated in sources.json. Local image names
are stable identifiers, including Arsuffi figures 8,9 and Dall'Orto gallery
numbers. No surrounding setting from the Urbanfile photographs is embedded.
"""
import sys, json, hashlib
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps
import cv2 as cv

here=Path(__file__).resolve().parent
out=here.parents[2]/'web/europe/inside/ambulatory'
work=Path(sys.argv[1])
sources=json.loads((here/'sources.json').read_text())
patches={}
@lru_cache(maxsize=3)
def image(key):
    item=sources[key]
    src=work/item['file']
    if hashlib.sha256(src.read_bytes()).hexdigest()!=item['sha256']:
        raise ValueError('Source changed: '+key)
    return np.array(ImageOps.exif_transpose(Image.open(src)).convert('RGB'))

def matrix(key,quad,size,ref):
    p=image(key)
    w,h=size
    xy=np.float32(quad)*np.float32(p.shape[1]/ref)
    return cv.getPerspectiveTransform(xy,np.float32([[0,0],[w,0],[w,h],[0,h]]))

def paste(name,key,ref,quad,w,h,gain=1.0,bias=0):
    mat=matrix(key,quad,(w,h),ref)
    a=cv.warpPerspective(image(key),mat,(w,h),flags=cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
    patches[name]=np.uint8(np.clip(a.astype('f4')*gain+bias,0,255))
    return mat

def paintings():
    # Top and bottom rails are separate elements. The centre panel projects
    # forward of the Baptist. A narrow wine-red return survives on its left.
    paste('rose','da133',960,[(241,143),(502,89),(496,680),(182,681)],526,965,.935)
    paste('baptist','da133',960,[(557,89),(779,45),(871,673),(568,682)],467,999,.919)
    paste('wing','da133',960,[(171,172),(205,165),(134,682),(98,682)],79,961,.91)
    paste('spine','da133',960,[(525,67),(539,62),(551,688),(529,691)],46,991)
    paste('calvary','da141',960,[(131,213),(825,195),(895,597),(65,606)],1528,879)
    paste('tablet','da141',960,[(290,29),(649,22),(665,167),(284,181)],713,300)
    patches['aiuto']=image('urb9')
    # Original Lombard Gothic inscription only. No modern cartels or glass.
    paste('lower','urb8',626,[(91,659),(525,642),(526,760),(89,813)],499,139)
    paste('piccinino','da194',680,[(68,55),(616,55),(637,366),(57,367)],974,531)



# Bedding lines measured after projection into a vertical plane. Coarse
# courses on the north side of the retrochoir are quite different to
# those underneath the southern inscription. No new random block noise.
def walltex():
    def patch(k,ref,q):
        p=image(k)
        r=p.shape[1]/ref
        x,y,u,v=q[:4]
        w,h=round((u-x)*r),round((v-y)*r)
        dy=q[4] if len(q)>4 else 0
        xy=np.float32([[x,y],[u,y+dy],[u,v+dy],[x,v]])*r
        mat=cv.getPerspectiveTransform(xy,np.float32([[0,0],[w,0],[w,h],[0,h]]))
        a=cv.warpPerspective(p,mat,(w,h),flags=cv.INTER_LANCZOS4)
        a=cv.bilateralFilter(a,5,17,1.4).astype('f')
        m=np.median(a,axis=(0,1))
        z=(a-m)*np.clip(155./m,.68,1.35)
        # Remove slow changes in exposure along each strip and keep
        # the actual veins, mineral flecks and colour of this stone.
        z-=.574*cv.GaussianBlur(z,(0,0),28)
        return z+np.clip((m-m.mean())*.62+[-4,0,4],-17,17)
    north=[patch('da136',764,q) for q in [
        [84,931,274,1054,-15],[484,896,748,1032,-19],
        [114,780,218,906,-10],[585,736,726,862,-18],
        [618,503,750,587,-22],[575,311,746,383,-19],
        [548,215,741,290,-29],[97,246,223,321,-22],
        [101,361,221,426,-20],[144,100,316,177,-33],
        [15,551,132,633,-15],[90,666,182,749,-12],
        [121,785,203,900,-6],[15,796,88,901,-9],
        [278,79,460,127,-34],[564,95,724,159,-32]
    ]]
    south=[patch('da190',640,q) for q in [
        [5,87,110,129],[5,135,111,171],[1,246,92,302],[1,311,95,366],
        [4,379,86,442],[2,454,85,524],[1,539,80,612],[3,630,61,704],
        [509,132,633,172],[520,187,630,228],[525,239,610,291],[536,300,636,364],
        [548,371,632,439],[551,452,633,524],[555,540,629,614],[564,626,635,705],
        [14,723,59,772],[14,787,48,882],[10,892,37,1000]
    ]]
    # The right return visible beside Campione's north portal.
    piers=[patch('da127',546,q) for q in [
        [446,368,540,423,-19],[448,436,537,494,-14],
        [457,519,538,582,-18],[452,606,540,672,-16],
        [464,689,540,760,-21],[474,794,538,877,-28],
        [473,913,540,991,-20]
    ]]
    W=2048
    H=1408
    Y=10.4*H/W
    def bake(key,rows,pool,tone,ends,start):
        a=np.empty((H,W,3),np.float32)
        cuts=[0]+[round(m*W/10.4) for m in rows]+[H]
        for i,(top,bottom) in enumerate(zip(cuts,cuts[1:])):
            h=bottom-top
            pos=[0]+[round(m*W/10.4) for m in ends[i%len(ends)]]+[W]
            for j,(l,r) in enumerate(zip(pos,pos[1:])):
                src=pool[(start[i%len(start)]+j*5)%len(pool)]
                # Unseen returns reuse their side's samples, unmirrored.
                strip=cv.resize(src,(r-l,h),interpolation=cv.INTER_CUBIC)
                strip=np.clip(strip,-57,48)
                tint=[-7,1,4,-2,3,7,-3,2,-9,3,1][(i*3+j)%11]
                slab=tone[i%len(tone)]+strip*.874+tint
                slab[:,0]*=.824
                slab[:,1]*=1.036
                slab[:,-1]*=.931
                slab[0]*=.67
                slab[1]*=.879
                slab[-1]*=1.039
                a[H-bottom:H-top,l:r]=slab[::-1]
        Image.fromarray(np.uint8(np.clip(a,0,255))).save(out/(key+'.webp'),quality=91,method=6)
    bake('northAshlar',[.247,.737,1.24,1.884,2.296,2.75,3.257,3.688,4.012,4.44,4.84,5.36,5.98,6.38,6.756],
        north,[[145,136,125],[154,146,137],[168,157,144],[163,151,137],[193,179,162],[179,163,145],[173,160,142],[179,166,148],[162,147,133]],
        [[.84,2.998,4.85,6.11,7.97,9.29],[1.139,3.27,4.665,5.621,7.244,9.71],[1.886,3.628,4.516,6.78,7.92,9.37],
         [1.38,2.898,4.92,5.724,7.36,8.62],[.863,2.812,3.603,4.589,5.689,7.84,9.031],[1.097,2.517,3.362,4.516,5.244,6.827,8.52],
         [1.64,2.945,4.045,5.063,6.89,7.663,9.1],[1.11,2.19,3.52,4.61,5.931,7.41,9.7],[1.678,3.165,4.882,6.471,8.593]],
        [5,12,4,9,3,7,11,6,0,13,12,5,12,8,1,0])
    bake('southAshlar',[.41,.794,1.112,1.51,1.855,2.208,2.563,2.913,3.25,3.522,3.88,4.28,4.639,5,5.37,5.766,6.08,6.497,6.818],
        south,[[192,172,148],[193,173,148],[204,182,155],[211,195,175],[200,187,171],[203,188,172],[189,175,156],[204,189,171]],
        [[1.3,2.976,4.662,5.691,7.774,8.97],[1.038,2.409,3.793,5.613,6.762,8.476],[1.302,2.031,3.716,5.177,6.429,7.75,9.818],
         [1.044,2.033,3.735,5.976,6.986,9.625],[1.31,2.557,3.745,4.741,6.427,8.251,9.542],[1.61,2.917,3.86,5.542,6.62,8.548],
         [.91,2.016,3.21,4.65,6.449,7.82,9.245],[1.44,2.544,4.448,5.328,6.68,8.037,9.71]],
        [1,8,3,9,5,16,13,5,7,4,14,0,17,12,13,10,14,2,11])
    bake('pierAshlar',[.192,.347,.583,.748,.879,1.048,1.213,1.626,1.894,2.305,2.58,2.982,3.341,3.767,4.061,4.401,4.797,5.21,5.678,6.12,6.54,6.87],
        piers+south[:5],[[188,167,145],[189,169,143],[165,144,122],[185,167,149],[163,145,124],[169,147,132],[181,163,139],[171,149,127]],
        [[.605,1.712,2.614,3.845,4.5,5.5,6.703,8.266,9.89],[1.02,2.04,3.34,4.991,5.986,7.195,8.44,9.341],[1.561,2.395,3.58,4.574,6.43,7.262,8.13,9.71]],
        [2,11,5,4,7,2,0,6,4,3,2,1,0])
def ambStone():
    walltex()

def pack(prefix='details',width=3072):
    # Large swatches first, with replicated edge gutters for mipmaps.
    g=12
    strips=[]
    rects={}
    depth=0
    for name,p in sorted(patches.items(),key=lambda item:-item[1].shape[0]):
        h,w=p.shape[:2]
        for idx,(x,y,H) in enumerate(strips):
            if x+w+g<=width and h<=H:break
        else:
            idx=len(strips)
            x,y,H=g,depth+g,h
            strips.append(None)
            depth+=2*g+h
        rects[name]=(x,y,w,h)
        strips[idx]=(x+w+2*g,y,H)
    height=((depth+3)//4)*4
    a=np.zeros((height,width,3),np.uint8)
    uv={}
    for name,(x,y,w,h) in rects.items():
        p=patches[name]
        a[y-g:y+h+g,x-g:x+w+g]=np.pad(p,((g,g),(g,g),(0,0)),mode='edge')
        uv[name]=[round(t,8) for t in ((w-1)/width,(h-1)/height,(x+.5)/width,1-(y+h-.5)/height)]
    Image.fromarray(a).save(out/(prefix+'.webp'),quality=93,method=6)
    (out/(prefix+'.json')).write_text(json.dumps(uv,sort_keys=True,indent=2)+'\n')
    print(len(patches),width,height,(out/(prefix+'.webp')).stat().st_size)

if __name__=='__main__':
    paintings()
    ambStone()
    pack()
