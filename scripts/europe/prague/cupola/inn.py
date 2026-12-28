"""May 2019 and Jan 2010 plates from the south return of the upper square.
Target coordinates for V112 are on the 806 x 1304 reference. Exclude
crowds, cars, flag banners and construction from the correspondences.
"""
from precinct import *
from lanes import Patch,west_grade,BBOX
from functools import lru_cache
import hashlib
K=HERE.parents[3]/'web/europe/prague/karmelitska'
@lru_cache
def work():return west_grade(Patch(BBOX))
def floor(x,z):return float(work().sample([x,z]))
size.update({112:1554,111:1440,134:1280})
def frame(a,b):
 v=np.subtract(b,a)/np.linalg.norm(np.subtract(b,a))
 return lambda u,y,d=0:[a[0]+u*v[0]-d*v[1],y,a[1]+u*v[1]+d*v[0]]
southPlane=frame(*planes['southBack'][:2])
def side(u,y,z=0):return southPlane(u,y,-.338-.0197*(u-6.395)+z)
h10=json.loads((K/'arcades.json').read_text())[-1]
base=frame(h10['start'],h10['end'])
def restaurant(u,y,z=0):return base(u,y,z-.10060532-.04351051*u)
def lampTip(k,s):
 i,x,z,t,r=next(v for v in json.loads((K.parents[1]/'lamps/gas.json').read_text()) if v[0]==180000+k)
 h=5.136 if k>355 else 4.892
 return [x+.627*s*np.cos(r),floor(x,z)+h,z+.627*s*np.sin(r)]
def matches112():
 a=[]
 def use(p,x,y,w=6.1):a.append((p,x,y,w))
 for j,t in enumerate([[(253.3,787.5),(381.8,823.0),(439.5,840.3),(490.1,851.4)],
                       [(253,526),(386,586),(438,610),(486,637)],
                       [(310,342),(394,400),(442,435)]]):
  m,b,w,xs=h10['rows'][j]
  for x,(u,v) in zip(xs,t):use(restaurant(x,(m+b)/2,-.049),u,v)
 use(restaurant(4.562,18.478,.04),380.8,989.1)
 use(restaurant(2.147,16.783,.04),245.7,1093,11)
 use(restaurant(6.977,16.783,.04),501,1091,11)
 use(restaurant(5.241,19.742,.007),417,923,9.)
 use(restaurant(4.337,32.425,.072),385,155,10)
 for u,x,y in [(9.605,581,752),(12.917,653,784),(16.045,714,805),(18.872,766,826)]:
  use(side(u,26.303,-.042),x,y,7.4)
 for u,x,y in [(12.917,655,918),(16.045,717,925),(18.872,767,945)]:
  use(side(u,22.364,-.03),x,y,8.5)
 use(side(20.546,27.813,.066),797,784,9.1)
 use(side(12.917,24.237,.174),654,854,7.)
 use(side(16.045,24.237,.174),716,870,7.)
 use(side(18.872,24.237,.174),767,888,7.)
 use(lampTip(358,1),654.8,893.6,7.9)
 use(lampTip(358,-1),681.3,902.7,7.9)
 return a
def solve_plate(k,rows,seeds,sd,skip,show=False,screen=960):
 pts,xy,w=np.array([v[0]for v in rows]),np.array([v[1:3]for v in rows])*960/screen,np.array([v[3]for v in rows])
 mask=np.ones(len(w),bool)
 mask[skip]=False
 def solve(init):
  def error(q):
   v=(project(q,pts,center(k))-xy)/w[:,None]
   y=floor(*q[[0,2]])
   if not np.isfinite(y):y=q[1]-2.23
   return np.r_[v[mask].ravel(),(q-np.array(init))/sd,(q[1]-1.63-y)/.022]
  return least_squares(error,init,loss='soft_l1',x_scale='jac',f_scale=1.72)
 fit=min(map(solve,seeds),key=lambda q:q.cost)
 q=fit.x
 v=project(q,pts,center(k))-xy
 rms=lambda x:float((np.square(x).sum(1).mean())**.5)
 if show:
  print(k,q.round(5),'height',q[1]-floor(*q[[0,2]]),'cost',fit.cost)
  print(mask.sum(),rms(v[mask]),(~mask).sum(),rms(v[~mask]),np.linalg.norm(v,axis=1).max())
  for i,p in enumerate(v):print('*'if mask[i] else '-',i,p.round(1))
 return q,mask,rms(v[mask]),rms(v[~mask])
def near112(show=False):
 seeds=[[-617.,16.777,-145,126,15,1210,0.,0,-204],[-619.271,16.636,-141.692,136,4.,1433.,0.,0.,-422],
        [-620.51,16.48,-144.603,133,8,1010,0.,-3.,-319]]
 return solve_plate(112,matches112(),seeds,np.array([4,1.62,4,15,11,582,4,24,373]),[1,7,9,12,17,21,25,27],show,806)

def matches111():
 a=[]
 def use(p,x,y,w=6.1):a.append((p,x,y,w))
 for j,t in enumerate([[(276,730),(401,729),(464,728),(527,727)],
                       [(278,532),(405,527),(465,523),(526,520)],
                       [(325,362),(414,359),(467,356)]]):
  m,b,w,xs=h10['rows'][j]
  for x,(u,v) in zip(xs,t):use(restaurant(x,(m+b)/2,-.049),u,v)
 use(restaurant(4.562,18.478,.04),403.3,867.5)
 use(restaurant(2.147,16.783,.04),271.8,952,10)
 use(restaurant(6.977,16.783,.04),543.1,953,10)
 use(restaurant(5.241,19.742,.007),432,807,9.)
 use(restaurant(4.337,32.425,.072),398,150,10)
 use(side(6.395,26.303,-.042),688,546,7.2)
 use(side(6.395,22.364,-.042),689,711,7.6)
 use(side(6.395,18.682,-.042),692,870,8.2)
 use(side(6.395,24.237,.174),689,636,7.2)
 use(lampTip(358,1),762.4,732.8,9.1)
 return a
def near111(show=False):
 seeds=[[-627.,16.5,-151,91,7.,1000,0.,0.,395],[-623,16.4,-154,105,4.,1209,0.,0.,411]]
 return solve_plate(111,matches111(),seeds,np.array([4,.65,4,13,7,572,4,45,231]),[2,4,8,11,13,18],show,768)

def parameters(t):
 U,S,H,V,x,r,y,z,g=t
 rows=[[H+V*(lo-24)+24,H+V*(hi-24)+24,a*S,[4.4+U+S*(u-4.4) for u in pts]]
       for lo,hi,a,pts in h10['rows']]
 return rows,(x,r,y,z),g
def joint(log=False):
 # The eleven windows share a common adjustment of the earlier
 # rectification. Constrain the gateway separately. Only source
 # measurements in metres enter the soft constraints, not camera fit.
 prior=np.array([.0,1.,.0,1.,4.562,2.415,16.783,18.478,32.425])
 rescale=np.array([.071,.018,.103,.014,.149,.178,.14,.103,.223])
 data=[]
 for k,pics,initial,scale in [(111,matches111(),near111(),768),(112,matches112(),near112(),806)]:
  pts=np.array([v[0]for v in pics])
  xy=np.array([v[1:3]for v in pics])*960/scale
  sd=np.array([v[3]for v in pics])
  data.append((k,pts,xy,sd,initial[0],initial[1]))
 def quality(Q,results=False):
  rows,(x,r,y,z),g=parameters(Q[18:])
  front=[restaurant(u,(lo+hi)*.5,-.108) for lo,hi,a,xs in rows for u in xs]
  front.extend([restaurant(x,z,.02),restaurant(x-r,y,.02),restaurant(x+r,y,.02),
                restaurant(5.15,19.733,.018),restaurant(4.404,g,.075)])
  cost=[(Q[18:]-prior)/rescale]
  # Additional image traces on the arch intrados. Distance is to a
  # segment on the projected curve, not to guessed image abscissae.
  a=np.linspace(-1.,1.,79)
  ring=np.stack(restaurant(x+r*a,y+(z-y)*(1.-a*a)**.639,.018),1)
  traces=(np.array([[138,328],[168,294],[199,270],[254,245],[423,243],[491,269],[522,292],[550,326]])*975/670+[515,1830],
          np.array([[114,511],[160,458],[247,419],[360,418],[430,453],[478,504]])*791/551+[469,1765])
  ret={}
  for j,(k,pts,xy,sd,ref,ok) in enumerate(data):
   q=Q[j*9:j*9+9]
   v=project(q,np.vstack((front,pts[len(front):])),center(k))-xy
   cost.extend([(v[ok]/sd[ok,None]*1.66).ravel(),(q-ref)/[1.65,.52,1.65,4.5,3.,120,1.,41.,80.],
                [(q[1]-1.63-floor(*q[[0,2]]))/.009]])
   u=project(q,ring,center(k))
   r1=traces[j][None,:,:]*.5-u[:-1,None,:]
   tang=np.diff(u,axis=0)[:,None,:]
   ratio=np.clip((r1*tang).sum(-1)/(tang**2).sum(-1),0,1)
   cost.append(np.min(np.linalg.norm(r1-ratio[:,:,None]*tang,axis=2),axis=0)/3.8)
   if results:
    rms=lambda w:float(np.linalg.norm(w)/np.sqrt(len(w)))
    ret[k]=(q,ok,rms(v[ok]),rms(v[~ok]))
    if log:
     print(k,q.round(5),ok.sum(),rms(v[ok]),(~ok).sum(),rms(v[~ok]))
     for i,d in enumerate(v):print('+'if ok[i]else'-',i,d.round(1))
  return (ret,rows,(x,r,y,z),g) if results else np.concatenate(cost)
 sol=least_squares(quality,np.r_[data[0][4],data[1][4],prior],x_scale='jac',loss='soft_l1',f_scale=2.)
 if log:print(sol.cost,sol.x[18:])
 return quality(sol.x,True)

def sidewall(u,y,d=0):return base(8.809+d,y,-u)
def matches134():
 from register import point,dome
 a=[]
 def use(p,x,y,w=5.):a.append((p,x,y,w))
 for name,x,y in [('sun',223,64),('ball',222,84),('wedge',221,108),('port',216,173),
                 ('dial',214,215),('arch',212,256),('foot',210,308),('slot',209,329)]:
  use(point('t/2/'+name),x,y,4.7)
 use(dome(4,78.73,0),56,14,8.)
 use(lampTip(358,1),599,651,6.2)
 use(lampTip(358,-1),621,648,6.2)
 for y,x,v in [(21.323,666.4,646.2),(25.31,659.1,512.9),(28.76,653,400)]:
  use(sidewall(2.452,y,-.07),x,v,9.3)
 use(sidewall(2.91,18.842),683,729,9.)
 use(sidewall(3.22,30.712,-.184),675.1,340,11.)
 for y,x,v in [(26.303,752,473),(22.364,759,607),(18.682,765,749)]:
  use(side(6.395,y,-.061),x,v,9.3)
 use(restaurant(4.404,32.742,.075),549,316,8.)
 for x,u,v in [(2.044,533,550),(4.597,555,541),(5.796,564,535),(6.979,576,529)]:
  use(restaurant(x,25.31,-.108),u,v,7.4)
 for x,u,v in [(2.019,542,667),(4.536,562,656),(6.915,578,651)]:
  use(restaurant(x,21.322,-.108),u,v,8.)
 for i,x,y in [(335,184.7,679.2),(334,208.4,704.6),(333,224.8,720.1),(332,234.3,735.4),(331,243.7,744.2)]:
  use(lampTip(i,0),x,y,6.2)
 return a
def snow134(show=False):
 seeds=[[-654.,19.,-142,4,16,1140,0.,0,0],[-649.,19,-141,5,9,1040,0.,0.,90]]
 return solve_plate(134,matches134(),seeds,np.array([5,.54,3,7,10,320,3,33,232]),[1,5,8,10,12,16,19,21,24,27,30],show,798)

def reverse(k,q,p,z=0,px=None):
 # Pixel centres to the sample plane, local u,y in metres.
 u=np.array([[0.,20.],[0.,32.],[9.,32.],[9.,20.]],'f')
 tr=project(q,[restaurant(a,y,z)for a,y in u],center(k)).astype('f')
 mat=cv2.getPerspectiveTransform(tr,u)
 return cv2.perspectiveTransform(np.array(p,dtype='f').reshape(1,-1,2)*(960./(px or (768 if k==111 else 806))),mat)[0]
def stretch(k,q,u,v,lo,hi,z=0,p=75):
 y,x=np.mgrid[hi:lo:-1./p,u:v:1./p]
 pts=np.stack(restaurant(x,y,z),axis=2)
 uv=project(q,pts.reshape(-1,3),center(k))*2
 return cv2.remap(photo(k),uv.reshape(x.shape+(2,)).astype('f4'),None,cv2.INTER_LANCZOS4)

def innRoof():
 b=readMesh(16,C/'side.json')
 try:
  p=51
  d,u=np.mgrid[-15*p:1*p,-2*p:11*p].astype('f')/p
  a,w=[h10[i] for i in ['start','end']]
  dx,dz=np.subtract(w,a)/np.linalg.norm(np.subtract(w,a))
  x=a[0]+dx*u-dz*d;z=a[1]+dz*u+dx*d
  l,r=float(x.min())-.25,float(z.min())-.25
  x=((x-l)*p-.5).astype('f');z=((z-r)*p-.5).astype('f')
  rgb,h,valid=b.overhead(l,r,1/p,round(x.max())+4,round(z.max())+4)
  im=cv2.remap(rgb,x,z,cv2.INTER_LINEAR)
  height=cv2.remap(h,x,z,cv2.INTER_LINEAR)
  assert cv2.imwrite(str(C/'innroof.png'),im)
  np.save(C/'innroof.npy',height)
  for name,a,w,d in [('inn',-1,10,-.272)]:
   screen(b,name,base(a,0,d)[::2],base(w,0,d)[::2],14.5,33.,52,1.4)
 finally:b.close()

def innSample():
 from photos import decompress
 from sources import MeshData
 a=[]
 c=MeshData()
 try:
  for n,xyz,uv,idx,tex in decompress(c.read,json.loads((C/'side.json').read_text())['16']):
   p=xyz[idx].copy()
   a.append(p)
 finally:c.close()
 t=np.concatenate(a)
 a,w=[h10[i] for i in ['start','end']]
 dx,dz=np.subtract(w,a)/np.linalg.norm(np.subtract(w,a))
 x,y,z=t.transpose(2,0,1)
 u=(x-a[0])*dx+(z-a[1])*dz
 d=-(x-a[0])*dz+(z-a[1])*dx
 ok=(u.max(1)> -1)&(u.min(1)<10)&(d.max(1)>-16)&(d.min(1)<2)
 arr=np.stack([u[ok],y[ok],d[ok]],2)
 np.save(C/'inn-plane.npy',arr)

def wallFit():
 a=np.load(C/'inn-plane.npy')
 ts=np.concatenate([sliceAt(a,y).reshape(-1,2)for y in np.arange(19.5,26.8,.137)])
 ok=(ts[:,0]>2.)&(ts[:,0]<7.3)&(abs(ts[:,1]+.34)<.247)
 u,d=ts[ok].T
 c=least_squares(lambda p:d-u*p[1]-p[0],[-.17,-.043],loss='soft_l1',f_scale=.031)
 print(len(u),'sections at the inner facade',c.x,'metre deviation',np.percentile(c.fun,[10,25,50,75,90]))
 assert np.max(abs(c.x-[-.10060532,-.04351051]))<.0001

"""Survey of the two return wings.
Crops are generated outside the repository, with every face using its
own world-to-photo transform. See precinct.py for frame definitions.
"""
from precinct import *
def cutCourts():
 b=readMesh(16,C/'side.json')
 try:
  for side,name,s,e,d,sign,p,lo,hi in [
   ('northBack','n1',16,42,-20.,-1,40,18.,39.),
   ('northBack','n2',18,40,-39.,1,32,18.,36.),
   ('southBack','s1',20,41,-14.5,-1,53,12.,40.),
   ('southBack','s2',22,42,-24.,1,53,12.,40.),
   ('southBack','s3',24,44,-35.,-1,53,11.,41.)]:
   a,w=planes[side][:2]
   dx,dz=np.subtract(w,a)/np.linalg.norm(np.subtract(w,a))
   def point(u):return [a[0]+u*dx-dz*d,a[1]+u*dz+dx*d]
   screen(b,name,point(s if sign>0 else e),point(e if sign>0 else s),lo,hi,p,4.6)
  for side,name,s,e,z,t in [
   ('northBack','nroof',-5,51,-53,6),
   ('southBack','sroof',3,46,-47,4)]:
   a,w=planes[side][:2]
   dx,dz=np.subtract(w,a)/np.linalg.norm(np.subtract(w,a))
   p=36
   d,u=np.mgrid[z*p:t*p,s*p:e*p].astype('f')/p
   x=a[0]+dx*u-dz*d;v=a[1]+dz*u+dx*d
   l,r=float(x.min())-.25,float(v.min())-.25
   x=((x-l)*p-.5).astype('f');v=((v-r)*p-.5).astype('f')
   rgb,h,valid=b.overhead(l,r,1/p,round(x.max())+4,round(v.max())+4)
   im=cv2.remap(rgb,x,v,cv2.INTER_LINEAR)
   height=cv2.remap(h,x,v,cv2.INTER_LINEAR)
   assert cv2.imwrite(str(C/(name+'.png')),im)
   assert cv2.imwrite(str(C/(name+'.jpg')),cv2.resize(im,None,fx=1/3,fy=1/3,interpolation=cv2.INTER_AREA),[1,94])
   np.save(C/(name+'.npy'),height)
 finally:b.close()

def guestShots(a):
 rows=[]
 names={
 111:('梅采纳谢餐馆的断山花','数清四、四、三扇窗。折断的三角檐托住中央的小尖柱，山墙两肩各有一对朝向相反的卷饰。'),
 112:('从拱廊看三金冠之家','沿白墙底部往右看，窗框在厚墙里后退。黄色房子顶部两扇老虎窗在这个角度露出，檐下可见木栏和收起的遮阳篷。桌椅按市政航拍定位，顾客的位置是模拟的。'),
 134:('沿南街望向圣尼古拉钟楼','从钟面往下看百叶和路灯排，再看右侧转角小圆窗。2010 年 1 月的车道中间露出湿石块。雪线取自照片，车流未逐一复原。')}
 for k,(q,mask,f,c)in a.items():
  title,read=names[k]
  path=FOLDER/f'v{k}.jpg'
  h=json.loads(path.with_suffix('.json').read_text())
  m='CC BY-SA 3.0' if k==134 else 'CC BY-SA 4.0'
  assert 'by-sa/'+m.split()[-1]in str(h['licenses'])
  meta=dict(file='prague/karmelitska/south/'+path.name,source=h['source'],author=h['author'],
     license=m,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
  stat='按图宽 960 像素计算，%d 处标记的拟合均方根偏差为 %.2f 像素，另取 %d 处复查为 %.2f 像素。'%(mask.sum(),f,(~mask).sum(),c)
  if k!=134:
   stat+='两张照片相隔一分钟，共用窗位，取样门拱内缘和两辆停靠车辆。车窗、车门等 6 个留出点的两条视线间距均方根约 5 厘米。'
   if k==111:stat+='正拍机位在教堂南侧台阶附近。'
   stat+='车身尺寸、反射和车后受遮挡处按照片估算。'
  rows.append(dict(key='guest%d'%k,title=title,frame=[960,size[k]],read=read,stat=stat,**lens(k,q),sky=0,mode='walk',photo=meta))
  print('V%d'%k,int(mask.sum()),round(f,3),int((~mask).sum()),round(c,3))
 (HERE/'inn.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
def alongSide(k,q,lo=16,hi=32.75,p=81,d=0):
 y,u=np.mgrid[hi:lo:-1/p,-.8:5.:1/p]
 points=np.stack(sidewall(u,y,d),2)
 xy=project(q,points.reshape(-1,3),center(k))*2.
 return cv2.remap(photo(k),xy.reshape(u.shape+(2,)).astype('f4'),None,cv2.INTER_LANCZOS4)

def faces():
 y=np.load(C/'innroof.npy')
 D,U=np.mgrid[-15*51:51,-2*51:11*51].astype('f')/51
 p=[]
 for sel in [(U>1.49)&(U<4.)&(D> -10.2)&(D<-.81),(U>4.45)&(U<7.1)&(D> -10.2)&(D< -4.9),
             (U>6.4)&(U<7.99)&(D> -4.15)&(D< -3.2),(U>6.4)&(U<7.8)&(D> -2.84)&(D< -1.97)]:
  X=np.column_stack([U[sel],D[sel],np.ones(sel.sum())])
  fit=least_squares(lambda c:X@c-y[sel],np.linalg.lstsq(X,y[sel],rcond=None)[0],loss='cauchy',f_scale=.043)
  print('pitch',len(X),np.round(fit.x,5),'median difference',np.round(np.median(abs(fit.fun)),5))
  p.append(np.round(fit.x,7).tolist())
 return p
def picture(views,rows,arch,peak):
 directory=K
 # Project only the façade. All vehicles, the open arch interior and
 # pedestrians are excluded. Maintain native image handedness.
 width,height,p=1344,1888,112
 atlas=np.full((height,width,3),187,'u1')
 im=stretch(111,views[111][0],-.025,8.91,16.384,33.01,p=p)
 h,w=im.shape[:2]
 yy,xx=np.mgrid[0:h,0:w]
 u=xx/p-.025
 y=33.01-yy/p
 m,r,s,t=arch
 z=np.maximum(0,1.-((u-m)/(r+.031))**2)
 cut=(y<s+(t-s)*z**.639+.046)&(z>0)
 cut|=(u<.496)|(u>8.647)|(y<16.737)
 cut|=(u<1.052)&(y<21.112)
 cut|=(y<17.61)&(u>7.56)
 cut|=(y>29.55)&(im.min(2)>224)
 cut|=(u>8.276)&(y>27.64)
 cut|=(u<.966)&(y>27.69)
 im[cut]=[190,191,192]
 tile=cv2.copyMakeBorder(im,7,7,7,7,cv2.BORDER_REPLICATE)
 atlas[:h+14,:w+14]=tile
 patches={}
 def add(key,x,y,img):
  h,w=img.shape[:2]
  atlas[y-5:y+h+5,x-5:x+w+5]=cv2.copyMakeBorder(img,5,5,5,5,cv2.BORDER_REPLICATE)
  patches[key]=[x+.5,y+.5,w-1,h-1]
 side=alongSide(134,views[134][0],p=100)
 for i,(a,b,l,r) in enumerate([(290,384,1047,1218),(294,382,650,824),(305,374,356,433)]):
  c=side[l:r,a:b].astype('f4')
  add('side'+str(i),1050,32+i*205,np.clip(c*1.131*[.954,.986,1.032],0,255).astype('u1'))
 # Original IPR roof survey supplies the five individual pitch windows.
 roof=cv2.imread(str(C/'innroof.png'))
 for i,(a,b)in enumerate([(184,260),(249,372),(221,510),(373,505),(359,269)]):
  add('sky'+str(i),1180,32+i*86,roof[b-24:b+24,a-20:a+20])
 assert cv2.imwrite(str(directory/'inn.webp'),atlas,[cv2.IMWRITE_WEBP_QUALITY,96])
 data=dict(w=width,h=height,scale=p,pitches=faces(),rows=[[round(lo,4),round(hi,4),round(a,4),[round(x,4)for x in xs]]
        for lo,hi,a,xs in rows],arch=np.round(arch,4).tolist(),peak=round(float(peak),4),patches=patches)
 (directory/'inn.json').write_text(json.dumps(data,indent=2)+'\n')

if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser()
 parser.add_argument('--survey',action='store_true')
 parser.add_argument('--fetch',action='store_true')
 opts=parser.parse_args()
 C.mkdir(exist_ok=True)
 if opts.fetch:fetch((-681,-284,-603,-74),C/'side.json')
 if opts.fetch or opts.survey:
  innSample()
  innRoof()
  cutCourts()
 wallFit()
 views,rows,arch,peak=joint()
 views[134]=snow134()
 # Preserve the original architectural rectification for texture
 # sampling. The two comparison cameras additionally use stereo ties.
 from stereo import cameras
 guestShots(cameras(views.copy()))
 picture(views,rows,arch,peak)
 if opts.survey:
  for k,(q,*_)in views.items():
   im=alongSide(k,q)if k==134 else stretch(k,q,-.5,9.75,15.75,33.75,p=90)
   cv2.imwrite(str(C/('inn%d.jpg'%k)),im,[1,98])
