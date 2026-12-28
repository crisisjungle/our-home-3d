"""Fit sixteen vehicles in Jakub Hałun's 17 August 2019 view (CC BY-SA 4.0).
The orientation and marking reads are extracted at 1920 by 2888. Hidden
sides, wheelbases and colours are approximations. M and Q are held back.
Run after angles.py. The parking module supplies shared silhouettes and
the cylindrical atlas projection for reflections.
"""
from pathlib import Path
import sys,json,argparse
import numpy as np
from functools import lru_cache
from scipy.optimize import least_squares
from mala_terrain import Patch
from shapely import LineString,Polygon,Point
import shapely as sh
from mostecka_grade import NORTH_E,NORTH_W,SOUTH_C,SOUTH_W,SOUTH_B,SOUTH_E,ARC,painted
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'cupola'))
from parking import profiles,glass
q=next(v for v in json.loads((HERE/'angles.json').read_text()) if v['key']=='roof19')
q['w'],q['h']=q['frame']
eye=np.array(q['eye'])
forward=(np.array(q['target'])-eye)
forward/=np.linalg.norm(forward)
right=np.cross(forward,q['up'])
right/=np.linalg.norm(right)
down=np.cross(forward,right)
frame=np.stack([right,down,forward])
focal=q["h"]/np.tan(np.deg2rad(q['fov']/2))
principal=np.array([q["w"]*(1-q["hShift"]),q["h"]*(1-q["shift"])])
def project(xyz):
 cam=(xyz-eye)@frame.T
 return principal+cam[...,:2]*focal/cam[...,2:]
@lru_cache
def floor():return Patch((-560.,-172.,-378.,-73.))
def hit(uv,h=0.):
 src=np.asarray(uv)
 ray=np.concatenate([(src-principal)/focal,np.ones(src.shape[:-1]+(1,))],axis=-1)@frame
 t=(10+h-eye[1])/ray[...,1]
 for i in range(10):
  p=eye+t[...,None]*ray
  y=floor().sample(p[...,[0,2]])+h
  t=(y-eye[1])/ray[...,1]
 return eye+t[...,None]*ray
tips=[('L1',676,2676,1.49),('L2',824,2326,1.49),('L3',843,2257,1.65),('truck',897,2105,3.05),('L5',936,2074,1.48),('L6',933,2023,1.54),('L7',962,1975,1.45),('R1',1043,2317,1.52),('R2',1051,2262,1.54),('R3',1071,2093,1.52),('R4',1087,2022,1.57),('R5',1087,2002,1.54),('R6',1090,1946,1.54),('R7',1096,1919,1.53),('R8',1102,1894,1.52),('center',1008,2022,1.6),('beyond',1032,1806,1.56),('red',1032,1639,1.86)]
ink=painted()[1]
samples=[
 ('L1','wagon',(4.63,1.78,1.46),'17161b','',1,[('W-',651,2663),('W+',700,2660),('K-',632,2709),('K+',684,2709),('T-',623,2731),('T+',691,2732),('M',656,2749),('Z-',628,2741),('Z+',689,2741),('B-',619,2761),('B+',694,2763)]),
 ('L2','saloon',(4.65,1.79,1.43),'141217','',1,[('W-',800,2311),('W+',845,2312),('K-',791,2328),('K+',836,2328),('T-',785,2345),('T+',836,2347),('M',810,2362),('Z-',785,2356),('Z+',831,2355),('B-',780,2377),('B+',843,2377)]),
 ('L3','mpv',(4.44,1.78,1.69),'20334f','rail',1,[('W-',827,2245),('W+',858,2245),('K-',813,2267),('K+',854,2268),('T-',805,2286),('T+',858,2286),('M',826,2303),('Z+',858,2294),('B+',863,2311),('R+',876,2254)]),
 ('L4','tarpaulin',(6.72,2.27,3.20),'b5a18e','',1,[('C-',863,2079),('C+',928,2075),('U-',844,2128),('U+',915,2121),('O-',850,2193),('O+',917,2194),('V+',933,2150),('B-',850,2205),('B+',915,2206)]),
 ('L5','wagon',(4.52,1.77,1.49),'afaeb0','',1,[('W-',915,2070),('W+',934,2069),('K+',940,2088),('Z+',935,2105),('B+',936,2112),('A+',947,2096)]),
 ('L6','mpv',(4.49,1.82,1.75),'b9bbbd','',-1,[('W-',916,2034),('W+',951,2034),('K-',925,2015),('K+',954,2015),('G-',912,2053),('G+',954,2053),('X+',947,2066),('Q',932,2070),('F+',956,2077)]),
 ('L7','hatch',(4.18,1.75,1.45),'161a21','',1,[('W-',951,1967),('W+',976,1968),('K-',946,1976),('K+',971,1976),('T-',941,1989),('T+',974,1988),('Z-',943,1993),('Z+',970,1993),('M',957,1994),('B-',940,2003),('B+',978,2003)]),
 ('R1','hatch',(4.06,1.70,1.46),'9c1926','',1,[('W-',1022,2305),('W+',1069,2305),('K-',1019,2331),('K+',1061,2332),('T-',1011,2349),('T+',1060,2350),('M',1041,2357),('B-',1011,2371),('B+',1066,2372)]),
 ('R2','hatch',(3.61,1.64,1.46),'e0dee4','sky',1,[('W-',1035,2256),('W+',1068,2257),('K-',1034,2271),('K+',1072,2272),('T-',1032,2287),('T+',1073,2288),('M',1051,2301),('Z-',1030,2296),('Z+',1073,2296)]),
 ('R3','wagon',(4.58,1.79,1.51),'b0afb4','rail',1,[('W-',1058,2086),('W+',1087,2087),('K-',1056,2100),('K+',1086,2100),('T-',1052,2113),('T+',1087,2114),('Z-',1052,2118),('Z+',1087,2118),('M',1069,2120),('B-',1049,2130),('B+',1089,2131)]),
 ('R4','hatch',(3.62,1.66,1.43),'d6d4d3','canopy',-1,[('K-',1077,2017),('K+',1096,2017),('W-',1074,2025),('W+',1099,2025),('G-',1071,2042),('G+',1104,2042),('X+',1099,2050),('Q',1088,2057),('R+',1109,2039)]),
 ('R5','hatch',(4.08,1.70,1.46),'232127','',1,[('W-',1071,1998),('W+',1099,1998),('K-',1072,2009),('K+',1098,2010),('T-',1070,2020),('T+',1102,2022),('R+',1108,2004)]),
 ('R6','wagon',(4.58,1.82,1.54),'716e70','rail',1,[('W-',1076,1938),('W+',1102,1940),('K-',1076,1949),('K+',1101,1950),('T-',1073,1957),('T+',1102,1957),('Z-',1072,1963),('Z+',1104,1963),('M',1091,1965),('B-',1071,1974),('B+',1106,1975)]),
 ('R7','hatch',(4.20,1.78,1.44),'1a171b','',1,[('W-',1085,1911),('W+',1104,1912),('K-',1081,1920),('K+',1102,1921),('T-',1078,1929),('T+',1104,1928),('Z-',1078,1933),('Z+',1109,1933),('M',1093,1935)]),
 ('R8','saloon',(4.55,1.78,1.47),'bcbcbf','',1,[('W-',1089,1889),('W+',1113,1890),('K-',1087,1896),('K+',1110,1897),('T-',1084,1904),('T+',1112,1905),('Z-',1084,1908),('Z+',1112,1909),('M',1097,1910),('R+',1120,1897)]),
 ('L8','cross',(4.49,1.86,1.60),'dfdedd','canopy',-1,[('K-',1020,1798),('K+',1039,1799),('W-',1020,1808),('W+',1041,1808),('G-',1018,1817),('G+',1044,1817),('X-',1018,1824),('X+',1045,1824),('Q',1032,1832),('F-',1017,1833),('F+',1048,1833)])
]
def kerb(tag):
 if tag=='L8':return np.array(ARC[2:5])
 if tag[0]=='L':return np.array(SOUTH_B[1:5] if int(tag[1:])<=3 else SOUTH_C[1:5])
 return np.array(NORTH_E[9:13] if int(tag[1:])<=2 else NORTH_W[5:10])
class Pose:
 def __init__(self,data):
  self.tag,self.style,self.size,self.paint,self.flags,self.rev,marks=data
  self.shape=profiles.get(self.style,(.85,.78,-.91,-.99,.51,.59))
  front,wind,rest,back,belt,wheel=self.shape
  self.tip=np.array(tips[[a[0]for a in samples].index(self.tag)][1:3]) if self.tag!='L8' else np.array([1032,1806])
  self.height=self.size[2]
  u,v=self.tip
  self.orig=hit([u,v],self.height)[::2].copy()
  l,b,h=self.size
  r=.21*h if self.style!='tarpaulin' else .353
  self.radius=np.clip(r,.29,.368)
  kit={
    'F':(.984,.887,.191),'B':(-.982,.882,.176),'A':(wheel,.958,self.radius/h),'D':(-wheel,.956,self.radius/h),
    'X':(.95,.814,belt-.16),'Z':(-.967,.872,belt-.111),'M':(-1,0,belt-.17),'Q':(1,0,.285),
    'G':(front,.914,belt+.018),'W':(wind-.023,.705,.941),'K':(rest+.023,.705,.941),'T':(back,.878,belt+.065),'R':(front-.12,1.06,belt+.046),
    'C':(.575,.98,1.),'U':(-.993,.983,.97),'O':(-.983,.934,.267),'V':(.559,.96,.264)}
  self.keys=[m[0] for m in marks]
  self.img=np.array([m[1:]for m in marks])
  self.used=np.array([k not in ['M','Q'] for k in self.keys])
  self.scales=np.array([2.2 if k.startswith(('W','K')) else 2.9 if k.startswith(('X','Z','T','B','F')) else 4.2 for k in self.keys])
  if self.tag=='L5':self.scales*=1.8
  self.data=np.array([[a,k,c*(self.rev if key.endswith('+') else -self.rev)] for (key,*_), (a,c,k) in zip(marks,[kit[m[0][0]] for m in marks])])
  self.curve=kerb(self.tag)
  self.line=LineString(self.curve)
  self.n=1 if self.tag.startswith('R') else -1
  self.hint=self.line.project(Point(self.orig))
 def centre(self,station,dist):
  s=self.curve
  mid=np.array(self.line.interpolate(max(.001,station)).coords[0])
  t=np.array(self.line.interpolate(min(self.line.length,station+.31)).coords[0])-np.array(self.line.interpolate(max(.001,station-.31)).coords[0])
  t=t/np.linalg.norm(t)
  n=self.n*np.array([-t[1],t[0]])
  a=np.arctan2(t[1],t[0])-(np.pi if self.rev==1 else 0)
  return mid+n*dist,a
 def fit(self):
  w0=np.array([[-1,-1],[-1,1],[1,1],[1,-1]])
  def predict(t):
   along,gap,da,dl,db,dh=t
   l,b,h=np.array(self.size)+[dl,db,dh]
   xz,ang=self.centre(along,b/2+gap)
   a=ang+da
   c,s=np.cos(a),np.sin(a)
   basis=np.array([[c,s],[-s,c]])
   contacts=w0*[l*.5*self.shape[-1],b*.435]
   heights=floor().sample(contacts@basis+xz)
   slope=heights@contacts/(contacts**2).sum(axis=0)
   uv=self.data[:,[0,2]]*[l*.5,b*.5]
   p=uv@basis+xz
   q=np.c_[p[:,0],heights.mean()+uv@slope+self.data[:,1]*h,p[:,1]]
   self.pose=[*xz,a,l,b,h,self.radius,heights.mean(),*slope]
   self.world=q
   self.poly=Polygon(w0*[l*.5,b*.5]@basis+xz)
   self.points=contacts@basis+xz
   self.heights=heights
   self.res=project(q)-self.img
   return self.res
  last=self.tag=='L8'
  def err(t):
   image=predict(t)
   a,g,d,l,b,h=t
   dist=sh.distance(sh.points(self.points),ink)
   clearance=np.minimum(dist-.134,0)/.018
   target=(g-.96)/.32 if last else (g-.197)/.116
   angle=d/(.13 if last else .026)
   return np.r_[(image/self.scales[:,None])[self.used].ravel(),target,angle,l/.191,b/.065,h/.06, min(0,self.line.distance(self.poly)-.166)/.012,clearance]
  seed=[self.hint,.17,0,0,0,0]
  low=[max(0,self.hint-5.),.065,-.21 if last else -.075,-.31,-.102,-.092]
  high=[min(self.line.length,self.hint+5),1.75 if last else .52,.21 if last else .075,.34,.124,.11]
  starts=[seed]
  if self.tag in ['L2','L3','L4','L5','R4','R5']:
   for dx in [-.26,.26]:
    starts.append([seed[0]+dx,.28,0,0,0,0])
  trials=[least_squares(err,s,bounds=(low,high),max_nfev=120,loss='linear')for s in starts]
  fit=min(trials,key=lambda a:a.cost)
  self.loss=err
  self.bounds=(low,high)
  self.vars=fit.x
  predict(fit.x)
  return self
 def report(self):
  print(self.tag,self.style,'pose',np.round(self.pose[:6],3),'clearance',round(self.poly.distance(self.line),3),'RMS',round((np.mean(np.sum(self.res**2,1)))**.5,2),'err',self.res.mean(0).round(1))
  print(' ',','.join(key+str(list(map(int,np.round([x,y]))))for key,(x,y) in zip(self.keys,self.res)))
def fit():
 rows=[Pose(m).fit() for m in samples]
 # The white and charcoal compact cars overlap in image space. Solve
 # together, leaving the observed gap for their rear bumpers.
 p,q=rows[10:12]
 assert [p.tag,q.tag]==['R4','R5']
 def clearance(t):
  a=p.loss(t[:6])
  b=q.loss(t[6:])
  tangent=np.array([.959,.282])
  gap=(np.array(p.poly.exterior.coords)@tangent).min()-(np.array(q.poly.exterior.coords)@tangent).max()
  return np.r_[a,b,min(0,gap-.346)/.016]
 lm=least_squares(clearance,np.r_[p.vars,q.vars],bounds=[np.r_[a,b]for a,b in zip(p.bounds,q.bounds)])
 clearance(lm.x)
 white=painted()[1]
 for i,p in enumerate(rows):
  p.report()
  print('contact',p.tag,np.round(sh.distance(sh.points(p.points),ink),2))
  for q in rows[:i]:
   if q.poly.distance(p.poly)<.54:print(' GAP',p.tag,q.tag,round(q.poly.distance(p.poly),3),'intersect',round(q.poly.intersection(p.poly).area,4))
  if p.poly.intersects(white):print(' PAINT',p.tag,round(p.poly.intersection(white).area,3))
 assert min(p.poly.distance(q.poly) for i,p in enumerate(rows) for q in rows[:i])>.28
 assert min(p.poly.distance(p.line) for p in rows)>.095
 assert min(float(np.min(sh.distance(sh.points(p.points),ink))) for p in rows)>.118
 for mode in [True,False]:
  errors=np.concatenate([p.res[p.used==mode] for p in rows])
  print(len(errors),'marks' if mode else 'checks','raw RMS',np.sqrt(np.mean(np.sum(errors**2,1))).round(3))
 return rows
def emit(rows,target):
 data=[]
 for p in rows:
  data.append(dict(tag='V0'+p.tag,ref=0,p=p.style,shape=p.shape,pose=np.round(p.pose,5).tolist(),near=p.rev,paint=p.paint,flags=p.flags))
 target.write_text(json.dumps(data,indent=1)+'\n')
 shapes={p.tag:np.array(p.poly.exterior.coords).round(5).tolist()for p in rows}
 (target.parent/'bodies.json').write_text(json.dumps(shapes,indent=1)+'\n')

if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('folder',type=Path)
 parser.add_argument('--glass',action='store_true')
 args=parser.parse_args()
 args.folder.mkdir(parents=True,exist_ok=True)
 if args.glass:
  glass(args.folder,n=204,source=args.folder/'probes',name='park19.webp')
 else:
  emit(fit(),args.folder/'park19.json')
  # The floor sampler covers the cars. Reflection cameras need a wider
  # ground strip for the adjoining houses and roads inside all six views.
  triangles=Patch((-560.,-172.,-306.,-48.)).points
  (args.folder/'grade.json').write_text(json.dumps(triangles.tolist()))
