"""Place only parked vehicles visible in the Malostranské náměstí plates.
Run in the same working directory as winter.py. Measurements are in
the source photograph at a width of 1920, not the resized comparison.
Lengths, tyre diameters, hidden surfaces and profiles are estimates.
No make, registration number or occupant is encoded by this inventory.
"""
from winter import pose,hit,work,project,photo,center
from pathlib import Path
from scipy.optimize import least_squares
import json,numpy as np,argparse,cv2
from shapely import Polygon
from functools import lru_cache
C=Path("quad/parking")
# family: shin, start and end of roof, rear deck, belt, wheelbase/L
# axial values as multiples of the half-length, heights relative to roof
profiles={
 'saloon':(.432,.115,-.363,-.766,.589,.592),
 'hatch':(.47,.096,-.621,-.89,.596,.63),
 'wagon':(.45,.14,-.677,-.935,.594,.59),
 'sport':(.414,.054,-.408,-.718,.614,.615),
 'mpv':(.635,.233,-.718,-.938,.568,.628),
 'cross':(.468,.128,-.526,-.853,.619,.596),
 'bus':(.804,.613,-.81,-.978,.509,.625),
 'panel':(.53,.242,-.86,-.976,.491,.61)
}
bays={
 'S1':(-648.488,-137.201),'S2':(-645.231,-137.118),'S3':(-642.068,-136.878),
 'S4':(-638.897,-136.741),'S9':(-651.729,-136.618),
 'U2':(-644.541,-161.18),'U3':(-643.71,-164.227),'U4':(-642.937,-166.953),
 'R1':(-644.489,-213.797),'R2':(-646.902,-218.097),'R3':(-648.604,-220.743),
 'E1':(-642.038,-182.819),'E2':(-642.123,-180.055),'E3':(-642.271,-177.328),
 'E4':(-642.136,-174.736),'E5':(-641.827,-172.092),'E6':(-641.464,-169.572),
 'E7':(-641.858,-166.983),'E8':(-641.649,-164.44),'E9':(-642.156,-161.422),
 'E10':(-641.016,-158.627)
}
class Vehicle:
 def __init__(self,k,tag,style,size,direction,near,tone,marks,flags='',at=None):
  L,B,H=size
  self.k,self.name,self.style,self.size,self.near,self.tone,self.flags=k,tag,style,size,near,tone,flags
  self.angle=np.radians(direction)
  front,wind,rest,back,belt,b=profiles[style]
  self.profile=profiles[style]
  r=np.clip(H*.21,.29,.373)
  if style=='panel':r=.308
  if style=='bus':r=.35
  self.radius=r
  # F/B low corners. A,D wheel hubs. X/Z lamps. G,W windscreen
  # threshold and header. K,T rear light. M tail or grille centre.
  self.at={
   'F':(.966,.827,.24),'B':(-.973,.856,.242),'A':(b,.956,r/H),'D':(-b,.956,r/H),
   'X':(.941,.837,.413),'Z':(-.952,.879,belt-.104),
   'G':(front,.938,belt),'W':(wind,.747,.967),'K':(rest,.746,.971),'T':(back,.94,belt+.055),
   'E':(-.987,.87,belt-.016),'M':(-1,0,belt-.201),'Q':(1,0,.286),
   'N':(-.204,.14,1.),'P':(.996,.13,belt-.056),'J':(-.735,.197,belt+.062),
   'R':(front-.127,1.09,belt+.051),'S':(-.12,.973,belt+.023),
   'U':(-.193,.925,.21),'Y':(-.135,.942,belt)
  }
  uv=[];self.data=[];self.order=[]
  for key,x,y in marks:
   a,c,d=self.at[key[0]]
   shift=key[1:]
   v=0 if '0'in shift else -1 if '-'in shift else 1
   self.order.append(key);uv.append([x,y]);self.data.append([a*.5*L,d*H,v*c*near*B*.5])
  self.data=np.array(self.data);self.uv=np.array(uv)
  self.heading=direction
  # Set pitches along the street before refining image residuals. The
  # point measured under the nearest tyre is often hidden under snow.
  self.hint=bays.get(tag,at)
 def unit(self,a):
  c,s=np.cos(a),np.sin(a)
  return np.array([[c,s],[-s,c]])
 def grade(self,xz):
  return work().sample(xz)
 def solve(self):
  k=self.k
  f=self.data
  if self.hint is None:
   i=f[:,1].argmin()
   seed=hit(k,[self.uv[i]],f[i,1])[0,[0,2]]
   origin=seed-f[i,[0,2]]@self.unit(self.angle)
  else:origin=np.array(self.hint,dtype=float)
  l,b,h=self.size
  boot=np.array([[-1,-1],[-1,1],[1,1],[1,-1]])*[l*.5,self.size[1]*.5]
  xy=boot*[self.profile[-1],.906]
  samples=xy@self.unit(self.angle)+origin
  def position(t,save=False):
   x,z,a,g,w,y=t
   basis=self.unit(a)
   planar=xy*[g,w]
   samples=planar@basis+[x,z]
   heights=self.grade(samples)
   slope=heights@planar/(planar**2).sum(axis=0)
   body=f[:,[0,2]]*[g,w]
   mp=body@basis+[x,z]
   q=np.c_[mp[:,0],heights.mean()+body@slope+f[:,1]*y,mp[:,1]]
   if save:
    self.xyz=q
    self.polygon=Polygon(boot*[g,w]@basis+[x,z])
    self.result=[x,z,a,l*g,b*w,h*y,self.radius*y,heights.mean(),*slope]
    self.wheel=float(np.max(abs(heights-heights.mean()-planar@slope)))
   return project(pose(k),q,center(k))*2
  # Pixel spread of the landmark in this particular view
  def objective(t):
   x,z,a,g,w,y=t
   image=position(t)-self.uv
   penalties=[(a-self.angle)/(.054 if k==132 else .057 if self.name in bays else .129),(g-1)/.054,(w-1)/.052,(y-1)/.052]
   if self.hint is not None:
    penalties.extend((np.array([x,z])-origin)/([.273,.111] if self.name in bays and k!=134 else [.091,.185] if self.name in bays else .31))
   return np.r_[(image/noise).ravel(),penalties]
  noise=3.3+np.ptp(self.uv[:,0])*.021 + (4 if k==132 else 0)
  self.noise=noise
  ini=np.array([*origin,self.angle,1.,1.,1.])
  res=least_squares(objective,ini,max_nfev=116,loss='linear' if self.name in bays else 'soft_l1',
    bounds=(ini-[12.,12.,.396,.113,.095,.121],ini+[12.,12.,.396,.113,.095,.121]))
  self.pred=position(res.x,True)
  self.gaps=self.pred-self.uv
  self.rms=np.sqrt((self.gaps**2).sum(axis=1).mean())
  self.pack=dict(tag=self.name,ref=k,p=self.style,shape=self.profile,
                 pose=np.array(self.result).round(5).tolist(),near=self.near,paint=self.tone,flags=self.flags)
  return self
def records():
 v=[]
 def car(*args,**kwargs):
  v.append(Vehicle(*args,**kwargs))
 # North street. V133 looks obliquely down a row, from the east.
 car(133,'R1','hatch',(4.24,1.765,1.48),-7,-1,'971024',[
    ('Q',521,1085),('A',607,1086),('D',804,1065),('G',641,1029),
    ('W',683,987),('K',762,982),('T',813,1010),('E',833,1025),('N',705,977)
 ],'bonnet')
 car(133,'R2','wagon',(4.595,1.774,1.44),-4,-1,'181821',[
    ('F',856,1103),('Q',806,1089),('A',951,1090),('G',998,1019),
    ('W',1061,963),('N',1106,947),('X',865,1059),
 ],'rail',at=(-646.544,-217.36))
 car(133,'R3','saloon',(4.47,1.74,1.434),175,1,'b0b4bb',[
    ('B',1171,1085),('Z',1194,1026),('E',1175,1003),('M',1124,1032),
    ('K',1314,947),('N',1306,931),('G',1466,989),('A',1524,1056),('D',1288,1076),
    ('T',1217,1000),('R',1467,983)
 ],'patch')
 car(133,'R4','saloon',(4.42,1.703,1.423),84,-1,'dedfcf',[
    ('E',1636,946),('Z',1618,962),('N',1572,921),('K',1567,932),
    ('M',1663,960),('B',1637,997)
 ],at=(-658.31,-214.25))
 car(133,'R5','mpv',(4.22,1.72,1.628),-3,-1,'192532',[
    ('F',1716,993),('A',1761,999),('G',1806,939),('W',1864,895),
    ('X',1731,970),('N',1911,884)
 ],'rail',at=(-657.91,-219.64))
 car(133,'R6','saloon',(4.46,1.736,1.407),175,1,'822331',[
    ('B',175,1044),('Z',165,1034),('N',246,991),('D',196,1057),
    ('A',322,1041),('E',149,1036),('F',341,1045)
 ],'drift')
 # V132. The near row is on the eastern half of the square.
 car(132,'E1','hatch',(4.005,1.685,1.434),-3,-1,'183055',[
   ('Q',1859,1070),('X-',1829,1041),('P',1863,1040),('G-',1864,1001),('W-',1916,963)
 ],at=(-641.942,-184.18))
 car(132,'E2','saloon',(4.48,1.74,1.448),2,-1,'b1b1b1',[
   ('Q',1585,1058),('X',1618,1049),('A',1706,1095),
   ('R',1759,1014),('N',1813,929),('W',1764,953),('G',1699,1017)
 ],'drift')
 car(132,'E3','hatch',(4.014,1.66,1.47),178,1,'b9b9c1',[
   ('M',1440,1041),('Z',1484,1040),('B',1487,1075),
   ('D',1533,1084),('K',1545,978),('N',1586,967),('T',1503,1018)
 ],at=(-642.017,-176.42))
 car(132,'E4','wagon',(4.51,1.745,1.466),178,1,'dad9d4',[
   ('M',1272,1030),('Z',1300,1036),('D',1365,1079),('K',1356,983),
   ('N',1403,967),('T',1319,1015),('S',1381,1019)
 ],'rail band')
 car(132,'E5','hatch',(4.093,1.752,1.521),177,1,'868a89',[
   ('M',1154,1043),('Z',1181,1036),('B',1188,1071),('D',1214,1078),
   ('K',1214,988),('N',1259,980),('T',1187,1027)
 ])
 car(132,'E6','wagon',(4.375,1.737,1.462),181,1,'1f2230',[
   ('M',1034,1047),('Z',1070,1041),('B',1062,1072),('D',1119,1078),
   ('K',1088,996),('S',1146,1023),('T',1057,1028)
 ],'rail roofbox')
 car(132,'E7','hatch',(4.155,1.746,1.465),-5,-1,'19202b',[
   ('Q',977,1071),('X',1007,1054),('F',1003,1077),('P',986,1053),('G',1054,1032)
 ],at=(-643.933,-166.169))
 car(132,'E8','mpv',(4.16,1.71,1.586),-7,-1,'b5acaa',[
   ('Q',914,1070),('F',941,1074),('P',925,1055),('N',1048,970),('G',985,1018)
 ],'drift')
 car(132,'E9','panel',(4.157,1.69,1.82),183,1,'8199ad',[
   ('M',878,1033),('B',903,1062),('Z',897,1036),('K',912,980),('N',962,971),
   ('G',1009,1021),('T',894,1023)
 ],'glass')
 car(132,'E10','bus',(4.84,1.915,1.955),-10,-1,'374e6b',[
   ('F',823,1062),('P',790,1042),('N',842,975),('G',801,1023),
   ('W',814,981)
 ],'light')
 # V134. Outbound parked vehicles south of the abbey and perpendicular
 # bays by the inn. Neither the moving cars nor the tram are parked here.
 car(134,'S1','saloon',(4.737,1.79,1.437),89,1,'557594',[
    ('B',1395,2164),('Z',1383,2105),('E',1378,2063),('M',1356,2098),
    ('D',1582,2190),('K',1648,1991),('N',1705,1976),('T',1574,2056),
    ('B-',1337,2140)
 ])
 car(134,'S2','sport',(4.662,1.802,1.45),92,1,'19212b',[
    ('B',1252,2116),('Z',1264,2052),('M',1223,2066),('E',1259,2032),
    ('N',1488,1956),('K',1472,1976),('T',1412,2023)
 ])
 car(134,'S3','wagon',(4.538,1.767,1.475),88,1,'a79f91',[
    ('M',1208,2045),('Z',1232,2025),('T',1254,2009),('K',1322,1964),
    ('N',1372,1949),('B',1228,2093)
 ],'rail')
 car(134,'S4','cross',(4.927,1.95,1.712),91,1,'761c22',[
    ('E',1106,1986),('M',1085,2009),('B',1138,2067),('Z',1156,2005),
    ('K',1209,1935),('N',1225,1920),('T',1178,1974),('G',1342,1958)
 ],'rail')
 car(134,'S5','hatch',(3.902,1.604,1.404),1,-1,'821728',[
    ('Z',992,2019),('E',978,1991),('K',1005,1951),('B',983,2058),('D',987,2056)
 ],'patch',at=(-634.22,-139.76))
 car(134,'S6','panel',(4.18,1.653,1.837),3,1,'d6d9d1',[
    ('M',553,1990),('Z',610,1982),('Z-',497,1981),('K',601,1902),('K-',515,1901),('N',577,1891),
    ('B',605,2024),('A',679,2023),('D',631,2025),('X',684,1990)
 ])
 car(134,'S7','hatch',(4.045,1.745,1.519),-87,-1,'607a8a',[
    ('Z',776,1968),('M',769,1975),('D',716,1998),('B',763,2001),
    ('N',691,1924),('K',714,1930),('T',755,1960)
 ],'light',at=(-622.65,-142.58))
 car(134,'S8','bus',(5.454,1.915,2.211),-87,-1,'ada9a0',[
    ('K',761,1889),('K-',782,1893),('N',702,1881),('W',654,1889),('Z',787,1954),
    ('B',785,1975),('T',776,1952)
 ],'light',at=(-618.15,-142.39))
 car(134,'S9','wagon',(4.49,1.77,1.499),90,1,'989584',[
    ('E',1731,2077),('M',1728,2119),('B',1754,2178),('Z',1803,2113),('K',1877,1962),
    ('T',1835,2073),('N',1903,1938)
 ],'rail patch')
 # Summer V149. Bay ends in the left foreground give width, the
 # western vanishing line and three kerbs constrain the row.
 car(149,'U1','wagon',(4.768,1.831,1.562),-4,1,'1e3348',[
    ('N',87,916),('W',150,934),('G',243,1046),('R',146,1026),('P',578,1064),
    ('G-',465,1021),('W-',310,941)
 ],'rail',at=(-643.296,-159.085))
 car(149,'U2','mpv',(4.514,1.88,1.665),181,-1,'315679',[
    ('Z',664,1017),('M',733,1022),('E',688,1008),('B',694,1072),('T',627,987),
    ('N',550,923),('K',610,942),('W',424,941),('Y',490,989),('Z-',747,1014)
 ],'rail')
 car(149,'U3','cross',(4.62,1.862,1.687),179,-1,'425779',[
    ('M',924,987),('Z',895,971),('D',839,1029),('E',907,966),('B',904,1024),
    ('N',802,915),('K',805,929),('T',855,965)
 ],'rail')
 car(149,'U4','mpv',(4.471,1.834,1.617),-4,1,'172841',[
    ('F',1051,1019),('A',993,1016),('G',982,968),('W',931,930),('N',898,922),
    ('X',1031,986),('Q',1058,1012)
 ])
 car(149,'U5','bus',(4.725,1.928,2.032),181,-1,'8a1724',[
    ('K',1020,914),('N',973,910),('W',926,914),('E',1047,963),('Z',1049,966)
 ],at=(-643.573,-170.843))
 car(149,'U6','panel',(4.379,1.831,1.933),181,-1,'234973',[
    ('K',1085,921),('W',1019,917),('Z',1105,963),('N',1051,914),('B',1102,973)
 ],at=(-644.363,-176.344))
 car(149,'U7','wagon',(4.51,1.788,1.449),-100,-1,'454747',[
    ('M',1372,974),('B',1360,982),('Z',1356,971),('Z-',1398,974),('K',1365,954),('N',1354,947)
 ],at=(-634.149,-182.8))
 return v
def epoch(k):return 1 if k in [111,112] else 2 if k==149 else 0
def pair():
 from stereo import twins
 # Project the same physical vehicles from the front and oblique views.
 # side of car with visible hubs is negative v. Do not place copies for
 # the second lens. The roof and body profiles follow the visible outlines.
 _,_,observed=twins()
 results=[]
 for label,k,paint,a,L,B,H,profile,attributes in [
  ('M1',111,'c6c5bc',observed[:5],4.781,1.935,1.771,[.377,.108,-.746,-.944,.604],'canopy flute midnight'),
  ('M2',112,'202332',observed[5:],4.665,1.845,1.493,[.467,.161,-.563,-.86,.582],'rail bright')]:
  x,z,t,base,r=a
  t=np.deg2rad(t)
  c,s=np.cos(t),np.sin(t)
  xy=np.array([x,z])+np.array([-s,c])*.456*B
  wh=np.array([[-1,-1],[-1,1],[1,1],[1,-1]])*[base*.5,B*.455]
  h=work().sample(wh@np.array([[c,s],[-s,c]])+xy)
  slope=h@wh/np.sum(wh**2,axis=0)
  results.append(dict(tag=label,ref=k,p='cross' if k==111 else 'wagon',
      shape=profile+[round(base/L,6)],
      pose=np.r_[xy,t,L,B,H,r,h.mean(),slope].round(6).tolist(),near=-1,paint=paint,flags=attributes))
 return results
def polygon(p):
 x,z,a,l,b,*_=p['pose']
 c,s=np.cos(a),np.sin(a)
 return Polygon(np.array([[-1,-1],[-1,1],[1,1],[1,-1]])*[l*.5,b*.5]@np.array([[c,s],[-s,c]])+[x,z])
def solve():
 rows=[p.solve() for p in records()]
 for k in [132,133,134,149]:
  obs=[p for p in rows if p.k==k]
  gaps=np.concatenate([p.gaps for p in obs])
  print('V%d'%k,len(obs),'bodies',len(gaps),'fitted marks, rms and median radial at 960',
        np.round([np.sqrt((gaps**2).sum()/len(gaps))*.5,np.median(np.linalg.norm(gaps,axis=1))*.5],3))
 data=[p.pack for p in rows]+pair()
 for i,p in enumerate(data):
  for q in data[:i]:
   if epoch(q['ref'])!=epoch(p['ref']):continue
   a,b=polygon(p),polygon(q)
   assert a.distance(b)>.075,(p['tag'],q['tag'],a.distance(b))
 return data
def glass(out,n=640,*,source=C,count=5,name="car-glass.webp"):
 # Equirectangular atlas from uncluttered renders of the registered sites.
 # This is used solely for sky and facade reflections, not window contents.
 yy,xx=np.mgrid[0:n,0:2*n]+.5
 t=xx*(np.pi/n)
 h=.5*np.pi-yy*(np.pi/n)
 d=np.dstack([np.cos(t)*np.cos(h),np.sin(h),np.sin(t)*np.cos(h)]).astype('f')
 cube=np.array([[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1,0],[0,-1,0]],'f')
 m=d@cube.T
 ids=m.argmax(axis=2)
 uv=[]
 for j,f in enumerate(cube):
  mask=ids==j
  up=np.array([0.,1-abs(f[1]),-f[1]],'f')
  q=d[mask]/m.max(axis=2)[mask,None]
  u=np.cross(f,up)
  uv.append((mask,(q@u+1)*256-.5,(1-q@up)*256-.5))
 rows=[]
 for i in range(count):
  row=np.zeros((n,n*2,3),np.uint8)
  for j,(mask,x,y) in enumerate(uv):
   src=cv2.imread(str(source/f'{i}-{j}.png'))
   assert src.shape==(512,512,3)
   ix=np.zeros_like(xx,dtype='f');iy=ix.copy()
   ix[mask]=x;iy[mask]=y
   row[mask]=cv2.remap(src,ix,iy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[mask]
  rows.append(cv2.GaussianBlur(row,(5,5),.87))
 atlas=np.vstack(rows)
 assert cv2.imwrite(str(out/name),atlas,[cv2.IMWRITE_WEBP_QUALITY,86])
if __name__=='__main__':
 cli=argparse.ArgumentParser()
 cli.add_argument('--out',type=Path)
 cli.add_argument('--glass',action='store_true')
 args=cli.parse_args()
 cars=solve()
 C.mkdir(exist_ok=True)
 target=args.out or C
 (target/'parking.json').write_text(json.dumps(cars,ensure_ascii=False,indent=1)+'\n')
 if args.glass:glass(target)
