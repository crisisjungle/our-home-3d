"""Extract tile pitch and survey the roofs at St Nicholas. Use the same
external working directory and 2023 IPR cache as sections.py. The balustrade
and vent measurements are in municipal metres in the adjacent JS file.
"""
from pathlib import Path
import sys,json,argparse,hashlib
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from photos import Bake
from sources import MeshData

import numpy as np,cv2
from register import read,center,project
N=np.array([-.02299,.90824,54.5847])
S=np.array([.01354,-.9197,52.9978])
E=np.array([-.8895,.0059,59.0544])
def plane(p,x,z):return p[0]*(x+600)+p[1]*(z+162)+p[2]
def longhood(q,p):
 return project(q,p,center(192))*3.35
def tileSample(bounds,ppm=168):
 x0,z0,x1,z1=bounds
 f=np.hypot(1,N[1])
 z,x=np.mgrid[z1:z0:-1/(f*ppm),x1:x0:-1/ppm]
 g=longhood(read()[192],np.stack([x,plane(N,x,z),z],-1).reshape(-1,3)).reshape(*x.shape,2)
 rgb=cv2.imread('l192.jpg',cv2.IMREAD_COLOR)
 return cv2.remap(rgb,g.astype('f'),None,cv2.INTER_CUBIC),g
def readMesh(minLevel=16,path='crown.json'):
 c=MeshData(); b=Bake()
 try:
  for level,nodes in json.loads(Path(path).read_text()).items():
   if int(level)>=minLevel:b.add(c.read,nodes,.04 if level=='16' else 0.)
 finally:c.close()
 return b

# 13 x 10 whole pans, bounded by the two northern dormers. Locate each
# joint in the original camera after metric rectification. Keep the
# measured slightly oblique courses, including tile-to-tile colour.
def joints():
 p=176
 a,g=tileSample([-592.8,-175.8,-587.84,-169.1],p)
 Y=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
 template=Y[725:786,325:371]
 C=cv2.matchTemplate(Y,template,cv2.TM_CCOEFF_NORMED)
 yy,xx=np.mgrid[-4:8,-6:9]
 D=np.stack([xx,yy,np.ones_like(xx),xx*xx,xx*yy,yy*yy],-1).reshape(-1,6)
 uv=D[:,:3]@np.array([[41.45,-1.32],[-1.88,58.25],[325,725]])
 for j in range(3):
  best=[]
  for u,v in np.rint(uv).astype(int):
   b=23 if j==0 else 10
   crop=C[v-b:v+b,u-11:u+11]
   y,x=np.unravel_index(crop.argmax(),crop.shape)
   i,jj=u-11+x,v-b+y
   y0,x0=np.mgrid[jj-2:jj+3,i-2:i+3]
   w=np.exp((C[y0,x0]-C[jj,i])*25)
   best.append([(x0*w).sum()/w.sum(),(y0*w).sum()/w.sum()])
  fit=np.linalg.lstsq(D,best,rcond=None)[0]
  uv=D@fit
 print('Pitch in m and mean error in pixels:',fit[[0,1],[0,1]]/p,np.linalg.norm(uv-best,axis=1).mean())
 return fit,g,a
def sample(j,g,a):
 y,x=np.mgrid[:560,:520]
 x=x/40-5.4
 y=y/56-3.54
 m=np.stack([x,y,np.ones_like(x),x*x,x*y,y*y],-1)@j+[23,30]
 assert m[:,:,0].min()>100 and m[:,:,0].max()<750
 src=cv2.remap(g,m.astype('f'),None,cv2.INTER_LINEAR)
 rgb=cv2.imread('l192.jpg')
 assert src[:,:,0].max()<rgb.shape[1]
 return cv2.remap(rgb,src.astype('f'),None,cv2.INTER_CUBIC)

def write(out):
 if hashlib.sha256(Path('l192.jpg').read_bytes()).hexdigest()!='e8a18f474c72ad23294c512310c76b4af3cd6616bb7f8991775d878dcdd9ec05':
  raise ValueError("V192 original required")
 u=sample(*joints())
 assert cv2.imwrite(str(out/'tiles.webp'),u,[cv2.IMWRITE_WEBP_QUALITY,95])

def survey():
 scene=readMesh()
 p=([-628,48,-147.93],[1,0,.0253],[0,-1,0],[-.0253,0,1],.02,.02,2.6,0,0,3000,455)
 rgb,depth=scene.sample(3000,455,[p])
 np.save('sa.npy',depth)
 cv2.imwrite('sa.jpg',rgb)
 rgb,y,valid=scene.overhead(-634,-193,.025,3480,2520)
 np.savez_compressed('cap.npz',y=y)
 cv2.imwrite('cap.png',rgb)
 scene.close()

if __name__=="__main__":
 cli=argparse.ArgumentParser()
 cli.add_argument("--out",type=Path,required=True)
 cli.add_argument("--survey",action="store_true")
 arg=cli.parse_args()
 if arg.survey:survey()
 write(arg.out)
