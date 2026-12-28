"""West front. Isolate the photographed voids, not the colour of their shadows.

Input directory contains the three 960 px CC BY-SA 3.0 Ribeiro photos,
W74-3840.jpg by Zairon (CC BY-SA 4.0) and Wwheel-1920.jpg by Ribeiro.
Source URLs, licences and original filenames are specified in CREDITS.
Run west-lights.py DIR [--check] to regenerate or validate the contour data.
Both tracery stencils use integer image coordinates. All
world placement, jamb depths and the split into LODs live in west-apertures.js and west-lights.js.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np

from west_jambs import clear_jambs, figures

MILAN=Path(__file__).resolve().parents[3]/'web/europe/milan'
SOURCES=[
    # File / digest, crop of the retained masonry, tracery origin and size.
    ('grill1','e71863384c05b3252ad361edfcafaa2457df1251e422aac07f6c5cb2f03deb0c',
     [133,140,718,1244],[334,302,338,905]),
    ('reliefCat87-960','6a58800cdbe18701597376fc2452b0e75d838e32b8082d93bce7c9714cb35ca1',
     [193,466,622,1010],[373,638,291,669]),
]
# Already rectified by ../iconography.py, mirrored for the exterior.
# 1/2 pixel source UVs from inside/glassWest.json are inset in their crops.
GLASS={
    'assunta':[1362,10,360,598], 'trinity':[1738,10,265,598],
    'chiesa':[2020,10,266,511], 'ambrogio':[1362,624,265,387],
    'carlo':[1643,624,265,387], 'michele':[1924,624,257,387],
    'sinagoga':[736,1029,251,210], 'tecla':[2201,624,71,134],
    'northFoot':[1848,1040,74,62],
}

def refine(path,central):
    # Grazing shadows at the chamfers falsely connect a few spandrels.
    # Keep the adjacent filmed edge on the jamb, and trace the glass only.
    if central:
        assert len(path)==52
        out=[p for i,p in enumerate(path) if i not in [14,15,16,25,42,46,47,48]]
        # Narrow triangular lights near the springing of each lancet.
        for x,y in [(53,268),(168,315),(284,268)]:
            for sign in [-1,1]:
                out.append(np.int32([[x+sign*u,y+v] for u,v in [(4,2),(18,14),(30,29),(22,26),(12,17)]]))
        return out
    assert len(path)==46
    out=[p for i,p in enumerate(path) if i not in [11,14,34,35,36,37,38,39]]
    # Four small spandrels and the narrow side openings under the eight
    # curving arms. Count both openings cut around each finial.
    for sign in [-1,1]:
        out.append(np.int32([[146+sign*x,y] for x,y in [(35,212),(52,206),(47,223)]]))
        out.append(np.int32([[146+sign*x,y] for x,y in [(112,113),(125,134),(132,161),(110,144)]]))
        for x,y in [(46,318),(146,358),(246,318)]:
            out.append(np.int32([[x+sign*u,y+(v-y)*(1 if y==318 else .76)] for u,v in
                                 [(3,359),(9,386),(6,398),(23,420),(20,406),(12,381)]]))
    return out

def contour(src,central):
    gray=cv.GaussianBlur(cv.cvtColor(src,cv.COLOR_BGR2GRAY),(3,3),.61)
    mask=(gray<(53 if central else 47)).astype(np.uint8)
    if central:
        mask[673:]=0
        mask[475:479]=0
        for x in [54,169,285]:
            cv.line(mask,(x-20,566),(x,507),0,6)
            cv.line(mask,(x+20,566),(x,507),0,6)
        for x in [54,169,285]:
            cv.line(mask,(x-41,298 if x!=169 else 344),(x,265 if x!=169 else 311),0,1)
            cv.line(mask,(x+41,298 if x!=169 else 344),(x,265 if x!=169 else 311),0,1)
    else:
        mask[474:]=0
        mask[291:295]=0
        mask[71:78,130:167]=0
        mask[128:132,130:167]=0
        mask[157:162,126:166]=0
        mask[6:17,145:147]=0
        mask[0:7]=0
        for x in [46,146,246]:
            cv.line(mask,(x-35,421),(x,312 if x!=146 else 348),0,5)
            cv.line(mask,(x+35,421),(x,312 if x!=146 else 348),0,5)
            cv.line(mask,(x-40,225 if x!=146 else 260),(x,161 if x!=146 else 211),0,3)
            cv.line(mask,(x+40,225 if x!=146 else 260),(x,161 if x!=146 else 211),0,3)
    kernel=cv.getStructuringElement(cv.MORPH_ELLIPSE,(5,5))
    mask=cv.morphologyEx(mask,cv.MORPH_OPEN,kernel)
    _,g,stats,_=cv.connectedComponentsWithStats(mask)
    out=[]
    for i,(x,y,w,h,area) in enumerate(stats):
        if not i or area<90:continue
        if y<20 and (x<50 or x+w>332 if central else x<40 or x+w>252): continue
        p=cv.findContours((g==i).astype(np.uint8),cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE)[0][0]
        p=cv.approxPolyDP(p,1.1,True).reshape(-1,2)
        if cv.contourArea(p)<95: continue
        out.append(p)
    for l,r in ([(7,100),(122,216),(239,333)] if central else [(8,84),(108,184),(209,286)]):
        y,h=(678,904) if central else (479,668)
        out.append(np.int32([[l,y],[r,y],[r,h],[l,h]]))
    return refine(out,central)

def extract(directory):
    # Pad 1/2-resolution mip levels so glass does not leak onto the carvings.
    canvas=np.full((1680,2312,3),125,np.uint8)
    data={'size':[canvas.shape[1],canvas.shape[0]],'glass':GLASS,'traces':[]}
    for j,(key,digest,frame,rect) in enumerate(SOURCES):
        path=directory/(key+'.jpg')
        assert hashlib.sha256(path.read_bytes()).hexdigest()==digest,path
        plate=cv.imread(str(path))
        x,y,w,h=rect
        holes=contour(plate[y:y+h,x:x+w],j==0)
        # Reject overlaps introduced by simplifying neighbouring edges.
        used=np.zeros((h,w),np.uint8)
        for p in holes:
            candidate=cv.fillPoly(np.zeros_like(used),[p],1)
            assert not np.any(used&candidate),(j,p.tolist())
            used|=candidate
        # Preserve the daylight lead network separately from the transmission
        # plate. North and central panels are distinct, not a flipped repeat.
        start,stop,left,right=(682,900,7,333) if j==0 else (484,662,9,284)
        piece=plate[y+start:y+stop,x+left:x+right].copy()
        a=1010 if j==0 else 1350
        canvas[1031:1031+len(piece),a:a+piece.shape[1]]=piece
        clear_jambs(plate,j==0)
        fx,fy,fw,fh=frame
        u,v=(7,9) if j==0 else (733,9)
        crop=plate[fy:fy+fh,fx:fx+fw].copy()
        # The aperture will be physically cut away. Bleed marble colour just
        # under its lip for bilinear filtering, never onto a glass panel.
        part=crop[y-fy:y-fy+h,x-fx:x-fx+w]
        part[:]=cv.inpaint(part,used*255,4,cv.INPAINT_TELEA)
        canvas[v:v+fh,u:u+fw]=crop
        data['traces'].append({'offset':[u-fx,v-fy],'holes':[p.flatten().tolist() for p in holes]})
        print(key,len(holes),'openings',sum(map(len,holes)),'corners',int(used.sum()),'px')
    # Only the lower two balcony figures. Keep every pixel of the upper
    # Wglass window out of the atlas for the independent appearance check.
    wide=directory/'glass2.jpg'
    assert hashlib.sha256(wide.read_bytes()).hexdigest()=='0a7be40c465a99a1a9c3c50626abbe2f0d3e01b3387c54f2cdb2e476318cf72c'
    pair=cv.imread(str(wide))
    for u,d in [(268,1660),(600,1752)]:
        canvas[1040:1190,d:d+80]=pair[1249:1399,u:u+80]
    root=MILAN.parent/'inside'
    piece=cv.imread(str(root/'glassWest.webp'))
    glass=json.loads((root/'glassWest.json').read_text())
    H,W=piece.shape[:2]
    for key,(x,y,w,h) in GLASS.items():
        a,b,c,d=glass[key]
        left,top=round(a*W-.5),round((1-b-d)*H-.5)
        rect=piece[top:top+round(d*H+1),left:left+round(c*W+1)]
        block=cv.resize(rect[:,::-1],(w,h),interpolation=cv.INTER_AREA)
        canvas[y-5:y+h+5,x-5:x+w+5]=cv.copyMakeBorder(block,5,5,5,5,cv.BORDER_REPLICATE)
    data["jambs"]=figures(canvas,directory)
    return data,canvas

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    data,canvas=extract(args.directory)
    target=MILAN/'west-lights.json'
    photo=MILAN/'west-lights.webp'
    if args.check:
        assert data==json.loads(target.read_text())
        assert cv.imread(str(photo)).shape==canvas.shape
        assert cv.PSNR(canvas,cv.imread(str(photo)))>29
    else:
        target.write_text(json.dumps(data,separators=(',',':'))+'\n')
        assert cv.imwrite(str(photo),canvas,[cv.IMWRITE_WEBP_QUALITY,88])
