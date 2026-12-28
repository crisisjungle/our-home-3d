"""Two streets at the plague memorial. Local X east, Z south.
In the work directory for registered photos (professed.py), retain the
full 1920-wide reference frames as ../karmelitska/south/v{133,149}.jpg.
Use the same neighboring survey as lanes.py. 75514's five central
windows and the opposite façades are in a 13.5 px/m working elevation.
Photo coordinates are in the source frame before the final 2:1 scaling.
The V133 and V149 marker arrays below are independent of Q30.
"""
from pathlib import Path
import numpy as np,json
import cv2
from scipy.optimize import least_squares
from professed import camera,project,axes,center,size,station,HERE
from mala_terrain import Patch
from functools import lru_cache
size[149]=535;size[133]=720
CO=np.array([-647.16,-199.91])
FOLDER=Path('../karmelitska/south')
@lru_cache
def ground():return Patch((-682,-243,-618,-120))
def level(x,z):return float(ground().sample([x,z]))
def cpt(y):return [CO[0],y,CO[1]]
def lamp(n,h=5.13):
 a=json.loads((HERE.parents[3]/'web/europe/lamps/gas.json').read_text())
 if n in (695,698):x,z={695:(-646.757,-169.189),698:(-647.116,-212.804)}[n]
 else:x,z=next((x,z)for i,x,z,*q in a if i==180000+n)
 return [x,level(x,z)+h,z]
V=[[-788.25,165.92,-461.55],[-828.4,153.91,-457.40],[-836.05,153.99,-477.85]]
def view(k,q,p):return project(q,p,center(k))*2
init={149:[-634.,18.51,-150,-108,21.,435.,0.,-.5,2.],
      133:[-636.,20.79,-227.,124.,7.,1002.,-.8,0.,0.]}
wing=[-651.65,39.54,-236.55]
nw=[-672.4,34.84,-226.95]
west=[-670.1,38.07,-180.65]
slope=[-648.9,38.09,-131.5]
v149=[(338,1651,674),(339,1453,791),(340,1374,841),(341,1342,860),(342,1316,883),(350,665,851),(351,552,835),(352,176,762)]
v133=[(350,1475,769),(351,1210,807),(352,907,857),(353,789,876),(354,677,883)]
def lamps(v,h=5.13):
 return [[lamp(n,h),x,y,10.]for n,x,y in v]
planes={
 'prince':([-665.85,-139.7],[-672.4,-226.95],4.,15.,42.),
 'northBack':([-663.5,-237],[-614.05,-235.10],4.2,18.,47.),
 'southBack':([-628.4,-130.12],[-672.4,-133.28],6.,13.,46.)}


def bench(k,x,y,d):
 a,b,_,_,top=planes[k]
 w=np.subtract(b,a);w=w/np.linalg.norm(w)
 p=np.array(a)+w*x/13.5+np.array([-w[1],w[0]])*d
 return [p[0],top-y/13.5,p[1]]
def at(k,xs,y,d,targets,s=5.):
 return [[bench(k,x,y,d),i,j,s]for x,(i,j)in zip(xs,targets)]
pn='prince';nn='northBack';sn='southBack'
xw=[491.2,528.8,565.8,601.8,638.4]
xn=[201.,231.,302.,322.,386.,405.,450.,469.]
xs=[306.,352.7,400.8]
q149=(at(nn,xn,135,-.24,[(1094,759),(1119,757),(1177,754),(1196,753),(1251,749),(1270,747),(1307,746),(1324,745)])+
 at(nn,xn,201,-.26,[(1093,814),(1119,813),(1177,811),(1196,810),(1251,807),(1270,807),(1307,804),(1324,804)])+
 at(nn,xn,269,-.31,[(1093,869),(1119,869),(1177,866),(1196,865),(1251,864),(1270,863),(1307,862),(1324,862)])+
 at(nn,[197,230,395,461],328,-.39,[(1093,916),(1120,917),(1261,919),(1316,917)])+
 at(pn,xw,133,-1.212,[(173,534),(254,569),(321,601),(380,627),(430,650)])+
 at(pn,xw,202,-1.165,[(169,679),(248,706),(319,729),(378,742),(428,756)])+
 at(pn,[716,755,797,843,877,909,943],132,-1.035,[(518,685),(559,707),(595,724),(625,738),(652,752),(670,758),(691,765)]))
q133=(at(sn,xs,139,-.797,[(301,652),(367,656),(436,658)])+
 at(sn,xs,206,-.832,[(298,746),(364,749),(433,750)])+
 at(sn,xs,286,-.822,[(296,864),(362,865),(431,866)])+
 at(sn,[129.,174.,216.,255.],278,-.34,[(25,830),(96,832),(158,832),(218,832)])+
 at(pn,xw,133,-1.169,[(1042,618),(1089,606),(1139,594),(1189,583),(1245,570)])+
 at(pn,xw,202,-1.141,[(1041,764),(1088,754),(1139,746),(1193,738),(1250,729)])+
 at(pn,[716,755,797,843,877,909],134,-1.06,[(1379,539),(1452,520),(1538,503),(1630,479),(1716,458),(1801,441)]))

def refs(k):
 if k==149:
  return [*q149,*lamps(v149,5.062),[V[0],788,550,5],[V[1],673,597,7],
    [wing,1060,726,7],[nw,791,779,9],[lamp(695,8.96),745,514,9],[cpt(36.54),1031,601,7],[cpt(24.0),1027,849,6]]
 return [*q133,*lamps(v133,5.07),[lamp(695,8.96),311,770,10],[lamp(698,8.872),853,367,8],[cpt(36.54),597,108,6],[cpt(24),570,767,6],[cpt(20.02),567,994,8],[slope,252,611,6]]
def solve(k,show=False):
 rows=refs(k)
 start=np.array(init[k])
 reg=np.array([5,.7,11,14,9,75,1.6,42.,145.]if k==149 else[6.,1.2,6.,16.,6.,88.,1.1,6.,6.])
 xyz=np.array([m[0]for m in rows])
 pix=np.array([m[1:3]for m in rows])
 err=np.array([m[3]for m in rows])
 sel=np.arange(len(rows))%6!=1
 def cost(v):
  points=view(k,v,xyz)
  h=level(*v[[0,2]])
  term=0 if not np.isfinite(h)else(v[1]-h-1.63)/.017
  return np.r_[((points-pix)/err[:,None])[sel].flatten(),(v-start)/reg,term,min(v[2]+234.75,0.)/.05 if k==133 else 0.]
 # One street runs across a sloping kerb. Start on both grades so
 # the nonlinear solve cannot settle in a fold of the ground surface.
 trials=[start]
 if k==133:
  trials.extend([np.array([-638.15,20.86,z,115.,6.47,983.,.24,4.,-1.])for z in (-234.43,-234.70,-234.88)])
 else:trials.append(np.array([-638.50,18.36,-154.,-103.,3.5,467.,-.14,17.,190.]))
 solutions=[least_squares(cost,t,x_scale='jac',loss='soft_l1',f_scale=1.55)for t in trials]
 q=min(solutions,key=lambda x:x.cost).x
 d=view(k,q,xyz)-pix
 rms=lambda q:np.mean(np.sum(q*q,axis=1))**.5
 if show:print(k,np.round(q,3),round(level(*q[[0,2]]),3),'rms@960',np.round([rms(d[sel])/2,rms(d[~sel])/2],2))
 return q
def plates():
 import hashlib
 result=[]
 for k,title,read in [
  (149,'从石阶望圣三柱和城堡','顺着石雕上方的金色光芒向上看，左侧远处是圣维特主教座堂的塔尖。2021 年停放的车辆未逐一重建。'),
  (133,'北街回望三角方尖碑','看金色三角、石碑两面的凹槽和下层铭牌，再与斜对面的连拱窗比较。对比禁入牌旁的雪堆与车辙。凸面镜保留了当时照片里的倒影。')]:
  a=refs(k)
  sel=np.arange(len(a))%6!=1
  q=solve(k,True)
  uv=view(k,q,[r[0]for r in a])/2.
  d=np.linalg.norm(uv-np.array([r[1:3]for r in a])/2.,axis=1)
  rms=lambda f:float(np.mean(d[f]**2)**.5)
  f=FOLDER/f'v{k}.jpg';raw=f.read_bytes()
  m=json.loads(f.with_suffix('.json').read_text())
  assert cv2.imread(str(f)).shape[1]==1920
  photo=dict(file='prague/karmelitska/south/'+f.name,source=m['source'],author=m['author'],
      license='CC BY-SA '+('3.0' if k==133 else '4.0'),sha256=hashlib.sha256(raw).hexdigest())
  stat=('按 960 像素图宽计算，%d 处标记的拟合均方根偏差为 %.2f 像素，另取 %d 处复查为 %.2f 像素。'
        '柱顶轮廓与灯具高度按照片估算，人物背面和碑文未能逐处核实。')%(sum(sel),rms(sel),sum(~sel),rms(~sel))
  result.append(dict(key='trinity'+str(k),title=title,read=read,stat=stat,
       frame=[960,size[k]],**station(k,q),sky=0,mode='walk',photo=photo))
 (HERE/'trinity.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')

def check_lighting():
 # MHMP exportVO.csv has 100695 1.23 m west of its photogrammetric image.
 # Match via V133 and V149. The other light is visible in Q30 and V133.
 for n in [695,698]:
  refs0=[(133,311,771),(149,745,514)]if n==695 else[(133,853,367),(30,559,332)]
  p=lamp(n,8.96 if n==695 else 8.872)
  for k,x,y in refs0:
   xy=view(k,solve(k),[p])[0]/2 if k!=30 else project(camera(30)[0],[p],center(30))[0]
   dif=xy-np.array([x,y])/(1 if k==30 else 2)
   print('Glass finial',n,k,'residual @960',dif.round(2))
   assert np.linalg.norm(dif)<12.
def crown():
 q={k:solve(k)for k in [133,149]}
 q[30]=camera(30)[0]
 rows=[
  # base of the front cornice, top of cornice, upper terrace,
  # radiance on shaft, pinnacle of stone, top of gilded triangle
  (24.01,767,849,416),(27.352,594,784,347),
  (33.016,298,669,245),(37.221,82,587,168),(38.252,31,565,145)]
 for h,*yy in rows:
  heights=[]
  errs=[]
  y=np.arange(18,40,.01)
  for k,v in zip([133,149,30],yy):
   p=project(q[k],[cpt(t)for t in y],center(k))[:,1]
   y0=np.interp(v/(2 if k!=30 else 1),p[::-1],y[::-1])
   heights.append(y0)
   errs.append(np.interp(h,y,p)-v/(2 if k!=30 else 1))
  print('Centre line',h,'height estimates (m)',np.round(heights,3),'residual (px)',np.round(errs,2))
  assert np.max(np.abs(errs))<10.

if __name__=='__main__':
 plates()
 check_lighting()
 crown()
