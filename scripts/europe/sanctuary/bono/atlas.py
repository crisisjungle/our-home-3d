"""Additional carved sections of San Giovanni Bono at the south transept.

Run with a directory of trNNL.jpg from scripts/europe/plates.json.
All clicks use widths specified next to each group. Colour and depth are
estimated from the frontal photographs. No reverse photographed faces.
"""
from argparse import ArgumentParser
from functools import lru_cache
from pathlib import Path
import hashlib
import json
import zlib

import cv2 as cv
import numpy as np
from PIL import Image, ImageOps
from scipy.spatial import Delaunay

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[3]/'web/europe/inside/bono'
CATALOG=json.loads((HERE.parents[1]/'plates.json').read_text())

@lru_cache(None)
def source(n):
    if n=='ch15':
        photo=photos/'ch15.jpg'
        record=json.loads((HERE.parents[1]/'southdoor/sources.json').read_text())['ch15.jpg']
        if hashlib.sha256(photo.read_bytes()).hexdigest()!=record['sha256']:
            raise ValueError('Unreviewed Chabe01 IT25-15')
        return np.array(ImageOps.exif_transpose(Image.open(photo)).convert('RGB'))
    key=f'tr{n}L'
    f=photos/f'{key}.jpg'
    if hashlib.sha256(f.read_bytes()).hexdigest()!=CATALOG[key]['sha256']:
        raise ValueError(f'Unreviewed plate {key}')
    return np.array(Image.open(f).convert('RGB'))

def warp(n,W,corners,w,h):
    if len(np.shape(corners))==1:
        l,t,r,b=corners
        corners=[[l,t],[r,t],[r,b],[l,b]]
    im=source(n)
    a=np.float32(corners)*np.float32(im.shape[1]/W)
    b=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
    return cv.warpPerspective(im,cv.getPerspectiveTransform(a,b),(w,h),flags=cv.INTER_LANCZOS4)

def bright(img,gain):
    return np.rint(np.clip(np.float32(img)*gain,0,255)).astype('u1')

def relief(name,n,W,loop,holes=(),scale=2.,samples=22,gain=1.08,offset=(0,0)):
    # Use the actual silhouette plus interior sites. The exposed reverse
    # follows its boundary in plain marble, connected by a bevel.
    hull=np.asarray(loop)
    low=hull.min(axis=0)
    extent=hull.max(axis=0)-low
    w,h=np.rint(extent*scale).astype(int)
    upper=low+offset
    im=warp(n,W,[*upper,*upper+extent],w,h)
    st=(w-1,h-1)/extent
    boundary=[]
    mask=np.zeros((h,w),np.uint8)
    for i,poly in enumerate([loop,*holes]):
        q=np.rint((np.asarray(poly)-low)*st).astype(np.int32)
        cv.fillPoly(mask,[q],255 if i==0 else 0)
        for a,b in zip(q,np.roll(q,-1,axis=0)):
            steps=max(1,round(np.linalg.norm(a-b)*samples/max(w,h)))
            boundary.extend(np.linspace(a,b,steps,endpoint=False))
    depth=cv.distanceTransform(np.pad(mask,1),cv.DIST_L2,5)[1:-1,1:-1]
    # Pad each contour for bilinear filtering at the edge of hands and folds.
    _,idx=cv.distanceTransformWithLabels((mask==0).astype('u1'),cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
    im=im[mask>0][idx-1]
    atlas[name]=bright(im,gain)
    spacing=max(w,h)/samples
    yy,xx=np.mgrid[0:h:spacing,0:w:spacing]
    xx[1::2]+=spacing*.5
    mask_sites=(xx<w-1)&(yy<h-1)
    xx=xx[mask_sites];yy=yy[mask_sites]
    good=depth[np.rint(yy).astype(int),np.rint(xx).astype(int)]>spacing*.45
    positions=np.vstack([boundary,np.column_stack((xx[good],yy[good]))])
    pos=np.unique(np.rint(positions).astype(int),axis=0)
    gray=cv.cvtColor(im,cv.COLOR_RGB2GRAY).astype(float)/255
    crinkle=gray-cv.GaussianBlur(gray,(0,0),max(3.,spacing*.79))
    z=np.sqrt(depth/depth.max())+.214*crinkle
    triangulate(name,pos,mask,z)

def triangulate(name,pos,mask,z):
    h,w=mask.shape
    tri=Delaunay(pos).simplices
    edges=pos[tri]
    area=np.linalg.det((edges[:,1:]-edges[:,:1]).astype(float))
    valid=np.abs(area)>.5
    for probe in [edges.mean(axis=1),*(.5*(edges[:,j]+edges[:,(j+1)%3]) for j in range(3))]:
        x,y=np.rint(probe).astype(int).T
        valid &= mask[y,x]!=0
    tri=tri[valid]
    used,back=np.unique(tri.ravel(),return_inverse=True)
    tri=back.reshape(-1,3)
    pos=pos[used]
    contour=np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]])
    _,first,count=np.unique(np.sort(contour,axis=1),axis=0,return_index=True,return_counts=True)
    rim=contour[first[count==1]]
    heights=z[pos[:,1],pos[:,0]]
    heights[np.unique(rim)]=.057
    xyz=np.c_[pos/np.array([w-1,h-1]),np.clip(heights,.057,1.)]
    data=np.rint(xyz*65535).astype('<u2')
    sections[name]=[len(stream)//2,len(pos),len(tri),len(rim)]
    stream.extend(data.tobytes())
    stream.extend(tri.astype('<u2').tobytes())
    stream.extend(rim.astype('<u2').tobytes())

def principals():
    # Preserve the reviewed Sbishop, Sleft and Sright outlines and UVs
    # from chapel_relief.py. Sample more densely near folds and along
    # contours than in the broad marble areas. Close the exposed rims.
    shapes=json.loads((OUT.parent/'figures.json').read_text())
    depth=np.fromfile(OUT.parent/'figures.bin',dtype='u1')
    for name in ('Sbishop','Sleft','Sright'):
        i,w,h=shapes[name]
        data=depth[i:i+w*h].reshape(h,w)[::-1].copy()
        mask=(data>0).astype('u1')
        border=cv.erode(mask,np.ones((3,3),np.uint8),borderType=cv.BORDER_CONSTANT,borderValue=0)!=mask
        delta=np.abs(cv.Laplacian(data.astype(float),cv.CV_64F))
        y,x=np.mgrid[:h,:w]
        regular=(y%3==0)&((x+(y//3)%2)%3==0)
        ridge=(delta>22)&((x+y)%2==0)
        select=(mask>0)&(regular|border|ridge)
        pos=np.column_stack((x[select],y[select]))
        triangulate(name,pos,mask,data/255.)

def plate(name,n,W,corners,w,h,gain=1.):
    atlas[name]=bright(warp(n,W,corners,w,h),gain)

def pediment():
    # Ryazanov, tr16. Each upper figure has its own outline, platform
    # and depth. Keep the negative spaces between the four figures.
    def fig(name,loop,holes=(),samples=24):
        relief(name,16,780,loop,holes,samples=samples,gain=1.1)
        # Warm spotlights are already represented by the church lights.
        # Keep the crimson cushion and remove part of the amber cast on stone.
        rgb=atlas[name].astype(float)
        lum=rgb@np.array([.285,.638,.077])
        a=np.where((rgb[:,:,0]>1.8*rgb[:,:,1])&(rgb[:,:,1]<60),0.,.676)
        atlas[name]=bright(rgb*(1.-a[:,:,None])+lum[:,:,None]*a[:,:,None],(.978,1.,1.015))
    fig('leftArm',[(120,104),(124,107),(126,128),(136,140),(155,141),(158,133),(155,119),(164,112),
        (174,117),(176,124),(171,133),(173,138),(189,140),(196,149),(195,162),(183,157),
        (185,189),(188,217),(186,241),(174,245),(152,245),(146,215),(149,196),(141,176),
        (144,156),(134,152),(124,148),(117,126)])
    fig('leftMitre',[(218,77),(225,65),(232,66),(239,76),(236,91),(234,102),(243,104),(254,122),
        (252,139),(247,144),(247,168),(241,181),(239,216),(202,218),(201,191),(195,189),
        (198,178),(193,174),(200,146),(194,138),(197,121),(204,109),(212,107),(213,101),
        (223,102),(222,95)])
    fig('rightMitre',[(551,71),(558,72),(567,86),(564,97),(563,106),(572,110),(576,99),(582,98),
        (582,117),(574,129),(585,130),(595,140),(590,153),(588,179),(581,187),(579,214),
        (550,218),(545,185),(536,178),(536,161),(532,144),(533,117),(538,109),(547,106)])
    fig('rightArm',[(604,130),(615,122),(625,129),(620,144),(631,143),(644,140),(651,114),
        (658,108),(660,115),(653,146),(644,158),(650,177),(647,222),(638,228),(635,248),
        (602,248),(595,239),(602,222),(595,205),(606,167),(595,160),(599,151),(611,147)])
    fig('putti',[(326,119),(328,102),(334,93),(350,103),(354,100),(345,78),(356,58),(379,48),
        (412,49),(423,53),(432,72),(443,83),(443,89),(453,96),(452,124),(443,125),(434,112),
        (429,125),(439,141),(430,145),(356,144),(366,135),(357,132),(357,112),(339,107),(332,123)],
        [[(358,73),(367,78),(377,82),(378,94),(390,115),(398,107),(403,91),(397,70),(388,61),(382,63),(388,73),(369,63)],
         [(405,68),(411,67),(423,73),(416,85)]],27)
    fig('scrolls',[(281,224),(290,212),(313,206),(339,181),(340,151),(371,150),(374,139),(416,140),
        (417,150),(447,152),(446,179),(466,200),(493,208),(506,219),(506,230),(461,225),
        (455,212),(335,212),(327,227),(282,231)],[
          [(329,208),(347,183),(354,197),(363,208)],[(425,192),(436,175),(456,206),(436,208)]],25)
    fig('ribbon',[(310,327),(315,302),(326,302),(327,315),(469,315),(469,300),(482,300),(488,362),
        (505,401),(552,428),(526,430),(454,399),(438,388),(423,397),(366,396),(356,387),
        (341,396),(274,428),(247,431),(288,399),(304,379)],samples=31)
    fig('friezeFace',[(372,270),(423,270),(423,309),(410,319),(397,322),(381,315),(375,296)],samples=13)
    fig('cherub',[(346,421),(354,406),(373,395),(388,404),(397,393),(416,400),(430,395),(448,415),(456,435),
        (439,440),(426,451),(416,452),(402,464),(387,450),(363,445),(344,437)],samples=16)
    plate('arc',16,780,[144,211,652,333],903,215,1.23)
    plate('mould',16,780,[159,321,276,385],219,117,1.17)
    plate('mouldR',16,780,[527,322,644,388],219,117,1.17)
    plate('acanthus',16,780,[179,431,242,493],142,135,1.43)
    plate('ledge',16,780,[92,345,178,446],146,178,1.27)
    plate('ledgeR',16,780,[613,345,701,441],154,171,1.28)

def lower():
    # Lower pedestal and four flanking angels. Coordinates are relative
    # to a crop of the 1200-pixel tr54 at x=300 y=866.
    def fig(name,poly,holes=(),samples=29):
        relief(name,54,1200,poly,holes,samples=samples,scale=1.52,offset=(300,866),gain=1.21)
    fig('attendantL',[(47,503),(64,498),(77,484),(64,488),(71,462),(81,444),(74,440),(88,431),
        (99,439),(112,433),(109,410),(117,395),(132,395),(143,401),(139,432),(167,437),
        (165,426),(181,431),(191,458),(193,487),(178,484),(166,474),(163,502),(171,513),(161,534),
        (149,538),(146,580),(137,602),(147,609),(146,613),(82,612),(85,599),(85,556),(93,531),
        (81,526),(86,498),(58,513),(48,513)],[
        [(108,595),(109,569),(124,538),(116,598)]])
    fig('attendantR',[(391,431),(398,429),(409,437),(415,425),(411,412),(420,400),(435,401),
        (447,415),(445,431),(458,437),(467,430),(477,433),(484,445),(485,462),(477,470),
        (478,508),(466,500),(472,526),(484,544),(476,552),(463,550),(464,574),(471,599),
        (479,609),(470,614),(409,615),(415,607),(406,584),(407,551),(398,536),(392,506),
        (391,474),(382,487),(384,453)])
    fig('foot',[(184,548),(193,529),(205,519),(220,527),(229,545),(259,533),(268,522),
        (296,513),(310,504),(314,476),(316,451),(312,438),(320,420),(340,415),(351,426),
        (347,457),(359,457),(372,451),(377,483),(359,490),(356,512),(346,531),(351,549),
        (359,557),(357,594),(331,607),(212,607),(197,591),(194,565)],samples=34)
    plate('pilasterL',54,1200,[[418,964],[457,964],[452,1252],[403,1252]],82,496,1.15)
    plate('pilasterR',54,1200,[[694,964],[733,964],[743,1252],[698,1252]],82,496,1.13)
    plate('spandrel',54,1200,[476,957,675,1068],318,178,1.19)
    plate('base',75,780,[[211,164],[614,142],[624,255],[210,263]],799,213,1.11)
    plate('inset',75,780,[[329,181],[454,176],[459,230],[331,237]],243,111,1.07)
    plate('mensa',75,780,[[254,282],[472,277],[473,378],[254,377]],476,218,1.22)
    plate('spiral',75,780,[499,266,585,361],179,202,1.19)
    plate('stone',75,780,[356,235,405,247],109,29,.93)
    plate('dark',75,780,[256,203,265,228],30,61,1.06)
    plate('sideMarble',80,1440,[[183,1561],[296,1588],[249,1876],[121,1918]],168,505,1.39)
    plate('sideMarbleR',80,1440,[[1147,1588],[1265,1559],[1330,1920],[1152,1913]],186,526,1.14)
    plate('socleR',75,780,[[669,259],[753,254],[754,378],[678,376]],184,276,1.09)
    plate('socleL',75,780,[[96,283],[146,284],[146,377],[92,377]],124,230,1.13)
    plate('sill',75,780,[[207,261],[489,251],[490,266],[208,279]],642,37,1.18)

def vault():
    # Spandrels, summit keystone and two springers of the frontal arch.
    relief('sun',35,780,[(362,107),(371,90),(382,86),(396,91),(405,106),(403,120),(427,149),
        (430,173),(417,192),(409,205),(377,208),(360,197),(350,168),(351,150),(366,136)],scale=2.3,gain=1.42)
    relief('reclineL',35,780,[(82,137),(95,102),(118,81),(122,54),(141,48),(157,61),(154,79),
        (174,65),(191,68),(204,88),(193,109),(199,126),(172,147),(120,155)],scale=2.3,gain=1.49)
    relief('reclineR',35,780,[(566,129),(567,86),(582,74),(607,75),(608,56),(623,51),
        (639,68),(628,83),(658,92),(684,130),(651,143),(605,142)],scale=2.3,gain=1.46)
    plate('spandrelL',35,780,[[82,69],[377,70],[381,248],[23,252]],593,334,1.16)
    plate('spandrelR',35,780,[[387,71],[697,67],[754,249],[385,249]],593,334,1.16)
    plate('archFootL',80,720,[[75,147],[163,151],[163,179],[78,179]],212,72,1.31)
    plate('archFootR',80,720,[[554,148],[643,149],[642,182],[557,182]],211,73,1.34)
    relief('actorL',80,720,[(101,94),(109,88),(120,94),(125,115),(142,121),(130,145),
        (129,160),(97,157),(94,141),(103,111)],scale=2.54,gain=1.6,samples=15)
    relief('actorR',80,720,[(577,94),(587,92),(596,101),(594,115),(603,139),(601,157),
        (570,156),(562,132),(567,109)],scale=2.54,gain=1.53,samples=15)

def stories():
    # The five fields are not the same on opposite sides. Chabe01's V14
    # oblique reveals the eastern side in full. Use the first four fields
    # and the carved part of the fifth above the wooden chair.
    east=[
      [[86,103],[165,134],[180,274],[99,248]],
      [[104,285],[184,313],[199,457],[114,432]],
      [[118,478],[204,501],[221,644],[129,626]],
      [[136,670],[226,688],[246,864],[150,850]],
      [[158,903],[253,911],[267,1054],[171,1047]]]
    west=[
      [[33,254],[63,151],[98,318],[62,418]],
      [[70,445],[105,353],[144,516],[101,607]],
      [[111,661],[154,580],[196,771],[145,829]],
      [[155,906],[207,827],[257,1097],[195,1145]],
      [[212,1224],[272,1178],[325,1463],[249,1485]]]
    steps=[]
    for v,(left,right) in enumerate(zip(east,west)):
        for tag,n,W,clicks,offset,w in [('east','ch15',1512,left,[937,395],168),('west',80,1440,right,[1060,262],112)]:
            im=warp(n,W,np.asarray(clicks)+offset,w,276)
            if tag=='east':
                im=bright(im,1.14)
            else:
                im=bright(im,(.892,.952,1.022))
            key=tag+str(v)
            atlas[key]=im
            gray=cv.cvtColor(im,cv.COLOR_RGB2GRAY).astype(float)/255
            value=cv.resize(gray,(13,21),interpolation=cv.INTER_AREA)
            x,y=np.meshgrid(np.linspace(0,1,13),np.linspace(0,1,21))
            fade=np.power(np.clip(np.sin(x*np.pi)*np.sin(y*np.pi),0,1),.56)
            depth=np.rint(255*fade*np.minimum(1.,value*1.35)).astype(np.uint8)
            steps.extend(depth[::-1].ravel().tolist())
    return steps

def glass(out):
    # CC0 tr53, Van Der Meulen Christofle. One measured line per
    # horizontal division and each of the four outer and inner jambs.
    # The two lower rose strips have opposite slants in the photograph.
    # The last few cm of the centre sill are hidden by the red cushion.
    sections=[
      (110,255,[
        (0,[33,884,84,900,139,917,184,931]),
        (.119,[55,786,107,803,157,823,202,841]),
        (.348,[96,603,143,625,186,644,227,662]),
        (.494,[135,452,173,477,212,501,248,520]),
        (.594,[146,375,184,401,221,431,259,451]),
        (.68,[165,303,197,325,235,355,265,382]),
        (.817,[188,190,218,222,253,249,282,274]),
        (.906,[216,87,245,119,276,148,299,175]),
        (1,[226,12,253,43,283,73,309,103])]),
      (800,255,[
        (0,[159,930,208,915,262,901,320,885]),
        (.119,[144,840,190,823,244,806,295,785]),
        (.348,[119,662,161,644,207,626,248,605]),
        (.494,[96,518,133,498,171,476,210,451]),
        (.594,[81,453,119,429,154,402,193,381]),
        (.68,[69,384,105,357,138,329,172,299]),
        (.817,[52,278,84,249,116,217,150,188]),
        (.906,[33,174,65,149,90,118,121,87]),
        (1,[23,101,47,74,79,45,101,14])]),
      (776,550,[
        (0,[54,544,121,544,193,544,259,544]),
        (.23,[58,408,122,408,191,408,254,408]),
        (.53,[63,265,123,265,188,265,250,265]),
        (.77,[68,147,125,147,184,147,244,147]),
        (1,[71,42,129,42,184,42,237,42])])]
    rgb=np.zeros((1300,720,3),np.uint8)
    ranges=[]
    for i,(x0,y0,rows) in enumerate(sections):
        W=1800 if i==2 else 1200
        w,h=222,(754 if i==2 else 1270)
        ys,marks=zip(*rows)
        marks=np.array(marks).reshape(-1,4,2)
        u,v=np.meshgrid(np.linspace(0,1,w),np.linspace(1,0,h))
        sep=np.minimum(2,(u*3).astype(int))
        a=u*3-sep
        def lane(coord):
            runs=np.stack([np.interp(v[:,0],ys,marks[:,j,coord])for j in range(4)])
            r=np.arange(len(v))[:,None]
            return runs[sep,r]*(1.-a)+runs[sep+1,r]*a
        src=source(53)
        x=np.float32((x0+lane(0))*(src.shape[1]/W))
        y=np.float32((y0+lane(1))*(src.shape[1]/W))
        panel=cv.remap(src,x,y,cv.INTER_CUBIC)
        # Saturation loss at mip levels is most pronounced on small reds
        # and blue in the lower narrative panels.
        lum=cv.cvtColor(panel,cv.COLOR_RGB2GRAY).astype(float)
        panel=bright(lum[:,:,None]+(panel-lum[:,:,None])*1.31,(1.,.981,.963))
        x0=i*240+9
        rgb[4:h+22,x0-9:x0+w+9]=cv.copyMakeBorder(panel,9,9,9,9,cv.BORDER_REPLICATE)
        ranges.append([x0,13,w,h])
    out.mkdir(exist_ok=True,parents=True)
    Image.fromarray(rgb).save(out/'glass.webp',quality=91,method=6)
    return {'size':[720,1300],'frames':ranges}

def finish(out):
    out.mkdir(exist_ok=True,parents=True)
    parts={}
    width=2048
    steps=stories()
    pad=7
    sheet=np.zeros((4096,width,3),np.uint8)
    skyline=np.zeros(width,dtype=np.int32)
    for key,img in sorted(atlas.items(),key=lambda q:-q[1].shape[0]):
        h,w=img.shape[:2];X=w+2*pad;Y=h+2*pad
        runs=np.lib.stride_tricks.sliding_window_view(skyline,X).max(axis=1)
        x=int(runs.argmin());y=int(runs[x])
        skyline[x:x+X]=y+Y
        assert x+X<=width and y+Y<=len(sheet)
        sheet[y:y+Y,x:x+X]=cv.copyMakeBorder(img,pad,pad,pad,pad,cv.BORDER_REPLICATE)
        parts[key]=[x+pad,y+pad,w,h]
    height=((int(skyline.max())+3)//4)*4
    sheet=sheet[:height]
    Image.fromarray(sheet).save(out/'reliefs.webp',quality=89,method=6)
    meta=dict(size=[width,height],plates=parts,sections=sections,glass=glass(out))
    (out/'sections.json').write_text(json.dumps(meta,indent=1)+'\n')
    (out/'sections.bin').write_bytes(zlib.compress(stream+bytes(steps),9))
    print(len(parts),'plates',width,height,len(sections),'sections',
          sum(t[2]*2+t[3]*2 for t in sections.values()),'closed triangles')

if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('photos',type=Path)
    parser.add_argument('--out',type=Path,default=OUT)
    args=parser.parse_args()
    photos=args.photos
    stream=bytearray()
    sections={}
    atlas={}
    pediment();lower();vault();principals()
    finish(args.out)
