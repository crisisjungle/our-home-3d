"""IPR 76469 · attic at the east end of St Nicholas in Malá Strana.

The 2023 mesh has three isolated peaks above 43.5m along the choir.
Match them with the actual sandstone figures, the lower cornice and
the front of the balustrade in Tilman2007 V185. Coordinates in pixels
use the 1920 x 2876 original thumbnail. Use the 24 belfry landmarks
in returns.py unchanged so the two fits can be compared.
"""
from returns import *
import numpy as np

E0=np.array([-559.205,-162.183])
def east(u,y,x=0):
 return np.stack(np.broadcast_arrays(E0[0]+u*.011+x,y,E0[1]-u+x*.011),-1)
# Local width, front depth, height and observed pixel positions
def front(u,x,y,U,V):return [*east(u,y,x),U*.5,V*.5]
def measured():
 return np.array([
  front(-3.642,.27,43.44,1196,2367),
  front(0,.25,43.54,1479,2242),
  front(3.686,.249,43.49,1772,2129),
  front(-3.642,.0,46.016,1208,2159),
  front(-.106,.06,46.024,1462,2045),
  front(3.656,-.021,46.013,1756,1917),
  front(-4.14,.448,43.357,1163,2386),
  front(4.14,.448,43.357,1793,2124),
  front(0,1.248,41.494,1416,2391),
  front(0,.126,39.46,1501,2595),
  front(4.144,.431,42.022,1794,2239),
  front(.347,.4,41.96,1499,2363),
  front(-.347,.4,41.96,1441,2383)])
def better():
 a=corners185()
 b=measured()
 init=focus(185)
 init[1]=11.894
 def loss(q):
  v=project(q,a[:,:3],center(185))-a[:,3:]
  t=project(q,b[:,:3],center(185))-b[:,3:]
  return np.r_[v.ravel()/6.,t.ravel()/6.,(q-init)/[4.,.158,4.,7.,7.,175.,2.1,228.,326.]]
 return least_squares(loss,init,loss='soft_l1',f_scale=1.33,x_scale='jac').x
def errors(q,p):return project(q,p[:,:3],center(185))-p[:,3:]
def rms(e):return np.sqrt(np.mean(np.sum(e**2,axis=1)))
def tie(q,src):
 uv=np.array(src)
 ray=axes(q)[2]+((uv-center(185)-q[7:])/q[5])@axes(q)[:2]
 return ray
def fromEast(q,uv,x):
 d=tie(q,np.array(uv)*.5)
 nx=np.array([1,0,.011])
 t=(np.array(x)-((q[:3]-east(0,0))@nx))/(d@nx)
 a=q[:3]+d*t[...,None]
 return np.stack([-(a[...,2]-E0[1]-.011*np.array(x)),a[...,1]],axis=-1)
def interval(q):
 print(q.round(3),rms(errors(q,corners185())).round(2),rms(errors(q,measured())).round(2))
 print(errors(q,measured()).round(1))
 print(fromEast(q,measured()[:,3:]*2,[.184,.185,.184,0,0,0,.448,.448,1.248,.126,.431,.4,.4]).round(2))
# In G16 the camera sees both long faces of no. 5/28, directly
# across the square. The measured window corners are on a
# 1200 x 793 working copy of Ricardalovesmonuments' oblique view.
size[16]=634
def palace(n,u,v,d=0.):
 a,c=(np.array([-519.23344,-167.35587]),np.array([-539.296,-178.948])) if n else (np.array([-531.37607,-145.66924]),np.array([-519.23344,-167.35587]))
 e=(c-a)/np.linalg.norm(c-a)
 x,z=a+(u-22.55)/45.1*e+np.array([-e[1],e[0]])*d
 return [x,29-v/45.1,z]
def glass():
 corners=[
 ([109,229],[[103,378,154,370,151,430,101,439],[97,504,147,497,145,565,94,569]]),
 ([326,448],[[190,357,250,347,247,409,188,419],[185,494,243,486,242,553,182,560]]),
 ([542,663],[[291,330,357,317,354,387,290,399],[285,478,351,469,350,540,284,547]]),
 ([745,864],[[404,301,474,288,474,361,401,374],[398,458,470,449,470,528,397,536]]),
 ([948,1065],[[531,269,613,250,613,327,530,346],[528,440,612,427,612,510,528,521]]),
 ([102,228],[[732,253,798,276,800,350,732,332],[733,425,801,440,804,521,733,511]]),
 ([307,432],[[836,297,892,313,894,377,837,363],[840,452,898,462,898,536,841,531]]),
 ([505,629],[[923,335,972,351,975,406,925,393],[928,472,981,482,984,548,933,541]]),
 ([689,814],[[998,356,1045,370,1046,419,1001,412],[1007,493,1051,499,1055,561,1011,555]]),
 ]
 a=[]
 for i,([l,r],panes)in enumerate(corners):
  n=i>=5
  bands=[[323,408],[504,591]]if n else [[336,419],[514,602]]
  for [top,bottom],xy in zip(bands,panes):
   for (x,y),u,v in zip(np.array(xy).reshape(4,2),[l,r,r,l],[top,top,bottom,bottom]):
    a.append([*palace(n,u,v),x*.8,y*317./396.5])
 return np.array(a)
def balusters():
 return np.array([front(u,.248,42.643,x,y) for u,(x,y) in zip([-.36*i for i in (5,4,3,2,-2,-3,-4,-5)],[[1341,2375],[1367,2363],[1395,2353],[1422,2342],[1533,2301],[1561,2288],[1588,2276],[1617,2264]])])
def G16():
 return np.array([[*east(u,y,d),x/4.,v*634./2538.] for (u,y,d,x,v) in [
  (-3.642,43.44,.27,2051,241),(.0,43.54,.25,2276,223),(3.686,43.49,.249,2509,201),
  (-3.642,46.016,.0,2049,93),(-.106,46.024,.06,2271,71),(3.656,46.013,-.021,2506,48)]])
def recover(ends=None,eyeHeight=11.71):
 init=np.array([-494.,eyeHeight,-170.,164.,15.,899.,.0,.0,.0])
 a=glass()
 def err(q):
  e=project(q,a[:,:3],center(16))-a[:,3:]
  extra=[]
  if ends is not None:extra=(project(q,ends[:,:3],center(16))-ends[:,3:]).ravel()
  return np.r_[e.ravel(),extra,(q-init)/[14.,.138,17.,24.,14.,261.,3.2,11,22.]]
 return least_squares(err,init,loss='soft_l1',f_scale=2.,x_scale='jac',max_nfev=1000).x
def bench(q):
 for a in [glass(),G16()]:
  d=project(q,a[:,:3],center(16))-a[:,3:]
  print(len(d),rms(d).round(3),'Δ',d.mean(0).round(2))
  if len(a)<10:print(project(q,a[:,:3],center(16)).round(1))
 print(q.round(4))

def references():
 def put(pos,x,y):return [*pos,x/4.,y*634./2538.]
 return np.array([
  put(dome(0,48.82,10.058,1.351),2280,115),
  put(dome(0,48.82,10.058,-1.351),2418,103),
  put(dome(-.5,48.784,10.899),2575,93),
  put(dome(.5,48.784,10.899),2119,126)])

def palatial():
 from hashlib import sha256
 a,b=glass(),references()
 q=recover(b,11.71)
 data=np.r_[a,b]
 delta=project(q,data[:,:3],center(16))-data[:,3:]
 t=G16()
 hold=project(q,t[:,:3],center(16))-t[:,3:]
 f=Path('../../navona/college/g16.jpg')
 d=json.loads((HERE.parent/'college/media.json').read_text())['g16']
 assert sha256(f.read_bytes()).hexdigest()==d['sha256']
 stat='以原片宽 960 像素计，宫殿 72 个窗角和穹顶下 4 个定位点的拟合均方根偏差为 %.2f 像素。另用三尊立像的顶部和基座 6 处复查，偏差为 %.2f 像素。'%(rms(delta),rms(hold))
 return dict(key='crown16',title='宫殿屋脊后的三尊石像',
   read='先看近处咖啡馆转角两排窗户，再往上看。教堂东墙的石栏后露出一线红瓦，中间的石像戴着星冠。',stat=stat,
   frame=[960,634],**station(16,q),sky=0,mode="air",photo=dict(file="navona/college/g16.jpg",
    source=d['source'],author=d['author'],license=d['license'],sha256=d['sha256']))

if __name__=="__main__":
 q=better()
 interval(q)
 for Q in [focus(185),q]:
  for a in [corners185(),measured(),balusters()]:
   print(len(a),round(rms(errors(Q,a)),3))
 print(palatial()['stat'])
