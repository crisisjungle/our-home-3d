"""Reference cameras of the Malá Strana tower. Run from prague/cupola
with v*.jpg and the five l*.jpg high-resolution reference plates.
No lens parameters or source plates are changed by these checks.
"""
from pathlib import Path
import numpy as np
import cv2,json
from functools import lru_cache
root=Path(__file__).resolve().parents[4]
base=root/'scripts/europe/prague/cupola'
shots={}
for f in ['professed','ridge','trinity','precinct','inn','views']:
 for s in json.loads((base/f'{f}.json').read_text()):
  shots[int(''.join(z for z in s['key']if z.isdigit()))]=s
def axis(k):
 s=shots[k]
 eye=np.asarray(s['eye'])
 look=np.subtract(s['target'],eye)
 look/=np.linalg.norm(look)
 right=np.cross(look,s.get('up',[0,1,0]))
 right/=np.linalg.norm(right)
 down=np.cross(look,right)
 w,h=s['frame'];f=.5*h/np.tan(np.radians(s['fov']/2))
 return np.array([right,down,look]),eye,np.array([w*(1.-s.get("hShift",0)),h*(1.-s.get("shift",0))])*.5,f
def cam(k,pts):
 b,o,c,f=axis(k)
 uv=(np.asarray(pts)-o)@b.T
 return uv[...,:2]/uv[...,2:]*f+c
def dirs(k,u,v):
 b,o,c,f=axis(k)
 d=np.stack(np.broadcast_arrays(u-c[0],v-c[1],f),-1)@b
 return d/np.linalg.norm(d,axis=-1,keepdims=True)
def face(i,u,y,r):
 t=np.deg2rad(1.29+90*i)
 dx,dz=np.cos(t),np.sin(t)
 return np.stack(np.broadcast_arrays(-563+dx*r+dz*u,y,-148.785+dz*r-dx*u),-1)
@lru_cache
def photo(k):
 p=Path('../../navona/svSouth/v72original.jpg')if k==72 else Path(f'l{k}.jpg')
 if not p.exists():p=Path('../..')/shots[k]['photo']['file']
 assert p.exists(),p
 return cv2.imread(str(p))
def dialImage(k,i,n=144,y=66.232,e=2.083,src=None):
 edge=.5 if src is not None else 0.
 if src is None:src=photo(k)
 v,u=np.mgrid[0:n,0:n]
 uv=cam(k,face(i,(u/n-.5)*2.*e,y-(v/n-.5)*2.*e,3.456))*src.shape[1]/shots[k]['frame'][0]
 return cv2.remap(src,(uv-edge).astype('f'),None,cv2.INTER_CUBIC)

def rect(k,i,src=None):return dialImage(k,i,280,e=1.814,src=src)
# Local coordinates in 280x280 rectified crops. Use the pivot, never
# the centre of the outer masonry. Measure on plain shafts inside the
# numerals. Lily ends and thick arrows can bias the peak.
centres={(25,0):(141.5,138),(185,0):(146.4,137.6),(185,3):(150.5,139),
 (157,1):(137,139),(134,2):(133,151),(10,0):(150,140),(88,2):(138,127.8),
 (72,1):(146,132),(38,2):(148.5,148.5),(43,2):(151,146.4)}
def shafts(im,center,r0=17,r1=54,wide=9):
 theta=np.arange(3600)*np.pi/1800
 C,S=np.cos(theta),np.sin(theta)
 sm=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f')
 def sample(dx):
  r=np.arange(r0,r1,dtype='f')[:,None]
  uv=np.dstack([r*S+dx*C,-r*C+dx*S])+center
  return cv2.remap(sm,uv.astype('f'),None,cv2.INTER_LINEAR)
 val=sample(0)
 lit=val-.5*(sample(wide)+sample(-wide))
 # Dead flat sections cannot distinguish two superimposed hands.
 z=np.mean(lit,axis=0)
 peaks=np.where((z>np.roll(z,1))&(z>=np.roll(z,-1)))[0]
 result=[]
 for j in peaks[np.argsort(-z[peaks])]:
  deg=j/10
  if any(abs((d-deg+180)%360-180)<20 for d,contrast in result):continue
  result.append((float(deg),int(z[j])))
  if len(result)==4:break
 return result
def contrast(k,i,model=None):
 """Sample the light shafts rather than the palace, dark back ends or numerals."""
 center=centres[k,i]
 if model is None:im=rect(k,i)
 else:
  source=Path(model,'comparisons',shots[k]['key']+'-model.jpg')
  if not source.exists():raise FileNotFoundError(source)
  im=rect(k,i,cv2.imread(str(source)))
  # The sampler intersects the enamel at r=3.456 m. The shaft is
  # 3.5-7.5 cm outside it. Reproject that parallax, without fitting.
  A=axis(k)[1]
  origin=face(i,0,66.232,3.456)
  n=origin-face(i,0,66.232,2.456)
  d=origin-A
  p=d*(.056/(.056+n@d))
  side=face(i,1,66.232,3.456)-origin
  center=140.-np.array([side@p,-p[1]])*140/1.814
 raw=shafts(im,center,13,50,12)
 return np.array([a for a,_ in raw[:2]])
def error(got,want):
 def rms(diff):return np.mean(((diff+180)%360-180)**2)**.5
 return min(rms(got-want),rms(got-want[::-1]))
if __name__=='__main__':
 import sys
 epochs=sys.argv[1:]
 print('Rectified shaft peaks (deg from XII) and RMS angular distance to the sampled photo')
 for k,i in centres:
  obs=contrast(k,i)
  print('V%d/%d'%(k,i),obs,*['%.2f'%error(contrast(k,i,label),obs) for label in epochs])
