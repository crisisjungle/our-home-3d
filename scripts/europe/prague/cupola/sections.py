"""IPR Praha 2023. Run in a disposable exterior survey directory.

The vertical origin is 184.76 m above the elevation datum. The ordinary
Mostecká unsigned height map would saturate the lantern at 65.535 m.
This survey reads the node data in floating point before horizontal cuts.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import json
import numpy as np
import cv2
from photos import decompress
from scipy.optimize import least_squares
from sources import MeshData,visible,parallel

bounds=(-634,-193,-547,-130)
def fetch(zone=bounds,out='crown.json'):
 if Path.cwd().is_relative_to(Path(__file__).resolve().parents[4]): raise ValueError('Use an external work directory')
 c=MeshData()
 try:
  def page(i):
   return json.loads(c.download(f'nodepages/{i}?f=json'))['nodes']
  todo=[0]; layers={}
  for level in range(20):
   p=sorted(set(i//64 for i in todo))
   nd={n['index']:n for chunk in parallel(page,p) for n in chunk}
   use=[nd[i] for i in todo if visible(nd[i],zone)]
   if level>=15:layers[level]=use
   todo=[j for n in use for j in n.get('children',[])]
   if not todo:break
  Path(out).write_text(json.dumps(layers))
  def item(n):
   for k,s in [('geometry','geometries/1'),('material','textures/0')]:
    i=n['mesh'][k]['resource']
    c.download(f'nodes/{i}/{s}')
  for level,nodes in sorted(layers.items()):
   print(level,len(nodes),flush=True)
   parallel(item,nodes,3)
 finally:c.close()


def extract():
 c=MeshData()
 try:
  geoms=[]
  for node,xyz,uv,idx,tex in decompress(c.read,json.loads(Path('crown.json').read_text())['16']):
   p=xyz[idx]
   x,h,z=p.mean(axis=1).T
   q=p[(x>-591)&(x<-553)&(h>25)&(z>-180)&(z<-138)]
   if len(q):geoms.append(q)
  np.save('shell.npy',np.concatenate(geoms))
 finally:c.close()

A=np.array([-576.66,-162.36])
B=np.array([-562.9,-148.72])
def section(y,tri):
 c=tri[(tri[:,:,1].max(1)>y)&(tri[:,:,1].min(1)<=y)]
 p=c.reshape((-1,3));q=np.roll(c,-1,axis=1).reshape((-1,3))
 m=(p[:,1]>y)!=(q[:,1]>y)
 p,q=p[m],q[m]
 t=(y-p[:,1])/(q[:,1]-p[:,1])
 return (p+(q-p)*t[:,None])[:,[0,2]].reshape((-1,2,2))
def radial(c,s,angles,near=0,far=30):
 e=np.deg2rad(angles)
 nx,nz=np.cos(e),np.sin(e)
 x,z=(s-c).T
 a=nx[:,None]*z[0]-nz[:,None]*x[0]
 b=nx[:,None]*z[1]-nz[:,None]*x[1]
 t=a/(a-b+1.e-12)
 d=(x[0]+t*(x[1]-x[0]))*nx[:,None]+(z[0]+t*(z[1]-z[0]))*nz[:,None]
 return np.nanmin(np.where((t>=0)&(t<=1)&(d>near)&(d<far),d,np.nan),axis=1)
def sample(c,y,a,near=0,far=30,g=None):
 if g is None:g=np.load('shell.npy')
 return np.array([radial(c,section(h,g),a,near,far)for h in y])

def sym(c,ys,n,start,end):
 import warnings
 a=np.arange(3600)/10
 with warnings.catch_warnings():
  warnings.simplefilter('ignore')
  d=sample(c,ys,a,0,end)
  b=np.deg2rad(a)
  d[(d<start)|(d>end)]=np.nan
  diff=d[:,:1800]-d[:,1800:]
  m=diff[~np.isnan(diff)]/2
  U=np.broadcast_to(np.stack([np.cos(b[:1800]),np.sin(b[:1800])],axis=-1),diff.shape+(2,))
  M=U[~np.isnan(diff)]
  offset=least_squares(lambda p:M@p-m,[0.,0.],loss='cauchy',f_scale=.068).x
  step=3600//n
  all=d.reshape((-1,n,step))
  a0=np.arange(-60,60)/10
  cost=[]
  for i in range(-60,60):
   r=np.roll(all,-i,axis=2)
   cost.append(np.nanmedian(np.abs(np.nanmean(r,axis=1)-np.nanmean(np.roll(r[:,:,::-1],1,axis=2),axis=1))))
  return offset,a0[np.argmin(cost)],np.nanmedian(all,axis=1)

def check():
 from warnings import simplefilter
 simplefilter('ignore',RuntimeWarning)
 assert np.load('shell.npy').shape==(21610,3,3)
 for c,y,n,l,r in [(A,[49,50,52,55,57,58,59.5,60.4,61.1,63,64.5,65.5,67],8,8,11.42),
                   (A,[70.4,70.8,71.8,72.8,73.4],8,2.,3.65),
                   (B,[44,45,47,49,50,51,52],4,3,7.43),
                   (B,[55,56,58,59,60,62,63,64.5,65,66.5,67,70],4,2.,5.72)]:
  off,ang,d=sym(c,y,n,l,r)
  print('Axis XZ',(c+off).round(4),'phase',round(ang,2))
  assert np.linalg.norm(c+off-([-576.681,-162.338] if n==8 else [-563.,-148.785]))<.035
 from register import C,yawA
 y=np.array([61.5,61.65,61.95,62.5,63,63.5,64,64.5,64.9,65.3,65.7,66.,66.5,67.,67.4,67.8,68.,68.2,68.4,68.6,68.8,69.0])
 a=np.array([0,6,10,13,15,17,20,22.5])
 r=sample(C,y,(yawA+np.arange(8)[:,None]*45+a).ravel(),.1,12).reshape(len(y),8,-1)
 print('Radii per height, degrees from window axis',a)
 print(np.column_stack([y,np.nanmedian(r,axis=1)]).round(2))
 assert abs(np.nanmedian(r[12,:,2])-7.67)<.022
if __name__=='__main__':
 if '--fetch' in sys.argv:fetch()
 if not Path('shell.npy').exists():extract()
 check()
