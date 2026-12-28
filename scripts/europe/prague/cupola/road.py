"""South street of St Nicholas. Work in an external survey directory.

Use the same IPR 2023 layer-16 tiles as sections.py. ZPS mapping at
../zps/ZPS_OPL.gpkg uses the source and transforms in mala_zps.py.
Keep the paint (including gaps in the older crossing) but no vehicle
or roof pixels in the ground material. The dates of V24, V72 and the
municipal flight are different. This is not a traffic simulation.
"""
import json,sys,zlib,struct,os
from pathlib import Path
import cv2
import numpy as np
import shapely as sh
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from mala_zps import rows
from mala_terrain import Patch
from photos import Bake
from sources import MeshData
from copper_panels import frame,colour,im8,DATA
SHEET=(-627.8,-148.244,-548.349,-127.259)
P=Path(__file__).parent
def aerial():
 c=MeshData();b=Bake()
 try:
  b.add(c.read,json.loads(Path('crown.json').read_text())['16'],.04)
  rgb,d,v=b.overhead(-634,-193,.025,3480,2520)
 finally:
  b.close()
  c.close()
 return rgb

def mark(rgb):
 # Digitised strips and corners in source-pixel space. Where vehicle
 # outlines cover paint, omit that part of the stencil. No synthetic
 # logos or straightening of the worn-out zebra crossing.
 mask=np.zeros(rgb.shape[:2],dtype='u1')
 def poly(*a,k=255):cv2.fillPoly(mask,[np.array(a,'i4')],k)
 def box(l,t,r,b,k=255):poly([l,t],[r,t],[r,b],[l,b],k=k)
 # Two crossings. The easternmost return has nine stripes.
 box(672,1935,913,2333)
 box(2827,2130,3055,2520)
 # Isolated parking end, dividers, reserved bays, lane arrows.
 poly([255,1982],[466,1996],[459,2022],[255,2010])
 box(240,1903,291,1998)
 poly([1168,1942],[1225,1942],[1115,2112],[1063,2112])
 box(1069,2062,1162,2094)
 poly([1665,1957],[2220,1957],[2336,2061],[2411,2137],[2474,2132],
      [2472,2160],[2110,2160],[2090,2139],[1580,2139])
 poly([2152,1981],[2277,1980],[2420,2051],[2409,2136],[2328,2124],[2204,2073],k=0)
 poly([2402,2140],[2476,2054],[2603,2084],[2626,2160],[2533,2179],
       [2495,2142],[2491,2103],[2465,2159])
 poly([2428,2102],[2557,2054],[2626,2054],[2628,2152],[2549,2152],k=0)
 # Southbound lane crosses, dashes and separate north-east turn markings.
 poly([925,2126],[1170,2142],[1188,2189],[1360,2194],[1410,2168],
      [1761,2187],[2013,2201],[2277,2229],[2485,2257],[2839,2283],
      [2840,2497],[1829,2426],[925,2311])
 poly([1761,2119],[2133,2129],[2257,2145],[2261,2247],[1741,2232])
 poly([2433,2163],[2728,2187],[2738,2253],[2430,2231])
 box(2480,2160,2584,2187,0)
 # Remove bright highlights on the bodywork and the raised kerb.
 for a in [(937,2050,1157,2121),(1020,1939,1103,1986),(1182,1930,1288,1997),
           (1243,1976,1574,2155),(2146,1929,2504,1990)]:box(*a,0)
 box(2192,2001,2254,2083)
 box(2367,2038,2487,2144,0)
 box(1662,1940,2215,1966,0)
 box(240,1880,399,1955,0)
 grey=cv2.cvtColor(rgb,cv2.COLOR_BGR2GRAY).astype('f4')
 local=cv2.GaussianBlur(grey,(0,0),8.)
 white=np.clip((grey-131.+.36*(grey-local))/81.,0,1)*(mask/255.)
 white[mask==0]=0
 white=im8(white*255.)
 n,cc,stats,_=cv2.connectedComponentsWithStats(np.uint8(white>58))
 white[stats[:,4][cc]<11]=0
 # Visible paint remains registered in the same metric grid as the road.
 ink=white[1896:2520,215:3440]
 assert np.count_nonzero(ink)>55000
 cv2.imwrite('marks.png',ink)
 cv2.imwrite(str(DATA/'markings.webp'),ink,[cv2.IMWRITE_WEBP_QUALITY,97])
 print('Paint',round(ink.sum()/255*.025**2,3),'m²')

def diamonds(rgb):
 from lozenges import register
 register(rgb,DATA)
 # Long axis of the road pavers, as seen in the lowest 70 pixels of V24.
 p=np.float32([[126,1210],[554,1227],[525,1278],[54,1260]])
 m=cv2.getPerspectiveTransform(p,np.float32([[0,0],[459,0],[459,234],[0,234]]))
 c=cv2.warpPerspective(frame(24),m,(460,235),flags=cv2.INTER_CUBIC)
 c=colour(c,131,.29,.72)
 g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY)
 img=im8(c*.163+g[:,:,None]*.842)
 # Remove the thin sliver of curb at the back, then equalise only the
 # row-dependent exposure. Keep the actual stone joints and chipped edges.
 img=img[16:-2].astype("f4")
 img*=128/(img.mean((1,2))[:,None,None]+1.e-4)
 img=im8(img)
 cv2.imwrite(str(DATA/'stones.webp'),img,[cv2.IMWRITE_WEBP_QUALITY,95])
def clip(terrain,shape,minimum=0.,maximum=.32):
 ids,segments=terrain.overlap(shape)
 slope=np.linalg.norm(terrain.dy[ids],axis=1)
 keep=(slope>=minimum)&(slope<maximum)&(sh.area(segments)>1.e-8)
 ids=ids[keep];segments=segments[keep]
 if not len(ids):return np.empty((0,3,3))
 polygons,idx=sh.get_parts(sh.constrained_delaunay_triangles(segments),return_index=True)
 xz=sh.get_coordinates(polygons).reshape(-1,4,2)[:,:3]
 ids=ids[idx]
 y=(xz*terrain.dy[ids,None,:]).sum(axis=-1)+terrain.intercept[ids,None]
 p=np.stack((xz[...,0],y,xz[...,1]),axis=2).astype('f4')
 a=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])[:,1]
 p[a<0]=p[a<0,::-1]
 return p[abs(a)>1.e-7]
def edge(terrain,band):
 # The exported kerb also has near-vertical strips with zero XZ area.
 # Select them in the original mesh; horizontal clipping would lose them.
 b=terrain.raw
 u=np.cross(b[:,1]-b[:,0],b[:,2]-b[:,0])
 steep=(abs(u[:,1])<np.linalg.norm(u,axis=1)*.69)&(np.ptp(b[:,:,1],axis=1)>.07)
 keep=sh.contains_xy(band.buffer(.129),b[:,:,0].mean(1),b[:,:,2].mean(1))
 return b[steep&keep].astype('f4')
def surfaces():
 here=Path.cwd()
 os.chdir('..')
 try:
  parts={int(i):g.intersection(sh.box(*SHEET)) for k,i,g,_ in rows('OPL',SHEET,['walk','road'])}
 finally:os.chdir(here)
 road=parts[1000423761736]
 n=parts[1000423769731].difference(sh.box(-569.779,-160.,-557.357,-129.2))
 s=parts[1000423761710]
 # The south edge is normally very narrow. Keep a continuous curb band
 # along the two pavements and let each terrace entry sit above it.
 inside=road.buffer(.217,join_style='mitre')
 band=inside.intersection(s.union(n))
 north=n.difference(inside)
 # A continuous field from the first visible lozenge to the cut at
 # the tower approach. Switch to plain stone at the measured transverse
 # divider, not at a repeat boundary of the old sample.
 diamond=north.intersection(sh.box(-627.74,-150,-569.779,-139))
 other=north.difference(diamond).union(s.difference(inside))
 terrain=Patch(SHEET)
 out=[];areas={}
 for key,g in [('row',road),('rims',band),('lozenge',diamond),('border',other)]:
  q=clip(terrain,g)
  a=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])[:,1].sum()*.5
  if key=='rims':q=np.concatenate([q,edge(terrain,g)])
  areas[key]=float(a)
  print(key,round(a,3),'m²',len(q),'triangles')
  assert np.isfinite(q).all() and len(q)>0
  out.extend([struct.pack('<I',q.shape[0]),q.astype('<f4').tobytes()])
 raw=zlib.compress(b''.join(out),9)
 (DATA/'street.bin').write_bytes(raw)
 print('Bytes',len(raw))
 assert areas['row']>764. and areas['lozenge']>86.
if __name__=='__main__':
 src=aerial()
 mark(src)
 diamonds(src)
 surfaces()
