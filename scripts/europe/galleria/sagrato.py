"""Small photo atlas for the current west churchyard. Supply the European asset cache.
The three sources are independent cells. No aerial pixels are used.
"""
import argparse, hashlib
from pathlib import Path
from PIL import Image
import cv2 as cv
import numpy as np

def source(path,digest):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError('Check source and licence before changing '+str(path))
    return np.float32(Image.open(path).convert('RGB'))

def field(pic,quads,w,h,texel,colour,contrast,hue):
    patch=cv.warpPerspective(pic,cv.getPerspectiveTransform(np.float32(quads),
        np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])),(w,h),flags=cv.INTER_CUBIC)
    a=patch-cv.GaussianBlur(patch,(0,0),texel)
    rgb=a.mean(2)[:,:,None]*(1-hue)+a*hue
    return np.clip(colour+rgb*contrast,25,252)

def build(root):
    # Khruner's stone sample. Exclude the edges, including the cloth.
    chip=source(root/'galleria/baveno.jpg','3ea5dfd2788f43ade7887a7a1ab409ffe4be017df9116bc6c7f1778ffb33c9b4')
    # The outer piazza, a worn grain and scuff layer, not the material identity.
    ground=source(root/'galleria/sagrato/sqM4-full.jpg','9ac23c38de88b9c7dfccef531d3b84846e7dae7c315c1e668aa6afa06b76fd7b')
    door=source(root/'milan/frontWork/br45-full.jpg','2dbae65c25b773b369717cd597fca1618c7217dcb572e4372e8c166931ba3153')
    atlas=np.zeros((640,1024,3),dtype='uint8')
    atlas[:512,:512]=field(chip,[(241,57),(757,63),(705,616),(219,594)],512,512,43,[177,164,155],.80,.92)
    atlas[:512,512:]=field(ground,[(5009,2816),(5521,2764),(5577,2939),(5052,3010)],512,512,33,[164,158,153],1.18,.92)
    # Individual runs between the feet, wheels and joints, with slight
    # corrections for vanishing lines and differently lit surfaces.
    patches=[
        [(1365,2343),(1754,2343),(1754,2379),(1365,2379)],
        [(1372,2303),(1762,2302),(1762,2336),(1372,2337)],
        [(1361,2391),(1755,2390),(1755,2425),(1361,2425)],
        [(1772,2301),(2011,2302),(1997,2335),(1772,2335)]]
    for j,q in enumerate(patches):
        i,k=512*(j%2),512+64*(j//2)
        a=field(door,q,494,46,34,[161.,151.,139.],.86,.69)
        atlas[k:k+64,i:i+512]=np.pad(a,((9,9),(9,9),(0,0)),mode='edge')
    target=Path(__file__).resolve().parents[3]/'web/europe/milan/sagrato.webp'
    Image.fromarray(atlas).save(target,quality=93,method=6)
    print(target,target.stat().st_size)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('cache',type=Path)
    build(p.parse_args().cache)
