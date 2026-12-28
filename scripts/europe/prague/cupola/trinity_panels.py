"""Stone profiles, figures and cartouches of the Holy Trinity column.

Read V133 & V149 from the external cache, plus Q30. No downloaded
third-party reference from Drobné památky is packaged or textured.
The outlines below are horizontal silhouette spans in source-image
coordinates. Width and vertical position are registered in the 3D model.
The modeled back and depth of each photographed figure are estimates.
"""
from trinity import *
from lanes import DATA,im8,rows
import hashlib,os
from functools import lru_cache
import shapely as sh

@lru_cache
def source(n):
 f=(FOLDER if n!=30 else Path('../profes'))/f'v{n}.jpg'
 meta=json.loads((HERE/('professed.json' if n==30 else 'trinity.json')).read_text())
 expected=next(x['photo']['sha256'] for x in meta if x['key'].endswith(str(n)))
 assert hashlib.sha256(f.read_bytes()).hexdigest()==expected
 return cv2.imread(str(f))
def clip(n,x,y,w,h):return source(n)[y:y+h,x:x+w]
def rectify(n,points,w,h):
 m=cv2.getPerspectiveTransform(np.float32(points),np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
 return cv2.warpPerspective(source(n),m,(w,h),flags=cv2.INTER_CUBIC)
def tone(a,base,contrast=1.,colour=.7):
 x=a.astype('f4')
 y=cv2.cvtColor(x,cv2.COLOR_BGR2GRAY)
 m=np.median(y)
 sharp=y-cv2.GaussianBlur(y,(0,0),1.2)
 return im8((base+(y-m)*contrast+sharp*.28)[:,:,None]+colour*(x-y[:,:,None]))
def border():
 here=Path.cwd()
 os.chdir('..')
 try:
  base=next(p for k,i,p,t in rows('OPL',(-654,-207,-641,-190),['walk']) if int(i)==1000423761666)
  polygon=sh.get_coordinates(base.interiors[0])[:-1]-CO
 finally:os.chdir(here)
 assert len(polygon)==33
 return np.round(polygon,4).tolist()
def relief(n,spans,base,snow=0):
 # Keep the measured widths and offsets. Correct snow and highlights
 # in the sampled colour, not the locations of the silhouettes.
 rows=np.array(spans)
 h0,h1=rows[[0,-1],0]
 x0=rows[:,1:].min();x1=rows[:,1:].max()
 yy,xx=np.mgrid[0:210,0:102]
 v=h0+(h1-h0)*yy/209
 l=np.interp(v,rows[:,0],rows[:,1])
 r=np.interp(v,rows[:,0],rows[:,2])
 u=l+(r-l)*(.061+.878*xx/101)
 a=cv2.remap(source(n),np.stack([u,v],-1).astype('f4'),None,cv2.INTER_CUBIC)
 if snow:
  y=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
  use=y<108
  from scipy.ndimage import distance_transform_edt
  ij=distance_transform_edt(~use,return_distances=False,return_indices=True)
  a=a[tuple(ij)]
 a=tone(a,base,.823)
 # Smooth the pixel noise in the depth relief. Do not interpret
 # highlights on metal crowns as high spikes in the stone.
 y=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
 def low(a,b):
  return cv2.GaussianBlur(cv2.resize(a,(13,32),interpolation=cv2.INTER_AREA).astype('f'),(3,3),b)
 bump=np.clip((low(y,.6)-low(y,2.2))*.0021,-.033,.033)
 # Limit contrast from highlights, snow and cast shadows in the crops.
 # Relief is computed before this photometric correction.
 a=im8(base*1.154+(a.astype('f4')-base)*.198)
 nodes=np.linspace(h0,h1,32)
 width=max(rows[:,2]-rows[:,1])
 shape=np.stack([np.interp(nodes,rows[:,0],rows[:,i])for i in (1,2)],axis=1)
 shape=(shape-.5*(x0+x1))/width
 return a,dict(edges=shape.round(4).tolist(),bump=bump.round(4).tolist())
def texture():
 # The pale dry band of the obelisk is sampled without joints. Keep
 # only its local contrast for the carved stone, without inscriptions.
 field=rectify(133,[[585,186],[598,185],[590,344],[574,343]],17,158)
 gray=cv2.cvtColor(field,cv2.COLOR_BGR2GRAY).astype('f4')
 grain=gray-cv2.GaussianBlur(gray,(5,9),1.8)
 # Blend shifted readings of this field to avoid seams and suppress
 # the two structural edges of the crop. Keep the stone grain only.
 src=np.clip(grain[:,4:14],-7.,7.)
 src=src-np.mean(src,axis=0)-np.mean(src,axis=1,keepdims=True)+src.mean()
 G=np.zeros((152,152))
 for j in range(0,152,4):
  k=(np.arange(152)+j*21)%152
  u=(np.arange(10)+j)%152
  G[:,u]+=src[k+2,::(-1 if j%8 else 1)]*np.hanning(10)[None,:]
 patch=im8(128+np.clip((G-G.mean())*29./G.std(),-61,63))
 assert cv2.imwrite(str(DATA/'fleck.webp'),patch,[cv2.IMWRITE_WEBP_QUALITY,97])
 sections={
  'shaft':tone(rectify(133,[[584,121],[598,122],[590,453],[567,452]],92,622),141,1.35),
  'panel':tone(rectify(133,[[478,817],[502,818],[501,896],[477,897]],69,194),151,.783),
  'dedication':tone(rectify(133,[[516,815],[555,813],[556,903],[516,900]],106,295),118,1.1),
  'nwInscription':tone(rectify(30,[[748,430],[768,430],[768,462],[748,463]],83,193),112,.721),
  'sand':tone(clip(149,1018,875,14,25),132,.145),
  'base':tone(clip(133,565,961,27,18).clip(0,64),83,.312),
  'mould':tone(clip(133,531,585,43,24),94,.338),
  'tablet':tone(clip(133,579,624,11,46),118,.114),
  'rock':tone(clip(149,1020,814,11,15),116,.65)}
 figures={}
 def put(name,n,q,b,s=0):
  im,points=relief(n,q,b,s)
  figures[name]=points;sections[name]=im
 # Immaculate Conception, the rear three patron figures and the two
 # lateral profiles (a different body and garment for each position).
 put('virgin',149,[(791,1026,1031),(795,1025,1032),(799,1026,1031),(801,1022,1035),
  (804,1018,1037),(809,1016,1034),(813,1020,1035),(816,1022,1035),(819,1018,1033),
  (824,1017,1031),(828,1021,1031),(831,1023,1029),(834,1021,1032)],176)
 put('mitre',149,[(796,1054,1056),(801,1051,1057),(806,1051,1057),(810,1050,1057),
  (814,1048,1061),(820,1045,1061),(826,1043,1063),(832,1045,1063),(837,1043,1060),
  (841,1046,1062),(846,1042,1061),(849,1044,1061)],67)
 put('staff',149,[(804,997,999),(810,995,1001),(814,996,1003),(819,991,1005),
  (825,990,1006),(831,994,1005),(837,991,1008),(843,993,1010),(848,995,1008)],66)
 put('northWest',30,[(362,752,755),(365,749,755),(369,750,756),(372,748,759),
  (378,746,762),(384,745,762),(393,747,763),(401,748,761),(408,747,765),
  (411,752,766)],58)
 put('north',30,[(366,714,717),(371,714,720),(374,715,724),(377,716,729),
  (383,715,732),(387,718,732),(391,719,732),(400,717,732),(406,718,733),(413,715,732)],61)
 put('northEast',133,[(611,510,516),(618,507,520),(627,503,528),(641,500,532),
  (654,497,534),(662,495,538),(678,498,541),(704,497,545),(718,500,548),
  (741,502,551),(753,506,551)],58,1)
 put('christ',149,[(744,1012,1016),(747,1009,1018),(752,1006,1019),(757,1003,1023),
  (761,1001,1026),(766,1003,1029),(770,1004,1027),(774,1008,1029),(778,1002,1030)],75)
 put('father',149,[(738,1043,1045),(742,1040,1048),(746,1037,1049),(750,1032,1051),
  (756,1035,1054),(761,1029,1056),(768,1030,1054),(771,1030,1055),(778,1028,1051)],80)
 put('cherub',133,[(906,516,521),(912,511,526),(921,508,528),(929,509,529),(933,503,533),
  (942,501,538),(952,505,541),(963,506,539),(973,511,539),(978,512,537)],148,1)
 put('child',133,[(907,737,741),(916,730,743),(922,730,744),(926,725,744),
  (938,717,741),(949,715,742),(959,717,745),(973,721,745)],149,1)
 return sections,figures

def build():
 sections,figures=texture()
 width=1280;u=v=height=0;buffer=np.zeros((1792,width,3),'u1')
 boxes={};pad=8
 for name,a in sorted(sections.items(),key=lambda q:-q[1].shape[0]):
  h,w=a.shape[:2]
  if u+w+2*pad>width:u=0;v+=height;height=0
  boxes[name]=[u+pad+.5,v+pad+.5,w-1,h-1]
  buffer[v:v+h+pad*2,u:u+w+pad*2]=cv2.copyMakeBorder(a,pad,pad,pad,pad,cv2.BORDER_REPLICATE)
  u+=w+2*pad
  height=max(height,h+pad*2)
 h=v+height
 meta=dict(size=[width,h],parts=boxes,figures=figures,base=border())
 assert cv2.imwrite(str(DATA/'trinity.webp'),buffer[:h],[cv2.IMWRITE_WEBP_QUALITY,97])
 (DATA/'trinity.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')
 print(width,h,len(boxes),len(figures),len(meta['base']))
if __name__=='__main__':build()
