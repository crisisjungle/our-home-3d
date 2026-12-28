"""Western and northern pavements at Malostranské náměstí, IPR Praha.
Also clips the SW return at the two Hartig and Pod Třemi korunami entrances.

In the same external folder as quad_fit.py. ZPS at ../zps and Q1/24/30
at ../profes. Use --fetch for the initial IPR 2023 survey. The walk is
a registered layer on existing terrain, including the adjusted grade of
the west portal. The eastern public forecourt is a void in ZPS_OPL. Use
the closed perimeter between the surveyed kerbs, not the building eaves.
"""
from pathlib import Path
import sys,os,argparse,struct,zlib,json
import numpy as np
import shapely as sh
import cv2
from road import clip,rows,Patch,im8,DATA
from tiles import readMesh
from sections import fetch
from professed import camera,center,project,folder
BBOX=(-682.,-242.,-513.7,-126.)
# IPR 2009 registers one elevated point in the middle of the seasonal
# restaurant deck. Interpolate to the roadway, using the two neighbouring
# kerbstone levels of 100021799421 and the grade observable on their east.
# Correct the six low pavement stations along the restaurant door in
# the same operation. Retain the old outline and all the kerbs themselves.
levels=[[-638.75,-136.25,17.12,16.154],[-642.5,-130.6,16.08,16.482],
        [-642.45,-131,16.08,16.478],[-640.25,-130.85,16.08,16.324],
        [-640.25,-130.5,16.08,16.324],[-639.4,-130.5,16.08,16.269],
        [-639.35,-130.85,16.08,16.265]]
# The old DTM contains a 15 to 16 cm ledge that terminates at the
# traffic islands. The middle run is now part of OPL 1000423761736.
# Preserve the actual islands on either end. The four selected upper
# vertices follow the adjacent lower edge + 2 or 3 mm for the crown.
# Do not merge the two sides of vertical DTM faces into zero triangles.
carriageway=[[-641.2,-183.35,18.23,18.073],[-640.6,-180.85,18.12,17.962],
   [-641.25,-160.55,17.30,17.142],[-640.8,-159.9,17.21,17.052]]
levels.extend(carriageway)

out=Path('quad')

def capture():
 b=readMesh(16,out/'lanes.json')
 try:
  rgb,Y,valid=b.overhead(-682,-242,.025,6720,3720)
 finally:b.close()
 cv2.imwrite(str(out/'streets.png'),rgb)
 np.savez_compressed(out/'streets.npz',y=Y,v=valid)
 cv2.imwrite(str(out/'district.jpg'),cv2.resize(rgb,(1344,744),interpolation=cv2.INTER_AREA),[1,96])

def west_grade(t):
 # Repeat exactly the terrain adjustment in westgate/grade.js before
 # clipping. Grading just the new vertices changes the triangulation.
 co=np.cos(np.deg2rad(1.65));si=np.sin(np.deg2rad(1.65))
 def lift(a):
  x,y,z=a.transpose(2,0,1)
  for X,Z,Y,H in levels:
   pick=(abs(x-X)<.001)&(abs(z-Z)<.001)&(abs(y-Y)<.001)
   assert np.count_nonzero(pick)>0
   y[pick]=H
  u=(z+163.36)*co-(x+625.27)*si
  d=(-625.27-x)*co+(-163.36-z)*si
  ok=(x>=-634)&(x<=-621)&(z>=-181)&(z<=-146)&(abs(u)<=16.2)&(d>=-3.4)&(d<=6.25)
  h=17.066-.046*u-.169*np.clip((-u-4)/4,0,1)
  y[ok]+=(np.minimum(h-y,0)*np.minimum(np.minimum(6.25-d,16.2-abs(u)),1))[ok]
 lift(t.raw);lift(t.points)
 p=t.points
 normal=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
 t.dy=-normal[:,[0,2]]/normal[:,1:2]
 t.intercept=p[:,0,1]-np.sum(t.uv[:,0]*t.dy,axis=1)
 return t

def sheets():
 here=Path.cwd()
 os.chdir('..')
 try:
  area=sh.box(*BBOX)
  parts={int(i):(k,sh.force_2d(g)&area) for k,i,g,_ in rows('OPL',BBOX)}
 finally:os.chdir(here)
 def take(*ids):return sh.union_all([parts[i][1]for i in ids])
 pavement=take(1000423761736,1000418757936,1000417664668)
 sw=sh.box(-674.734,-148.244,-627.8,-128.452)
 mask=sh.box(-680.85,-239.6,-514.86,-148.244)|sw
 fill=area-sh.union_all([g for k,g in parts.values()])
 court=next(p for p in sh.get_parts(fill) if p.contains(sh.Point(-543.,-202.)))
 assert 1628<court.area<1633
 # Avoid overlap with the previously clipped western tram platform
 # (mala_floor.py) and the stop outside Tomášská.
 tram=sh.Polygon([(-522,-221.6),(-500.8,-219.1),(-500,-174),(-510,-142),
        (-531,-141),(-528,-154),(-525,-174),(-517.22,-175.94),(-515.7,-186.9),(-513.72,-210)])
 w=take(1000423769731)-tram
 w=w&sh.Polygon([(-656,-240),(-511,-240),(-511,-179),(-524,-175),
                    (-536,-174),(-553.9,-182),(-562,-181.56),(-569,-180),
                    (-604,-180),(-604,-148.244),(-656,-148.244)])
 wb=take(1000423761710,1000423761644,1000423769730,1000262664969,1000423761622,1000419349346)
 pedestal=take(1000423761666)
 islet=take(1000423761623)
 # Extend the same stone under the stepped 33-point foundation. Tiny
 # survey and render offsets must not uncover the overhead photograph.
 pedestal=sh.Polygon(pedestal.exterior)
 # Footings on the older IPR mesh and the OPL boundaries differ by
 # up to 1.2 m. Fill under the wall instead of exposing roof pixels.
 mortar=sh.union_all([w,wb,pedestal,islet,take(1000423769731)&sw,
  sh.Polygon([(-665.61,-149.31),(-662.687,-149.31),(-661.89,-134.72),
    (-642.58,-132.19),(-632.82,-134.63),(-632.32,-129.91),(-666.749,-132.069)]),
  sh.Polygon([(-631,-227),(-624.92,-227),(-624.99,-181.2),(-629.,-181.2)]),
  sh.Polygon([(-561.25,-222),(-558,-222),(-558,-183.6),(-561.56,-182.1)]),
  sh.Polygon([(-625.8,-231),(-586,-229),(-559,-227),(-559,-224.7),
              (-594,-225),(-595,-227.4),(-625.8,-227.85)]),
  sh.box(-631.65,-179.45,-627.13,-150),
  sh.Polygon([(-555.,-187.6),(-558.5,-185.25),(-559.8,-185.7),(-560.53,-191.63),(-559.54,-194.33)])])
 walk=(mortar&mask)-pavement-court
 road=(pavement&mask)-sh.box(-608,-177,-509,-148.)
 # Northern and western public sidewalks carry separate bands of setts.
 panels=walk&sh.union_all([sh.box(-635.76,-224.92,-624.,-148.244),
   sh.box(-674.,-225.,-656.,-128.452),sh.box(-656.1,-134.574,-632.511,-128.45),sh.box(-668.3,-240.,-572.8,-232.92)])
 border=walk&pavement.buffer(.194,join_style='mitre')
 walk=walk-border
 ribbons=(panels-border)&walk
 # Inset in the island: retain the worn cross and lettering in their
 # measured south-facing orientation. The source is 40 px / metre.
 inlay=(walk&pedestal)&sh.box(-651.36,-196.56,-643.11,-190.)
 # Light double line at the east gate. Use points from the overhead
 # raster along the curve, not a rectangle extended across the court.
 def line(a,width):
  return sh.LineString(np.array(a)/40-[682,242]).buffer(width/2,cap_style='square',join_style='mitre')
 mark=sh.union_all([line([(5097,643),(5057,738),(5052,1050),(5045,1441),(5043,1601),(5041,1723),(5050,1782),
    (5064,1834),(5079,1873),(5098,1912),(5120,1944),(5166,2002),(5186,2025),
    (5122,2030),(5030,2039),(4969,2046),(4929,2049),(4888,2053)],.303),
  line([(5125,643),(5086,744),(5078,1050),(5073,1441),(5069,1601),(5069,1723),(5081,1782),
    (5098,1834),(5111,1873),(5132,1912),(5155,1944),(5196,2002),(5219,2025),(5256,2054),(5480,2181)],.241),
  line([(4888,2084),(5030,2073),(5122,2061),(5193,2055)],.182),
  line([(5006,2196),(5090,2207),(5193,2213),(5467,2233)],.286)])&walk
 # These masks are a disjoint partition, including visible kerb faces.
 plain=walk-ribbons-inlay-mark
 shape=[('road',road),('pavement',plain),('walk',ribbons),('court',court),
        ('rims',border),('inlay',inlay),('thread',mark)]
 for i,(key,g) in enumerate(shape):
  for l,h in shape[:i]:assert (g&h).area<.001,(key,l,(g&h).area)
 return shape

def build(terrain):
 (DATA/'lane_grade.json').write_text(json.dumps(levels,separators=(',',':'))+'\n')
 outbytes=[];total=0
 sheets0=sheets()
 # The steep edge strips extend right across several sheet boundaries.
 # Clip their true grade to the union only once. A second pass keeps
 # the vertical faces that have no area in the XZ projection.
 whole=sh.union_all([g for k,g in sheets0])
 walls=clip(terrain,whole,.32,np.inf)
 b=terrain.raw
 n=np.cross(b[:,1]-b[:,0],b[:,2]-b[:,0])
 zero=(abs(n[:,1])<=1.e-7)&(np.ptp(b[:,:,1],axis=1)>.013)
 vertical=b[zero&sh.contains_xy(whole.buffer(.001),b[:,:,0].mean(1),b[:,:,2].mean(1))]
 print('Sloped faces',len(walls),'vertical strips',len(vertical))
 for k,g in sheets0:
  p=clip(terrain,g)
  if k=='rims':
   p=np.concatenate([p,walls,vertical.astype('f4')])
  area=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])[:,1].sum()*.5
  total+=area
  assert np.isfinite(p).all() and len(p)>0
  print(k,len(p),round(float(area),2),'of',round(g.area,2),'m²')
  outbytes.extend([struct.pack('<I',len(p)),p.astype('<f4').tobytes()])
 assert abs(total-whole.area)<.81,(total,whole.area)
 raw=zlib.compress(b''.join(outbytes),9)
 print('Total',round(float(total),1),'m²',len(raw),'bytes')
 return raw

def orthoview(q,t,ppm=50,left=-671,near=-235,right=-657,far=-224):
 x,z=np.mgrid[left:right:1/ppm,near:far:1/ppm]
 u,v=np.mgrid[left:right+.161:.16,near:far+.161:.16]
 base=t.sample(np.stack([u,v],-1)).astype('f4')
 y=cv2.remap(base,np.stack([(z-near)/.16,(x-left)/.16],-1).astype('f4'),None,cv2.INTER_LINEAR)
 uv=project(q,np.c_[x.ravel(),y.ravel(),z.ravel()],center(30))
 im=cv2.imread(str(folder/'v30.jpg'))
 return cv2.remap(im,uv.astype('f4').reshape(x.shape+(2,)),None,cv2.INTER_CUBIC)
def drain(t,q):
 from scipy.optimize import least_squares
 # Q30 native pixels. Outer and inner edge of the metal drain and
 # the ends of its dividing bar. Fit on the 3D grade, not a flat image.
 rings=np.array([[340.8,649.9],[343.2,651.8],[351.8,653.6],[368.8,652.8],
   [379.7,650.4],[383.9,647.5],[372.0,643.3],[356.7,643.8],
   [345.3,649.9],[348.7,651.1],[355.4,652.5],[368.2,651.38],
   [376.1,650.13],[378.0,647.92],[371.7,645.6],[361.2,645.2],
   [356.7,643.8],[365.8,653.]])
 def invert(pair):
  def fun(v):
   x,z=v;y=t.sample(v)
   return project(q,np.array([[x,y,z]]),center(30))[0]-pair
  return least_squares(fun,[-665.195,-231.289]).x
 ground=np.stack(list(map(invert,rings)))
 def residual(vals):
  x,z,r,s=vals
  return np.linalg.norm(ground[:16]-[x,z],axis=1)-np.repeat([r,s],8)
 fit=least_squares(residual,[-665.2,-231.29,.379,.312],loss='soft_l1',f_scale=.035)
 direction=ground[-1]-ground[-2]
 axis=direction/np.linalg.norm(direction)
 print('Iron drain centre, radii, divider direction',fit.x.round(5),
       axis.round(5),'rms (m)',round(float(np.mean(fit.fun**2)**.5),4))
 return fit.x,axis,ground
def mosaic(q,t,tile):
 # Rectify the small dry grey paving just north of the gate, between
 # Q24's pale border and the wall return. Coordinate +U points north.
 u,v=np.meshgrid(np.linspace(-191.242,-191.792,151),np.linspace(-558.979,-557.396,389))
 du=np.linspace(u.min(),u.max(),11);dv=np.linspace(v.min(),v.max(),17)
 x,z=np.meshgrid(dv,du)
 y=t.sample(np.stack([x,z],-1)).astype('f4')
 y=cv2.resize(y.T,(u.shape[1],u.shape[0]),interpolation=cv2.INTER_LINEAR)[:,::-1]
 uv=project(q,np.stack([v,y,u],-1).reshape(-1,3),center(24))*2
 uv=uv.reshape(v.shape+(2,)).astype('f4')
 assert uv[:,:,0].max()<tile.shape[1]-2
 print('Q24 inset',uv[[0,0,-1,-1],[0,-1,-1,0]].round(1))
 return cv2.remap(tile,uv,None,cv2.INTER_CUBIC)
def metric(rgb):
 # The Q30 fan and drain are oblique. Reproject through the actual
 # grade and segregate the iron from repeating masonry. No white line,
 # pedestrian, shop or vehicle pixels enter the stone sample.
 t=Patch(BBOX)
 q=camera(30)[0]
 (x,z,r,s),axis,_=drain(t,q)
 assert np.allclose([x,z,r,s,*axis],[-665.12632,-231.20704,.33719,.24489,-.96841,-.24937],atol=.001)
 im=orthoview(q,t,130)
 def norm(a,mid,contrast):
  h=a.astype('f4')
  y=cv2.cvtColor(h,cv2.COLOR_BGR2GRAY)
  broad=cv2.GaussianBlur(y,(0,0),23)
  s=(y-broad)*contrast+.26*(h.mean(2)-np.mean(y))
  return im8((mid+s)[:,:,None]+.28*(h-y[:,:,None]))
 def crop(x,z,r,b):
  return im[round(z*2.6):round(b*2.6),round(x*2.6):round(r*2.6)]
 # Coordinates in the 50 px/m working frame. Use paired reflection
 # at the opposite edges, never repeat the single drain in a tile.
 fan=norm(crop(132,139,272,253),98,1.974)
 lid=norm(crop(161,266,214,319),89,1.32)
 # Registered 2 x 5 repeats on the western side. The diagonal
 # fundamentals in the 40px/m aerial are (0.780,0.788)/m and
 # (0.748,-0.764)/m. Recover the interlocking black & cream lozenges.
 g=cv2.cvtColor(rgb,cv2.COLOR_BGR2GRAY).astype('f4')
 v,u=np.mgrid[:514,:205]
 xx=2077+u*.5+v*.005; yy=1380+v*.5-u*.007
 chip=cv2.remap(g,np.stack([xx,yy],-1).astype('f4'),None,cv2.INTER_CUBIC)
 base=cv2.GaussianBlur(chip,(0,0),24)
 weave=im8(131+533*(chip-base)/np.maximum(8.,base))
 # Calvary panel. The 1882 text is historical evidence, not imposed
 # as type at this low source resolution.
 cut=g[1817:2071,1224:1558]
 base=cv2.GaussianBlur(cut,(0,0),17)
 cross=im8(112+346*(cut-base)/(base+4))
 cross=cv2.GaussianBlur(cross,(3,3),.51)
 # Bound the relief to the mosaic itself. The chains outside are 3D.
 j,i=np.mgrid[:cut.shape[0],:cut.shape[1]]
 w=np.clip((109-np.abs(j-139)-np.abs(i-161))*.14,0,1)
 cross=im8(112+w*(cross.astype(float)-112))
 # Small grey cubes on the right of the Q24 approach stripe.
 q24=cv2.imread(str(folder/'v24.jpg'))
 greyset=norm(mosaic(camera(24)[0],t,q24),102,1.019)
 for key,p in [('court',greyset),('fan',fan),('cover',lid),('woven',weave),('inset',cross)]:
  cv2.imwrite(str(DATA/(key+'.webp')),p,[cv2.IMWRITE_WEBP_QUALITY,96])
 print('Sample shapes',fan.shape,lid.shape,weave.shape,cross.shape)

def paint(rgb):
 # Whites and ochres on the 2023 square. Window the actual crosswalk,
 # bus stops, disability bays and hatchmarks in place, avoiding cars.
 g=cv2.cvtColor(rgb,cv2.COLOR_BGR2GRAY)
 mask=np.zeros_like(g)
 def path(a,k=255):cv2.fillPoly(mask,[np.array(a,'i4')],k)
 def box(a,b,c,d,k=255):path([(a,b),(a,d),(c,d),(c,b)],k)
 box(31,192,245,488)
 path([(475,524),(1055,499),(1032,606),(979,687),(558,709)])
 box(1457,486,1779,666)
 path([(495,696),(654,687),(686,978),(554,985)])
 path([(554,981),(700,964),(706,1020),(579,1129),(550,1111)],154)
 box(535,1120,714,1199,0)
 path([(580,1526),(698,1524),(728,1612),(552,1621),(567,1507)])
 path([(563,1439),(687,1433),(701,1541),(563,1545)])
 path([(661,2486),(820,2460),(836,2693),(671,2698)],174)
 path([(677,2695),(862,2692),(876,2907),(680,2917)])
 path([(1033,694),(1518,671),(1520,978),(1067,992)])
 path([(1269,955),(1538,954),(1540,1430),(1298,1428)])
 box(1354,1117,1405,1162,0)
 path([(1434,2986),(1627,2987),(1622,3464),(1442,3454)])
 path([(1376,3001),(1543,3004),(1527,3051),(1410,3011)])
 # Do not re-create the framing of vehicles or continuation of paint
 # that was occluded. Keep faded and worn areas in the original mask.
 box(1442,3208,1453,3244,0)
 box(820,1977,957,2084,0)
 box(1012,645,1065,734,0)
 box(1061,918,1179,980,0)
 box(1442,3200,1461,3454,0)
 box(0,1101,800,1412,0)
 grey=g.astype('f4')
 paper=cv2.blur(grey,(35,35))
 weight=grey/(paper+42)
 contrast=(grey-paper-10)/(23+.356*paper)
 alpha=np.minimum(np.clip((weight-.602)*2.65,0,1),np.clip(contrast,0,1))
 alpha=np.maximum(alpha,np.clip((grey-167)/54,0,1))
 alpha[mask==0]=0
 alpha[3350:,1430:1458]=0
 n,cc,stats,_=cv2.connectedComponentsWithStats(np.uint8(alpha>.214))
 alpha[stats[:,4][cc]<23]=0
 ink=im8(255*alpha[:3590,:1840])
 # A compact greyscale stencil is sampled only over the main roadway.
 assert np.count_nonzero(ink)>110000
 cv2.imwrite(str(DATA/'refuge.webp'),cv2.resize(ink,(1472,2872),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,95])
 cv2.imwrite(str(out/'paint.jpg'),cv2.resize(ink,(460,898),interpolation=cv2.INTER_AREA))
 print('Surviving paint',round(float(ink.sum()/255*.025**2),2),'m²')

if __name__=='__main__':
 p=argparse.ArgumentParser()
 p.add_argument('--fetch',action='store_true')
 p.add_argument('--surface',action='store_true')
 opt=p.parse_args()
 if opt.fetch:
  out.mkdir(exist_ok=True)
  fetch((-682,-242,-514,-149),out/'lanes.json')
 if not opt.surface:
  if not (out/'streets.png').is_file():capture()
  img=cv2.imread(str(out/'streets.png'))
  paint(img)
  metric(img)
 (DATA/'lanes.bin').write_bytes(build(west_grade(Patch(BBOX))))
