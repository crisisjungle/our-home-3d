"""Crown and belfry, Malá Strana. Refit with external photographic data.

Pose convention shared with the 2017 Lesser Town bridge tower survey.
The axes and feature locations in metres are from IPR scene sections and
the photographed relief on those sections. Positive X is east, +Z south.
The comparison frames are the authors' full images scaled to 960 px.
"""
import sys, math, json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from roofline.registration import axes, project
C=np.array([-576.681,-162.338])
D=np.array([-563.0,-148.785])
yawA=.56
yawB=1.29
def radial_pt(c,a,h,r=0,s=0):
 a=np.deg2rad(a)
 return np.stack(np.broadcast_arrays(c[0]+np.cos(a)*r-np.sin(a)*s,h,c[1]+np.sin(a)*r+np.cos(a)*s),-1)
def dome(i,h,r=0,s=0):return radial_pt(C,yawA+45*i,h,r,s)
def tower(i,h,r=0,s=0):return radial_pt(D,yawB+90*i,h,r,s)

# Head heights and setbacks of the trim, all relative to Vltava datum.
L={
 'end':(85.10,0), 'sun':(83.89,0), 'crown':(80.06,0),
 'bead':(78.73,0),'hat':(76.28,2.33),'hood':(75.3,2.06),
 'ledge':(73.91,3.19),'cap':(73.12,3.02),'light':(72.49,2.73),
 'lfoot':(70.01,2.68),'pine':(71.35,4.12),'rail':(70.11,4.15),
 'sole':(69.01,4.19),'port':(63.68,10.08),
 'lip':(61.40,10.46),'corb':(61.4,11.27),
 'flower':(60.23,10.16),'cove':(59.37,10.73),'edge':(59.37,11.42),
 'top':(57.98,10.52),'round':(56.04,10.11),'flame':(55.7,11.12),
 'base':(48.89,10.15),'vbase':(48.8,11.12),'pier':(57.64,10.88),
 'upper':(56.79,10.76),'lower':(50.76,10.76),'slot':(60.24,10.82),
 'capstone':(46.32,11.09),
}
T={
 'end':(85.98,0),'sun':(84.93,0),'ball':(82.50,0),'bead':(80.08,0),
 'wedge':(78.32,1.31),'oval':(76.15,1.25),'roof':(73.14,2.89),
 'port':(70.35,3.35),'hood':(68.38,3.12),
 'dial':(66.10,3.45),'arch':(62.12,3.15),'foot':(56.83,3.14),
 'slot':(54.06,3.35),'rail':(53.35,4.47),'edge':(51.56,5.13),
 'shutter':(49.05,4.53),'sill':(43.34,4.58),'rim':(41.91,5.),
}
def point(tag):
 part,num,label,*side=tag.split('/')
 return (dome if part=='d'else tower)(float(num),*(L if part=='d'else T)[label],*(float(i)for i in side))
marks={}
def add(k,p,i,xy,offset=(0,0)):
 q=marks.setdefault(k,{})
 for label,z in xy.items():
  tag=f'{p}/{i}/{label}'
  assert tag not in q
  q[tag]=np.add(z,offset).tolist()
def d(k,i,**p):add(k,'d',i,p,origin.get(k,(0,0)))
def t(k,i,**p):add(k,'t',i,p,origin.get(k,(0,0)))

# Pixel locations below use local crop origins only for convenient reading.
origin={10:(310,100),157:(230,30)}
t(25,0,end=[364,14],sun=[365,49],ball=[365,113],bead=[363,174],
 wedge=[366,232],oval=[375,284],port=[391,415],dial=[394,539],
 arch=[392,658],foot=[393,826],slot=[397,905],rail=[412,920],
 edge=[406,975],shutter=[407,1052],sill=[406,1237],rim=[412,1273])
t(25,1,dial=[263,553],arch=[272,677],foot=[261,839],port=[268,431])
d(25,0,end=[591,205],sun=[591,245],crown=[593,343],bead=[593,375],
 light=[622,538],port=[699,703],lip=[706,766],flower=[708,805],
 cove=[708,841],top=[711,885],round=[705,947],base=[705,1148])
d(25,1,light=[568,544])
d(25,.5,pine=[594,560],sole=[595,614],corb=[589,762],edge=[593,834],
 flame=[592,952],vbase=[596,1135],pier=[590,894])

t(10,0,end=[292,45],sun=[292,57],ball=[292,83],bead=[292,105],
 wedge=[292,129],oval=[296,154],port=[301,205],dial=[302,252],
 arch=[301,297],foot=[301,356],slot=[301,386],rail=[303,391],
 edge=[301,412],shutter=[304,440],sill=[304,503],rim=[305,521])
d(10,0,end=[387,78],sun=[387,91],crown=[388,129],bead=[388,143],
 light=[395,211],port=[417,286],lip=[417,314],flower=[418,325],
 cove=[418,339],top=[418,356],round=[417,376],base=[417,449])
d(10,1,light=[375,212],port=[339,287])
d(10,.5,pine=[386,219],sole=[384,244],corb=[378,314],edge=[378,340],flame=[377,384],vbase=[377,450])
d(10,-.5,flame=[459,384],vbase=[459,451])
d(10,-1,port=[478,287])

t(157,1,end=[250,59],sun=[251,72],ball=[251,102],bead=[250,130],
 wedge=[249,150],oval=[249,173],port=[246,225],dial=[245,282],
 arch=[246,331],foot=[246,403],slot=[244,435],rail=[246,442],
 edge=[246,462],shutter=[245,496],sill=[245,574],rim=[245,589])
d(157,2,end=[107,168],sun=[107,188],crown=[107,225],bead=[107,241],
 light=[101,302],port=[84,359],lip=[84,383],flower=[84,399],
 cove=[84,413],top=[83,430],round=[84,454],base=[86,542])
d(157,1,light=[117,303],port=[172,370])
d(157,1.5,pine=[121,316],sole=[119,333],corb=[132,385],edge=[132,415],flame=[132,465],vbase=[133,543])
d(157,2.5,flame=[36,473])
d(157,3,port=[11,376])

d(192,5,end=[453,55],sun=[455,86],crown=[454,175],bead=[454,205],
 light=[479,338],port=[567,436],flower=[573,558],top=[573,648],
 round=[575,742],base=[581,1031])
d(192,6,light=[413,340],port=[264,454],flower=[253,579],
 top=[242,670],round=[258,757],base=[250,1041])
d(192,5.5,pine=[438,342],sole=[440,389],corb=[405,490],edge=[406,574],flame=[407,743],
 vbase=[405,1028],pier=[406,652])
d(192,4.5,pine=[542,361],sole=[541,397],corb=[716,519],edge=[726,606],
 slot=[743,584],upper=[752,728],lower=[768,934])
d(192,6.5,pine=[345,375],sole=[344,409],flame=[105,818])
d(192,4,port=[773,534])
d(192,7,port=[109,563])
t(17,0,end=[213,8],sun=[213,20],ball=[213,45],bead=[213,66],
 oval=[219,104],port=[225,149],dial=[226,197],
 arch=[226,248],foot=[226,312],slot=[228,338],rail=[229,347],
 edge=[232,367],shutter=[232,407],sill=[232,474],rim=[235,488])
d(17,0,end=[294,139],sun=[294,149],crown=[296,185],bead=[296,198],
 light=[301,258],port=[345,296],lip=[346,329],flower=[345,342],
 cove=[346,359],top=[345,373],round=[347,391],base=[346,470])
d(17,.5,flame=[302,402],vbase=[301,465])
d(191,5,light=[445,376],lfoot=[445,517])
d(191,4,light=[570,373],lfoot=[570,516],hood=[556,178])
d(191,4.5,pine=[507,447],sole=[507,587],rail=[507,517],cap=[507,323],ledge=[507,279])
d(191,5.5,pine=[318,445],sole=[317,590],rail=[316,517],cap=[368,327])
d(191,3.5,pine=[695,445],sole=[699,587],rail=[700,515],cap=[643,327])

size={25:1451,10:1444,157:1281,192:1280,17:968,191:720}
# prior camera XYZ, focal length, target height, uncertainties
start={
 25:([-422,13.1,-104],5391,59,[9,1.5,9,340]),
 10:([-337,36.3,-93],2551,48,[1.7,1.9,1.7,162]),
 157:([-548.,12.,-28],1670,40,[20,1.6,22,550]),
 192:([-602,37.5,-209],2250,57,[30,3.,23,1000]),
 17:([-492,12.,-129],1120,40,[18,2.,14,330]),
 191:([-925.,75.,-308],23700,73,[30,4.,30,1900])}
def center(k):return np.array([480.,size[k]*.5])
def initial(k):
 eye,f,y,e=start[k]
 to=np.insert((C+D)/2 if k not in (191,192)else C,1,y)-eye
 yaw=np.rad2deg(np.arctan2(to[2],to[0]))
 tilt=np.rad2deg(np.arctan2(to[1],np.linalg.norm(to[[0,2]])))
 return np.array([*eye,yaw,tilt,f,0.,0.,0.]),np.array([*e[:3],50.,30.,e[3],4.,4.,4.])
def data(k):
 pts=marks[k]
 return np.array([point(t) for t in pts]),np.array(list(pts.values()),float)

def station(k,q):
 r,down,fwd=axes(q)
 return dict(eye=q[:3].round(7).tolist(),target=(q[:3]+20*fwd).round(7).tolist(),up=(-down).round(8).tolist(),
              fov=round(float(2*np.rad2deg(np.arctan(.5*size[k]/q[5]))),7),shift=round(-2*q[8]/size[k],8),hShift=round(-2*q[7]/960,8))

extra=[
 [-531.2,23.43,-144.6,380,632],[-518.35,22.97,-167.55,934,595],
 [-531.2,10.97,-144.6,383,886],[-518.35,10.97,-167.55,941,858],
 [-568.79,58.32,-177.65,485,371],
]
def street(Q):
 s=np.array([-483.9,11.44,-120.1,-151.,12.4,1043.,-3.,-169.,195.])
 w=[.84,.14,1.8,16.,28.,120.,3.,149.,207.]
 # Keep camera on the pedestrian fringe. The verticals in this edited frame converge only slightly.
 def cost(q):
  ft=np.array(extra)
  v=(project(q,Q,center(17))-data(17)[1]).ravel()/4.
  t=(project(q,ft[:,:3],center(17))-ft[:,3:]).ravel()/11.
  return np.r_[v,t,(q-s)/w]
 a=least_squares(cost,s,loss='soft_l1',f_scale=1.56,x_scale='jac').x
 return a,np.linalg.norm(project(a,Q,center(17))-data(17)[1],axis=1)

# Karmelitská foreground, at ground and at the two ends of the 5/28 eaves.
south=np.array([
 [-561.415,9.86,-68.536,256,1081],
 [-567.076,10.441,-83.251,188,1044],
 [-565.348,10.686,-90.986,297,1036],
 [-564.698,10.906,-94.327,343,1030],
 [-557.448,11.9,-127.227,544,1018],
 [-557.264,22.751,-142.475,553,871],
 [-548.496,22.751,-141.969,676,871]
])
def street157(Q,a):
 def cost(q):
  t=(project(q,south[:,:3],center(157))-south[:,3:]).ravel()/7.98
  v=(project(q,Q,center(157))-data(157)[1]).ravel()/3.
  return np.r_[v,t,(q-a)/[1.9,1.64,4.,7.,4.,53.,.6,24.,33.]]
 return least_squares(cost,a,loss='soft_l1',f_scale=1.5,x_scale='jac').x

# Roof foreground in V192. Pedestals, parapet returns and vent hoods.
# Heights and setbacks at the small north parapet from level 16 cuts.
foreground=np.array([
 [-587.402,43.399,-177.691,594,1164],
 [-582.21,43.382,-177.696,315,1211],
 [-581.993,43.352,-179.217,270,1189],
 [-587.646,43.34,-174.64,683,1210],
 [-588.74,47.19,-170.44,815,1054],
 [-591.609,42.106,-176.309,882,1232],
 [-579.00,43.381,-181.61,46,1178],
 [-580.895,43.382,-180.836,160,1177],
])
def northRoof(Q,a,weight=5.):
 k=192
 ft=foreground
 def error(q):
  u=(project(q,Q,center(k))-data(k)[1]).ravel()/4.2
  v=(project(q,ft[:,:3],center(k))-ft[:,3:]).ravel()/weight
  return np.r_[u,v,(q-a)/[4.,3.1,4.,5.,6.,149.,.79,18.,29.]]
 return least_squares(error,a,loss='soft_l1',f_scale=1.55,x_scale='jac').x

def solve(verbose=False):
 keys=list(marks)
 anchors=[('d',i)for i in L]+[('t',i)for i in T]
 P=np.array([L[i] if k=='d'else T[i]for k,i in anchors])
 n=len(anchors)
 wH={'end':.56,'sun':.49,'ball':.19,'bead':.47,'wedge':.43,'crown':.5,'oval':.34,
      'light':.31,'rail':.14,'sole':.15,'pine':.31,'ledge':.14,'cap':.21,'hat':.17,
      'dial':.115,'port':.31,'lip':.12,'corb':.12,'top':.31,'cove':.15,'edge':.12,
      'base':.11,'flame':.45,'upper':.23,'lower':.34,'pier':.33,'vbase':.12,'arch':.15,
      'slot':.21,'flower':.16}
 wp=np.array([[wH.get(i,.24),(.145 if k=='t' or i not in ('light','cap','hood','lfoot','ledge','rail','pine') else .092) if r else .0001]for (k,i),(_,r) in zip(anchors,P)])
 s=2*n
 initialise=np.r_[P.ravel(),np.array([initial(k)[0] for k in keys]).ravel()]
 sigma=np.r_[wp.ravel(),np.array([initial(k)[1] for k in keys]).ravel()]
 sigma[s+2*9+8]=115.
 sigma[s+5*9+8]=10.
 sigma[s+3*9+8]=8.
 groups=[]
 for k in keys:
  tags=list(marks[k])
  who=[];axis=[];std=[]
  for tag in tags:
   a,i,l=tag.split('/')
   who.append(anchors.index((a,l)))
   axis.append([C,yawA+45*float(i)]if a=='d'else [D,yawB+90*float(i)])
   std.append((1.85 if k==10 else 4.2 if k==25 else 5.5 if k==192 else 3.8 if k==191 else 3)*(1.8 if l in ['rim','edge','flame','wedge','sole','pine','lower','upper','hood']or tag in ['d/1/light','t/1/foot'] and k==25 else 1))
  A=np.array([u for u,a in axis])
  a=np.deg2rad([a for u,a in axis])
  groups.append((who,A,np.cos(a),np.sin(a),np.array(std).reshape(-1,1),np.array(list(marks[k].values()))))
 def points(g,Q):
  who,A,x,z,st,t=g
  y,r=Q[who].T
  return np.column_stack([A[:,0]+x*r,y,A[:,1]+z*r])
 def fn(q):
  out=[(q-initialise)/sigma]
  Q=q[:s].reshape(n,2)
  for k,g,a in zip(keys,groups,q[s:].reshape(-1,9)):
   t=project(a,points(g,Q),center(k))-g[-1]
   out.append((t/g[-2]).ravel())
  return np.concatenate(out)
 fit=least_squares(fn,initialise,loss='soft_l1',f_scale=1.24,x_scale='jac',max_nfev=400)
 Q=fit.x[:s].reshape(-1,2)

 result=dict(anchors=anchors,results=Q.round(5).tolist(),angles=[],checks={})
 for k,g,a in zip(keys,groups,fit.x[s:].reshape(-1,9)):
  if k==17:a,_=street(points(g,Q))
  if k==157:a=street157(points(g,Q),a)
  if k==192:a=northRoof(points(g,Q),a)
  if k in [17,157,192] and verbose:
   ft=np.array(extra) if k==17 else south if k==157 else foreground
   print(k,'foreground',len(ft),'RMS',np.mean(np.sum((project(a,ft[:,:3],center(k))-ft[:,3:])**2,axis=1))**.5)
  v=project(a,points(g,Q),center(k))-g[-1]
  e=np.linalg.norm(v,axis=1)
  result['checks'][k]=dict(n=len(g[0]),rms=round(float(np.mean(e**2)**.5),4),peak=round(float(e.max()),4))
  if verbose:print(k,'points',len(g[0]),'rms',round(float(np.mean(e**2)**.5),3),'peak',round(float(e.max()),3))
  result['angles'].append(a.tolist())
 return result

def read():
 j=json.loads(Path('adjusted.json').read_text())
 return dict(zip(marks,np.array(j['angles'])))

if __name__=='__main__':
 result=solve(True)
 Path('adjusted.json').write_text(json.dumps(result,indent=2))
 for t,c in zip(result['anchors'],result['results']):print(*t,*c)
