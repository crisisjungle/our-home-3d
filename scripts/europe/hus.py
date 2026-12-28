"""Photometric insert for the Jan Hus monument.

After oldtown.py, run python scripts/europe/hus.py path/to/tiled with numpy,
scipy and OpenCV. Keep the IPR mesh except where the upper figure has lost
its head and shoulder profile. Solve the two complementary views from
EXIF focal length, silhouette, and the common extrema of the survey.
"""
from pathlib import Path
import struct,zlib,sys
import numpy as np
import cv2 as cv
from scipy.optimize import least_squares
from fabric import photo
out=Path(__file__).resolve().parents[2]/'web/europe/statuary'
b=zlib.decompress((out/'square.bin').read_bytes())
n=int.from_bytes(b[:4],'little')
src=np.frombuffer(b,'<u2',n*5,4).reshape(n,5)
v=src[:,:3].view('<i2')/[780,1000,780]+[690,0,-117]
p=v[v[:,2]<-115]
idx=np.frombuffer(b,'<u2',offset=4+n*10).reshape(-1,3)
idx=idx[v[idx[:,0],2]<-115]
tri=v[idx]
def transform(P,f,sh,dep=False):
 dist,rot,y,pan,tilt,roll,zf=f
 dz=np.cos(rot);dx=np.sin(rot)
 o=np.array([689+dx*dist,y,-135.55+dz*dist])
 U=np.array([np.cos(rot+pan),0,-np.sin(rot+pan)])
 N=np.array([-np.sin(rot+pan),0,-np.cos(rot+pan)])
 X=(P-o)@U;Y=P[...,1]-y;D=(P-o)@N
 Y,D=Y*np.cos(tilt)-D*np.sin(tilt),Y*np.sin(tilt)+D*np.cos(tilt)
 X,Y=X*np.cos(roll)-Y*np.sin(roll),X*np.sin(roll)+Y*np.cos(roll)
 img=np.stack([sh[0]*.5+zf*X/D,sh[1]*.5-zf*Y/D],-1)
 return (img,D) if dep else img
# Control points read from the scan. Occluded parts carry a weak constraint.
head=[688.16,16.88,-133.99]
flag=[692.55,15.2,-138.64]
side=[686.23,12.69,-132.78]
step=[680.37,9.18,-129.05]
other=[700.33,9.35,-137.87]
def fit(view,mark,f0):
 im=photo('jan%d'%view)
 S=im.shape[:2][::-1]
 P=np.array([m[0]for m in mark]);t=np.array([m[1] for m in mark]);w=np.array([m[2]for m in mark])[:,None]
 z0=f0[-1]
 def err(f):
  _,_,h,_,_,r,z=f
  uv=transform(P,f,S)
  ext=transform(p[p[:,1]>9.73],f,S)
  km=[]
  if view in [1,3]:
   k1,k2=(126,690)if view==1 else (292,670)
   km.extend([(ext[:,0].min()-k1)/11,(ext[:,0].max()-k2)/11])
  return np.r_[((uv-t)/w).ravel(),km,(z-z0)/(z0*.125),(h-f0[2])/.62,r/.028]
 sol=least_squares(err,f0)
 print(view,'camera',sol.x,'landmark distances / pixels:',
       np.linalg.norm(transform(P,sol.x,S)-t,axis=1).round(2))
 return sol.x,S
a=fit(1,[(head,[423,41],2),(flag,[558,251],19),(side,[329,247],14),([686.8,10.72,-131.69],[412,343],21),([688.9,8.87,-131.49],[537,533],33)],[14.5,-.18,8.86,0,.225,0,807])
b=fit(7,[(head,[366,351],2),(flag,[141,501],13),(side,[433,535],12)],[24,-1.4,8.88,0,.33,0,1063])

# Two silhouettes of the standing figure. Each row is (pixel y, left, right).
front=np.array([[41,423,425],[44,417,429],[49,413,434],[56,412,438],[62,409,436],
 [69,410,439],[74,414,439],[77,415,430],[80,397,433],[86,395,444],[94,394,451],[100,394,448],
 [114,392,456],[130,389,460],[157,387,464],[181,386,470],[205,385,474],[220,390,477],
 [232,397,479],[251,398,484],[268,399,489],[281,401,494],[299,402,504],[326,396,518]])
profile=np.array([[351,365,367],[354,362,371],[361,358,374],[367,353,376],[376,352,377],[379,354,374],
 [384,354,376],[390,349,380],[399,342,387],[404,346,389],[419,344,391],[453,341,395],
 [489,339,395],[518,334,398],[535,327,400],[565,312,410],[594,310,418]])
def section(y,guess):
 def ring(arg):
  x,z,r,s=arg
  # The two cross-plane axes are photo view lines, so this mapping
  # reproduces the local left and right limits in both views.
  ang=np.arange(40)*np.pi/20
  A=np.array([[np.cos(cam[0][1]+cam[0][3]),-np.sin(cam[0][1]+cam[0][3])] for cam in [a,b]])
  dx,dz=np.linalg.solve(A,np.array([np.cos(ang)*r,np.sin(ang)*s]))
  return np.stack([x+dx,y+np.zeros(40),z+dz],-1)
 def err(arg):
  pts=ring(arg)
  errors=[]
  for cam,outline in [(a,front),(b,profile)]:
   u,z=transform(pts,*cam).T
   dist=np.clip(np.interp(z,outline[:,0],outline[:,2])-np.interp(z,outline[:,0],outline[:,1]),.6,1e4)
   delta=(u-np.interp(z,outline[:,0],outline[:,1]))/dist
   errors.extend([delta.min(),delta.max()-1])
  return np.r_[errors,(arg-np.array([688.16,-134,.46,.46]))*.009]
 sol=least_squares(err,guess,bounds=([686,-136,.006,.006],[690,-132,1.45,1.45]),max_nfev=30)
 return sol.x,ring(sol.x)

def shape():
 guess=[688.16,-134,.035,.02]
 body=[]
 for y in np.linspace(16.89,12.065,104):
  guess,r=section(y,guess)
  body.append(r)
 a=np.array(body)
 # A small closure at the summit. Additional vertices on the 2023 mesh
 # below the waist keep the bronze continuous around the lower figures.
 a[0,:,::2]=a[0,:,::2].mean(0)
 k=np.arange(len(a)*40).reshape((-1,40))
 l=np.roll(k,-1,axis=1)
 return a.reshape(-1,3),np.stack([[k[:-1],l[:-1],k[1:]],[k[1:],l[:-1],l[1:]]],-1).transpose(1,2,3,0).reshape(-1,3)

def look(cam):
 f=cam[0]
 return [689+np.sin(f[1])*f[0],f[2],-135.55+np.cos(f[1])*f[0]]

def each_view(key,cam,mask,P,F,isScan):
 im=photo(key)
 h,w=im.shape[:2]
 alpha=np.zeros((h,w),'u1')
 cv.fillPoly(alpha,[np.array(mask,np.int32)],255)
 # Keep source pixels under bronze and stone. A feathered mask avoids
 # projecting the skyline and passing tourists into the finished atlas.
 alpha[:]=cv.erode(alpha,np.ones((3,3),'u1'))
 alpha=cv.GaussianBlur(alpha,(5,5),1)
 im=np.dstack([im[:,:,::-1],alpha])
 im[alpha==0,:3]=0
 cv.imwrite(str(out/('hus-'+key+'.webp')),im,[cv.IMWRITE_WEBP_QUALITY,96])
 uv,depth=transform(P,*cam,True)
 # Rasterise surveyed depth, independent of photograph and UV seams.
 zmin=np.full((h,w),1e4,'f')
 for start in range(0,len(F),256):
  for i in F[start:start+256]:
   c=uv[i];d=depth[i]
   if c[:,0].min()>=w or c[:,1].min()>=h or c[:,0].max()<0 or c[:,1].max()<0:continue
   a,b=np.minimum([w-1,h-1],np.maximum(0,np.floor(c.min(0)))).astype(int)
   A,B=np.minimum([w-1,h-1],np.ceil(c.max(0))).astype(int)
   M=np.c_[c,np.ones(3)].T
   if abs(np.linalg.det(M))<1e-6:continue
   y,x=np.mgrid[b:B+1,a:A+1]
   uvw=np.linalg.solve(M,np.vstack((x.ravel(),y.ravel(),np.ones(x.size))))
   z=(d@uvw).reshape(y.shape)
   sub=zmin[b:B+1,a:A+1]
   np.minimum(sub,z,where=(uvw.min(0)>=-.01).reshape(x.shape),out=sub)
 zmin=cv.dilate(-zmin,np.ones((3,3),'u1'))*-1
 xx,yy=np.clip(uv.round(),[0,0],[w-1,h-1]).astype(int).T
 miss=depth-zmin[yy,xx]
 weight=np.clip((.81-miss)/.54,0,1)
 weight[~isScan]=np.clip((.37-miss[~isScan])/.25,0,1)
 if key=='jan1':
  uv[isScan,1]+=np.interp(P[isScan,1],[8.26,9.18,10.39,11.05,12.96],[28,12,-7,-6,0])
  uv[isScan,0]+=np.interp(P[isScan,1],[8.07,10.96,12.95],[0,11,0])
 return np.c_[uv/[w,h],weight]

def build():
 q,f=shape()
 # Collapse only the lumpy top of the low resolution survey into the
 # replacement. Nothing outside the measured figure is moved.
 X,Y,Z=v.T
 top=(np.hypot(X-688.14,Z+134.07)<1.87)&(Y>12.38)
 B=idx[~top[idx].all(1)]
 v[top]=[688.15,12.47,-134.05]
 F=np.vstack([B,f+len(v)])
 P=np.vstack([v,q]); scan=np.arange(len(P))<len(v)
 uv=np.zeros((len(P),2))
 uv[:len(v)]=src[:,3:5]/65535
 uv[len(v):]=uv[np.argmin(np.linalg.norm(v-[688.2,15.6,-134],axis=1))]
 frontMask=[(132,536),(134,411),(187,386),(226,346),(254,315),(279,332),(306,284),(321,278),(323,253),
 (336,254),(345,266),(353,255),(373,253),(398,258)] + [(l,y) for y,l,r in front[::-1] if y<=252] + [(r,y)for y,l,r in front if y<=280] + [
 (498,279),(501,263),(520,261),(526,273),(533,286),(554,298),(564,294),(574,341),(614,356),(650,368),(666,379),(689,442),(695,531)]
 westMask=[(64,748),(67,700),(83,691),(91,642),(71,644),(65,631),(41,624),(56,607),(95,582),(119,536),(134,518),
 (135,505),(143,501),(150,508),(159,524),(170,541),(197,524),(206,528),(210,553),(220,563),(239,557),
 (245,546),(251,537),(271,552),(303,559),(325,543)] + [(l,y)for y,l,r in profile[::-1] if y<=535] + [(r,y) for y,l,r in profile if y<=535] + [
 (406,541),(412,534),(418,551),(433,535),(441,538),(445,563),(453,573),(477,632),(499,635),(499,749)]
 t1=each_view('jan1',a,frontMask,P,F,scan)
 t2=each_view('jan7',b,westMask,P,F,scan)
 # Full-precision coordinates are unnecessary at this scale.
 pack=np.c_[np.round((P-[690,0,-117])*[780,1000,780]).astype('<i2').view('<u2'),
            np.round(np.clip(np.c_[uv,t1,t2],0,1)*65535).astype('<u2')]
 assert len(P)<65536
 data=struct.pack('<II',len(P),len(v))+pack.astype('<u2').tobytes()+F.astype('<u2').tobytes()
 (out/'hus.bin').write_bytes(zlib.compress(data,9))
 print('Output',len(P),len(F),'Centres',look(a),look(b))
if __name__=='__main__':build()
