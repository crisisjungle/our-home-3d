"""Professed house on the N side of St Nicholas, Malá Strana, 75652.
Run in the external IPR survey directory after quad_check.cjs --survey.
See README.md for the camera, raster and copyright sources.
"""
from pathlib import Path
import cv2,json,numpy as np,hashlib,argparse

d=Path('quad')
p=122.
def capture(fetch=False):
 from tiles import readMesh
 if fetch:
  from sections import fetch as download
  d.mkdir(exist_ok=True)
  download((-628,-231,-556,-179),d/'nodes.json')
 b=readMesh(16,d/'nodes.json')
 rgb,Y,valid=b.overhead(-630,-230,.025,3000,2080)
 b.close()
 cv2.imwrite(str(d/'top.png'),rgb)
 np.savez_compressed(d/'layers.npz',y=Y,v=valid)

def detect(y):
 n,labels,stats,_=cv2.connectedComponentsWithStats((y[:2015]>47.2).astype('u1'))
 peaks=[]
 for i,(u,v,w,h,count) in enumerate(stats[1:],1):
  if count<60:continue
  Y=y[v:v+h,u:u+w]
  U,V=np.meshgrid(np.arange(w),np.arange(h))
  mask=labels[v:v+h,u:u+w]==i
  top=Y[mask].max()
  if top<47.21:continue
  layer=mask&(Y>top-.585)
  xx,zz=U[layer],V[layer]
  peaks.append([(xx.min()+xx.max()+1)*.0125+u/40-630,(zz.min()+zz.max()+1)*.0125+v/40-230,
   top,np.ptp(xx)*.025+.025,np.ptp(zz)*.025+.025])
 assert len(peaks)==23
 # Preserve the original plate indices: component no. 6 was found to
 # contain two separate caps after increasing the section cutoff.
 # Index by metre-scale site, not by the labelling order of OpenCV.
 order=[(-587,-221),(-571,-220),(-613,-218),(-609,-217),(-605,-217),
        (-572,-217),(-585,-217),(-590,-217),(-615,-215),(-571,-211),
        (-566,-211),(-615,-207),(-571,-206),(-615,-202),(-571,-201),
        (-616,-197),(-571,-196),(-616,-192),(-571,-191),(-571,-186),
        (-571,-181),(-616,-182),(-570,-216)]
 delta=np.linalg.norm(np.array(peaks)[None,:,:2]-np.array(order)[:,None,:],axis=-1)
 choice=np.argmin(delta,axis=1)
 assert len(set(choice))==23 and np.max(np.min(delta,axis=1))<.8
 peaks=[peaks[i] for i in choice]
 return np.array(peaks)

# Physical chimney tops, numbered in row-major order from the IPR raster.
# V156 was used in addition to V38 (original 6016 px downsampled to 960).
# V43 is reserved for reprojection. It was made from nearly the same site
# as V38, giving a repeatability check rather than a third viewing angle.
T156={1:(225.5,479),2:(62,462),3:(563,481),4:(506,480),5:(459,479),6:(101,459),
 7:(229,475),8:(295.5,475),9:(600,478),10:(127,456),11:(85,456.5),
 12:(645,471),13:(160.5,453),14:(672,467),15:(193,449),16:(696,465),
 17:(226.5,447),18:(719,461),19:(258.5,443),20:(288.5,440),21:(317,437),22:(763.5,456)}
T38={9:(21,478.9),12:(111.4,476.0),14:(170.7,474.8),15:(44.2,436.5),
     16:(227.3,472.5),17:(93.3,435.0),18:(284.4,471.4),19:(145.2,433.1),
     20:(195.2,431.6),21:(248,430.2),22:(397.4,466.9)}
T43={9:(23,589),12:(139.8,586),14:(215.5,584.8),15:(55.0,536),16:(288.3,582.7),
 17:(118.0,534.6),18:(361.1,580.9),19:(184.3,532.8),20:(249.7,530.1),21:(316.0,528.5),22:(506.1,575.4)}
FIT38=(9,12,15,17,18,19,21)
FIT156=(2,3,4,5,8,9,10,14,15,16,19,21)
def terrace(i,raw):
 from distant import fit,tests,finish,project,center
 old,stat,control,hold=finish(i)
 if i not in (38,156,43):return old,stat
 raw=np.asarray(raw)
 lookup={38:T38,156:T156,43:T43}[i]
 use={38:FIT38,156:FIT156,43:()}[i]
 extra=[(raw[n-1,[0,2,1]],m,'cap'+str(n))for n,m in lookup.items()if n in use]
 skip=[(raw[n-1,[0,2,1]],m,'cap'+str(n))for n,m in lookup.items()if n not in use]
 def difference(q,rows):
  a,b,_=zip(*rows)
  return float(np.mean(np.sum((project(q,a,center(i))-b)**2,axis=1))**.5)
 points=control+extra
 q,e=fit(i,tests[i][2],points)
 stat.update(n=len(e),rms=np.sqrt(np.mean(e**2)),peak=e.max(),check=difference(q,hold),
             caps=len(skip),firstCap=difference(old,skip),cap=difference(q,skip))
 return q,stat

# Lip trace in IPR2023 upright orthographic (14 px/m).
# Side = outward direction of the mouth.
LIPS = {
 'W':[(93,229),(91,360),(88,494),(85,626)],
 'E':[(255,361),(253,496),(251,627)],
 'N':[(178,60),(287,61),(392,63),(541,94),(682,94),(867,97)],
 'n':[(404,232),(514,233),(683,237)],
 'e':[(944,231),(942,366),(941,501),(938,636)],
 'w':[(769,364),(767,500),(764,636)]}
def mouths(y):
 offsets={'W':(-1,0),'E':(1,0),'N':(0,-1),'n':(0,1),'e':(1,0),'w':(-1,0)}
 out=[]
 for code,group in LIPS.items():
  a,b=offsets[code]
  for u,v in group:
   x,z=(u+.5)/14-630,(v+.5)/14-230
   du,dv=np.mgrid[-1.96:1.96:.04,-.51:.68:.03]
   def probe(u,v):
    return y[np.rint((z+230+u*a+v*b)*40).astype(int),np.rint((x+630-u*b+v*a)*40).astype(int)]
   # Ledge in the 2023 mesh. The leading course occludes parts
   # of the arched edge in the oblique photographs.
   surf=probe(du,dv)
   diff=surf+.655*dv
   baseline=np.median(diff[np.abs(du)>1.6])
   rise=diff-baseline
   mask=rise>.22
   crest=np.max(rise,axis=1)
   mask &= np.abs(du)<1.38
   assert np.sum(mask)>300 and crest.max()>.45
   # Check with V38. Approx. 2.8 m wide in all four openings.
   out.append([code,round(x,4),round(z,4),round(float(np.quantile(rise[mask],.98)),4)])
 return out

# The 2009 roof and the 2023 envelope differ by several decimetres.
# Correct shared levels with interior samples from each triangle.
# Stacks and vents are rejected as outliers. Keep the plan footprint.
FACES=[*range(41),45]
def refit(g,y):
 f=g[FACES]
 keys,ids=np.unique(f.reshape(-1,3),axis=0,return_inverse=True)
 ids=ids.reshape(-1,3)
 rows=[]; heights=[]; hold=[]
 for k,t in enumerate(f):
  xz=t[:,[0,2]]
  i,j=np.floor((xz.min(0)+[630,230])*40).astype(int)
  a,b=np.ceil((xz.max(0)+[630,230])*40).astype(int)
  vs,us=np.mgrid[j:b:10,i:a:10]
  pts=np.column_stack([(us.ravel()+.5)/40-630,(vs.ravel()+.5)/40-230,np.ones(us.size)])
  mat=np.column_stack([xz,np.ones(3)])
  if abs(np.linalg.det(mat))<1e-6:continue
  weights=pts@np.linalg.inv(mat)
  indices=weights.min(1)>.017
  weights=weights[indices]
  u,v=us.ravel()[indices],vs.ravel()[indices]
  surf=y[v,u]
  delta=surf-weights@t[:,1]
  use=(delta<.46)&(delta>-.45)
  W=np.zeros((sum(use),len(keys)))
  W[:,ids[k]]=weights[use]
  rows.append(W)
  heights.append(delta[use])
  hold.append(((u[use]//10+v[use]//10*3)%7)==0)
 A=np.vstack(rows);e=np.hstack(heights);test=np.hstack(hold)
 lock=np.where(keys[:,1]<40,.092,.235)
 fit=A[~test]; target=e[~test]
 offset=np.zeros(len(keys))
 for _ in range(16):
  w=1/np.hypot(1,(fit@offset-target)/.059)
  R=fit.T*w
  offset=np.linalg.solve(R@fit+np.diag((.31/lock)**2),R@target)
 def stats(v):return np.round([np.median(abs(v)),np.mean(v**2)**.5],4)
 print(sum(test),'unused bare plane samples, median and RMS metres',stats(e[test]),'→',stats(e[test]-A[test]@offset))
 g=g.copy()
 g[FACES, :,1]+=offset[ids]
 return g,keys,offset

def plane(t):
 mat=np.column_stack([t[:,0],t[:,2],np.ones(3)])
 return np.linalg.solve(mat,t[:,1])

def rect(q,f):
 from distant import project,center
 # Use the two surveyed west slopes. A portion between openings
 # three and four has intact courses away from any ridge or shadow.
 rgb=cv2.imread('l38.jpg')
 assert rgb.shape[:2]==(4016,6016)
 a0,b0=(plane(f[38])[:2]+plane(f[39])[:2])*.5
 step=np.hypot(a0,b0)
 y,x=np.mgrid[:920,:1910]/p
 run=y/np.hypot(1,step)
 z=-208+(x*a0-b0*run)/step
 x=-618.38-(a0*run+x*b0)/step
 xz=np.column_stack([x.ravel(),z.ravel(),np.ones(x.size)])
 a,b=f[38],f[39]
 bary=xz@np.linalg.inv(np.column_stack([a[:,0],a[:,2],np.ones(3)]))
 h=np.where(bary[:,1]>=0,xz@plane(a),xz@plane(b))
 X=np.column_stack([x.ravel(),h,z.ravel()])
 uv=project(q,X,center(38))*[6016/960,4016/641]
 m=uv.reshape(x.shape+(2,)).astype('f')
 return cv2.remap(rgb,m,None,cv2.INTER_LANCZOS4),m

def pitch(a):
 gray=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
 tw,th=46,64
 cost=cv2.matchTemplate(gray,gray[249:249+th,943:943+tw],cv2.TM_CCOEFF_NORMED)
 rows,cols=np.mgrid[-5:6,-17:18]
 basis=lambda x,y:np.stack([x,y,np.ones_like(x),x*x,x*y,y*y],-1)
 grid=basis(cols.ravel(),rows.ravel())
 uv=grid[:,:3]@np.array([[24.92,.15],[.1,38.45],[943.,249.]])
 for radius in [11,8,6]:
  best=[]
  for u,v in np.rint(uv).astype(int):
   patch=cost[v-radius:v+radius+1,u-radius:u+radius+1]
   y,x=np.unravel_index(patch.argmax(),patch.shape)
   i,j=u-radius+x,v-radius+y
   ys,xs=np.mgrid[j-2:j+3,i-2:i+3]
   weight=np.exp((cost[ys,xs]-cost[j,i])*33)
   best.append([(xs*weight).sum()/weight.sum(),(ys*weight).sum()/weight.sum()])
  model=np.linalg.lstsq(grid,best,rcond=None)[0]
  uv=grid@model
 rms=np.mean(np.sum((uv-best)**2,axis=1))**.5
 step=model[[0,1],[0,1]]/p
 print('Measured %s joints, spacing %s m, RMS %.3f px'%(len(uv),step.round(6),rms))
 y,x=np.mgrid[0:400,0:800]
 grid=basis(x/25-16.,y/40-5.)
 sample=grid@model+[tw/2,th/2]
 return step,sample.astype('f4')

def write(out):
 if hashlib.sha256(Path('l38.jpg').read_bytes()).hexdigest()!='74393659784d4010ecd205c6a47aa81c9f51b466c8da271bfc0e9d7542f1ea33':
  raise ValueError('V38 original required')
 G=np.array(json.loads((d/'ipr.json').read_text())['roofs'])
 Y=np.load(d/'layers.npz')['y']
 assert Y.shape==(2080,3000)
 stacks=detect(Y).round(4)
 openings=mouths(Y)
 g,keys,offset=refit(G,Y)
 q,_=terrace(38,stacks)
 a,m=rect(q,g)
 step,grid=pitch(a)
 uv=cv2.remap(m,grid,None,cv2.INTER_LINEAR)
 img=cv2.remap(cv2.imread('l38.jpg'),uv,None,cv2.INTER_LANCZOS4)
 assert cv2.imwrite(str(out/'quad.webp'),img,[cv2.IMWRITE_WEBP_QUALITY,96])
 data=dict(stacks=stacks.tolist(),dormers=openings,
           levels=np.column_stack([keys,keys[:,1]+offset]).round(4).tolist(),
           spacing=step.round(6).tolist())
 (out/'quad.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

if __name__=='__main__':
 cli=argparse.ArgumentParser()
 cli.add_argument('--out',type=Path,required=True)
 cli.add_argument('--survey',action='store_true')
 cli.add_argument('--fetch',action='store_true')
 args=cli.parse_args()
 if args.survey or args.fetch:capture(args.fetch)
 write(args.out)
