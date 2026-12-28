"""Checked source images, planar rectification, padded atlases for the Duomo."""
from functools import lru_cache
from pathlib import Path
import hashlib,json,subprocess,sys
import cv2 as cv
import numpy as np
from PIL import Image

root=Path(__file__).resolve().parents[2]
out=root/'web/europe/inside'
photos=Path(sys.argv[1]);catalog=json.loads(Path(__file__).with_name('plates.json').read_text())
@lru_cache(None)
def photo(key):
    rec=catalog[key]
    f=photos/(key+'.jpg')
    if not f.exists():
        photos.mkdir(parents=True,exist_ok=True)
        subprocess.run(['curl','-fsSL','--retry','2','--max-time','250',rec['thumbnail'],'-o',f],check=True)
    if hashlib.sha256(f.read_bytes()).hexdigest()!=rec['sha256']:
        raise ValueError(f'Changed image {key}. Review the coordinates before rebuilding.')
    return np.array(Image.open(f).convert('RGB'))

def warp(key,a,w,h,source_width=500,source_height=None):
    # Measured corners TL, TR, BR, BL. Output UV origin is at bottom left.
    if isinstance(a[0],(float,int)):
        x,y,X,Y=a;a=[(x,y),(X,y),(X,Y),(x,Y)]
    image=photo(key)
    sy=image.shape[0]/source_height if source_height else image.shape[1]/source_width
    sx=image.shape[1]/source_width
    q=cv.getPerspectiveTransform(np.float32(a)*np.float32([sx,sy]),np.float32([[0,0],[w,0],[w,h],[0,h]]))
    return cv.warpPerspective(image,q,(w,h),flags=cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)

def finish(parts,tag,width,compact=False):
    extents={};pad=6;x=y=r=0
    atlas=np.zeros((4096,width,3),np.uint8)
    rows=[]
    for name,im,gain in sorted(parts,key=lambda part:-part[1].shape[0]) if compact else parts:
        h,w=im.shape[:2]
        if compact:
            fit=next((row for row in rows if row[0]+w+pad*2<=width),None)
            if fit is None:
                fit=[0,sum(row[2] for row in rows),h+pad*2]
                rows.append(fit)
            x,y,r=fit
            fit[0]+=w+pad*2
        elif x+w+pad*2>width:y+=r;r=x=0
        if y+h+pad*2>len(atlas) or w+pad*2>width:raise ValueError(f'Atlas overflow at {name}')
        q=np.uint8(np.clip(im*np.array(gain),0,255))
        p=cv.copyMakeBorder(q,pad,pad,pad,pad,cv.BORDER_REPLICATE)
        atlas[y:y+len(p),x:x+p.shape[1]]=p
        extents[name]=[x+pad+.5,y+pad+.5,w-1,h-1]
        x+=p.shape[1];r=max(r,len(p))
    H=((sum(row[2] for row in rows) if compact else y+r)+15)//16*16
    Image.fromarray(atlas[:H]).save(out/(tag+'.webp'),quality=95,method=6)
    rect={k:[round(x/width,7),round(1-(y+h)/H,7),round(w/width,7),round(h/H,7)] for k,(x,y,w,h) in extents.items()}
    rect['aspect']=width/H
    (out/(tag+'.json')).write_text(json.dumps(rect,indent=1)+'\n')
    print(tag,width,H,len(rect))
