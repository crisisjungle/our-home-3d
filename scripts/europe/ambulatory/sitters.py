#!/usr/bin/env python3
"""Build two projective views for the seated figures and the Carcano arms.

Image coordinates in pontiffs.js use the ref size of papal.py, with the
cornice defined by its own visible corner points. Files are laid out in a
separate atlas so the mosaics and tempera panels never sample stone.
"""
from pathlib import Path
import json
import cv2 as cv
import numpy as np
from PIL import Image
from plates import image,here,out
survey=json.loads((here/'papal.json').read_text())
camera={}
for label,key in [('pio',137),('face',139),('martin',191)]:
    src=survey[int(key>150)]['frames'][str(key)]
    camera[label]={k:src[k] for k in ['centre','basis','f','width','height','lens']}
(out/'lenses.json').write_text(json.dumps(camera,indent=2)+'\n')
a=np.zeros((2048,3072,3),np.uint8)
meta={}

def outermask(name,orig,scale):
    # Continue colours within the cut surfaces. In the raw plates black
    # contours outside the raised hand and the tiara are flash shadows on
    # the wall. Never project those back onto the figure's own silhouette.
    from scipy.ndimage import distance_transform_edt
    w,h=orig.shape[1],orig.shape[0]
    if name=='face':
        border=[(263,52),(284,60),(301,78),(308,101),(315,114),(316,128),(312,133),(328,160),
            (401,204),(436,238),(510,245),(561,513),(31,505),(161,239),(239,171),(254,156),(236,124),
            (221,98),(224,79),(241,61)]
    elif name=='pio':
        border=[(201,113),(209,90),(220,80),(228,73),(241,75),(251,80),(261,92),
            (265,100),(266,109),(273,122),(271,133),(276,147),(287,155),(302,164),
            (319,180),(343,171),(366,168),(380,171),(389,179),(397,202),(401,213),(410,213),
            (410,223),(417,240),(418,255),(425,287),(481,340),(553,395),(552,920),(15,925),
            (9,390),(104,304),(121,245),(120,224),(116,215),(120,201),(124,164),(136,129),(148,101),
            (147,89),(146,71),(155,61),(160,66),(157,71),(173,81),(177,96),(174,112),(169,138),
            (169,152),(177,160),(192,158),(214,149),(222,146),(215,133)]
    else:return orig
    mask=np.zeros((h,w),np.uint8)
    cv.fillPoly(mask,[np.int32(np.array(border)*scale)],1)
    if name=='pio':mask[int(366*scale):]=1
    # Narrow reflected gutter preserves the colour at the cut.
    j,i=distance_transform_edt(1-mask,return_distances=False,return_indices=True)
    yy,xx=np.indices((h,w),dtype='i')
    yt=2*j-yy;xt=2*i-xx
    yt=np.clip(yt,0,h-1);xt=np.clip(xt,0,w-1)
    ok=mask[yt,xt].astype(bool)
    return orig[np.where(ok,yt,j),np.where(ok,xt,i)]

def baked(name,key,source,ox,oy,w=0,h=0,gain=(1,1),ref=None,crop=None):
    orig=image(source)
    iw,ih=orig.shape[1],orig.shape[0]
    base=survey[int(key>150)]['frames'][str(key)]
    width=ref or base['width']
    vScale=iw/width
    orig=outermask(name,orig,vScale)
    if crop:
        lx,ty,rx,by=crop
        orig=orig[ty:by,lx:rx]
    else:lx=ty=0
    if w and h:orig=cv.resize(orig,(w,h),interpolation=cv.INTER_AREA)
    else:h,w=orig.shape[:2]
    sx=w/((rx-lx) if crop else iw)
    sy=h/((by-ty) if crop else ih)
    # Remove the bright on-axis flash at the bottom of 4378/3431.
    y=np.linspace(0,1,h,dtype='f')[:,None,None]
    raw=orig.astype('f')
    p=(gain[0]+(gain[1]-gain[0])*y)
    if name in ('pio','martin','face'):
        raw=(raw+1)*p
        raw=np.clip(raw+(raw-cv.GaussianBlur(raw,(0,0),2))*.23,2,248)
    q=np.clip(raw,0,255).astype(np.uint8)
    g=10
    a[oy-g:oy+h+g,ox-g:ox+w+g]=np.pad(q,((g,g),(g,g),(0,0)),mode='edge')
    meta[name]=[round(float(k),10) for k in [(ox-lx*sx+.5)/3072,1-(oy-ty*sy+.5)/2048,vScale*sx/3072,-vScale*sy/2048]]

baked('pio',137,'da137',12,12,gain=(1.394,.735))
baked('martin',191,'og191',1060,12,gain=(1.334,.902))
baked('carcano',142,'da142',2268,16,crop=(308,205,822,955))
baked('face',139,'da139',2268,818,789,633,crop=(107,72,1050,828),gain=(1.367,1.136))
Image.fromarray(a).save(out/'pontiffs.webp',quality=93,method=6)
(out/'pontiffs.json').write_text(json.dumps(meta,indent=2)+'\n')
print((out/'pontiffs.webp').stat().st_size)
