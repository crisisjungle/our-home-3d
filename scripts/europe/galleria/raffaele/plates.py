"""Remove measured lens distortion, preserving the original axis and FoV.
Read unrotated study images, hash-check originals with the atlas readers.
Outputs only licensed reference views. No video stills or web previews.
"""
from via import source, images
from interior import original, meta
from projection import sources, photograph, rotation
from pathlib import Path
import json
import cv2 as cv
import numpy as np
import argparse

def collect():
    for code in (1,2):
        yield 'SV' if code==1 else 'SV2',source(code),images[str(code)],None
    for code in (14,16,15,10,11,12,13,8,9):
        yield 'R'+str(code),photograph(code),sources[code],None
    for code in (0,2,6):
        yield 'I'+str(code),original(code),meta[code],(578,870)

def plate(key,image,data,fit,path):
    h,w=image.shape[:2]
    assert [w,h]==data.get('size',[1360,2048])
    f,x,y,a,b=data['pose'][6:]
    if fit is not None:
        sx=w/fit[0]
        sy=h/fit[1]
        cx,cy=x/sx,y/sy
        fx,fy=f/sx,f/sy
        w,h=fit
    else:
        sx=sy=1
        cx,cy=x,y
        fx=fy=f
    k=min(1,1400/max(image.shape[:2]))
    W,H=[round(k*u)for u in image.shape[1::-1]]
    ix,iy=np.meshgrid((np.arange(W,dtype='f')+.5)*w/W-.5-cx,
                      (np.arange(H,dtype='f')+.5)*h/H-.5-cy)
    z=(ix/fx)**2+(iy/fy)**2
    r=z.copy()
    for _ in range(5 if key.startswith('R') else 6):
        s=1+r*(a+b*r)
        r=z*s*s
    # Preserve original framing. Limit any minor edge extension to the
    # outermost measured pixels. Do not manufacture missing scene detail.
    rect=cv.remap(image,np.float32(x+ix*s*sx),np.float32(y+iy*s*sy),
        cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)
    assert cv.imwrite(str(path/(key+'.jpg')),rect,[cv.IMWRITE_JPEG_QUALITY,97])
    print(key,W,H,np.round([.5-cx/w,.5-cy/h],7))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    dest=parser.parse_args().folder
    dest.mkdir(parents=True,exist_ok=True)
    for row in collect():
        plate(*row,dest)
