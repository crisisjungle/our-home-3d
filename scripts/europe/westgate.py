"""West portals at Malostranské náměstí. Photo rectification in the local frame.

Supply the attributed source photographs from fabric.json in PORTAL/wNN.jpg.
Images produced by this script retain the licenses identified in that record.
The four figures and coat of arms are shallow reliefs, not measured sculpture.
"""
import cv2 as cv
import numpy as np
import sys,json,os
from pathlib import Path
here=Path(__file__).resolve().parent
dest=here.parents[1]/'web/europe/westgate'
src=Path(sys.argv[1])
dest.mkdir(parents=True,exist_ok=True)
def photo(key):
    p=src/(key+'.jpg')
    if not p.exists():p=next(q for q in src.glob(key+'-*.jpg') if 'tn' not in q.name)
    return cv.imread(str(p))
dims={}
curves=[]
regions={}
parts=[]
def add(key,im,gain=1):
    data=np.uint8(np.clip(im.astype(float)*gain,0,255))
    parts.append((key,data))
def mesh(key,source,outline,height,brightness=1):
    hull=np.array(outline)
    left,top=hull.min(0)-1
    width,tall=hull.max(0)-[left,top]+1
    w=round(height*width/tall);h=height
    im=photo(source)
    coef=im.shape[1]/(435 if source=='w25' else 826 if source=='w53' else 960)
    frame=np.array([[left,top],[left+width,top],[left+width,top+tall],[left,top+tall]],'f4')*coef
    tex=warp(im,frame,round(width*coef),round(tall*coef))
    mask=np.zeros((h*4,w*4),np.uint8)
    cv.fillPoly(mask,[np.rint(4*(hull-[left,top])*[w/width,h/tall]).astype('i4')],255)
    weight=cv.distanceTransform(mask,cv.DIST_L2,5)
    depth=cv.GaussianBlur(weight**.56,(0,0),1.76)
    valid=cv.resize(mask,tex.shape[1::-1])>128
    _,idx=cv.distanceTransformWithLabels(np.uint8(~valid),cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
    tex=tex[valid][idx-1]
    lum=cv.cvtColor(cv.resize(tex,(w,h),interpolation=cv.INTER_AREA),cv.COLOR_BGR2GRAY).astype(float)/255
    D=cv.resize(depth,(w,h),interpolation=cv.INTER_AREA)/depth.max()+.26*(lum-cv.GaussianBlur(lum,(0,0),2))
    b=np.uint8(np.clip(9+233*D,1,255))*(cv.resize(mask,(w,h))>94)
    dims[key]=[sum(a.size for a in curves),w,h]
    curves.append(b[::-1].flatten())
    add(key,tex,brightness)
def warp(im,quad,w,h):
    f=cv.getPerspectiveTransform(np.float32(quad),np.float32([[0,0],[w,0],[w,h],[0,h]]))
    return cv.warpPerspective(im,f,(w,h),flags=cv.INTER_CUBIC,borderMode=cv.BORDER_REFLECT)
def field(key,source,W,H,base,span,anchors,w,h,gain=1):
    a,b,c,d=span
    rect=[[w*(.5+a/W),h*(1-d/H)],[w*(.5+b/W),h*(1-d/H)],
          [w*(.5+b/W),h*(1-c/H)],[w*(.5+a/W),h*(1-c/H)]]
    im=photo(source)
    f=cv.getPerspectiveTransform(np.float32(anchors)*(im.shape[1]/base),np.float32(rect))
    r=cv.warpPerspective(im,f,(w,h),flags=cv.INTER_LANCZOS4,borderMode=cv.BORDER_REFLECT)
    add(key,r,gain)
    if os.getenv('GATE_REVIEW'):cv.imwrite(str(src/('rect-'+key+'.jpg')),r)
field('main','w55',5.44,9.68,548,(-1.32,1.32,0,5.414),[[167,404],[326,410],[329,730],[161,729]],834,1484,.926)
# Orthogonal portal width measured at each wooden leaf, ahead of the vestibule.
field('south','w57',5.0,10.1,1920,(-1,1,0,4.32),[[1566,1148],[1687,1146],[1703,1412],[1582,1414]],398,804,1.045)
field('north','w57',5.0,10.1,1920,(-.95,.95,0,4.32),[[236,1155],[356,1152],[341,1414],[221,1414]],398,804,1.045)
kv=photo('w57')
add('cap',warp(kv,[[605,837],[707,837],[702,902],[608,902]],146,100),1.107)
add('flute',warp(kv,[[642,902],[674,901],[669,1322],[632,1322]],44,520),1.04)
add('pier',warp(kv,[[465,905],[512,904],[493,1320],[447,1322]],64,540),1.07)
add('stone',warp(kv,[[713,884],[774,880],[770,1156],[708,1155]],82,330),1.019)
add('base',warp(kv,[[435,1392],[590,1397],[585,1435],[433,1439]],178,50),1.196)
# Orthogonal riser crops preserve the salt-and-pepper aggregate. Repeat
# their high-frequency grain across the tread, whose horizontal extent
# is foreshortened in the same photograph. Never stretch a vertical joint.
t=photo('w55')
samples=[]
for quad in [[[353,54],[639,51],[639,67],[353,69]],[[319,137],[713,130],[713,148],[319,153]],
             [[60,55],[341,55],[341,68],[59,67]],[[664,52],[874,46],[874,56],[664,65]]]:
    a=warp(t,np.array(quad)*1110/960+[50,1707],366,20).astype('f4')
    light=cv.GaussianBlur(a,(0,0),5.55)
    samples.append(np.clip((a-light)*1.06+[156,153,151]+(light-np.mean(light))*.45,0,255))
grain=np.vstack(samples)
add('tread',grain,.947)
add('step',np.vstack([grain,grain[::-1],np.fliplr(grain)]),1.013)
add('letter',warp(photo('w25'),np.array([[79,402],[337,401],[385,526],[34,516]])*1280/435,862,358),1.015)
add('glass',warp(photo('w82'),np.array([[451,3],[581,3],[580,151],[449,151]])*1280/960,198,222),1.03)
add('railing',warp(photo('w82'),np.array([[275,242],[320,240],[320,280],[275,287]])*1280/960,80,80),1.03)
mesh('arms','w25',[(123,36),(143,21),(161,21),(179,12),(183,1),(277,2),(299,22),(342,31),(345,53),(306,50),(295,84),(321,85),(347,115),(342,123),(360,136),(375,179),(356,220),(319,251),(333,276),(325,305),(305,310),(314,341),(281,356),(258,382),(211,382),(203,360),(173,371),(164,353),(135,339),(129,310),(106,296),(106,268),(137,247),(97,210),(90,171),(106,139),(121,127),(120,88),(159,92),(168,65),(156,49),(123,44)],119,1.05)
mesh('mitre','w82',[(175,113),(185,119),(185,139),(198,147),(206,171),(205,184),(199,188),(203,247),(192,245),(166,242),(159,209),(162,193),(156,180),(161,165),(166,163),(172,148),(169,135)],109,1.29)
mesh('pontiff','w82',[(243,103),(254,101),(258,113),(253,124),(263,137),(266,161),(261,170),(261,219),(268,237),(226,239),(228,213),(218,201),(224,170),(213,150),(210,137),(216,137),(220,141),(227,137),(233,128),(236,112)],109,1.25)
mesh('book','w82',[(742,82),(750,77),(758,80),(758,95),(756,99),(768,103),(772,117),(780,122),(775,136),(775,156),(770,165),(770,206),(720,205),(719,197),(733,176),(730,168),(736,156),(729,150),(722,154),(716,145),(716,125),(728,102),(742,97)],109,1.25)
mesh('crook','w82',[(836,65),(847,79),(845,96),(860,114),(865,159),(855,176),(852,209),(807,213),(808,201),(816,169),(812,146),(803,135),(802,110),(807,87),(815,83),(813,104),(820,104),(827,96),(825,86)],114,1.18)
from westfront import upper
upper(photo,mesh,dest)
# Pack once. Inset by 7 px on each edge to avoid colour bleed at oblique angles.
canvas=np.zeros((4096,2048,3),'u1')
x=y=row=0
for name,piece in sorted(parts,key=lambda q:-q[1].shape[0]):
    h,w=piece.shape[:2]
    if x+w+14>2048:y+=row;row=x=0
    canvas[y:y+h+14,x:x+w+14]=cv.copyMakeBorder(piece,7,7,7,7,cv.BORDER_REPLICATE)
    regions[name]=[x+7,y+7,w,h]
    row=max(row,h+14)
    x+=w+14
canvas=canvas[:(y+row+3)//4*4]
print(canvas.shape,sum(d.size for d in curves),'samples')
cv.imwrite(str(dest/'front.webp'),canvas,[cv.IMWRITE_WEBP_QUALITY,91])
(dest/'windows.json').write_text(json.dumps(dict(w=canvas.shape[1],h=canvas.shape[0],regions=regions,dims=dims),indent=1)+'\n')
np.concatenate(curves).tofile(str(dest/'sculpture.bin'))
