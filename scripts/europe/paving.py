"""Prepare small rectified albedo tiles and photographic reliefs. Use an external cache.
Usage: python scripts/europe/paving.py /tmp/ai-runs/home/europe/reference
Dependencies: Python 3, numpy, Pillow, opencv-python.
"""
from pathlib import Path
import hashlib, sys, json, subprocess
from PIL import Image
import cv2 as cv
import numpy as np
source=Path(sys.argv[1])
source.mkdir(parents=True,exist_ok=True)
dest=Path(__file__).resolve().parents[2]/'web/europe/place'
dest.mkdir(parents=True,exist_ok=True)
records=json.loads(Path(__file__).with_suffix('.json').read_text())
def load(key):
    info=records[key]
    f=source/(key+'.jpg')
    if not f.exists():
        subprocess.run(['curl','-fsSL','--retry','2','--max-time','100',info['thumbnail'],'-o',f],check=True)
    if hashlib.sha256(f.read_bytes()).hexdigest()!=info['sha256']:
        raise ValueError('Check changed source image: '+key)
    return np.asarray(Image.open(f).convert('RGB'))
def rectify(key,corners,w,h):
    # Keep point coordinates on the annotated small copy while sampling
    # the full original wherever available. Pixel centres, not corners.
    if key+'big.src' in records:
        f=load(key)
        key+='big.src'
        big=load(key)
        corners=(np.array(corners)+.5)*np.array(big.shape[1::-1])/np.array(f.shape[1::-1])-.5
    else: big=load(key)
    return cv.warpPerspective(big,cv.getPerspectiveTransform(np.float32(corners),
        np.float32([[0,0],[w,0],[w,h],[0,h]])),(w,h),flags=cv.INTER_LANCZOS4)
def save(key,pixels,q=93):
    Image.fromarray(np.uint8(np.clip(pixels,0,255))).save(dest/(key+'.webp'),quality=q,method=6)
def neutral(a,baseline,contrast):
    a=a.astype(np.float32)
    a=a-cv.GaussianBlur(a,(0,0),32)
    return a*contrast + np.array(baseline)

# From the foreground stone, at right of the pigeons. Sample a clean slab only.
granite=rectify('x2_4',[(459,513),(621,513),(683,592),(421,592)],198,134)
granite=neutral(granite,(158,155,152),1.06)
# The dark borders and white marble are measured from Otrębski's west view of
# Piazza del Duomo. The centre cell is a 29 m repeat using actual lamp centres.
def field(m,n,stone,rng,widths=(1,2,2,3),stagger=False):
    h,w,_=stone.shape
    a=np.zeros((m*n,m*n,3),dtype=np.float32)
    for i in range(n):
        left=-(int(rng.integers(0,2))*m//2) if stagger else 0
        while left<m*n:
            delta=int(rng.choice(widths))*m
            block=cv.resize(np.roll(stone,(rng.integers(h),rng.integers(w)),(0,1)),(delta,m))
            block+=rng.normal(0,5)
            block[[0,-1]]*=.79
            block[:,(0,-1)]*=.78
            block[1,:,:]*=1.08
            start=max(0,left)
            end=min(m*n,left+delta)
            a[m*i:m*(i+1),start:end]=block[:,start-left:end-left]
            left+=delta
    return a
rng=np.random.default_rng(18960625)
raw=field(109,10,granite,rng)
save('granito',raw,89)
# Portaluppi's inlays use an independent coordinate layer in portaluppi.py.
# Sanpietrini. Reproject individual blocks from both photographs and
# follow the stagger of the joints. Pack without mirror seams.
def street():
    # Individual photographed setts, traced along their joints in the
    # direction of the curved courses. Avoid chips of litter and markings.
    courses=[
      ([(493,24),(535,23),(598,24),(650,31)],[(488,81),(532,78),(595,79),(646,88)]),
      ([(439,92),(481,83),(530,78),(571,78),(624,82)],[(452,136),(489,134),(529,131),(567,131),(616,139)]),
      ([(352,164),(403,151),(459,135),(513,130),(573,133),(628,144),(686,158)],
       [(363,215),(416,200),(465,195),(515,189),(569,192),(617,200),(675,211)]),
      ([(365,218),(423,203),(489,192),(548,192),(602,197),(657,205),(713,220)],
       [(378,268),(431,260),(493,245),(545,251),(595,255),(648,265),(703,275)]),
      ([(377,268),(442,255),(498,248),(549,250),(606,260),(661,265),(726,278)],
       [(388,324),(445,315),(492,307),(540,307),(599,316),(654,324),(713,337)]),
      ([(330,350),(366,338),(416,319),(463,312),(516,303),(572,309),(631,317),(694,328)],
       [(345,407),(380,381),(416,372),(464,371),(514,367),(561,370),(624,382),(683,397)]),
      ([(365,390),(420,373),(471,369),(528,368),(589,374),(648,388),(710,397)],
       [(385,454),(433,440),(474,431),(525,433),(581,436),(638,445),(693,462)]),
      ([(415,442),(481,431),(553,434)],[(429,506),(487,503),(552,502)]),
      ([(554,434),(614,440),(668,451),(737,459)],[(549,504),(605,508),(659,510),(717,536)]),
      ([(485,505),(556,501),(624,510),(685,526)],[(490,577),(554,576),(614,584),(677,597)])]
    sets=[[a,b,d,c] for top,low in courses for a,b,c,d in zip(top,top[1:],low,low[1:])]
    a=load('sc1').astype('f').mean(2)
    a=cv.medianBlur(a,3)*.35+a*.65
    a=(a-cv.GaussianBlur(a,(0,0),23))*.94
    g=np.float32([[0,0],[72,0],[72,72],[0,72]])
    tiles=[cv.warpPerspective(a,cv.getPerspectiveTransform(np.float32(q),g),
        (72,72),flags=cv.INTER_CUBIC) for q in sets]
    # Damato shows the smoother, lighter tops in a long run of stones.
    # Use them to vary the wear only, without importing a second set of
    # grout seams.
    worn=rectify('sc0',[(626,569),(719,584),(701,619),(606,605)],72,72)
    worn=worn.mean(2).astype('f')
    worn-=cv.GaussianBlur(worn,(0,0),7)
    rand=np.random.default_rng(1502)
    y,x=np.mgrid[:72,:72]
    dist=np.minimum(35.5-abs(x-35.5),35.5-abs(y-35.5))
    columns=[]
    for i in range(16):
        arr=[]
        for j in range(16):
            u=tiles[int(rand.integers(len(tiles)))]
            u=np.rot90(u,rand.integers(4))
            grain=cv.GaussianBlur(u,(3,3),.8)
            # Shallow recess at the boundary; colour variance and chipped
            # corners come from the cropped photograph.
            edge=dist-.5-np.clip(grain*.069,-1.5,3)-np.clip(9-np.minimum(y,71-y)-np.minimum(x,71-x),0,8)*.48
            face=np.clip(edge*.46,0,1)
            value=face*(101+rand.normal(0,8)+u*.89+np.rot90(worn,j%4)*.67)+(1-face)*(59+u*.37)
            value+=8*np.exp(-((edge-3)/1.3)**2)
            arr.append(value)
        columns.append(np.roll(np.vstack(arr),(i%2)*36+int(rand.integers(-6,6)),axis=0))
    return np.hstack(columns)[:,:,None]*[.991,.993,1.026]
save('sampietrini',street(),90)
# Dressed stone east of Santa Maria del Fiore. Vary joints independently,
# retaining the photographed tool marks rather than copying the whole street.
f=rectify('fg9',[(455,619),(600,601),(773,641),(496,676)],616,374)
slab=neutral(f,(144,140,135),1.52)
save('pietra',field(112,12,slab,rng,(1,2,2,2,3,4),True),91)
# Bilateral reliefs from the photographs. The alpha channel stores the
# distance to the outline, not a measured depth. Reconstruct in metres at load.
def save_relief(a,mask,name,pixels):
    d=cv.distanceTransform(mask,cv.DIST_L2,5)
    depth=np.clip((d/pixels)**.56,0,1)*254+1
    depth=cv.GaussianBlur(depth,(3,3),.7)
    shade=a.astype(np.float32)*(.77+.23*depth[:,:,None]/255)
    save(name,np.dstack([shade,depth*(mask!=0)]),96)
frieze=rectify('horse1',[(132,430),(385,409),(414,507),(118,525)],880,322)
# The frieze is in deep blue shade. Rebalance the channels and remove the
# part behind the raised head of the stone lion from the bronze sample.
frieze=frieze.astype(float)
g=frieze.mean(axis=2)
f=(frieze-(cv.GaussianBlur(g.astype('f'),(0,0),37)[:,:,None]*.7))*[2.35,1.94,1.69]
f+=np.array([76,54,37])
yy,xx=np.mgrid[:f.shape[0],:f.shape[1]]
w=np.clip(np.minimum((yy-95)/23,(132-abs(xx-581))/25),0,1)[:,:,None]
f=f*(1-w)+np.roll(f,276,axis=1)*w
save('fregio',f[14:313,59:856],94)
eagle=rectify('horse1',[(125,368),(400,349),(384,410),(143,425)],801,178)
save('aquila',eagle.astype(float)*[.85,.855,.89],92)
branch=rectify('victor0',[(645,458),(865,399),(870,621),(645,645)],242,236)
save('palma',branch[:222].astype(float)*[1.05,1.02,1.025]+10,94)
red=rectify('victor3',[(184,650),(324,650),(323,687),(182,691)],170,48)
save('rosso',neutral(red[1:35],[102,84,75],1.2),92)
# The camera was pitched up. Level the plinth before tracing the profile.
a=rectify('horse1',[(47,135),(356,119),(356,338),(47,356)],934,660)
mask=np.where((a[:,:,2].astype(float)-a[:,:,0]>47)&(a[:,:,2]>100),0,255).astype(np.uint8)
_,lab,stats,_=cv.connectedComponentsWithStats(mask)
mask=np.uint8(lab==1+np.argmax(stats[1:,cv.CC_STAT_AREA]))*255
mask=cv.morphologyEx(mask,cv.MORPH_CLOSE,np.ones((3,3),np.uint8))
top,left,w,h=cv.boundingRect(mask)
area=np.s_[left:left+h,top:top+w]
# Keep the contours at the actual limits of the image so the highest
# vertex is tied to the recorded height.
bronze=np.clip(a.astype('f')*[.88,.89,.89]+[26,29,31],0,255)
save_relief(bronze[area],mask[area],'vittorio',144)
a=cv.resize(load('victor5'),(640,427))
points=[(219,56),(244,59),(267,54),(301,48),(344,74),(344,93),(379,110),(376,143),
 (357,162),(364,204),(375,227),(433,248),(484,257),(504,251),(531,262),(588,350),
 (532,347),(483,351),(420,335),(413,370),(370,367),(350,336),(324,311),(254,332),
 (228,292),(175,337),(154,335),(164,307),(191,245),(189,194),(178,161),(207,116),(235,90)]
a=load('victor5').astype(float)*[1.12,1.04,.94]+14
mask=cv.fillPoly(np.zeros(a.shape[:2],np.uint8),[np.int32(np.array(points)*1.5)],255)
save_relief(a[54:570,213:910],mask[54:570,213:910],'leone',162)
