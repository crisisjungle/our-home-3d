"""Build a colour and relief atlas from registered, manually outlined details.

Each view is kept in its own UV island. The back is stone and carries no
photographic face. A return has its own profile even when partially occluded.
"""
import math
import json
from pathlib import Path
import cv2 as cv
import numpy as np
from PIL import Image

from survey import DIR,OUT,ROOT,load,selected,a

# Number of the tangent chart or photograph, height of the working copy,
# and a crop in that copy. No photographs from a different bay are borrowed.
# Reading order north outer, north inner, south inner and south outer.
def refs():
 return [
 ('L3i47',0, (67,24,122,201)),
 ('L3i47',0, (188,22,257,192)),
 ('east10',0, (998,884,1016,930)),
 ('statCat8',480, (122,22,285,439)),
 ('statCat5',620, (257,122,376,378)),
 ('statCat115',480,(150,54,306,414)),
 ('ret8i47',0,(689,84,735,286)),
 ('ret13i9',0,(121,81,151,249)),
 ('statCat21',500,(140,78,260,326)),
 ('statCat77',531,(568,198,659,380)),
 ('ret13i49',0,(709,38,766,249)),
 ('L17i45',0,(99,62,151,214)),
 ('L17i45',0,(240,25,298,195)),
 ('L17i45',0,(364,55,407,214)),
 # Upper figures supporting individual spouts.
 ('H3i47',0,(99,117,155,256)),
 ('H3i47',0,(212,166,249,301)),
 ('H8i49',0,(16,23,72,197)),
 ('H8i47',0,(221,94,290,263)),
 ('H8i47',0,(360,85,417,255)),
 ('H13i50',0,(22,82,79,233)),
 ('H13i50',0,(146,77,229,239)),
 ('H13i49',0,(353,13,415,174)),
 ('H17i45',0,(141,115,191,278)),
 ('H17i45',0,(272,95,322,267)),
 # Architectural motifs. Only matching profiles are instanced.
 ('M8i49',0,(96,0,150,274)),
 ('M8i49',0,(21,0,88,279)),
 ('M17i45',0,(239,28,294,303)),
 ('M17i45',0,(151,24,217,303)),
 ('statCat5',620,(261,379,346,539)),
 ('statCat115',480,(160,410,292,480)),
 ('statCat21',500,(132,326,217,463)),
 ('statCat77',531,(572,380,639,510)),
 ]
def get(ref):
 key,small,box=ref
 f=DIR/(key+'.jpg') if key!='east10' else ROOT/'milan/east10-full.jpg'
 I=cv.imread(str(f))
 if I is None:raise FileNotFoundError(f)
 factor=I.shape[0]/small if small else 1.
 x,y,w,h=np.rint(np.array(box)*factor).astype(int)
 return I[y:h,x:w]
def proof(images):
 gallery=[]
 for i,img in enumerate(images):
  g=cv.resize(img,(144,208),interpolation=cv.INTER_AREA if img.shape[0]>208 else cv.INTER_CUBIC)
  for x in range(12,144,12):
   g[::6,x]=(28,165,200)
  for y in range(13,208,13):
   g[y,::6]=(45,105,210)
  cv.putText(g,str(i),(5,16),0,.52,(39,231,249),1,cv.LINE_AA)
  gallery.append(g)
 for begin in [0,12,24]:
  series=gallery[begin:begin+12]
  if not series:continue
  while len(series)%6:series.append(np.zeros_like(series[0]))
  cv.imwrite(str(DIR/f'proof-{begin}.jpg'),np.vstack([np.hstack(series[j:j+6])for j in range(0,len(series),6)]),[1,98])

def prepare():
 for j,i in [(8,47),(13,49),(13,9)]:
  selected(j,i,6.7,9.7,'ret',112,7.6)
 images=[get(ref)for ref in refs()]
 proof(images)
 return images
if __name__=='__main__':photos=prepare()

from silhouettes import rows,openings
from profiles import detail
from courses import place

def tile(i):
 if i<14:return (256*(i%8),512*(i//8),256,512)
 if i in [24,25]:return ((i-18)*256,512,256,512)
 if i<24:return ((i-14)%8*256,1024+((i-14)//8)*384,256,384)
 if i<32:return ((i-24)*256,1408,256,384)
 return ((i-32)*336,1792,336,256)

def adjust(source,i):
 # Retain local stone contrast and colour variation, not the cast of
 # white-balance and occlusion in one exposure. No image synthesis.
 I=source.astype('float32')/255
 gray=I@np.float32([.114,.587,.299])
 norm=cv.GaussianBlur(gray,(0,0),max(source.shape)/11)
 mu=max(.05,float(np.median(gray)))
 gray=gray/(norm*.39+.61*mu)
 g=np.clip(np.log(gray+.04)*.39+.775,.19,1.02)
 albedo=np.uint8(255*np.clip(g[...,None]*[.918,.959,1.]+(I-I.mean(axis=2,keepdims=True))*.22,0,1))
 if i==10:
  # This return is just visible in the shadow of the adjoining column.
  # A stronger black point is used only inside its own isolated island.
  albedo=np.uint8(np.clip(albedo.astype(float)*1.12-20,68,252))
 return albedo

def transfer(img,mask):
 # At grazing angles and at mip seams use the outer marble edge.
 # Do not send blue sky, neighbouring heads or a streetlight to the back.
 from scipy.ndimage import distance_transform_edt
 idx=distance_transform_edt(~mask,return_distances=False,return_indices=True)
 return np.ascontiguousarray(img[idx[0],idx[1]])

def paint(photos):
 art=np.empty((2048,2048,3),np.uint8)
 art[:]=(182,192,202)
 records=[]
 for i,im in enumerate(photos[:32]):
  x,y,w,h=tile(i)
  p=6
  W,H=w-2*p,h-2*p
  uv=[round(r,7)for r in [(x+p+.5)/2048,1-(y+p+.5)/2048,(W-1)/2048,-(H-1)/2048]]
  pic=cv.resize(adjust(im,i),(W,H),interpolation=cv.INTER_AREA if im.shape[0]>H else cv.INTER_CUBIC)
  if i<len(rows):
   ht,wt,depth,contour=rows[i]
   edges=np.int32([list(map(int,s.split('-'))) for s in contour.split()])
   assert edges.shape==(17,2) and (edges[:,1]>edges[:,0]).all()
   v,u=np.mgrid[:H,:W]
   left=np.interp(16*v/(H-1),np.arange(17),edges[:,0])
   right=np.interp(16*v/(H-1),np.arange(17),edges[:,1])
   keep=(u/(W-1)*24>left+.13)&(u/(W-1)*24<right-.13)
   if i in detail:
    keep=np.zeros_like(u,dtype='uint8')
    for component in detail[i]:
     path=[(p[1],p[0]) for p in component]+[(p[2],p[0]) for p in component[::-1]]
     points=np.rint(np.array(path)*[(W-1)/400,(H-1)/800]).astype('int32')
     cv.fillPoly(keep,[points],1)
    keep=cv.erode(keep,np.ones((3,3),np.uint8)).astype(bool)
   pic=transfer(pic,keep)
   # Bounded bas-relief modulation in the projected front quadrant only.
   # Contour and thickness remain independent from the light direction.
   r=cv.cvtColor(pic,cv.COLOR_BGR2GRAY).astype('f')
   relief=np.clip(cv.GaussianBlur(r,(0,0),3.)-cv.GaussianBlur(r,(0,0),17.),-43,43)
   bump=np.rint(cv.resize(relief,(21,33),interpolation=cv.INTER_AREA)).astype(int)
   records.append([uv,ht,wt,depth,edges.tolist(),openings.get(i,[]),bump.ravel().tolist()])
  else:
   records.append([uv])
  art[y:y+h,x:x+w]=cv.copyMakeBorder(pic,p,p,p,p,cv.BORDER_REPLICATE)
 courses=place(art)
 Image.fromarray(art[:,:,::-1]).save(OUT/'apsePiers.webp',quality=92,method=6)
 cv.imwrite(str(DIR/'atlas-preview.jpg'),cv.resize(art,(864,864),interpolation=cv.INTER_AREA),[1,94])
 data={'dbt':a.dbt.tolist(),'plates':records,'profiles':detail,'courses':courses}
 (OUT/'apsePiers.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
 print('texture', (OUT/'apsePiers.webp').stat().st_size, 'chart and relief',(OUT/'apsePiers.json').stat().st_size)

if __name__=='__main__':paint(photos)
