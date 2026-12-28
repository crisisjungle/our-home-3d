"""The former Jesuit professed house, Malostranské náměstí 25.
Q1 and Q30 are a matched iPhone pair taken 3 minutes apart. Q2 is the
opposite elevation in 2007. Q24 records the entry to the same court
in 2014. Q numbers refer to the plate files in ../profes/.
"""
from register import HERE,project,axes,center,station,size
from scipy.optimize import least_squares
from pathlib import Path
import numpy as np,cv2,json,hashlib
size.update({1:1280,2:720,24:1280,30:720})
facades={
 'west':([-626.50,-229.50],[-626.75,-180.90]),
 'north':([-593.60,-229.25],[-626.50,-229.50]),
 'north2':([-558.90,-226.30],[-593.50,-226.90]),
 'east':([-559.50,-181.35],[-558.90,-226.30])}
def along(k):
 a,b=facades[k];u=np.subtract(b,a)
 return np.linalg.norm(u)
folder=Path('../profes')
def va(k):
 a,b=facades[k]
 axis=np.subtract(b,a)/along(k)
 return np.array(a),axis,np.array([-axis[1],axis[0]])
def point(k,u,y,off=0):
 a,r,n=va(k)
 x,z=a+u*r+off*n
 return np.array([x,y,z])
def W(u,y,off=0):
 return point("west",u,y,-1.284+.00966*u+(.261 if u<12.84 else 0)+off)
def E(u,y,off=0):return point("east",u,y,-1.141+off)
def N(u,y,off=0):return point("north",u,y,-.927+.005565*u+off)
def portal(u,y,off=0):return E(7.462+u,y,off)
def onwall(k,q,pixels,F,off=0):
 p=np.asarray(pixels)
 t=(p-center(k)-q[7:])/q[5]
 rays=np.column_stack([t,np.ones(len(p))])@axes(q)
 p0=F(0.,0.,off)
 A=np.column_stack([F(1.,0.,off)-p0,F(0,1.,off)-p0])
 n=np.cross(A[:,0],A[:,1])
 Y=q[:3]+rays*((p0-q[:3])@n/(rays@n))[:,None]
 return (Y-p0)@np.linalg.pinv(A).T
XYZ=json.loads((HERE.parents[3]/'web/europe/prague/cupola/quad.json').read_text())
def stack(j):
 x,z,y,*_=XYZ['stacks'][j];return np.array([x,y,z])
def col(key,a,b):
 return [(v,w,key+' '+str(i))for i,(v,w) in enumerate(zip(a,b))]
def row(func,y,xs,uvs):
 assert len(xs)==len(uvs)
 return col(str(y),[func(u,y,-.135)for u in xs],uvs)
def anchor(func,labels):
 return [(func(*x[:3]),x[3:],str(x[:3]))for x in labels]
e=np.array([2.49,7.46,12.47,17.47,22.47,27.44,32.43,37.43])
w=np.array([15.04,19.935,24.82,29.754,34.60,39.48,44.42])
eastmarks=(
 row(E,37.94,e,[(221,217),(295,217),(373,216),(451,216),(531,215),(610,214),(691,215),(770,215)])+
 row(E,32.735,e,[(214,290),(290,289),(369,289),(449,289),(531,289),(612,289),(694,290),(775,290)])+
 row(E,27.24,e,[(205,374),(283,374),(364,374),(447,374),(530,374),(613,375),(698,375),(781,375)])+
 row(E,21.035,e,[(197,476),(279,476),(359,477),(443,478),(528,478),(614,479),(700,480),(786,481)])+
 row(E,16.074,e[[0,2,4,5,7]],[(191,558),(355,560),(527,564),(613,564),(789,567)])+
 col('eave',[point("east",0,39.67),point("east",44.954,39.88)],[(184,181),(895,179)])+
 col('chimney',[stack(i)for i in (20,19,18,16,14,12,9,1)],[(239,140),(305,137),(370,136),(436,135),(501,134),(568,134),(628,133),(742,134)]))
westmarks=(
 row(W,37.595,w,[(326,217),(393,225),(454,232),(510,237),(561,243),(609,248),(654,252)])+
 row(W,32.649,w,[(327,289),(394,295),(455,297),(511,300),(563,303),(612,306),(657,308)])+
 row(W,27.209,w,[(328,372),(396,373),(457,373),(514,373),(566,374),(614,374),(661,374)])+
 row(W,20.991,w,[(329,468),(398,464),(460,462),(517,460),(569,457),(617,454),(663,452)])+
 anchor(W,[(6.82,27.8,-.157,202,362),(6.82,34.995,-.157,201,239),(6.82,20.99,-.157,201,476)])+
 col('eave',[point('west',0,39.66),point('west',48.60,39.85)],[(79,142),(700,228)])+
 col('chimney',[stack(i)for i in (2,8,11,13,15,17,21)],[(226,107),(265,108),(361,123),(417,134),(467,142),(517,152),(607,165)])+
 col('tower',[[-576.681,85.1,-162.338],[-576.681,83.89,-162.338],[-576.681,78.73,-162.338]],[(523,0),(523,8),(523,42)])+
 # MHMP gas post 180343 on the pedestrian refuge. Use only its foot,
 # not the inferred heights or the two arms of the lamp.
 col('lamp',[[-650.10,20.113,-225.78]],[(314,541)]))
# Windows and measured outer corners of the small chapel.
chapel=(
 anchor(W,[(6.825,26.12,-.162,592,754),(6.825,29.57,-.15,592,591),
  (6.825,33.67,-.14,590,405),(6.825,36.32,-.14,590,302),
  (15.04,32.65,-.14,853,532),(15.04,27.209,-.14,870,744),
  (15.04,20.99,-.14,898,1022),(6.825,22.46,-.14,599,939)])+
 col('corner',[point('west',0,39.66),point('west',.731,33.16,-.637),
   point('west',.731,30.71,-.637),point('west',.731,22.17,-.665),
   point('west',.57,18.88,-.499)],[(337,27),(333,349),(332,470),(298,965),(276,1176)])+
 row(N,35.074,[5.285,11.26,17.135,22.97,28.414],[(75,609),(113,561),(155,508),(211,438),(286,353)])+
 row(N,27.23,[5.285,11.26,17.135,22.97,28.414],[(46,810),(82,789),(125,767),(186,736),(263,696)])+
 row(N,21.19,[5.285,11.26,17.135,22.97,28.414],[(27,982),(66,987),(109,993),(161,1000),(238,1017)]))
entry=anchor(portal,[
 (0.,12.735,.11,496,1014),
 (-2.566,12.726,.832,174,1027),(2.533,12.759,.832,812,1024),
 (-2.55,19.393,.933,198,225),(2.55,19.393,.933,802,227),
 (-2.42,18.2,1.32,201,345),(2.42,18.2,1.32,796,348),
 (0.,20.042,.55,498,173),(0.,18.175,.604,497,376),
 (-.659,19.578,.184,427,237),(.659,19.578,.184,567,237),
 (-1.33,15.735,.16,340,662),(1.33,15.735,.16,650,663),
 (-1.33,12.83,.156,338,1005),(1.33,12.83,.156,651,1006),
 (0.,16.718,.18,496,550),
])
anchors={24:entry,1:chapel,2:eastmarks,30:westmarks}
initials={1:[-646,21.1,-242,28,21,1220,0,0,0],2:[-501,12.6,-202,180,9,1054,0,0,0],
 30:[-681,22.3,-241,29,6,915,0,0,0],24:[-545,13.8,-189,180,9,1659,0,0,0]}
def rms(diff):return np.mean(diff**2)**.5
def fit(k,ids,verbose=False):
 rows=anchors[k]
 X,Y,names=zip(*rows);X=np.array(X);Y=np.array(Y)
 f0=np.array(initials[k]);reg=np.array([9,.89,10,14,11,66,1.96,4,4])
 if k==24:f0[1]=13.65;reg=np.array([.28,.012,1.9,6,6,4.,1.3,5,5])
 if k==30:reg[1]=1.46
 if k==1:f0[2]=-235.617;reg[2]=.018
 def cost(v):
  errs=(project(v,X,center(k))-Y)/2.1
  terms=np.r_[errs[ids].flatten(),(v-f0)/reg]
  if k==30:
   # Clear the surveyed corner 12 m from the camera without changing
   # the neighbouring house. Check both ends of the vertical edge.
   edge=project(v,[[-672.36,34.84,-226.94],[-672.36,16.26,-226.94]],center(k))
   terms=np.r_[terms,np.maximum(969.-edge[:,0],0.)*.32]
  return terms
 q=least_squares(cost,f0,x_scale='jac',loss='soft_l1',f_scale=1.6).x
 xy=project(q,X,center(k))
 diff=xy-Y;error=np.linalg.norm(diff,axis=1)
 if verbose:
  print(k,q.round(3),'rms',rms(error[ids]).round(2))
  print('Δ',np.round(diff).astype(int).tolist())
 return q,error
spare={24:[2,3,6,10,11],2:[1,6,11,16,22,26,33,36,41,44],30:[2,10,14,22,25,28,34,36,40],1:[1,5,9,11,17,21,26]}
def camera(k):
 rows=anchors[k];check=spare[k]
 ids=[j for j in range(len(rows)) if j not in check]
 q,error=fit(k,ids)
 return q,error[ids],error[check]
series=[
 (30,'西广场的七列窗','看两根落水管、窗楣和屋顶背后的铜穹顶。脚手架和临时停放的汽车没有按 2015 年原样布置。'),
 (1,'圣瓦茨拉夫堂的转角','看两对涡卷柱头之间的高拱窗，向左是沿斜街升高的墙脚。'),
 (2,'面向电车道的东楼','数五层窗墙和檐上的烟囱。2007 年照片下方的摊亭、车辆和线缆只作年代参考。'),
 (24,'小城广场 25 号的门廊','看门楣的 IHS、持剑狮子与鹰，沿铺石走到院门前的铁栅。')
]
def records():
 poses=[]
 for k,title,note in series:
  q,t,v=camera(k)
  f=folder/('v%d.jpg'%k)
  a=cv2.imread(str(f))
  assert a.shape[1]*size[k]==960*a.shape[0]
  meta=json.loads(f.with_suffix('.json').read_text())
  credit=dict(file='prague/profes/'+f.name,author=meta['author'],source=meta['source'],
    license='CC BY-SA '+('4.0'if k==24 else '3.0'),sha256=hashlib.sha256(f.read_bytes()).hexdigest())
  stat='按 960 像素图宽计算，%d 处标记的拟合均方根偏差为 %.2f 像素，另取 %d 处复查为 %.2f 像素。'%(len(t),rms(t),len(v),rms(v))
  if k==24:stat+='正面轮廓也用本图校正。柱后和铁栅的纵深按透视估算。'
  if k==30:stat+='包含 180343 号煤气灯的柱脚。灯架高度按照片估算。'
  if k==1:stat+='西北转角的机位限制在巷道内。'
  poses.append(dict(key='prof'+str(k),title=title,read=note,stat=stat,frame=[960,size[k]],
                    **station(k,q),sky=0,mode='walk' if k in (2,24)else 'air',photo=credit))
 return poses
if __name__=='__main__':
 plates=records()
 (HERE/'professed.json').write_text(json.dumps(plates,indent=2,ensure_ascii=False)+'\n')
 for p in plates:print(p['key'],p['stat'])
