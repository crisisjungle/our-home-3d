"""U Mecenáše and the adjoining climber, 20 May 2019.
Run in the same cache as stereo.py. Source pixels refer to V111
and V112 at 1920 across. The crown envelope uses silhouettes and
stereo observations. Occluded branches and small leaf folds are estimates.
"""
from pathlib import Path
import cv2,json,struct,zlib
from functools import lru_cache
from scipy.ndimage import distance_transform_edt,gaussian_filter
from panel_samples import source,strip
from stereo import twins,rays,center,project,work,inn
import numpy as np
np.set_printoptions(precision=4,suppress=True)
p0=np.array(inn.base(0,0))
U=np.array(inn.base(1,0))-p0
D=np.array(inn.base(0,0,1))-p0
basis=np.stack([U,[0,1,0],D])
q1,q2,_=twins()
def local(p):return (p-p0)@basis.T
def front(p):
 a=local(p)
 a[...,2]+=.10060532+.04351051*a[...,0]
 return a
def along(a,b=None):
 if b is None:a,b=a[:,:2],a[:,2:]
 A=rays(q1,111,np.array(a));B=rays(q2,112,np.array(b))
 result=[]
 for u,v in zip(A,B):
  t,s=np.linalg.lstsq(np.column_stack([u,-v]),q2[:3]-q1[:3],rcond=None)[0]
  p=q1[:3]+u*t;q=q2[:3]+v*s
  y=.5*(p+q)
  g=work().sample([y[0],y[2]])
  result.append([*front(y),y[1]-g,float(np.linalg.norm(p-q))])
 return np.array(result)
folder=Path("quad/parking")
# Routed around the menu, the parking sign and the two drainpipes.
outline={
 111:[(417,1550),(445,1553),(446,1681),(467,1689),(467,1650),(500,1637),(498,1696),
      (484,1698),(501,1712),(502,1788),(535,1807),(530,1835),(568,1854),(572,1928),
      (530,1936),(527,1978),(516,2008),(545,2037),(539,2065),(494,2059),(477,2117),
      (500,2154),(513,2205),(520,2269),(476,2249),(489,2305),(450,2337),(461,2385),
      (430,2398),(432,2489),(363,2495),(390,2392),(368,2309),(316,2290),(300,2270),
      (189,2251),(168,2229),(167,2177),(183,2160),(193,2049),(374,2045),(392,1968),
      (375,1888),(353,1786),(324,1757),(382,1722),(344,1662),(390,1671),(410,1658)],
 112:[(263,1392),(309,1407),(319,1496),(349,1529),(386,1547),(399,1601),(369,1625),
      (402,1635),(411,1769),(462,1791),(468,1842),(528,1871),(517,1930),(491,1945),
      (512,1977),(505,2034),(467,2041),(482,2060),(519,2123),(503,2157),(451,2131),
      (432,2054),(401,2079),(417,2162),(394,2205),(455,2277),(461,2325),(514,2402),
      (499,2425),(439,2381),(396,2408),(428,2473),(377,2527),(410,2604),(366,2619),
      (385,2719),(367,2724),(375,2836),(327,2866),(315,2954),(279,2968),(255,2919),
      (219,2880),(260,2827),(227,2789),(240,2661),(186,2576),(216,2543),(170,2511),
      (121,2471),(69,2411),(0,2394),(0,2084),(225,2104),(239,1986),(253,1771),
      (166,1695),(220,1644),(144,1502),(218,1553),(243,1540),(244,1436)]
}
# Use only vine pixels inside each contour. Keep tiny dark gaps as
# part of its volume. The car, chair, menu and house number are outside.
@lru_cache
def trace(k):
 p=np.int32(outline[k])
 a,b=p.min(0)-8
 c,d=p.max(0)+8
 lo=np.array([max(0,a),b])
 im=source(k)[b:d,lo[0]:c]
 keep=cv2.fillPoly(np.zeros(im.shape[:2],np.uint8),[p-lo],1).astype(bool)
 B,G,R=np.moveaxis(im.astype('f'),2,0)
 green=(G>R*1.039+1.5)&(G>B*1.092+1)&(G>10)
 seed=keep&green
 def close(m,n):return cv2.morphologyEx(m.astype('uint8'),cv2.MORPH_CLOSE,
        cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))).astype(bool)
 leaves=close(seed,21)
 near=distance_transform_edt(~leaves)
 valid=keep&(leaves|(G<46)&(near<10))&((G>R*1.024+1)&(B*1.043<G)|(G<42)&(G>B*.89)&(G>R*.89))
 local=close(keep&(valid|(near<12)),26)
 # Stored map has no unrelated photograph. Extend colour into the UV
 # gutter from within the measured crown.
 ii=distance_transform_edt(~valid,return_distances=False,return_indices=True)
 colour=im[tuple(ii)]
 dist=distance_transform_edt(local)-distance_transform_edt(~local)
 return lo,colour,dist.astype('f'),seed


# Cornice, trailing tendrils, fork tips and the rooted stem. Pixel
# observations in the order x1,y1,x2,y2. Discard large ray distances.
climber=np.array([[437,1558,285,1402],
 [352,1665,151,1514],
 [494,1644,384,1557],
 [496,1713,391,1645],
 [343,1747,188,1688],
 [527,1814,447,1798],
 [553,1875,507,1885],
 [559,1926,494,2016],
 [394,2020,247,2077],
 [537,2049,496,2127],
 [508,1896,429,1924],
 [289,2058,61,2097],
 [521,2064,424,2160],
 [457,2111,408,2219],
 [515,2258,501,2412],
 [474,2288,411,2459],
 [470,2302,401,2483],
 [451,2388,394,2593],
 [431,2430,364,2667],
 [431,2460,366,2723],
 [367,2480,246,2726]],float)
def world(xyz):
 f=xyz.copy()
 f[...,2]-=.10060532+.04351051*xyz[...,0]
 return f@basis+p0
def uv(k,w):
 return project(q1 if k==111 else q2,w,center(k))*2
def support(u,h):
 # Approximate core thickness behind the visible tips. To the left of
 # the buttress the outer branches run along the lower cornice of 262/9.
 return np.interp(h,[15,16.7,17.9,19.2,20.3,21.4,23.5],[.476,.361,.373,.251,.18,.097,.005]) \
         +np.interp(u,[-2,-.85,-.38,-.09,.358,1.2],[-.394,-.328,-.177,-.057,.11,.212])
def canopy():
 points=along(climber)
 close=points[:,4]<.085
 controls=points[close,:3]
 def grid(a,b):return np.arange(a,b,.044,dtype='f')
 step=.044
 xyz=np.stack(np.meshgrid(grid(-2.71,1.57),grid(14.958,23.867),grid(-.522,1.279),indexing='ij'),-1)
 u,h,d=np.moveaxis(xyz,3,0)
 # Fit offsets only near identifiable tips, in both photos.
 D=np.zeros_like(d[:,:,0])
 weights=D.copy()
 for x,y,z in controls:
  a=np.exp(-(((u[:,:,0]-x)/.392)**2+((h[:,:,0]-y)/.41)**2))
  weights+=a
  D+=a*np.clip(z-.064-support(x,y),-.271,.22)
 middle=support(u,h)+(D/(weights+.23))[...,None]
 thick=np.interp(h,[15.,15.31,16.3,18.65,20.13,22.47,23.84],[.072,.142,.195,.237,.172,.119,.096])
 thickness=thick-abs(d-middle)
 data=world(xyz)
 for k in [111,112]:
  off,col,sdf,_=trace(k)
  pix=uv(k,data)
  st=(pix-off).astype('f').reshape(-1,xyz.shape[2],2)
  sdf0=cv2.remap(sdf,st,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=-40).reshape(h.shape)
  dist=(sdf0+1.75)/(122 if k==111 else 174)
  # A car conceals the low stem in the frontal view. The adjacent
  # fascia continues out of the oblique photograph on its left.
  if k==111:dist=np.where((pix[...,1]>2477)&(u<.35)&(u>-.49),.2,dist)
  else:dist=np.where((pix[...,0]<6.5)&(u<-.82),.18,dist)
  luminance=cv2.remap(cv2.cvtColor(col,cv2.COLOR_BGR2GRAY),st,None,cv2.INTER_LINEAR,
                     borderMode=cv2.BORDER_REPLICATE).reshape(h.shape)
  thickness=np.minimum(dist,thickness)+(np.clip(luminance/59.-.49,-.6,.9)*.018)
 # Rein in the blind side. Mark both ends of the volume as exterior.
 thickness=np.minimum(thickness,h-15.184)
 field=gaussian_filter(thickness,.71)
 field[[0,-1],:,:]=field[:,[0,-1],:]=field[:,:,[0,-1]]=-.18
 print('stem and tips used:',close.sum(),'of',len(close),'p50 ray distance',np.median(points[close,4]))
 return field,xyz[0,0,0],step

def surface(field,start,step):
 # One vertex per boundary cell. Use all the cut edges of the cell to
 # place its dual. The axis-aligned coordinates here are (u,h,d).
 from scipy.ndimage import label
 group,n=label(field>0)
 sizes=np.bincount(group.ravel())
 print('clusters',n,'kept',sum(sizes[1:]>=62))
 field[sizes[group]<62]=-.018
 inside=field>0
 N=np.asarray(field.shape)
 verts,quads=[],[]
 for i in range(3):
  a=np.argwhere(inside!=np.roll(inside,-1,axis=i))
  e,r,s=np.roll(np.eye(3,dtype=int),-i,axis=0)
  g=field[tuple(a.T)];b=field[tuple((a+e).T)]
  p=a+e*(g/(g-b))[:,None]
  corners=a[:,None,:]-np.array([r+s,s,0*r,r])
  idx=np.ravel_multi_index(corners.transpose(2,0,1),N)
  idx[g<0]=idx[g<0,::-1]
  quads.append(idx);verts.append(p)
 idx,look=np.unique(np.vstack(quads).ravel(),return_inverse=True)
 q=look.reshape(-1,4)
 w=np.stack([np.bincount(look,np.repeat(c,4)) for c in np.vstack(verts).T],axis=1)
 local=w/np.bincount(look)[:,None]
 tris=q[:,[0,1,2,2,3,0]].reshape(-1,3)
 return start+step*local,tris

def write_vine(out):
 atlas=np.zeros((1620,992,3),np.uint8)
 p,tri=surface(*canopy())
 w=world(p)
 coords=[]
 for k,(x,y) in [(111,(7,12)),(112,(445,12))]:
  off,col,sdf,seed=trace(k)
  h,b=col.shape[:2]
  points=uv(k,w)-off
  cover=np.zeros((h,b),np.uint8)
  for a in np.int32(np.rint(points[tri])):cv2.fillConvexPoly(cover,a,1)
  keep=sdf>=0
  iou=np.sum(keep&(cover>0))/np.sum(keep|(cover>0))
  print(k,'projected outline IoU',round(float(iou),4))
  assert iou>.79 and b+x<=992 and h+y<=1620
  cv2.imwrite(str(folder/f'ivy{k}-rim.png'),np.dstack((cover*210,keep*170.,keep*90.)).astype('uint8'))
  atlas[y-4:y+h+4,x-4:x+b+4]=cv2.copyMakeBorder(col,4,4,4,4,cv2.BORDER_REPLICATE)
  good=np.min(np.minimum(points,[b-1,h-1]-points),axis=1)
  points=np.clip(points,.5,[b-1.5,h-1.5])
  coords.append((points+[x+.5,y+.5])/[992,1620])
  if k==111:invalid=np.clip((-good+2.)/10.,0.,1.)
  else:invalid-=np.clip((-good+2.)/10.,0.,1.)
 assert cv2.imwrite(str(out/'vine.webp'),atlas,[cv2.IMWRITE_WEBP_QUALITY,94])
 # Local vertex offsets, texture pairs and a signed field-of-view mask.
 pos=np.rint((w-[-627,17,-135])*4096)
 assert np.max(abs(pos))<32760 and len(w)<65535
 uv16=np.rint(np.column_stack([*coords,(invalid+1)*.5])*65534)
 v=np.c_[pos.astype('<i2').view('<u2'),uv16.astype('<u2')].astype('<u2')
 p0=pos[tri[:,0]]
 areas=np.linalg.norm(np.cross(pos[tri[:,1]]-p0,pos[tri[:,2]]-p0),axis=1)
 assert min(areas)>0
 raw=struct.pack('<II',len(w),tri.size)+v.tobytes()+tri.astype('<u2').tobytes()
 (out/'vine.bin').write_bytes(zlib.compress(raw,9))
 print('Vine vertices',len(p),'triangles',len(tri),'raw bytes',len(raw))

# Post P1-0133. V111 only. The blue sign is also present in the 2023
# mesh, but its reconstructed top is inflated. Use the horizontal
# footprint as a soft prior, not as exact position or height.
def post():
 from scipy.optimize import least_squares
 mesh=inn.readMesh(16,Path('quad/side.json'))
 try:_,Y,_=mesh.overhead(-628.56,-147.3,.01,290,266)
 finally:mesh.close()
 z,x=np.where((Y>17.5)&(Y<21.5))
 cloud=np.column_stack((x,z))*.01+[-628.555,-147.295]
 centroid=cloud.mean(0)
 print('IPR point cloud',np.round(centroid,3),np.round(cloud.min(0),3),np.round(cloud.max(0),3))
 # Outermost corners, including the edge of the plate, excluding mount.
 ref=np.array([[59,2124],[164,2124],[170,2459],[66,2498],
               [66,2502],[171,2461],[178,2695],[68,2765],
               [65,2773],[178,2697],[180,2774],[71,2855]])
 def corners(p):
  x,z,h,a,width,H,L,T,rake,tilt=p
  A=np.array([x,h,z])
  U=np.array([np.sin(a),0,np.cos(a)])
  V=np.array([rake,-1.,tilt])
  top=np.array([0.,H+.009,H+L+.021])
  base=np.array([H,H+L+.009,H+L+T+.021])
  return np.array([A+U*(width*u/2)+V*y for l,r in zip(top,base) for u,y in [(-1,l),(1,l),(1,r),(-1,r)]])
 def err(p):
  x,z,h,a,w,H,L,T,rake,tilt=p
  residual=(uv(111,corners(p))-ref)
  return np.r_[residual.ravel()/3.9,(p[:2]-centroid)/.17,(w-.45)/.074,(H-.62)/.074,
      (w/H-.737)/.046,L/.032-.425/.032,(T-.129)/.026,rake/.019,tilt/.019]
 p=least_squares(err,[-627.22,-145.92,18.9,.125,.45,.63,.415,.135,0.,0.]).x
 d=uv(111,corners(p))-ref
 print('plate',np.round(p,5),'foot shift',np.linalg.norm(p[:2]-centroid))
 print('corner RMS',np.sqrt(np.mean(np.sum(d*d,axis=1))),'max',np.max(np.linalg.norm(d,axis=1)))
 print('corners',np.round(uv(111,corners(p)),1))
 assert np.linalg.norm(p[:2]-centroid)<.45 and np.max(np.linalg.norm(d,axis=1))<12.
 return list(np.round(p,6))

lamps=np.array([[509,2449,573,2664],
 [799,2446,915,2643],
 [1105,2440,1187,2623],
 [477,2353,532,2538],
 [1443,2344,1378,2533],
 [980,2209,847,2409],
 [1054,2208,921,2414]],float)
def restaurant(out):
 atlas=np.zeros((1024,768,3),np.uint8)
 zones={}
 def rect(key,x,y,k,w,h,*quad):
  # strip() stores the bottom edge first.
  colour=strip(k,w,h,*quad)[::-1]
  x1=x+w;y1=y+h
  assert x>=4 and y>=4 and x1<=764 and y1<=1020 and not atlas[y:y1,x:x1].any()
  atlas[y-3:y1+3,x-3:x1+3]=cv2.copyMakeBorder(colour,3,3,3,3,cv2.BORDER_REPLICATE)
  zones[key]=[x,y,w,h]
 rect('meter',7,6,111,214,302,(61,2127),(164,2126),(168,2457),(68,2493))
 rect('hours',7,317,111,214,208,(66,2508),(171,2466),(176,2687),(70,2758))
 rect('zone',7,535,111,214,69,(70,2774),(176,2702),(178,2768),(72,2847))
 # The outermost sash was blanked in the 2008 lower-wall mask.
 rect('fifth',242,6,111,167,325,(37,1818),(164,1817),(163,2062),(35,2064))
 rect('sixth',420,6,111,167,325,(297,1809),(426,1807),(424,2058),(295,2060))
 rect('plat',602,6,112,130,135,(966,2493),(993,2493),(992,2519),(966,2520))
 rect('blue',602,152,112,130,113,(968,2524),(987,2524),(987,2539),(968,2538))
 rect('bill',246,353,112,98,226,(723,2456),(773,2456),(772,2602),(719,2602))
 rect('chalk',357,353,112,166,92,(627,2567),(706,2566),(706,2600),(627,2600))
 rect('oak',357,462,111,182,104,(877,2363),(941,2364),(941,2403),(877,2404))
 rect('mat',551,353,111,118,217,(881,2536),(907,2536),(903,2575),(881,2575))
 rect('pine',605,585,112,129,162,(476,2608),(507,2600),(535,2706),(474,2699))
 rect('wicker',245,595,112,126,121,(171,2832),(190,2830),(180,2854),(164,2859))
 rect('paper',385,595,112,92,119,(764,2641),(790,2637),(800,2665),(778,2670))
 rect('menu',486,595,111,92,64,(728,2370),(762,2371),(763,2406),(728,2406))
 rect('grille',7,619,111,158,120,(896,2396),(938,2396),(938,2422),(896,2422))
 rect('table',607,293,111,142,43,(806,2460),(834,2460),(834,2478),(806,2478))
 rect('slat',682,352,111,76,30,(737,2448),(780,2445),(780,2451),(737,2453))
 # 262/9. V111 and S117 show the same lit door. The 2015 sign is
 # cropped from S9 (V172), above the heads of the pedestrians.
 rect('oak9',7,781,117,102,192,(1291,1293),(1325,1293),(1324,1336),(1291,1335))
 rect('case9',120,781,117,115,101,(1344,1321),(1378,1321),(1377,1346),(1344,1345))
 rect('menu9',247,781,117,121,113,(1392,1319),(1425,1317),(1425,1344),(1392,1344))
 rect('paper9',382,781,117,97,128,(1484,1283),(1502,1283),(1504,1320),(1484,1320))
 rect('pane9',496,781,117,111,131,(1332,1293),(1379,1293),(1379,1318),(1332,1318))
 rect('name9',618,781,172,136,57,(1377,1455),(1442,1454),(1442,1470),(1377,1470))
 rect('arch9',619,851,172,129,74,(1438,1416),(1454,1417),(1456,1430),(1438,1427))
 rect('linen9',121,913,117,122,87,(998,1412),(1009,1410),(1008,1431),(995,1432))
 rect('green9',253,921,117,111,73,(997,1399),(1006,1396),(1008,1405),(997,1406))
 rect('side9',389,929,117,116,74,(1339,1263),(1354,1262),(1355,1284),(1338,1285))
 obs=along(lamps)
 print('lamps, trees, inner bulbs',obs.round(4))
 # Share the same railing line and space the three uprights evenly.
 q=obs[:3,:3]
 axis=(q[2]-q[0])*.5
 q[:]=q.mean(0)+np.outer([-1,0,1],axis)
 points=obs[:,:3].round(5)
 estimates=np.hstack([uv(k,world(points))for k in [111,112]])
 print('pair errors, source width 1920:',np.round(np.linalg.norm((estimates-lamps).reshape(len(points),2,2),axis=2),2))
 assert cv2.imwrite(str(out/'shop.webp'),atlas,[cv2.IMWRITE_WEBP_QUALITY,96])
 (out/'shop.json').write_text(json.dumps({'zones':zones,'points':points.tolist(),'board':post()},
     ensure_ascii=False,indent=1)+'\n')

if __name__=='__main__':
 import argparse
 ap=argparse.ArgumentParser()
 ap.add_argument('--out',type=Path,default=folder)
 args=ap.parse_args()
 folder.mkdir(parents=True,exist_ok=True)
 write_vine(args.out)
 restaurant(args.out)
