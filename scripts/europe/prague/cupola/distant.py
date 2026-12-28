"""Distant views, Prague St Nicholas. Independent checks on the two
roof slopes and the north-east stair lantern. Run after register.py.
Use full-width 960 px frames. Principal points in image coordinates.
"""
from register import *
from PIL import Image
import hashlib
size.update({156:640,38:641,43:641,88:711})

def profiles():
 q=json.loads(Path('adjusted.json').read_text())
 return {tuple(pair):v for pair,v in zip(q['anchors'],q['results'])}
M=profiles()
def mark(w,i,name):
 return (dome if w=='d' else tower)(i,*M[w,name])
def local(p,i,**picks):
 return [(mark(p,i,k),v,p+str(i)+' '+k) for k,v in picks.items()]
def nVent(x,z):return np.array([x,-.02299*(x+600)+.90824*(z+162)+54.5847+.385,z-.05])
def sVent(x,z):return np.array([x,.01354*(x+600)-.9197*(z+162)+52.9978+.41,z+.05])
def fit(k,estimate,points,verbose=False,regular=None):
 a,b,labels=zip(*points);a,b=np.array(a),np.array(b)
 x,y,z,f=estimate
 aim=np.insert(C,1,58)-np.array([x,y,z])
 yaw=np.rad2deg(np.arctan2(aim[2],aim[0]))
 tilt=np.rad2deg(np.arctan2(aim[1],np.linalg.norm(aim[::2])))
 q0=np.array([x,y,z,yaw,tilt,f,.0,.0,.0])
 if regular is None:regular=[230,33,230,27,15,f*.45,2.6,5.,5.]
 def cost(q):
  e=(project(q,a,center(k))-b).ravel()/2.
  return np.r_[e,(q-q0)/regular]
 q=least_squares(cost,q0,loss='soft_l1',f_scale=1.15,x_scale='jac',max_nfev=800).x
 uv=project(q,a,center(k))
 e=np.linalg.norm(uv-b,axis=1)
 if verbose:
  print(k,'eye',q.round(3),'n',len(e),'rms',round(np.mean(e**2)**.5,2))
  for s,t,h in zip(labels,uv,b):print(s,'↘',t.round(1),'Δ',(t-h).round(1))
 return q,e

A156=(local('t',3,sun=[397,92],ball=[398,114],bead=[398,135],oval=[394,169],roof=[389,198],port=[386,221])+
 local('d',6,end=[454,60],sun=[454,73],crown=[454,110],bead=[454,122],light=[444,192],lfoot=[444,214],port=[408,271],lip=[408,299],flower=[408,311],cove=[408,324],top=[409,338],round=[411,359],base=[412,431])+
 local('d',5,light=[463,192],lfoot=[464,214],port=[486,271],lip=[486,299],flower=[486,311],cove=[486,324],top=[486,337],round=[486,359],base=[487,431])+
 local('d',4,port=[542,273],round=[546,357])+local('d',7,round=[362,358])+
 local('d',5.5,flame=[448,367],vbase=[448,433],sole=[454,224],ledge=[454,177]))
B156=[(nVent(x,z),[u,v],'hood'+str(j))for j,(x,z,u,v) in enumerate([
 (-617.54,-171.307,823,458),(-611.53,-171.134,758,455),(-603.738,-170.96,679,453),(-596.267,-170.917,604,453),(-588.74,-170.592,534,451),
 (-620.49,-165.76,872,400),(-614.456,-165.643,807,400),(-607.608,-165.421,739,399),(-599.23,-165.432,655,398)])]
E156=[-790,90,-597,4550]

A38=(local('t',2,sun=[521,64],ball=[521,87],bead=[522,108],oval=[527,151],roof=[533,180],port=[532,202],dial=[533,245])+
 local('d',5,end=[445,44],sun=[445,57],crown=[445,97],bead=[445,111],light=[435,184],lfoot=[435,205],port=[403,267],lip=[403,296],flower=[403,307],cove=[403,320],top=[403,335],round=[404,358],base=[405,430])+
 local('d',4,light=[454,184],lfoot=[454,205],port=[481,267],lip=[481,296],flower=[482,307],cove=[482,320],top=[481,335],round=[482,357])+
 local('d',3,port=[538,267],round=[540,355])+local('d',6,round=[348,354])+
 local('d',4.5,sole=[442,217],ledge=[442,168],slot=[442,308]))
E38=[-965,110,-340,4460]

A43=(local('t',2,sun=[668,61],ball=[668,92],bead=[668,118],oval=[674,173],roof=[681,207],port=[682,237],dial=[683,295])+
 local('d',5,end=[570,37],sun=[570,52],crown=[570,104],bead=[570,120],light=[556,213],lfoot=[556,241],port=[515,321],lip=[515,357],flower=[514,372],cove=[515,390],top=[514,408],round=[516,438],base=[518,529])+
 local('d',4,light=[581,213],lfoot=[581,241],port=[614,321],lip=[615,357],flower=[617,372],cove=[617,390],top=[617,407],round=[616,438])+
 local('d',3,port=[687,321],round=[692,436])+local('d',6,round=[445,433])+
 local('d',4.5,sole=[564,257],ledge=[564,193],slot=[564,375]))
E43=[-965,104,-340,5690]

A88=(local('t',2,bead=[636,109],oval=[633,147],roof=[629,173],port=[628,194],dial=[627,233],arch=[628,270],foot=[628,320],slot=[628,347],rail=[624,353],shutter=[625,391],sill=[626,444])+
 local('t',1,port=[664,193],dial=[667,234],arch=[664,270],foot=[665,320],slot=[667,346])+local('d',4,end=[481,51],sun=[481,66],crown=[481,104],bead=[481,116],light=[472,181],lfoot=[472,200],port=[451,258],lip=[451,283],flower=[451,292],cove=[451,304],top=[451,318],round=[452,337])+
 local('d',3,light=[491,181],lfoot=[491,200],port=[521,258],lip=[521,283],flower=[523,292],cove=[523,304],top=[523,318],round=[523,337],base=[522,401])+
 local('d',2,port=[565,258],round=[569,337])+local('d',5,port=[398,258])+
 local('d',3.5,sole=[484,211],ledge=[486,166],slot=[488,294]))
E88=[-1491,118,86,9012]

B38=[(B156[j][0],uv,'north'+str(j)) for j,uv in enumerate([
 (520,473),(497,468),(469,464),(440,459),(415,456),None,(566,412),(540,408),(507,405)]) if uv]
B43=[(B156[j][0],uv,'north'+str(j)) for j,uv in enumerate([
 (666,586),(634,579),(597,572),(560,566),(528,562),None,(723,508),(688,502),(645,497)]) if uv]
B88=[(sVent(x,z),[u,v],'south'+str(j))for j,(x,z,u,v) in enumerate([
 (-616.66,-158.27,399,400),(-608.882,-158.28,423,404),(-602.975,-158.099,441,400),(-594.51,-158.122,469,397),(-603.185,-150.523,510,465),(-594.748,-150.258,535,462)])]
tests={
 156:(A156,B156,E156),
 38:(A38,B38,E38),
 43:(A43,B43,E43),
 88:(A88,B88,E88)}
Pbr=np.array([[151.3,54.16,34.85],[150.02,54.43,38.38],[149.05,48.23,43.35],[146.23,37.80,29.19],[148.75,37.80,45.3]])
X=np.array([17.1,4.55]);X/=np.linalg.norm(X);A=np.array([196.5,21.425])+.223*X-14.897*X[::-1]*[-1,1]
Pfr=np.array([[A[0],t,A[1]]for t in [52.05,51.47,49.88,47.7,44.497]])
Pr=np.vstack([Pbr,Pfr])
R38=[(p,np.array(y),'river'+str(j))for j,(p,y) in enumerate(zip(Pr,[
(190,264),(203,264),(216,284),(176,316),(218,316),(54,270),(54,273),(54,279),(54,284),(54,294)]))]
R43=[(p,np.array(y),'river'+str(j))for j,(p,y) in enumerate(zip(Pr,[
(246,314),(262,314),(276,337),(227,382),(283,382),(72,324),(72,326),(72,331),(72,338),(72,352)]))]
def finish(i):
 p,b,q0=tests[i]
 u,c,_=zip(*b)
 z,_=fit(i,q0,p)
 first=project(z,u,center(i))-c
 hold=[]
 if i in (38,43):
  r=R38 if i==38 else R43
  control=p+r[:2]+[r[4],r[5],r[9]]+[b[v]for v in [0,4,6]]
  hold=[b[v]for v in [1,2,3,5,7]]+[r[v]for v in [2,3,6,7,8]]
  q,e=fit(i,q0,control)
 elif i==156:
  control=p+[b[0],b[5]];hold=b[1:5]+b[6:]
  q,e=fit(i,q0,control)
 else:
  # Strahov lies beyond our flyable mesh. Use a reachable point on
  # the same bearing. No moving, flattening or hiding foreground roofs.
  control=p
  hold=b
  q,e=fit(i,[-1162.,78.,29.,5670.],control,regular=[.1,6,13,9,4,520.,1.,4.,4.])
 a,g,_=zip(*hold)
 d=project(q,a,center(i))-g
 stat=dict(n=len(e),rms=np.sqrt(np.mean(e**2)),peak=e.max(),test=len(hold),check=np.sqrt(np.mean(np.sum(d**2,axis=1))),count=len(first),initial=np.sqrt(np.mean(np.sum(first**2,axis=1))))
 return q,stat,control,hold

def survey():
 # The same stepped roof is legible behind the red-tiled nave in V38
 # and V43. Use the outer sill and the tops of its openings. Heights
 # are inferred from these exposures and IPR levels, not architectural
 # drawings. Two further photographic rays check the west side.
 # Points: finial, ball, foot of spear, onion, upper cap, top of arcade,
 # sill, projecting cornice, arch top, lower arcade sill.
 labels=['disc','ball','shaft','onion','upper','open','lintel','ledge','arch','sill']
 marks={
 10:([873,873,873,873,873,873,873,873,873,873],[435,449,460,481,491.5,501,512.2,529.1,536.4,561.4]),
 156:([312,312,312,313,313,313,314,314,314,None],[315,328,338,360,373,383,393,411,418,None]),
 38:([273,273,273,273,273,273,274,274,274,274],[311,324,335,356,366,375,386,403.7,410.7,437.5]),
 43:([347,348,348,348,348,348,349,349,349,349],[375,391,405,432,446,458,472,494,502,536]),
 17:([486,486,487,488,488,489,490,490,490,490],[369,382,394,416,424,434,444,461,467,496])}
 # Re-read 38 and 43 on the original 6016 x 4016 images. In the
 # oblique view use the projected rim, not the axis, at the openings.
 for i,left,top,x,ys in [
    (38,1576,1870,134,[70,154,218,351,425,486,555,658,701,868]),
    (43,1988,2270,190,[68,175,258,423,509,588,672,803,858,1068])]:
  marks[i]=([(left+x)*960/6016]*10,[(top+y)*641/4016 for y in ys])
 views={**read(),**{i:finish(i)[0] for i in tests}}
 pts=np.array([(i,n,x,y)for i,(u,v) in marks.items()for n,(x,y) in enumerate(zip(u,v))if y is not None])
 # Roof axis from horizontal sections at 49.7 to 59 m. Vertical priors
 # based on the profile changes and plate 10. Do not alter the cameras.
 start=np.r_[-568.825,-177.557,60,58.66,57.61,55.51,54.44,53.49,52.44,50.8,50.13,47.66]
 sigma=np.r_[.153,.159,.74,.42,.35,.26,.29,.48,.36,.26,.34,.4]
 def cost(q,output=False):
  e=np.array([project(views[i],[q[0],q[int(n)+2],q[1]],center(i))-[u,v]for i,n,u,v in pts])
  if output:return e
  return np.r_[(q-start)/sigma,(e/np.where(pts[:,:1]==17,8.,3.)).ravel()]
 q=least_squares(cost,start,loss='soft_l1',f_scale=1.65).x
 delta=cost(q,True)
 print('axis',q[:2].round(3),'heights',dict(zip(labels,map(float,q[2:].round(3)))))
 for k in marks:
  t=delta[pts[:,0]==k]
  print('cupola',k,len(t),'RMS',round(float(np.mean(np.sum(t**2,axis=1))**.5),3),'bias',t.mean(0).round(2))
 return q

items=[
 (156,'CC BY-SA 3.0','从北面看红瓦和两排天窗','沿着大穹顶的北侧向右看，坡瓦上清楚可辨的两排窗，一排五扇，另一排四扇。小塔在穹顶左下方，近处看学院北翼凸起的弧形气窗，沿瓦脊再看两列烟囱。','北坡天窗'),
 (38,'CC BY-SA 4.0','两座小塔之间的老城桥塔','近处西坡有四道眉形气窗，后面两列烟囱有高低差。沿屋脊从西门山花望向主穹顶。小铜塔的两层拱洞之外，还有河对岸的老城桥塔和圣方济各堂。','北坡天窗和河对岸'),
 (43,'CC BY-SA 4.0','铜顶小塔与西门山花','看近处红瓦上的天窗、后面的铜顶小塔和远处老城桥塔的两枚尖饰。','北坡天窗和河对岸'),
 (88,'CC BY-SA 3.0','从斯特拉霍夫方向望向南坡','南面露出钟塔和整段石栏。近处被遮挡的红瓦和远处屋顶能帮助辨认高差。','南坡天窗')]
def plates():
 from quad_fit import terrace
 raw=json.loads((HERE.parents[3]/'web/europe/prague/cupola/quad.json').read_text())['stacks']
 rows=[]
 for i,lic,title,note,what in items:
  q,m=terrace(i,raw)
  f=Path('v%d.jpg'%i)
  assert Image.open(f).size==(960,size[i])
  src=json.loads(f.with_suffix('.json').read_text())
  photo=dict(file='prague/cupola/'+f.name,source=src['source'],license=lic,author=src['author'],sha256=hashlib.sha256(f.read_bytes()).hexdigest())
  stat='以原片宽 960 像素计，%d 个定位点的拟合均方根偏差为 %.2f 像素。另用%s的 %d 个点复查，偏差为 %.2f 像素。'%(m['n'],m['rms'],what,m['test'],m['check'])
  if 'caps' in m:
   stat+='再核对未用来定位的 %d 处烟囱顶，偏差为 %.2f 像素。'%(m['caps'],m['cap'])
  if i==43:stat+='这张照片与另一张西侧长焦来自相近机位。'
  if i==88:stat+='原机位在可飞范围外，沿相同方向从较近处取景，前后景的重叠会改变。'
  rows.append(dict(key='ridge'+str(i),title=title,read=note,stat=stat,frame=[960,size[i]],**station(i,q),sky=0,mode='air',photo=photo))
 return rows
if __name__=='__main__':
 survey()
 views=plates()
 (HERE/'ridge.json').write_text(json.dumps(views,indent=2,ensure_ascii=False)+'\n')
 for row in views:print(row['key'],row['stat'])
