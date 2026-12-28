"""Snow lying on 13 January 2010 in ŠJů's three registered plates.
Runs in the cupola working directory after inn.py. Geo referenced surface
materials are restricted to the registered dates. Heights are estimates,
not a record of snow depth; camera and DTM retain their measured heights.
"""
from inn import fit132,station,snow134,center,work,photo,project
from roofline.registration import axes
from pathlib import Path
import numpy as np,cv2,json,argparse
from functools import lru_cache
from scipy.optimize import least_squares
C=Path('quad')
@lru_cache
def pose(k):
 if k==132:return fit132()[0]
 if k==134:return snow134()[0]
 return station(k)
def hit(k,pts,depth=0.):
 q=pose(k)
 rays=np.c_[((np.array(pts)*.5-center(k)-q[7:])/q[5]),np.ones(len(pts))]@axes(q)
 def p(t):return q[:3]+t[:,None]*rays
 lo=np.zeros(len(pts))
 hi=np.full(len(pts),70.)
 for i in range(21):
  t=(lo+hi)*.5
  P=p(t)
  below=P[:,1]-depth<work().sample(P[:,[0,2]])
  lo=np.where(below,lo,t)
  hi=np.where(below,t,hi)
 return p(t)
def pix(k,x,z,y):
 return project(pose(k),[[x,y,z]],center(k))[0]*2
# Top, bottom, left, right and post on V133. The base is buried in
# a snowbank; use line 100021799415 for a prior on the slab edge.
marks=[([1312,668,1322,790,1260,729,1362,729,1300,1061],.350,[-644.611,-225.747,2.64,.057]),
       ([1516,615,1517,744,1449,680,1582,680,1504,1062],.395,[-645.887,-225.935,2.88,.811])]
def fixture(i):
 obs,r,guess=marks[i]
 # x,z at the post, circle centre h above the road, rotation around Y.
 def outline(v):
  x,z,h,a=v
  y=work().sample([x,z])+h
  c,s=np.cos(a),np.sin(a)
  b=np.linspace(0,np.pi*2,361)[:-1]
  ring=np.stack([x+s*.135+c*r*np.cos(b),y+r*np.sin(b),z-c*.135+s*r*np.cos(b)],1)
  e=project(pose(133),ring,center(133))*2
  return np.r_[e[:,1].min(),e[:,1].max(),e[:,0].min(),e[:,0].max()]
 def residual(v):
  x,z,h,a=v
  kerb=-225.449-(x+643.5)*.031
  q=pix(133,x,z,work().sample([x,z])+.7)[0]
  return np.r_[(outline(v)-np.array(obs)[[1,3,4,6]])/2.6,(z-kerb+.398)/.31,
       (x-guess[0])/.45,(q-obs[-2])/7.8,(a-guess[-1])/.31]
 fit=least_squares(residual,guess)
 x,z,h,a=fit.x
 y=float(work().sample([x,z]))
 print(i,fit.x.round(3),outline(fit.x).round(2),np.linalg.norm(residual(fit.x)).round(2),'ground',y)
 return np.round([x,y,z,h,a,r],4).tolist()
# Hand-traced lower margins of visible pavement. Image coordinates
# refer to the original frames reduced to half width. Exclude all
# doorways, vehicles, passers-by, benches and the tops of drifts.
windows={
 132:(468,[
 [(0,173),(113,150),(160,125),(122,92),(159,87),(173,111),(204,111),
  (248,127),(216,178),(255,194),(429,203),(545,216),(698,252),(0,252)],
 [(492,184),(635,159),(735,154),(870,161),(960,167),(960,252),(861,252),
  (784,216),(738,211),(789,249),(694,251),(598,207)],
 [(663,105),(773,107),(884,116),(959,131),(959,155),(780,130),(691,119)]]),
 133:(448,[
 [(0,97),(26,90),(128,107),(256,124),(339,142),(428,138),(496,130),(553,127),
 (525,158),(610,176),(682,162),(801,148),(945,126),(960,272),(0,272)],
 [(19,144),(260,165),(262,211),(117,244),(0,208)]]),
 134:(920,[
 [(0,173),(110,143),(21,109),(134,116),(197,119),(287,120),(376,100),
 (443,91),(465,133),(540,147),(606,160),(621,181),(568,235),(480,283),
 (412,282),(373,360),(91,360),(39,241),(0,218)]])}
def ground_data():
 # The only xz cells that can receive incident field measurements.
 # Trilinear blending of the observed parts and the OPL street categories.
 from lanes import sheets
 import shapely as sh
 N=1536; ppm=12
 D,X=np.mgrid[:N,:N].astype('f')/ppm
 D-=242;X-=678
 g=np.zeros((N,N),'f')
 def region(co):return np.rint((np.array(co)+[678,242])*ppm).astype('i4')
 def layer(poly):
  a=np.zeros((N,N),'u1')
  for h in sh.get_parts(poly):
   if h.geom_type!='Polygon':continue
   rings=[region(h.exterior.coords)]+[region(t.coords)for t in h.interiors]
   cv2.fillPoly(a,rings,1)
  return a==1
 step=np.full_like(X,.158)
 listed=sh.box(-678,-242,-550,-130)
 for name,h in sheets():
  mask=layer(h&listed)
  step[mask]=dict(road=.284,rims=.721,walk=.667,pavement=.77,court=.409,thread=.572,inlay=.849)[name]
  if name=='road':g[mask]=1.
 # Distribution between observations is inferred. Keep the approaches
 # to both gates clear and the centre of the wide carriageway dark.
 step[(X> -661)&(X< -628)&(D> -147)&(D< -142.)]=.122
 step[(D> -147)&(D< -141.5)&(X>=-628)&(X< -570)]=.076
 step[(D> -142)&(D< -135)&(X>=-628)&(X< -570)]=.264
 step[(D< -226.5)&(D> -232)&(X< -634)]=.227
 # Parking bays seen through the low gaps between vehicles and at
 # the foot of the monument have continuous white margins in V132–133.
 for poly,amount in [
   ([(-663,-224.9),(-644,-225.42),(-643.21,-215.3),(-641.,-208.7),
     (-641.7,-193.),(-636,-174.),(-638.2,-164.),(-646,-178),(-663.7,-178.4)],.824),
   ([(-639.9,-176.6),(-635.2,-170.6),(-633.,-159.3),(-640.61,-163.1)],.689),
   ([(-666,-226),(-643.12,-226.38),(-646.5,-224.41),(-659.6,-225.)],.901),
   ([(-626.68,-177.4),(-629.14,-173.),(-630.01,-158.59),(-626.77,-151.5)],.894),
   ([(-631.,-186.8),(-637.233,-185.05),(-631.88,-170.21)],.856),
   ([(-630.79,-200.19),(-631.4,-191.58),(-629.82,-179.34),(-626.83,-193.88)],.761)]:
  cv2.fillPoly(step,[region(poly)],amount)
 step=cv2.GaussianBlur(step,(21,21),4.73)
 ypath=C/'winter-grade.npy'
 if not ypath.exists():
  H=np.full_like(X,-20.)
  for i in range(0,1332,98):
   sl=np.s_[i:min(i+98,1332),:1260]
   H[sl]=work().sample(np.stack([X[sl],D[sl]],-1))
  np.save(ypath,np.nan_to_num(H,nan=-20.))
 Y=np.load(ypath)
 accum=np.zeros_like(X)
 total=accum.copy()
 tracks=np.zeros_like(X)
 ground=np.stack([X,Y,D],-1).astype('f')
 for k,(edge,parts) in windows.items():
  q=pose(k)
  rgb=cv2.resize(photo(k),(960,2*int(center(k)[1])),interpolation=cv2.INTER_AREA)
  # Some cameras look up. Project only terrain in front and with an
  # uninterrupted line to the lower band of the registered image.
  cos=axes(q)[2]
  m=((ground-q[:3])@cos>1.8)&(Y>11)&(np.hypot(X-q[0],D-q[2])<52.)
  ind=np.nonzero(m)
  pixels=project(q,ground[ind],center(k)).astype('f')
  h,w=rgb.shape[:2]
  bits=np.zeros((h,w),'u1')
  for gnd in parts:cv2.fillPoly(bits,[np.array(gnd,'i4')+[0,edge]],1)
  dist=cv2.distanceTransform(bits,cv2.DIST_L2,3)
  pad=np.minimum(1,np.minimum(dist,np.minimum(np.arange(w)[None,:],np.arange(w-1,-1,-1)[None,:]))/11.)
  pad*=np.minimum(1,np.arange(h-1,-1,-1)[:,None]/8)
  def read(x):
   j=pixels[:,1].clip(0,h-1).astype(int)
   i=pixels[:,0].clip(0,w-1).astype(int)
   return x[j,i]
  luma=cv2.cvtColor(rgb,cv2.COLOR_BGR2GRAY).astype('f')
  broad=cv2.GaussianBlur(luma,(17,17),3.215)
  # Clear area, slush and clean snow are sampled as a scalar material
  # quantity. No vehicle pixels or street image are projected on geometry.
  bright=np.clip((broad-49)/177.,0,1)
  weight=read(pad)
  accum[ind]+=weight*read(bright)
  total[ind]+=weight
  tracks[ind]+=weight*read(np.clip((luma-broad)/66,-.49,.49))
  print('snow readings',k,int(np.count_nonzero(weight>.35)))
 np.divide(accum,total,out=accum,where=total>1.)
 np.divide(tracks,total,out=tracks,where=total>1.)
 answer=step*(1-total.clip(0,1))+accum
 # Road to pedestrian boundaries were cut in 2010 by ploughs.
 answer=cv2.GaussianBlur(answer,(3,3),.558)
 return np.stack([.5+tracks,1.-g,answer],-1)
def patch():
 # Three separate frequency samples: slush on rough cobbles (V133),
 # rutted ice (V134), and snow on the walk (V132). Mirror borders are
 # supplied by the renderer. Only scalar surface variation is retained.
 def sample(k,x,y,w,h,dev):
  buf=photo(k)[y:y+h,x:x+w]
  assert buf.shape[:2]==(h,w)
  gray=cv2.cvtColor(buf,cv2.COLOR_BGR2GRAY).astype('f')
  grain=gray-cv2.GaussianBlur(gray,(63,63),12.63)
  return cv2.resize(.5+grain/dev,(384,384),interpolation=cv2.INTER_CUBIC)
 return np.stack([sample(133,499,1258,342,174,92),sample(134,672,2286,252,153,72),
                  sample(132,145,1320,364,118,69)],-1)
def build(out):
 landmarks=[fixture(i)for i in range(2)]
 (out/'winter.json').write_text(json.dumps(landmarks,separators=(',',':'))+'\n')
 def write(name,a):
  val=np.clip(np.rint(a*255),0,255).astype('u1')
  assert cv2.imwrite(str(out/(name+'.webp')),val,[cv2.IMWRITE_WEBP_QUALITY,97])
 write('winter-grit',patch())
 write('winter-ground',ground_data())
 # The original convex mirror is 130 pixels across. Keep the reflection
 # within the silver lining. This one plate cannot supply a live feed.
 frame=photo(133)
 crop=frame[623:734,1460:1571]
 assert cv2.imwrite(str(out/'winter-mirror.webp'),crop,[cv2.IMWRITE_WEBP_QUALITY,97])
if __name__=='__main__':
 cli=argparse.ArgumentParser()
 cli.add_argument('--out',type=Path,required=True)
 build(cli.parse_args().out)
