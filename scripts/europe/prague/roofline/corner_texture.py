"""Material samples for the Mostecká 47/16 rooftop.

The wall strips are inverse-mapped onto the four-sided parapet in local
coordinates. The 2009 municipal atlas supplies the contact at the bottom,
and, on two sides unseen in L29, a narrow continuation of each wall.
Ten April leaf samples are assigned to curved branches. The alpha channel
comes from the same IPR foliage mask as trees.js. Neither sky nor silhouettes
of whole trees are transferred from the reference photograph.

L29 by Uoaei1, CC BY-SA 4.0. IPR Praha, CC BY 4.0. Derivative CC BY-SA 4.0.
Run from the project with the external roofline directory as first argument.
"""
from pathlib import Path
import argparse
import cv2
from PIL import Image
import numpy as np

# Within each mass listed in corner.py, raw April 2017 source pixels.
LEAVES=[
    (6898,2812,65,66),(7054,2860,85,65),(7166,2899,72,57),(7290,2872,67,78),
    (7510,2824,80,119),(7640,2840,68,73),(7722,2818,83,81),(7388,2802,85,74),
    (7184,2819,104,31),(7119,2829,38,63),
]
# The upper UVs of wall2 and wall6, owner 77513, from the 2009 city.bin.
# Each entry stores the left and right endpoints and the top edge ordinate.
WALL=[
    ('wall2',.08692,.10181,.11588),('wall2',.11743,.10278,.11588),
    ('wall6',.70166,.68579,.18315),('wall6',.49976,.51366,.61527)
]


def remap(src,x,y):
    coords=np.stack(np.broadcast_arrays(x,y),axis=-1).astype('f4')
    return cv2.remap(src,coords,None,cv2.INTER_CUBIC).astype(float)


def pack(folder,city):
    with Image.open(folder/'tower/l29.jpg') as image:
        assert image.size==(8623,3281)
        raw=np.asarray(image)
    out=np.full((288,1024,4),255,dtype='u1')
    with Image.open(city/'leaf.webp') as mask:
        canopy=cv2.resize(np.asarray(mask),(94,108),interpolation=cv2.INTER_AREA)
    for n,(x,y,w,h) in enumerate(LEAVES):
        leaf=cv2.resize(raw[y:y+h,x:x+w],(94,108),interpolation=cv2.INTER_CUBIC).astype(float)
        # Suppress the fixed picture's broad shading gradient. Retain the
        # local leaf contrast and hue, then apply the live incident light.
        low=cv2.GaussianBlur(leaf,(27,27),6)
        gain=np.clip((low.mean((0,1))[0]+18)/(low[:,:,0:1]+18),.7,1.8)**.52
        radiance=(leaf*.90+low*.10)*gain
        rgb=(radiance+np.array([5,8,19]))*1.54
        rgb*=.81+.19*canopy[:,:,:1]/152
        patch=out[164:272,8+101*n:102+101*n]
        patch[:,:,:3]=np.clip(rgb,0,255).round()
        # Retain air gaps visible between twigs in the high-resolution
        # samples. A dark spot only opens a gap if its own neighbourhood
        # is brighter, so the shaded face of a crown remains present.
        detail=(leaf[:,:,0]+9)/(low[:,:,0]+9)
        alpha=np.clip((detail-.31)*3.4,0,1)*canopy[:,:,3]
        patch[:,:,3]=alpha.round()

    walls={key:cv2.cvtColor(cv2.imread(str(city/(key+'.webp'))),cv2.COLOR_BGR2RGB)
           for key in ['wall2','wall6']}
    for n,(key,a,b,t) in enumerate(WALL):
        u,v=np.meshgrid(np.linspace(0,1,[754,224,306,296][n]),np.linspace(0,1,128 if n<2 else 21))
        book=walls[key]
        x=(a+(b-a)*u)*book.shape[1]-.5
        y=t*book.shape[0]-.5
        if n<2:
            # L29 control points lie underneath the coping. Side endpoint
            # inset by ~25 source pixels because of the overhanging crown.
            if n==0:
                p=remap(raw,6830+766*u,2942+63*u+3*np.sin(np.pi*u)+v*(121+8*u))
                gain=[1.55,1.535,1.52]
                left=6
            else:
                p=remap(raw,7604+231*u,3001-105*u+v*(128-16*u))
                gain=[2.17,2.21,2.07]
                left=784
            c=p*gain
            # Match the colour of the existing survey where meshes touch.
            k=np.clip((v-.60)/.39,0,1)
            k=(k*k*(3-2*k))[:,:,None]
            c=(1-k)*c+k*remap(book,x,y)
            top=6
        else:
            left=330 if n==3 else 6
            c=remap(book,x,y+(1-v)*1.65)
            top=139
        c=np.clip(c,0,255).round().astype('u1')
        border=cv2.copyMakeBorder(c,3,3,3,3,cv2.BORDER_REPLICATE)
        h,w=border.shape[:2]
        out[top-3:top+h-3,left-3:left+w-3,:3]=border
    return Image.fromarray(out)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('out',type=Path,help='corner.webp')
    p.add_argument('--city',type=Path,default=Path(__file__).resolve().parents[4]/'web/europe/prague/data')
    args=p.parse_args()
    pack(args.folder,args.city).save(args.out,quality=94,method=6)
    print(args.out,args.out.stat().st_size)
