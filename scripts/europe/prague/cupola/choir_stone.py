"""Make 3D section lines and texture bands for the east balustrade.

Inputs are Tilman2007 plate 185 with the three church statues, and
the physical-registration parameters calculated in choir_fit.py.
Rebuilt from copper_panels.py. All image coordinates refer to V185.
"""
from pathlib import Path
from choir_fit import east,tie,better
import numpy as np
import cv2,json

# The three outlines use the coordinates of 3x working enlargements.
# The last number is the relative anteroposterior radius (depth/width).
# Behind the silhouette the drapery is a reconstruction.
CROSS=[
 [55,155,177,.56],[63,142,192,.72],[76,131,202,.88],
 [90,129,209,.91],[109,132,211,.91],[125,136,202,.84],[133,141,199,.81],
 [147,148,207,.93],[153,148,224,.99],[161,126,245,.75],
 [172,121,265,.76],[187,103,281,.79],[217,96,289,.76],[240,96,306,.77],
 [256,97,316,.72],[278,95,309,.76],[291,98,290,.76],
 [311,103,285,.81],[335,113,291,.77],[356,108,303,.76],
 [376,106,305,.75],[406,99,313,.75],[445,95,318,.72],
 [475,97,318,.73],[497,102,313,.71],[528,111,309,.71],
 [539,117,309,.74],[550,119,302,.77],[567,122,302,.75],
 [582,122,289,.77],[611,126,283,.74],[629,125,274,.72],
 [640,115,274,.79],[650,104,263,.84],[661,103,228,.83]]
LILY=[
 [74,146,167,.83],[80,126,184,.75],[95,118,193,.77],[114,115,199,.78],
 [134,116,207,.8],[145,122,215,.81],[154,129,222,.83],[166,126,233,.94],
 [178,105,241,.76],[189,84,243,.68],[208,64,244,.72],[222,65,246,.76],
 [231,64,260,.76],[242,54,266,.7],[259,34,273,.72],[272,26,280,.66],
 [283,22,280,.64],[306,24,280,.62],[334,27,278,.65],[360,28,280,.64],
 [383,23,289,.63],[408,33,294,.64],[438,35,308,.62],
 [451,36,309,.59],[477,54,323,.63],[510,60,347,.63],
 [535,57,334,.62],[558,54,334,.64],[579,57,337,.62],
 [592,75,337,.64],[611,112,331,.66],[629,125,324,.64],
 [641,129,318,.67],[653,139,317,.64],[666,146,290,.71],[677,159,275,.65]]
BEARD=[
 [36,115,143,.48],[40,106,154,.65],[52,94,161,.75],[60,87,164,.77],
 [77,82,167,.72],[91,78,173,.72],[101,83,178,.64],[116,73,187,.68],
 [124,72,194,.65],[133,85,200,.64],[142,107,204,.77],
 [154,109,209,.87],[173,96,212,.83],[185,77,214,.78],
 [198,68,217,.77],[217,80,220,.77],[233,80,226,.78],[258,71,241,.71],
 [267,70,243,.69],[286,66,244,.73],[311,57,241,.69],[336,45,224,.79],
 [360,36,222,.8],[385,35,233,.75],[419,22,232,.73],[448,18,239,.71],
 [467,19,236,.74],[481,60,226,.79],[502,61,226,.81],[526,64,231,.78],
 [546,70,226,.74],[564,77,231,.77],[593,87,230,.82],
 [621,93,229,.84],[647,92,225,.8],[663,93,225,.78],[678,92,155,.71]]
PARAMS=[
 ('bookHolder',1150,2140,-3.642,.012,CROSS),
 ('starCrowned',1415,2020,.0,.0,LILY),
 ('beard',1715,1905,3.686,-.007,BEARD)]

# The front is sampled on an arc which follows the observed edge
# at each height. Give it just enough relief for the head, cuffs,
# book and mantle to read from above. Inner recesses cannot be
# measured on these photos and the back is intentionally unlabelled.
ARM=[
 ('sleeve',1150,2140,-3.642,.26,[
  [153,75,85,.91],[165,68,85,.79],[177,60,93,.82],[197,55,93,.82],[219,53,94,.75],
  [239,55,103,.81],[260,56,112,.87],[288,56,115,.77],[315,69,111,.75],[332,91,108,.78]]),
 ('tunic',1415,2020,.0,.043,[
  [293,289,302,.84],[307,268,304,.78],[326,243,313,.71],[341,211,315,.69],
  [355,204,307,.66],[367,191,294,.68],[376,235,286,.77],[389,267,286,.81]]),
 ('handToHeart',1715,1905,3.686,.1,[
  [219,74,86,.81],[227,64,79,.76],[235,43,74,.71],[248,29,65,.61],[257,22,56,.65],
  [273,20,45,.63],[284,22,66,.68],[300,22,67,.79],[318,23,58,.76],[348,26,48,.77],[360,31,42,.67]]),
 ('mantle',1715,1905,3.686,-.134,[
  [343,201,208,.78],[357,201,245,.76],[370,207,255,.68],[390,209,267,.76],[412,212,274,.65],
  [445,216,275,.65],[463,221,266,.67],[502,220,256,.69],[532,216,258,.65],[564,213,264,.64],
  [613,211,278,.66],[640,194,290,.76],[678,181,300,.74],[690,163,304,.73]]),
]
def fit_parts():
 q=better()
 result={}
 for name,x,y,u,h,rows in PARAMS+ARM:
  v,l,r,m=np.array(rows).T
  local=east(u,0,0)
  n=(q[:3]-local)*[1.,0.,1.]
  n=n/np.linalg.norm(n)
  b=np.array([n[2],0.,-n[0]])
  def backproject(x,y,r):
   ray=tie(q,np.column_stack([x,y])*.5)
   t=((local-q[:3])@n+r)/(ray@n)
   pts=q[:3]+ray*t[:,None]
   return np.stack([(pts-local)@b,pts[:,1]],1)
  a=backproject(l/3.+x,v/3.+y,h)
  c=backproject(r/3.+x,v/3.+y,h)
  Y=(a[:,1]+c[:,1])*.5
  # The silhouette is narrower at the top and at the hem. The
  # topmost row is kept at its measured apex.
  radius=(c[:,0]-a[:,0])*.5*m
  V=(v-v[0])/(v[-1]-v[0])
  out=np.column_stack([Y,a[:,0],c[:,0],radius,V])
  assert np.all(np.diff(Y)<0) and np.all(radius>0)
  result[name]=dict(u=u,d=h,cos=round(float(n[0]),7),sin=round(float(-n[2]),7),
    rings=np.round(out,5).tolist())
 return result

def graphic(read,colour,out):
 # Resample arc-length bands and give the equirectangular side
 # sections enough padding for texture minification. Back folds
 # use other exposed drapery from this same group of statues.
 f={}
 for name,x,y,u,h,rows in PARAMS+ARM:
  v,l,r,m=np.array(rows).T
  w,h=(164,369)if name in ('bookHolder','starCrowned','beard')else (61,168)
  i,j=np.mgrid[0:h,0:w]
  row=v[0]+(v[-1]-v[0])*i/(h-1.)
  ux=(1-np.cos(np.pi*(.021+.958*j/(w-1.))))*.5
  a=np.interp(row,v,l)
  c=np.interp(row,v,r)
  xy=np.stack([x+(a+.89+ux*(c-a-1.78))/3.,y+row/3.],-1)
  img=cv2.remap(read(185),xy.astype('f4'),None,cv2.INTER_CUBIC)
  f[name]=colour(img,131,.51,.31)
 # V185. Rectify three levels of carved stone, the darker arm and
 # the main point of the stucco pediment. All 3D structure is
 # handled by the model, including the glass and its two mullions.
 def rect(key,points,w,h,mid=173,s=.3):
  v=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
  x=cv2.getPerspectiveTransform(v,np.float32(points))
  img=cv2.warpPerspective(read(185),x,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
  f[key]=colour(img,mid,s,.27)
 rect('choirBook',[[1199,2200],[1239,2198],[1236,2228],[1199,2229]],96,87,117)
 rect('choirHand',[[1217,2197],[1243,2200],[1244,2229],[1216,2225]],85,95,124)
 rect('choirFold',[[1444,2120],[1487,2125],[1519,2218],[1474,2228]],115,217,115)
 rect('choirStone',[[1648,2249],[1681,2238],[1681,2273],[1648,2285]],91,139,188)
 rect('choirStone2',[[1450,2314],[1485,2302],[1488,2354],[1452,2363]],80,126,182)
 rect('choirWall',[[1502,2378],[1651,2324],[1651,2388],[1502,2389]],187,85,203)
 rect('choirDentil',[[1456,2486],[1494,2485],[1492,2549],[1463,2542]],85,124,212)
 rect('choirCap',[[1634,2690],[1712,2661],[1705,2747],[1648,2774]],158,179,206)
 rect('choirGlass',[[1485,2621],[1517,2607],[1517,2671],[1485,2682]],76,120,93,.16)
 (out/'choir.json').write_text(json.dumps(fit_parts(),separators=(',',':'))+'\n')
 f.update(side_materials(colour))
 return f

def ipr():
 from sections import MeshData
 from photos import Bake
 c=MeshData()
 b=Bake()
 try:
  for level,nodes in json.loads(Path('crown.json').read_text()).items():
   if int(level)>=16:b.add(c.read,nodes,.04 if level=='16' else .0)
  # Z=-153-u/30, Y=47-v/30. Camera looks west.
  rgb,depth=b.sample(1290,1170,[([-560.679,47.,-153.],[0.,0.,-1.],[0.,-1.,0.],
         [1.,0.,0.],1./30.,1./30.,2.29,0,0,1290,1170)])
  return rgb
 finally:
  b.close()
  c.close()

def side_materials(colour):
 # References for the attic shutters and lit plaster, one patch per
 # exposed group. No retention of torn edges in the integrated mesh.
 a=ipr()
 f={}
 def crop(name,l,r,t,b,w,h,mean,s=.44):
  raw=a[t:b,l:r]
  assert np.percentile(raw,3)>0
  g=cv2.resize(raw,(w,h),interpolation=cv2.INTER_CUBIC)
  f[name]=colour(g,mean,s,.3)
 crop('eastern',245,305,359,468,113,208,213)
 crop('aisle',602,688,325,601,131,358,213)
 crop('redShutter',559,585,263,302,86,127,101,.52)
 crop('shadedShutter',662,686,257,300,81,128,95,.5)
 crop('headWindow',717,753,461,529,136,208,74,.59)
 crop('towerLight',68,94,312,340,95,106,74,.41)
 return f
