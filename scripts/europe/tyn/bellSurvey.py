"""Orthographic cuts through IPR's own independent 3-D mesh, not a
re-render of our 2009 LoD2 geometry. Run from the Prague data cache."""
from pathlib import Path
import sys, json
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'prague'))
import cv2,numpy as np
from photos import Bake
from sources import visible,MeshData
out=Path('../zvon')
nodes=json.loads(Path('nodes.json').read_text())
sc=MeshData()
tex=Bake()
c,s=np.array([10.85,5.10])/np.hypot(10.85,5.10)
X,Z=np.r_[c,0,-s],np.r_[s,0,c]
Y=np.r_[0,-1,0]
A=np.r_[737.35,0,-145.6]
try:
 for level,bias in [('core',1.7),('fine',.8),('detail',.12),('closeup',0.)]:
  batch=[n for n in nodes[level] if visible(n,(727,-164,761,-128))]
  print(level,len(batch))
  tex.add(sc.read,batch,bias)
 for key,base,u,v,n,dim,d in [
    ('wall',A-40*Y-2*Z,Z,Y,-X,(16,34),3),
    ('return',A-40*Y+12*Z+16*X,-X,Y,Z,(18,34),1.58)]:
   w,h=(int(i*50) for i in dim)
   quad=(base,u,v,n,.02,.02,d,0,0,w,h)
   image,z=tex.sample(w,h,[quad])
   cv2.imwrite(str(out/(key+'.png')),image)
   np.save(out/(key+'D'),z)
   print(key,np.percentile(z,[0,.5,5,50,95,99.5,100]))
 rgb,y,valid=tex.overhead(730,-158,.025,1200,1200)
 i,j=np.mgrid[0:900,0:800].astype('f4')
 r=(i+.5)/50-2; t=(j+.5)/50-2
 u=(7.35+c*r+s*t)/.025-.5
 v=(12.4-s*r+c*t)/.025-.5
 u,v=u.astype("f4"),v.astype("f4")
 h=cv2.remap(y,u,v,cv2.INTER_LINEAR)
 cv2.imwrite(str(out/'roof.png'),cv2.remap(rgb,u,v,cv2.INTER_LINEAR))
 np.save(out/'roofD',h)
 print('roof',np.max(h),np.unravel_index(np.argmax(h),h.shape))
finally:
 tex.close();sc.close()
# Exclude dormer returns and the roof of the stair. Fit an increasingly
# narrow band around each face. Neighbouring raster pixels are correlated.
x,z=(np.mgrid[:900,:800]+.5)/50-2
g=np.stack([x,z,x*0+1],axis=-1)
M=[]
for i in range(4):
 b=[(x>2.4)&(x<6.7)&(z>3.)&(z<9.), (x>7.4)&(x<11.39)&(z>3.3)&(z<9.3),
    (z>1.29)&(z<4.21)&(x>4.)&(x<8.28), (z>7.92)&(z<10.8)&(x>4.01)&(x<10.53)][i]
 f=h[b];A=g[b]
 w=np.array([[2.04,0,23.71],[-2.04,0,52.5],[0,3.07,25.59],[0,-3.87,69.4]])[i]
 for t in [2,1,.83,.54,.42,.34,.26,.21,.20]:
    ok=np.abs(A@w-f)<t
    w=np.linalg.lstsq(A[ok],f[ok],rcond=None)[0]
 print(['west','east','north','south'][i],ok.sum(),w.round(5),np.std((A@w-f)[ok]).round(3))
 M.append(w)
for i in [2,3]:
 a=np.diff([M[0],M[1],M[i]],axis=0)
 p=np.r_[np.linalg.solve(a[:,:2],-a[:,2]),1]
 print('ridge',p[0],M[0]@p,p[1])
