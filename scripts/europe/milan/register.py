"""Compare each close photograph to every possible bay in its register.

Photographs from different times have dissimilar cast shadows. Compare
local contrast and the unsigned directions of edges in the original
pictures. The transform follows photos.py rather than the rendered mesh.
Run after photos.py and facade.py. No new assets are written.
"""
from pathlib import Path
import argparse
import cv2 as cv
import numpy as np
from facade import CENTRES, SOURCES, read, rectify, relief_crops


def overview(src, center, half, bottom, top):
    y,x=np.indices((int((top-bottom)*37),int(half*74)),dtype=np.float32)
    x=center-half+x/37
    y=top-y/37
    u=(456.5+10.46*x/(1+.00275*y)-.02*y)*4.05
    v=(578.-10.32*y/(1+.00275*y))*4.05
    return describe(cv.remap(src,u,v,cv.INTER_LANCZOS4))


def describe(image):
    gray=cv.cvtColor(image,cv.COLOR_BGR2GRAY).astype(np.float32)
    x=cv.GaussianBlur(gray,(0,0),.878)
    a=cv.Sobel(x,cv.CV_32F,1,0)
    b=cv.Sobel(x,cv.CV_32F,0,1)
    m=a*a+b*b+18**2
    local=x-cv.GaussianBlur(x,(0,0),4.81)
    vector=np.dstack((np.tanh(local/18.)*.86,(a*a-b*b)/m,2*a*b/m))
    return cv.GaussianBlur(vector,(0,0),.84)


def verify(root):
    image=cv.imread(str(root/'front.jpg'))
    rows=[
        [overview(image,x,1.33,2.,4.24) for x in CENTRES],
        [overview(image,x,1.27,4.85,7.12) for x in CENTRES],
        [overview(image,x,1.5,7.07,9.201) for x in (-23.2,-13.82,13.66,23.15)],
    ]
    (root/'frontWork').mkdir(exist_ok=True)
    kaufmann=read(root,'kaufmann',SOURCES)
    for key,k,quad in relief_crops():
        source=kaufmann if k=='kaufmann' else read(root,k,SOURCES)
        fragment=rectify(source,quad,(240,190))
        sizes=(range(53,79,4),range(30,60,4)) if key>=20 else (range(49,69,4),range(36,56,4))
        patches=[describe(cv.resize(fragment,(w,h),interpolation=cv.INTER_AREA))[4:-4,4:-4]
                 for w in sizes[0] for h in sizes[1]]
        def match(target):
            return max(cv.matchTemplate(target,p,cv.TM_CCORR_NORMED).max() for p in patches)
        test=sorted([(match(target),i) for i,target in enumerate(rows[key//10])],reverse=True)
        (best,position),(second,_)=test[:2]
        print(f'{key:02}: {k} to {position} ({best:.3f}, second {second:.3f})')
        assert position==key%10+int(key>=20) and best>second+.045


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('path',type=Path)
    verify(p.parse_args().path)
