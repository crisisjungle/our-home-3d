"""IPR 2023 long-lens sightlines beyond the 2560 x 1600 m walkable block.

The church photos determine frusta, not scene pixels. Project the
original IPR texture through the IPR triangle UVs onto local charts.
Preserve sightline-specific 3D topology, including the skyline. The
original distant mesh remains available outside the selected frustum.
Run in the external cupola working directory, after distant.py.
Use --strahov to build only the independent northeast sector (V88).
"""
from pathlib import Path
import json,numpy as np
from sources import bounds,MeshData,parallel
from register import HERE
def prep():
 return {int(r['key'][5:]):r for r in json.loads((HERE/'ridge.json').read_text())}
coords=prep()
# x,y,z,heading,focal,half width
def cone(n,k):
 x,z,r=bounds(n)
 p=coords[k];cam=p['eye']
 right=np.array(p['target'])[::2]-np.array(cam)[::2]
 a,b=right/np.linalg.norm(right)
 t=a*(x-cam[0])+b*(z-cam[2])
 s=-b*(x-cam[0])+a*(z-cam[2])
 tan=np.tan(np.deg2rad(p['fov']*.5))*960/p['frame'][1]
 if k==88:
  # This lens crosses both the east and north boundaries. The far
  # upland is much farther away than the 4930 m general scene clip.
  vis=(x+r>=1270 or z-r<=-790) and t+r>=1850 and t-r<=12490
  return t if vis and abs(s)<=tan*max(0,t)*1.109+r*1.12 else 0
 vis=(x+r>=1240 or z+r>=770) and t+r>=890 and t-r<=4840 and abs(s)<=tan*max(0,t)*1.075+r*1.12
 return t if vis else 0
def nodes(cache,strahov=False):
 def page(i):return json.loads(cache.download('nodepages/%d?f=json'%i))['nodes']
 todo=[0];plan={}
 for level in range(17):
  if not todo:break
  pages=sorted(set(i//64 for i in todo))
  nd={n['index']:n for p in parallel(page,pages,3)for n in p}
  take=[];visible=0;nextlist=[]
  for j in todo:
   n=nd[j]
   distances={k:cone(n,k)for k in ((88,) if strahov else (38,156))}
   if not any(distances.values()) and level>3: continue
   visible+=1
   if strahov:
    t=distances[88]
    threshold=14 if t<3350 else 13 if t<4800 else 12 if t<7850 else 11 if t<12450 else 10
   else:
    threshold=13
    if 0<distances[38]<3330 or 0<distances[156]<1930:threshold=14
   if level>=threshold or not n.get('children'):
    take.append(n)
   else:nextlist+=n.get('children',[])
  plan[level]=take
  print('level',level,len(pages),'visible',visible,'take',len(take),flush=True)
  todo=nextlist
 return plan
def fetch(plan,c,texture=False):
 def item(n):
  for branch,path in ([('material','textures/0')] if texture else [('geometry','geometries/1')]):
   id=n['mesh'][branch]['resource']
   c.download(f'nodes/{id}/{path}')
 for level,V in plan.items():
  if not V:continue
  for j in range(0,len(V),48):
   parallel(item,V[j:j+48],3)
   print('IPR',level,min(j+48,len(V)),len(V),flush=True)
from photos import decompress
from survey import surface
def lens(k):
 p=coords[k]
 c=np.array(p['eye'])
 d=np.array(p['target'])-c; d=d/np.linalg.norm(d)
 r=np.cross(d,np.array(p['up']));r/=np.linalg.norm(r)
 down=np.cross(d,r)
 return c,np.column_stack([r,down,d]),p['frame'][1]*.5/np.tan(np.deg2rad(p['fov']/2))
def frustum(k,c,plan):
 eye,R,f=lens(k)
 def get(path):return c.read(path) if path.endswith('/geometries/1') else None
 selected=[n for group in plan.values() for n in group if cone(n,k)]
 for n,V,uv,idx,_ in decompress(get,selected):
  C=(V-eye)@R
  xy=C[:,:2]*f/C[:,2:]
  P=np.column_stack([xy[:,0],1/C[:,2],xy[:,1]])
  side=(V[:,0]>=1279.79)|(V[:,2]>=799.79)
  if k==88:side|=V[:,2]<=-799.79
  mask=side[idx].any(1)
  # A small buffer beside the 960 px nominal plate. V43 is
  # practically concentric with V38, but uses a longer lens.
  mask &= (C[:,2][idx].min(1)<=(12400 if k==88 else 4890))&(C[:,2][idx].max(1)>900)
  u=xy[:,0][idx]
  mask &= (u.max(1)>-529)&(u.min(1)<529)
  F=idx[mask]
  if not len(F):continue
  yield n,V[F].astype('f4'),uv[F].astype('f4'),P[F].astype('f4')
# Depth of the sightline is measured for the far side of the walkable
# survey only. The nearby landmarks and water stay live in both modes.
EXTENT=(-541,-287,541,216)
def visible(k,cache,plan,buffer=2.,ss=4):
 f=list(frustum(k,cache,plan))
 extent=(-541,-381,541,122) if k==88 else EXTENT
 depth=surface((s for n,p,u,s in f),extent,1/ss)
 q=round(ss*buffer)
 import cv2
 far=cv2.erode(depth,np.ones((q*2+1,q*2+1),'u1'))
 count=0
 for n,p,uv,s in f:
  refs=np.concatenate([s,s.mean(1,keepdims=True)],axis=1)
  x,y,z=refs.transpose(2,0,1)
  i=np.rint((x-extent[0])*ss).astype(int).clip(0,far.shape[1]-1)
  j=np.rint((z-extent[1])*ss).astype(int).clip(0,far.shape[0]-1)
  keep=(far[j,i]<y*1.00025+.33*y**2).any(axis=1)
  count+=len(p)
  if not keep.any():continue
  yield n,p[keep],uv[keep],s[keep]
 print(k,'field triangles',count,flush=True)

def margin(k):
 # Keep the sides of adjacent roofs revealed by moving a few metres
 # from the narrow V88 sightline.
 return 3.25 if k==88 else .666

def collect(plan,c,strahov=False):
 demand={}
 for k in ([88] if strahov else [38,156]):
  total=0
  for n,xyz,uv,s in visible(k,c,plan,margin(k),4):
   demand[n['index']]=n
   total+=len(xyz)
  print('IPR',k,total,len(demand),'all sheets so far',flush=True)
 l={k:[n for n in v if n['index'] in demand]for k,v in plan.items()}
 Path("quad/visible88.json" if strahov else "quad/visible.json").write_text(json.dumps(l))
 return l

def renderer():
 from subprocess import run
 import ctypes as C
 target=Path("sightlines.so").resolve()
 source=Path(__file__).with_name("sightlines.cpp")
 if not target.exists() or source.stat().st_mtime>target.stat().st_mtime:
  run(['c++','-std=c++17','-fPIC','-O3','-shared',str(source),'-o',str(target)],check=True)
 lib=C.CDLL(str(target))
 paint=lib.paint
 p=C.c_void_p
 i=C.c_int
 paint.argtypes=[p,i,p,i,i,p,p,i,i]
 paint.restype=None
 return paint

def bake(label,k,cache,plan,pkg,out):
 import cv2
 eye,R,f=lens(k)
 scale=4
 # Keep a margin for bilinear sampling. Position, not an image mask,
 # determines silhouette, occlusion and depth in the WebGL scene.
 x0,y0,w,h=(-532,-304,1064,312) if k==38 else (-532,-56,1064,176)
 if k==88:x0,y0,w,h=-532,-366,1064,456
 pixels=np.zeros((h*scale,w*scale,3),'u1')
 depth=np.zeros(pixels.shape[:2],'f4')
 paint=renderer()
 faces=[]
 materials=[]
 for n,p,uv,s in visible(k,cache,plan,margin(k),4):
  m=n['mesh']['material']['resource']
  raw=cache.read(f'nodes/{m}/textures/0')
  photo=cv2.imdecode(np.frombuffer(raw,'u1'),cv2.IMREAD_COLOR)
  assert photo is not None and min(photo.shape[:2])>=2
  uvd=np.ascontiguousarray(np.concatenate([s[:,:,[0,2,1]],uv],axis=2),'f4')
  uvd[:,:,:2]-=[x0,y0]
  uvd[:,:,:2]*=scale
  paint(uvd.ctypes.data,len(p),photo.ctypes.data,photo.shape[1],photo.shape[0],
        pixels.ctypes.data,depth.ctypes.data,depth.shape[1],depth.shape[0])
  faces.append(p)
  materials.append(m)
 tri=np.concatenate(faces)
 assert np.all(np.isfinite(tri))
 # Dilation avoids a black fringe at the boundary of an actual roof.
 visiblePx=depth>0
 # The survey includes small unsupported fragments above Žižkov.
 # Find islands by depth coverage, not by colour. Keep the connected
 # silhouette and never replace a gap with an unrelated roof.
 _,labelAt,sizes,_=cv2.connectedComponentsWithStats(visiblePx.astype('u1'))
 main=int(sizes[1:,4].argmax())+1
 island=visiblePx&(labelAt!=main)
 outside=cv2.dilate(island.astype('u1'),np.ones((9,9),'u1'))
 C=(tri-eye)@R
 p=(C[:,:,:2]*f/C[:,:,2:]-[x0,y0])*scale
 xy=np.concatenate([p,p.mean(1,keepdims=True)],axis=1)
 x,y=xy.astype('i4').transpose(2,0,1)
 x=x.clip(0,pixels.shape[1]-1)
 y=y.clip(0,pixels.shape[0]-1)
 drop=(outside[y,x].any(axis=1))&((labelAt[y,x]!=main).all(axis=1))
 tri=tri[~drop]
 print(k,'island pixels',int(island.sum()),'triangles removed',int(drop.sum()))
 depth[island]=0
 visiblePx[island]=False
 dist,indices=cv2.distanceTransformWithLabels((~visiblePx).astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
 bleed=(~visiblePx)&(dist<36)
 pixels[bleed]=pixels[visiblePx][indices[bleed]-1]
 print(k,len(materials),'tiles',int(visiblePx.sum()),'texels')
 cv2.imwrite('quad/'+label+'-depth.png',np.rint(np.clip(depth*240000,0,255)).astype('u1'))
 cv2.imwrite('quad/'+label+'-survey.png',pixels)
 chart=cv2.resize(pixels,(w*3,h*3),interpolation=cv2.INTER_AREA)
 blurred=cv2.GaussianBlur(chart,(7,7),1.76)
 chart=cv2.addWeighted(chart,1.74,blurred,-.74,0)
 # A single 16-bit range loses sub-pixel roof edges on the 12 km
 # V88 sector. Three integral offsets share one 1/16 m grid and keep
 # coincident vertices on the same coordinate at the two seams.
 scaleXZ=16 if k==88 else 7
 rounded=np.rint(tri*[scaleXZ,100,scaleXZ])
 keep=np.any(np.cross(rounded[:,1]-rounded[:,0],rounded[:,2]-rounded[:,0]),axis=1)
 tri=tri[keep]
 if k==88:
  offsets=pkg.header['offsets']={}
  part=np.digitize(tri[:,:,0].mean(1),[4050,7550])
  for i in [2,1,0]:
   sector=tri[part==i]
   origin=np.rint((sector.min((0,1))+sector.max((0,1)))*.5)
   origin[1]=0
   key=label+str(i)
   offsets[key]=origin.tolist()
   pkg.mesh(key,sector.astype(float)-origin,scale=scaleXZ)
 else:pkg.mesh(label,tri,scale=scaleXZ)
 pkg.header['frusta'][label]=dict(eye=eye.tolist(),right=R[:,0].tolist(),down=R[:,1].tolist(),
    front=R[:,2].tolist(),f=f,rect=[x0,y0,w,h],tiles=len(materials))
 assert cv2.imwrite(str(out/(label+'.webp')),chart,[cv2.IMWRITE_WEBP_QUALITY,95])

def main():
 import argparse,zlib
 from struct import pack
 from build import Package
 ap=argparse.ArgumentParser(description=__doc__)
 ap.add_argument('--out',required=True,type=Path)
 ap.add_argument('--fetch',action='store_true')
 ap.add_argument('--strahov',action='store_true',help='build only the V88 northeast sector')
 opt=ap.parse_args()
 c=MeshData()
 try:
  manifest=Path('quad/horizon88.json' if opt.strahov else 'quad/horizon.json')
  if opt.fetch:
   Path('quad').mkdir(exist_ok=True)
   plan=nodes(c,opt.strahov)
   manifest.write_text(json.dumps(plan))
   fetch(plan,c)
   fetch(collect(plan,c,opt.strahov),c,True)
  plan=json.loads(manifest.read_text())
  pkg=Package()
  pkg.header=dict(meshes={},frusta={},foliage=dict(count=0,pos=0,color=0))
  sheets=[('strahov',88)] if opt.strahov else [('eastline',38),('southline',156)]
  for name,k in sheets:
   bake(name,k,c,plan,pkg,opt.out)
  header=json.dumps(pkg.header,separators=(',',':')).encode()
  block=pack('<I',len(header))+header+bytes((-len(header))%4)+pkg.data
  suffix='strahov.bin' if opt.strahov else 'sightlines.bin'
  (opt.out/suffix).write_bytes(zlib.compress(block,9))
 finally:
  c.close()
if __name__=='__main__':main()
