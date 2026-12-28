"""East slope and raised return over the ceremonial entrance of HAMU.
Run in the external IPR survey folder after precinct.py --fetch.
Local u grows north, d east, y in the city's vertical coordinate frame.
"""
from precinct import C,planes,readMesh
from pathlib import Path
import numpy as np,cv2,json,argparse
def roof_source():
 b=readMesh(16,C/'precinct.json')
 try:
  a,w,*_=planes['prince']
  dx,dz=np.subtract(w,a)/np.linalg.norm(np.subtract(w,a))
  # Direction +d toward the square. Upper edge at depth -16.
  p=40
  ortho,depth,valid=b.overhead(-691,-231,1/p,32*p,96*p)
  d,u=np.mgrid[:19*p,:89*p].astype('f')/p
  d-=16
  x=((a[0]+691)+dx*u-dz*d)*p-.5
  v=((a[1]+231)+dz*u+dx*d)*p-.5
  def remap(im):return cv2.remap(im,x.astype('f'),v.astype('f'),cv2.INTER_LINEAR)
  im,z=remap(ortho),remap(depth)
  print(z.shape,np.nanquantile(z,[.05,.15,.5,.76,.98]))
  np.save(C/'pRoof.npy',z)
  cv2.imwrite(str(C/'pRoof.png'),im)
  cv2.imwrite(str(C/'pRoof.jpg'),cv2.resize(im,(1424,304),interpolation=cv2.INTER_AREA))
 finally:b.close()

def spectral(im):
 periods=[]
 for x,X,y,Y in [(5.72,12.2,-3.6,-2.42),(13.82,22.01,-8.2,-6.5),(20,29.4,-5.6,-2.8),(31.6,38.56,-9.3,-7.47),(55.6,64.21,-5.4,-4.4),(69.2,79.7,-6.8,-5.78),(72,82,-4.3,-3.64),(23.4,27.67,-9.5,-2.5)]:
  crop=im[round((16+y)*40):round((16+Y)*40),round(x*40):round(X*40)].mean(2)
  crop=crop-cv2.GaussianBlur(crop,(31,31),7)
  out=[]
  for c in [crop,crop.T]:
   F=abs(np.fft.rfft(c*np.hanning(c.shape[1]),n=1600,axis=1)).mean(0)
   k=np.argmax(F[140:255])+140
   out.append('%.4f %.2f'%(40/k,F[k]/np.median(F[140:255])))
  periods.append(float(out[0].split()[0]))
  print(x,y,out)
 return np.median(periods)


# Exact horizontal and vertical joints with the retained hip and rear roof.
# Store the knots in world space only for the old/new seam checks.
ridge=np.array([[0,34.84,0],[8.253,42.7,-10.411],[52.379,43.1,-11.11],
                [55.236,41.34,-9.091],[58.384,41.34,-8.954],
                [82.043,41.33,-8.181],[87.496,34.84,0]])
vents=[[10.42,-5.68],[18.68,-5.77],[27.2,-5.81],[36.6,-6.49],[45.9,-6.31],
       [55.78,-6.16],[65.27,-5.92],[75.67,-5.86]]
# U and D locations read in the original 40 px/m, including the single
# hatch on the metal pitched return. The flatter end bays have longer lights.
lights=[[9.09,-2.714,.832,.711],[18.78,-2.806,.747,.683],
 [17.36,-10.018,.771,.447],[26.725,-10.187,.661,.446],
 [48.284,-10.763,.723,.422],[60.622,-3.926,.708,.573],
 [68.912,-4.135,.814,.583],[75.426,-3.259,.843,.813],[77.972,-3.166,.94,.853],
 [81.428,-3.053,.961,.816],[42.68,-3.502,.818,.909]]
def hips(u):
 return (np.interp(u,ridge[:,0],ridge[:,1]),np.interp(u,ridge[:,0],ridge[:,2]),
         np.interp(u,[0,41.303,87.496],[0,-1.161,0]))
def stacks(h):
 out=[]
 for x,z in [(12.78,-11.477),(19.6,-10),(28.5,-10.27),(49.71,-9.67)]:
  a=round(x*40);b=round((16+z)*40)
  y0=h[b-87:b+87,a-87:a+87];top=y0.max()
  v,u=np.nonzero(y0>top-.639)
  out.append([(u.min()+u.max()+2*a-174)/80,(v.min()+v.max()+2*b-174)/80-16,
    float(top),(np.ptp(u)+1)/40,(np.ptp(v)+1)/40])
 return np.round(out,3)
def roof(h):
 # Piecewise bilinear residual against the previous ruled slope. Keep
 # perimeter knots fixed, reject chimneys, windows, vents and the tympanum.
 from scipy.sparse import csr_matrix,diags,kron,eye,vstack
 from scipy.sparse.linalg import spsolve
 D,U=np.mgrid[:642:3,:3500:3].astype('f8')/40
 D-=16;H=h[:642:3,:3500:3]
 yp,dp,de=hips(U)
 T=(D-de)/np.minimum(-.0001,dp-de)
 base=34.84+T*(yp-34.84)
 valid=(U>1.24)&(U<86.41)&(D<de-1.41)&(D>dp+.269)&(np.abs(H-base)<1.661)
 for x,z in vents:valid&=(abs(U-x)>1.24)|(D<z-2.022)|(D>z+.148)
 for x in [16.851,30.83,52.924,67.432]:valid&=(abs(U-x)>1.06)|(D< -4.23)
 for x,z,_,w,l in stacks(h):valid&=(abs(U-x)>w*.5+.309)|(abs(D-z)>l*.5+.293)
 valid&=(abs(U-41.526)>7.356)|(D< -6.168+abs(U-41.413)*.415)
 train=valid.copy();test=valid.copy()
 # Withhold whole metre patches, not just individual neighbouring pixels.
 mod=(np.floor(U)*7+np.floor(-D)*3)%11==5
 test&=mod;train&=~mod
 x=np.unique(np.r_[ridge[:,0],np.arange(3.2,86,3.2),41.303])
 p=12;n=len(x);m=p+1
 def interp(use):
  u=U[use];v=T[use]*p
  i=np.searchsorted(x,u)-1;j=v.astype(int)
  a=(u-x[i])/(x[i+1]-x[i]);b=v-j
  k=i*m+j
  return csr_matrix((np.stack([(1-a)*(1-b),a*(1-b),(1-a)*b,a*b],1).ravel(),
    (np.repeat(np.arange(len(i)),4),(k[:,None]+[0,m,1,m+1]).ravel())),shape=(len(i),n*m))
 keep=np.arange(n*m).reshape(n,m)[1:-1,1:-1].ravel()
 X=interp(train)[:,keep]
 delta=(H-base)[train]
 diff=lambda l:diags([1.,-2.,1.],[0,1,2],shape=(l-2,l))
 A=vstack([kron(diff(n),eye(m))*.891,kron(eye(n),diff(m))*1.761,eye(n*m)*.126],format='csr')[:,keep]
 e=1.
 for j in range(6):
  W=diags(np.broadcast_to(e,len(delta)))
  q=spsolve(X.T@W@X+A.T@A,X.T@(e*delta))
  e=1./(1+((X@q-delta)/.147)**2)
 correction=np.zeros((n,m))
 correction[1:-1,1:-1]=q.reshape(n-2,p-1)
 y,d,a=hips(x)
 levels=34.84+np.outer(y-34.84,np.linspace(0,1,m))+correction
 assert np.all(np.diff(levels[1:-1],axis=1)>-.02)
 def metrics(values):return [round(float(v),4) for v in (np.median(abs(values)),np.mean(values**2)**.5,np.max(abs(values)))]
 truth=(H-base)[test]
 print('Ground patches:',train.sum(),test.sum(),metrics(truth),metrics(truth-interp(test)[:,keep]@q))
 return np.rint(np.column_stack([x,a,d,levels])*1000).astype(int).tolist()

def make(out):
 h=np.load(C/'pRoof.npy')
 rgb=cv2.imread(str(C/'pRoof.png'))
 width=spectral(rgb)
 assert .198<width<.209
 # 40 px/m keeps about eight pixels per tile at its real location. Avoid
 # clipping the skylights by retaining additional apron along all 4 sides.
 # The oblique material is much brighter under midday roof illumination.
 # Transfer a single exposure and white balance to the observed clay only.
 patch=rgb[136:646,:3520].astype('f')
 b,g,r=cv2.split(patch)
 clay=np.clip((r-b-18.)/47.,0,1)*np.clip((r-100.)/50.,0,1)
 val=patch*(1-clay[:,:,None]*np.array([.481,.448,.21]))
 grain=val-cv2.GaussianBlur(val,(7,7),1.29)
 val=np.clip(val+grain*.394,0,255).astype('u1')
 assert cv2.imwrite(str(out/'palace.webp'),val,[cv2.IMWRITE_WEBP_QUALITY,96])
 rows=roof(h)
 eyebrows=[]
 for x,d in vents:
  z=np.arange(d-.65,d+.08,.025)
  def height(q):return h[np.rint((z+16)*40).astype(int),round((x+q)*40)]
  v=height(0)-.5*(height(-1.41)+height(1.41))
  eyebrows.append([x,d,round(float(v.max()),3)])
 print('Eyebrows',eyebrows)
 report=dict(rows=rows,spacing=width,eyebrows=eyebrows,stacks=stacks(h).tolist(),lights=lights)
 (out/'palace.json').write_text(json.dumps(report,separators=(',',':'))+'\n')

if __name__=='__main__':
 cli=argparse.ArgumentParser()
 cli.add_argument('--survey',action='store_true')
 cli.add_argument('--out',type=Path,required=True)
 args=cli.parse_args()
 if args.survey:roof_source()
 make(args.out)
