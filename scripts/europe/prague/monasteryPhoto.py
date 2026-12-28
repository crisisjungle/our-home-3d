"""Křižovníci: daylight material plates from identified photographs.
Run with the external study cache root. Each jpg is verified against
fabric.json; source photos remain outside the distributable.
"""
import sys, json, cv2 as cv, numpy as np, hashlib
from pathlib import Path
from PIL import Image,ImageOps
HERE=Path(__file__).resolve().parent
DEST=HERE.parents[2]/'web/europe/quay'
DEST.mkdir(exist_ok=True)
REG=json.loads((HERE.parent/'fabric.json').read_text())
root=Path(sys.argv[1])/'reference'
loaded={}
def read(n):
    if n not in loaded:
        f=root/(n+'.jpg')
        assert hashlib.sha256(f.read_bytes()).hexdigest()==REG[n]['sha256']
        loaded[n]=np.asarray(ImageOps.exif_transpose(Image.open(f)).convert('RGB'))
    return loaded[n]
tiles={}
sheet=np.full((1536,1536,3),180,'uint8')
def tile(name,a,x,y):
    h,w=a.shape[:2]
    assert x>=7 and y>=7 and x+w+7<=1536 and y+h+7<=1536
    for k,(l,t,dx,dy) in tiles.items():
        assert l>=x+w+14 or x>=l+dx+14 or t>=y+h+14 or y>=t+dy+14,(name,k)
    tiles[name]=[x,y,w,h]
    sheet[y-7:y+h+7,x-7:x+w+7]=np.pad(np.clip(a,0,255).astype('uint8'),((7,7),(7,7),(0,0)),mode='edge')
def rect(name,quad,w,h):
    M=cv.getPerspectiveTransform(np.float32(quad),np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
    return cv.warpPerspective(read(name),M,(w,h),flags=cv.INTER_LANCZOS4)
def plain(source,color,contrast=1.):
    # Remove broad daylight gradients but keep the high-frequency stone grain.
    a=source.astype('f')
    s=cv.GaussianBlur(a,(0,0),17)
    return np.array(color)+(a-s)*contrast
for j,q in enumerate([
 [[114,1558],[270,1556],[267,1875],[109,1876]],
 [[307,1553],[471,1550],[470,1872],[307,1874]],
 [[126,994],[279,990],[278,1251],[123,1254]],
 [[321,986],[472,982],[473,1240],[317,1245]],
 [[136,448],[285,443],[286,686],[132,690]],
 [[322,441],[472,434],[472,680],[316,682]]]):
    t=rect('ke92L',q,166,316 if j<2 else 267)
    tile('w'+str(j),t,8+182*j,8)
# The second and fourth axes in Draceane have different blinds.
for j,q in enumerate([
 [(1330,704),(1393,699),(1397,841),(1332,842)],
 [(1414,694),(1478,690),(1485,839),(1416,841)],
 [(1676,393),(1753,381),(1762,512),(1681,522)],
 [(1782,375),(1864,362),(1878,493),(1791,507)]]):
    t=rect('ks98L',np.float32(q)+[0,0],106,193)
    tile('curtain'+str(j),t,1100+(j%3)*126,8 if j<3 else 221)
# Fresh plaster, cast joints, weathered lintel stone.
tile('lime',plain(read('ke92L')[1299:1503,99:486],(215,197,172),1.6),8,344)
tile('stone',plain(rect('ks105L',[(204,1828),(249,1819),(249,1852),(204,1860)],144,53),
                   (195,181,158),1.04),414,344)
tile('wall',plain(rect('ks12L',[(1147,291),(1188,267),(1199,321),(1158,346)],97,107),
                 (209,189,163),.55),584,344)
# Real marble plaque on the square side of the projecting bay.
tile('tablet',rect('ks105L',[(86,1712),(135,1708),(134,1759),(85,1765)],86,83),698,344)
# Orthographic-like river elevation. The shield occupies the centre of
# the triangular stone frame, with St Vitus and St Wenceslas either side.
ped=rect('qw0L',np.float32([(429,854),(1083,854),(1083,1053),(429,1053)])*1920/1680,724,218)
tile('arms',ped,8,566)
# Trees and reflected windows cast shadows at the foot of the wall.
hedge=rect('ks105L',[(674,1844),(879,1839),(869,1899),(674,1898)],260,100).astype(float)
tone=(.3*hedge[:,:,0]+.66*hedge[:,:,1]+.04*hedge[:,:,2])
hedge=(np.clip(tone/np.median(tone),.42,1.7))[:,:,None]*np.float32([70,89,34])
# Three adjacent strips offset between levels to preserve the measured
# leaf size vertically. Blend the edges rather than scaling the strips.
layers=[np.roll(hedge,shift,axis=1) for shift in (0,67)]
layers[1][:14]=layers[1][:14]*np.linspace(0,1,14)[:,None,None]+layers[0][-14:]*np.linspace(1,0,14)[:,None,None]
tile('box',np.concatenate((layers[0][:-14],layers[1]),axis=0),804,344)
brick=rect('ke92L',[(655,88),(736,88),(736,171),(655,171)],136,136)
tile('brick',brick,1110,431)
# Portal and inscription lit from inside. Keep the same photographer's
# dated painted marks on the lintel. The remaining jambs are extruded.
front=cv.resize(read('qw71L'),(900,1200),interpolation=cv.INTER_AREA)
tile('arch',cv.resize(front[307:767],(607,311),interpolation=cv.INTER_AREA),919,587)
tile('passage',front[768:1192,237:661],917,917)
tile('jamb',front[771:1137,73:219],1362,917)
tile('address',front[687:770,810:900],1386,1303)
# The three stone bands exposed by the sun between the hedge and the river.
ground=read('ks12L').astype('f')
# Four courses across, eight half-offset rows. Separate centre lines
# were measured along successive joints in the unscaled photo.
obs=[]
for j,x,y in [
    (0,[375,478,577,675,773],755),(1,[418,524,630,732],767),
    (2,[347,462,576,687,794],781),(3,[393,517,635,752],796),
    (4,[311,446,575,701,825],813),(5,[365,507,645,777],832),
    (6,[272,426,574,721,864],855),(7,[323,495,655,815],880),
    (8,[205,396,575,749,920],910)]:
    # j is the near edge of each row. Horizontal position changes with
    # depth; use joint centres half a course towards the viewer.
    for n,u in enumerate(x):obs.append([n+.5*(j%2),j+.5,u])
ymap=[755,767,781,796,813,832,855,880,910,946]
samples=[]
for x,y,u in obs:
    j=int(y)
    v=.5*(ymap[j]+ymap[j+1])+(u-575)*(.016-.0013*j)
    samples.append((x,y,u,v))
samples=np.array(samples)
M,_=cv.findHomography(np.float32(samples[:,:2]),np.float32(samples[:,2:]),0)
def undistort(w,h):
    vv,uu=np.indices([h,w],dtype='f')
    a=cv.perspectiveTransform(np.stack([(uu+.5)*4/w,(vv+.5)*8/h],axis=-1),M)
    return cv.remap(ground,a,None,cv.INTER_LINEAR)
a=undistort(890,716)
g=cv.cvtColor(a,cv.COLOR_RGB2GRAY)
b=cv.GaussianBlur(g,(0,0),25)
r=np.clip((g-b)/np.maximum(b,39),-.68,.28)
# In specular reflections a joint may be brighter than the stone.
# Normalize only its colour; keep the variation in joint widths.
vv,uu=np.indices(g.shape,dtype='f')
u,v=(uu+.5)*4/g.shape[1],(vv+.5)*8/g.shape[0]
dist=np.minimum(abs((u+.5*(np.floor(v)%2)+.5)%1-.5),.405*abs((v+.5)%1-.5))
r=np.where(dist<.0145,np.minimum(r,-.29*(1.-(dist/.0145)**1.4)),r)
# Match the overcast portions of the same pavers. Reduce the very dark
# reflected sky strips which repeat visibly under other lighting.
tone=(1+np.clip(r*1.045,-.454,.235))[:,:,None]
tile('pale',tone*np.float32([177,170,159]),8,804)
Image.fromarray(sheet).save(DEST/'quay.webp',quality=95,method=6)
(DEST/'regions.json').write_text(json.dumps(tiles,indent=2)+'\n')
print(len(tiles),DEST)

