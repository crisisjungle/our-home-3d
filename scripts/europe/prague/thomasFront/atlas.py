"""Rectify the credited views into a small shared atlas for St Thomas, Prague.

Run portrait and street clips from the local Wikimedia image cache. The
resolution, digest and attribution of each input are fixed. No network
access or third-party image generation. The complete view is never put on
a building, including its passing traffic, power lines or sky.

    python atlas.py /path/to/tom /path/to/additional/details
"""
from argparse import ArgumentParser
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

OUT=Path(__file__).resolve().parents[4]/"web/europe/prague/mala/thomasFront"
# IDs are the numbers in the reference working set. Coordinates are
# measured on the widths below, with the exception of two raw v5 crops.
SOURCES={
 5: (1920, "6c2f28b1c2b784767191bf3d35ed9e625d7e866fa9e618dd3707e1a72e1f4c86"),
 28:(960, "eaf39e8658e49bce4692d9f6594a505bfb1502e408384758f1196caecf117054"),
 29:(500, "b4fefc5c1df82b6bf39cf6cf7d662ef5dd67a1c0334052f436c0cd24a2a02369"),
 37:(500, "196e0a572a4f357f83357b983fb82069da22e1c5668cc47bd41defc5b63d594c"),
 47:(960, "df01c00c9e8670deb6e966db27a0767e51c698b3229f7efb28bf7a5ac1360b26"),
 65:(500, "a1c67676645684e1ccf30a7234de85002b90626b43891f6ec74973c49d792ef2"),
 30:(960, "f25b8e3d42f535172003c09139eb158128bf3ddd7840e4b84970f9d605907897"),
 46:(500, "a70aaf03d3f6fe559473f69b88f3399064027116b4cc26e1cf10b3c99288a21a"),
 48:(500, "e5b81a79b92eb42a3e700a3425a0520c3660e8cd3bab5f1094395754658ae852"),
 56:(960, "80a617da5928c2e2db2aa7d844f20c589025aac364a3ae6ba92a119b48249be7"),
}


def load_images(folders):
    photos={}
    for number,(width,digest) in SOURCES.items():
        options=[folder/f"{prefix}{number}.jpg" for folder in folders for prefix in "wv"]
        file=next((p for p in options if p.is_file() and hashlib.sha256(p.read_bytes()).hexdigest()==digest),None)
        if file is None:
            raise ValueError(f"Missing reference {number} ({digest}), see CREDITS.txt")
        with Image.open(file) as image:
            photos[number]=(np.asarray(image.convert("RGB")),image.width/width)
    return photos


def build(folders,out):
    photos=load_images(folders)
    atlas=np.full((1024,1536,3),136,dtype=np.uint8)
    used=np.zeros(atlas.shape[:2],np.uint8)
    plates={}

    def patch(key,source,rect,control,exposure=1,gamma=1):
        x,y,w,h=rect
        image,scale=photos[source]
        if len(control)==4 and np.isscalar(control[0]):
            a,b,c,d=control
            control=[(a,b),(c,b),(c,d),(a,d)]
        src=np.asarray(control,'float32')*scale
        dst=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
        H=cv2.getPerspectiveTransform(src,dst)
        part=cv2.warpPerspective(image,H,(w,h),flags=cv2.INTER_CUBIC)
        if key=="bronzeW":
            # The recessed western leaves project to unequal widths in
            # this oblique view. Rectify the meeting stile separately.
            s,t=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h))
            l,r=285.-16.*t,366.-7.*t
            seam=337.-16.5*t
            px=np.where(s<=.5,l+(seam-l)*s*2,seam+(r-seam)*(s*2-1))
            py=(1-t)*(1166-16*s)+t*(1396-5*s)
            part=cv2.remap(image,np.float32(px*scale),np.float32(py*scale),cv2.INTER_CUBIC)
        if key=="plinth":
            value=cv2.cvtColor(part,cv2.COLOR_RGB2GRAY).astype(float)
            k=np.clip(1+.0048*(value-value.mean()),.714,1.27)
            part=np.uint8(np.minimum(255,k[...,None]*[187,178,162]))
        if key=="stone":
            # Preserve the lower level of dirt on the wall, fading into
            # the same limewash at the top and sides of each bay.
            v=cv2.cvtColor(part,cv2.COLOR_RGB2GRAY).astype('float32')
            s,t=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h))
            factor=np.minimum(1,(np.minimum(s,1-s)*13+.4)*t*1.2)
            part=np.uint8(np.clip(255+(v/np.median(v)-1.34)*129*factor,0,255))
            part=np.repeat(part[...,None],3,axis=-1)
        if gamma!=1 or exposure!=1:
            part=np.clip(np.power(part/255.,gamma)*255*exposure,0,255).astype(np.uint8)
        pad=np.s_[y-4:y+h+4,x-4:x+w+4]
        if used[pad].any() or used[pad].shape!=(h+8,w+8):
            raise ValueError(f"Overlap/border for {key}")
        used[pad]=1
        atlas[pad]=cv2.copyMakeBorder(part,4,4,4,4,cv2.BORDER_REPLICATE)
        plates[key]=rect

    # Measured outlines for the saints use the corresponding source pixel
    # frames. The unclipped rectangular photographs are never drawn.
    patch("augustine",48,(8,8,390,520),(50,50,440,570),1.04,.935)
    patch("thomas",65,(1026,8,500,565),(0,58,500,623),1.015,.955)
    patch("westGlass",47,(408,8,266,264),[(441.3,379),(570.3,380),(592.5,526),(427.5,525)],.924,1.04)
    patch("shield",47,(1026,588,416,182),(404,308,614,394),.903)
    patch("schubert",37,(1026,784,230,174),[(133,518),(298,516),(304,650),(133,650)],1.22,.86)
    patch("centenary",37,(1266,787,237,163),[(129,364),(293,364),(295,485),(130,485)],.891)
    patch("bulletin",28,(1451,588,74,134),[(521,1277),(565,1272),(567,1344),(522,1349)],1.54,.89)
    patch("bronzeS",46,(684,8,178,320),[(172,385),(312,388),(306,632),(168,636)],1.125,.94)
    # Bottom of the western door is behind the pedestal in v28. Sample
    # the two visible leaves only, below the impost, and their lunette.
    patch("bronzeW",28,(872,8,144,296),[(288,1163),(367,1149),(357,1394),(269,1395)],1.42,.745)
    patch("frieze",30,(408,282,260,64),[(551,347),(671,348),(672,375),(551,375)],1.22,.955)
    patch("sun",30,(408,356,260,70),[(536,222),(587,222),(587,240),(536,240)],1.10)
    patch("grill",28,(684,338,160,316),[(696,939),(810,916),(887,1252),(730,1257)],1.65,.84)
    patch("scroll",30,(854,338,158,244),[(394,397),(470,397),(465,560),(385,560)],1.37,.92)

    patch("plinth",29,(8,538,306,116),[(248,661),(277,661),(277,676),(248,670)],1.06,.976)
    patch("date",5,(8,664,306,36),[(812,2533),(1018,2521),(1017,2541),(812,2551)],1.13)
    patch("lunette",56,(408,436,258,138),[(578,716),(825,626),(869,782),(639,854)],.92)
    patch("crown",28,(408,584,114,88),[(445,764),(485,756),(485,780),(445,791)],1.38)
    patch("grilleS",30,(924,748,88,216),[(409,429),(454,429),(452,531),(402,531)],1.54,.77)
    # Details on the arch reveal, upper windows and corner pier.
    patch("console",56,(324,686,194,88),[(611,617),(778,553),(793,593),(631,649)],.97)
    patch("pendant",47,(527,686,113,276),[(411,392),(426,383),(417,431),(402,432)],.84)

    patch("keystone",30,(690,848,220,140),[(404,399),(457,399),(457,424),(404,424)],1.32,.9)
    patch("seal",5,(531,584,131,88),(869,2376,910,2412))
    patch("cornice",47,(8,710,222,160),[(336,287),(383,296),(377,316),(337,309)],.91)
    patch("capital",5,(686,686,226,150),[(1114,2542),(1174,2541),(1171,2578),(1114,2579)],1.1,.951)
    patch("glass",30,(324,789,189,194),[(772,305),(795,305),(803,337),(779,337)],1.22,.9)
    patch("stone",30,(8,882,298,117),[(153,574),(196,574),(188,624),(145,624)])
    patch("portalStone",46,(856,594,154,76),[(150,343),(321,347),(321,364),(153,363)],1.02)
    out.mkdir(parents=True,exist_ok=True)
    Image.fromarray(atlas).save(out/"detail.webp","WEBP",quality=94,method=6)
    (out/"detail.json").write_text(json.dumps(plates,indent=None,separators=(',',':'))+'\n')


if __name__=="__main__":
    parser=ArgumentParser(description=__doc__)
    parser.add_argument("folders",nargs="+",type=Path)
    parser.add_argument("--out",default=OUT,type=Path)
    args=parser.parse_args()
    build(args.folders,args.out)
