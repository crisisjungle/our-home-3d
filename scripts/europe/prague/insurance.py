"""Architectural ornaments above the main cornice of the insurance palace.
Rectify each face independently. The mosaic has a documented width of
4 metres and a height of 2 metres (České mozaiky, inventory 392).
"""
from northEnd import OUT, read
import cv2 as cv
import numpy as np
import zlib

def save(name,tex):
    cv.imwrite(str(OUT/(name+'.webp')),tex,[cv.IMWRITE_WEBP_QUALITY,96])

def panels():
    # Explicit short profile segments. No blue/white sky is used in the
    # material above the swept entablature. Dimensions after yaw correction.
    panels=[
     ('iro10L',923,[(89,534),(93,430),(116,409),(115,351),(167,321),(188,310),
         (208,312),(226,322),(239,334),(263,339),(284,334),(304,321),(318,302),
         (332,268),(360,252),(389,235),(405,220),(419,194),(420,183),(409,178),(417,165),
         (447,166),(462,174),(475,145),(464,144),(466,125),(476,119),(482,107),(486,118),
         (492,121),(500,130),(496,150),(492,161),(511,167),(526,163),(550,162),(546,177),
         (528,181),(544,197),(558,185),(578,220),(608,237),(646,258),(659,266),
         (675,306),(688,326),(703,332),(723,336),(751,332),(775,320),(799,311),
         (816,312),(842,328),(864,345),(868,406),(889,445),(892,538)],
      [(-.18,506,490),(.0,489,490),(2.,354,352),(3.31,254,254),(3.833,213,213),(4.922,101,101)],
      340,653,494),
     ('iro53L',700,[(44,296),(43,231),(71,231),(74,211),(93,207),(106,231),(130,220),
        (151,201),(169,189),(178,167),(191,184),(193,204),(207,209),(207,145),(198,112),
        (220,102),(223,93),(239,80),(254,65),(277,61),(276,84),(299,85),(317,67),(308,51),
        (320,36),(334,64),(353,84),(367,88),(372,63),(390,65),(409,85),(429,86),
        (448,111),(449,195),(465,214),(471,185),(488,171),(503,195),(533,212),
        (559,232),(565,195),(583,205),(593,233),(615,238),(624,286)],
      [(-.128,267,276),(.13,259,262),(.45,242,242),(2.43,172,172),(4.204,99,101),(5.735,34,34)],
      219,440,328)]
    atlas=[];visible=[]
    for i,(key,width,shape,profile,x0,x1,cen) in enumerate(panels):
        tex=read(key)
        scale=tex.shape[1]/width
        m=np.zeros(tex.shape[:2],np.uint8)
        cv.fillPoly(m,[np.int32(np.float32(shape)*scale)],255)
        H=5.09 if not i else 5.922
        def sample(w,h):
            u,y=np.meshgrid(np.linspace(-1,1,w),np.linspace(-.195,H,h))
            xx=cen+u*(414 if not i else 293)
            if i:
                xx=330-11*np.clip((y-.24)/4.,0,1)+u*293*(1-np.clip(y/5,0,1)*.061)
            yy0=np.interp(y,np.array(profile)[:,0],np.array(profile)[:,1])
            yy1=np.interp(y,np.array(profile)[:,0],np.array(profile)[:,2])
            yy=(yy0+yy1)*.5+u*.5*(yy1-yy0)
            return (xx*scale).astype('f4'),(yy*scale).astype('f4')
        x,y=sample(1512,762)
        rgb=cv.remap(tex,x,y,cv.INTER_CUBIC)
        # Extend colour to the outermost samples so the horizon stays
        # neutral under linear filtering and mip maps.
        mask=cv.remap(m,x,y,cv.INTER_NEAREST)>0
        for j in range(rgb.shape[1]):
            ok=np.where(mask[:,j])[0]
            if len(ok):rgb[ok[-1]:,j]=rgb[max(0,ok[-1]-5),j]
        rgb[~mask]=np.float32([133,155,183] if i==0 else [167,182,201])*.37+rgb[~mask]*.63
        atlas.append(rgb[::-1])
        x,y=sample(242,142)
        visible.append(cv.remap(m,x,y,cv.INTER_NEAREST))
    save('pediments',np.vstack(atlas))
    (OUT/'pediments.bin').write_bytes(zlib.compress(np.stack(visible).tobytes(),9))

def water_fire():
    # Each silhouette is cut from the actual free-standing figure.
    # The fireman's coiled hose has a pair of real openings.
    a=[(66,354),(89,311),(75,292),(93,278),(78,249),(80,231),(105,210),
        (102,233),(117,231),(126,199),(140,177),(165,165),(164,144),(170,131),
        (179,124),(187,131),(197,143),(193,163),(224,175),(251,149),(233,90),
        (239,86),(260,137),(268,140),(269,156),(278,186),(270,205),(259,214),
        (235,215),(211,211),(223,241),(227,264),(235,289),(237,302),(225,311),
        (232,324),(218,320),(201,321),(174,333),(146,346),(121,346),(95,347)]
    b=[(86,246),(89,214),(107,207),(85,201),(82,186),(99,163),(132,149),(135,118),
        (128,104),(131,89),(132,64),(147,63),(151,76),(141,90),(144,97),
        (162,98),(169,83),(179,80),(189,78),(193,91),(189,106),(179,115),
        (186,124),(193,143),(210,151),(213,165),(221,190),(212,202),(207,201),
        (205,235),(211,246),(215,267),(194,257),(175,244),(159,230),(141,237),(104,244)]
    out=[];depth=[]
    for i,(name,w,p,box) in enumerate([('iro56L',333,a,[65,81,285,356]),('iro57L',320,b,[74,59,232,269])]):
        im=read(name);s=im.shape[1]/w
        m=np.zeros(im.shape[:2],np.uint8)
        cv.fillPoly(m,[np.int32(np.float32(p)*s)],255)
        if not i:
            cv.fillPoly(m,[np.int32(np.float32([(218,191),(254,165),(266,165),(270,191),(252,206),(229,206)])*s)],0)
            cv.fillPoly(m,[np.int32(np.float32([(201,210),(221,251),(212,249)])*s)],0)
        u,v=np.meshgrid(np.linspace(box[0],box[2],704),np.linspace(box[1],box[3],812))
        def cut(img):return cv.remap(img,(u*s).astype('f4'),(v*s).astype('f4'),cv.INTER_CUBIC)
        rgb=cut(im)
        blue=rgb[...,0].astype('i2')-rgb[...,2]
        mask=(cut(m)>117)&((blue<89)|(rgb[...,0]<138))
        dist=cv.distanceTransform(mask.astype('u1'),cv.DIST_L2,5)
        fade=np.minimum(dist/11,1)[...,None]
        color=np.float32([74,75,84])+(rgb.astype('f4')*[1.046,1.102,1.193]-[74,75,84])*fade
        out.append(np.uint8(np.clip(color,0,255)))
        d=cv.resize(dist,(132,164),interpolation=cv.INTER_AREA)
        depth.append(np.uint8((d>2.6)*np.clip(214*cv.GaussianBlur(np.minimum(1,d/124)**.584,(0,0),1.34)+9,0,255)))
    save('allegories',np.hstack(out))
    (OUT/'allegories.bin').write_bytes(zlib.compress(np.stack(depth).tobytes(),9))
if __name__=='__main__':
    panels()
    water_fire()
