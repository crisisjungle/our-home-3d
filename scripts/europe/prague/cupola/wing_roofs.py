"""Three actual roof surfaces on the upper square.
In the cupola study folder, run after inn.py --survey, with --out set
to web/europe/prague/cupola. Coordinates in metres in N and S (courts.js).
The fixed edges close to the original IPR survey. Only the interior of
each patch is refit. No sampled clay is repeated on another property.
"""
import argparse,json
from scipy.sparse import diags,kron,eye,vstack,csr_matrix
from scipy.sparse.linalg import spsolve
from pathlib import Path
from precinct import C
import numpy as np, cv2
class Strip:
 def __init__(self,s):
  self.n=s=='n'
  self.A=-5 if self.n else 3
  self.B=-53 if self.n else -47
  self.z=np.load(C/(s+'roof.npy'))
  self.im=cv2.imread(str(C/(s+'roof.png')))
  self.D,self.U=np.mgrid[:self.z.shape[0],:self.z.shape[1]]/36
  self.U+=self.A;self.D+=self.B
 def at(self,u,d):
  return self.z[np.rint(36*(np.array(d)-self.B)).astype(int),np.rint(36*(np.array(u)-self.A)).astype(int)]
 def area(self,x,y,w,h):
  i,j=round((x-self.A)*36),round((y-self.B)*36)
  return self.z[j:j+round(36*h),i:i+round(36*w)]
s=Strip('s');n=Strip('n')
from precinct_panels import plane,pose,project,center
def points(k,rows):
 u,y,d=np.array(rows).T
 xyz=plane('southBack' if k==132 else 'northBack',u,y,d)
 return project(pose(k),xyz,center(k))*2

# Original retained eaves and hips in the 2009–16 model. Include the
# narrow triangular fold below the Hartig ridge along the party wall.
lots={
 '77194':(s,23,13,[[4.245,27.92,-.225],[20.546,27.92,-.092],
    [9.775,33.51,-6.286],[21.691,33.51,-6.49]]),
 '77121':(s,30,16,[[20.546,38.09,-.092],[42.056,38.09,-.033],
    [22.053,43.53,-8.421],[40.863,43.53,-7.567]]),
 '74524':(n,49,19,[[11.859,39.54,-.005],[49.487,39.42,0.],
    [11.872,45.53,-10.063],[39.237,45.52,-10.214]])}
# Widths and axes of openings in V132, V149 and the 36 px per metre
# orthoprojection from the 2023 city mesh. y is the outer lip (no snow).
profiles={
 '77194':[[8.296,-1.019,31.122,1.646],[12.462,-1.083,31.105,1.707],
          [16.783,-1.168,31.093,1.681]],
 '77121':[[28.404,-4.104,41.491,2.098],[35.45,-3.892,41.36,2.007]],
 '74524':[[15.445,-3.127,42.13,1.501],[22.628,-3.137,42.12,1.504],
          [29.431,-3.12,42.111,1.531],[36.635,-3.114,42.006,1.492]]}
skylights=[[25.47,-1.968,.767,.686],[38.683,-1.763,.764,.691]]
boxes=[ # u, d, top, width and depth. Measured across the top contour.
 [13.684,-11.362,46.778,1.556,.861],
 [19.46,-12.225,46.796,1.111,2.028],
 [19.761,-7.411,45.711,.889,1.028],
 [28.644,-10.645,46.758,1.194,.972],
 [33.032,-10.638,46.749,.917,1.],
 [36.12,-10.203,46.667,.652,1.166],
 [37.155,-10.217,46.685,1.287,2.011]]
# Evaluate piecewise-linear projected triangles using the diagonal in
# masonry.grid. The old roof, new survey and the held-out samples share
# the same footprints.
def bilinear(key,u,v):
 g,nx,nz,corners=lots[key]
 a,b,c,d=np.array(corners)
 def interp(j):
  l=(1-v)*a[j]+v*c[j]
  if key=='77121':
   l=np.interp(v,[0,12/16,1],[a[j],[21.691,42.27,-6.49][j],c[j]])
  r=(1-v)*b[j]+v*d[j]
  return l*(1-u)+r*u
 U,Y,D=map(interp,range(3))
 if key=='74524':
  # Include the change in roof direction at the north chimney returns.
  z=np.interp(U,[11.872,36.135,36.885,38.286,39.237],[-10.063,-10.195,-10.224,-10.227,-10.214])
  D+=v*(z-(c[2]*(1-u)+d[2]*u))
 return U,Y,D
def metrics(x):
 return np.round([np.median(np.abs(x)),np.mean(x**2)**.5,np.amax(np.abs(x))],4).tolist()
def grid(key):
 g,nx,nz,corners=lots[key]
 v,u=np.mgrid[:nz+1,:nx+1]
 X,Y,Z=bilinear(key,u/nx,v/nz)
 M,N=Y.shape
 v,u=(np.mgrid[:nz*12,:nx*12]+.5)/12.
 i,j=u.astype(int),v.astype(int)
 a=u-i;b=v-j
 w=np.stack((1-np.maximum(a,b),np.maximum(0,a-b),np.minimum(a,b),np.maximum(0,b-a)),-1)
 indices=((j*N+i)[...,None]+[0,1,N+1,N])
 def pos(mat):return (w*mat.ravel()[indices]).sum(2)
 U,H,D=map(pos,[X,Y,Z])
 T=g.at(U,D)
 ok=(u>.553)&(u<nx-.561)&(v>.609)&(v<nz-.567)&(abs(T-H)<1.494)
 for x,z,y,width in profiles[key]:
  ok&=(abs(U-x)>width*.59+.315)|(D>z+.346)|(D<z-3.5)
 if key=='74524':
  for x,z,y,width,depth in boxes:ok&=(abs(U-x)>.5*width+.239)|(abs(D-z)>.5*depth+.25)
 if key=='77121':
  for x,z,width,depth in skylights:ok&=(abs(U-x)>.5*width+.114)|(abs(D-z)>.5*depth+.123)
  ok&=(U<39.99)|(D> -6.422)
 if key=='77194':ok&=(U<19.812-.151*D)
 # Whole metre cells selected before fitting. They are not resampled
 # for training and no regularizer is driven by their error.
 held=(np.floor(U)*3+np.floor(-D)*5)%11==2
 test=held&ok;train=(~held)&ok
 free=np.arange(N*M).reshape(M,N)[1:(-1 if g.n else None),1:-1].ravel()
 def matrix(mark):
  return csr_matrix((w[mark].ravel(),(np.repeat(np.arange(mark.sum()),4),
    indices[mark].ravel())),shape=(mark.sum(),M*N))[:,free]
 A=matrix(train)
 d2=lambda L:diags([1.,-2.,1.],[0,1,2],shape=(L-2,L))
 R=vstack([kron(eye(M),d2(N))*1.91,kron(d2(M),eye(N))*2.372,
           eye(M*N)*.169],format='csr')[:,free]
 delta=T-H
 e=delta[train];weight=np.ones_like(e)
 for _ in range(6):
  W=diags(weight)
  h=spsolve(A.T@W@A+R.T@R,A.T@(e*weight))
  weight=1/(1+((A@h-e)/.122)**2)
 fit=Y.copy()
 fit.ravel()[free]+=h
 # Southern ridges have a separate return face. Preserve both corners
 # which meet the flanking gable. Mouths, stacks and the coping at the
 # crest must not reverse the slope found in the clay field.
 if not g.n:
  x=X[-1]
  if key=='77194':
   crest=np.interp(x,[9.77,11.72,16.6,19.16,21.69],[34.19,34.18,34.,33.95,33.95])
  else:
   crest=np.interp(x,[22.05,25.36,29.08,31.56,36.52,40.86],[43.84,43.85,43.88,44.04,43.89,43.87])
  fit[-1,1:-1]=crest[1:-1]-.061
  for j in range(1,len(fit)-1):
   fit[j]=np.minimum(np.maximum(fit[j-1]+.084,fit[j]),fit[-1]-.112*(len(fit)-j-1))
 mm=np.rint(fit*1000)/1000
 before=metrics(delta[test]);after=metrics((T-pos(mm))[test])
 print(key,int(train.sum()),int(test.sum()),'median rms max',before,after,
       'min step',float(np.min(np.diff(mm,axis=0))))
 assert after[1]<before[1]
 return np.rint(np.stack([X,mm,Z],-1)*1000).astype(int).tolist()

def check():
 # Screen-space checks on the registered survey and two completely
 # different dates. The last southern gable is hidden behind a lamp.
 for key,obs in {'77194':[(343.,504.),(497.5,512.)],
                 '77121':[(1001.,210.),(1218.,230.)],
                 '74524':[(1106.,707.),(1184.,700.),(1261.,693.),(1344.,689.)]}.items():
  q=points(149 if key=='74524' else 132,
           [(u,y,d)for u,d,y,w in profiles[key]][:len(obs)])
  screen=q-np.array(obs)
  print('registered %s, full plate'%key,len(obs),'px',
        np.round(np.linalg.norm(screen,axis=1),2).tolist())
 south=points(132,[(21.31,44.1,-7.811),(41.19,45.61,-7.42),(10.919,35.33,-7.87)])
 print('V132 flues, full pixels',south.round(1).tolist())
 # A chimney behind a front stack is visible from the air only.
 north=points(149,[(u,y,d) for u,d,y,b,h in boxes])
 print('V149 flues, full pixels',north.round(1).tolist())
samples=[(s,8,14.25,-5.5,-3.733),(s,15,19.4,-5.743,-3.815),(s,9.18,11.603,-3.771,-.539),
 (s,22.37,26.9,-7.13,-2.651),(s,29.89,33.68,-6.423,-.523),(s,37,39.11,-6.96,-2.432),
 (n,13,18.34,-9.68,-6.55),(n,24,27.46,-8.849,-.56),(n,30.75,35.11,-8.747,-1.045),(n,15,30.11,-2.94,-.844)]
def ripples(g,l,r,a,b,debug=False):
 patch=g.im[round((a-g.B)*36):round((b-g.B)*36),round((l-g.A)*36):round((r-g.A)*36)].mean(2)
 out=[]
 for h in (patch,patch.T):
  F=np.abs(np.fft.rfft((h-cv2.GaussianBlur(h,(33,33),4.28))*np.hanning(h.shape[1]),n=1440,axis=1)).mean(0)
  x=np.arange(100,420)
  best=max(x,key=lambda i:F[i])
  m=np.argmax(F[147:295])+147
  out.append([40/best,40/m,F[m]/np.median(F[x])])
 return np.round(out,3).tolist()

def course_map(strip,patch,x,d):
 # Estimate per-pixel residual phase after demodulating the strongest
 # measured component. Preserve curvature and partial repairs. Store
 # slow phase / confidence only; the shader recovers the actual lips.
 D,U=(np.mgrid[:patch.shape[0],:patch.shape[1]]/36.).astype('f')
 D+=d;U+=x
 ref=patch.copy()
 def swap(X,Z,alpha):
  nonlocal patch
  rgb=cv2.remap(ref,((X-x)*36).astype('f'),((Z-d)*36).astype('f'),cv2.INTER_CUBIC)
  patch=patch*(1-alpha[...,None])+rgb*alpha[...,None]
 # The old orthoprojection contains the tops of the actual dormers.
 # Occluded clay immediately *under* these overhangs is unknown. Continue
 # the same row from the next exposed piece, not the timber silhouette.
 def box(u,z,w,h):
  return np.clip(.5+minEdge(u,z,w,h)*9,0.,1.)
 def minEdge(u,z,w,h):return np.minimum(w-abs(U-u),h-abs(D-z))
 if strip.n:
  for u,z,t,w in profiles['74524']:
   a=box(u-.081,z-1.14,.87,1.799)*np.clip(1.-(z-D-2.2)*2,0.,1.)
   swap(U+1.964,D,a)
  freq=4.047*D
  amp=1.38
 else:
  for u,z,t,w in profiles['77194']:
   # Rise of the *same* course as it crosses two metres of roof.
   dx=3.045 if u<10 else -1.131 if u<14 else -.339
   a=box(u,z-.795,1.027,1.427)*np.clip(1.-(z-D-1.91)*2.16,0.,1.)
   # In the front of all three windows the neighbouring two metres
   # are shaded too. At those crossings sample a whole number of courses
   # uphill and retain only the original shadow's luminance.
   steps=np.rint((D+4.326)*4.741)
   rows=D-(steps+.148*dx)/4.741
   swap(U+dx,rows,a)
   lum=ref.mean(2)
   shade=np.clip((85.-lum)/53,0,1)*np.clip((U-u-.33)*3.,0.,1.)
   patch*=1-.477*(a*shade)[...,None]
  grey=U>20.5-.175*D
  freq=np.where(grey,4.931*U,4.741*D+.148*U)
  amp=np.where(grey,6.79,2.91)
 mono=patch.mean(2)
 high=mono-cv2.GaussianBlur(mono,(23,23),4.56)
 p=2*np.pi*freq
 def band(osc):return cv2.GaussianBlur(osc*high,(39,39),6.)
 real=band(np.cos(p));imag=band(np.sin(p))
 length=np.hypot(real,imag)
 conf=np.clip(length/amp,0,1)*np.clip((patch[:,:,2]-patch[:,:,0]-18.)/35.,0.,1.)
 phases=np.stack([conf,.5+.5*imag/(length+.00001),.5+.5*real/(length+.00001)],2)
 return patch,cv2.resize(phases,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA)

def plate(out):
 # No rescale of either side. Row 16 at d=-15.50 (south), 626 at
 # d=-14.5 (north). Keep the dark rakes, local repairs and sunlit patches.
 result=np.zeros((1200,1584,3),np.uint8)
 angles=np.zeros((1200,1584,3),'f')
 for i,sample in enumerate(samples):
  print('period',i,ripples(*sample)[0 if 3<=i<=5 else 1])
 for strip,x,d,j in [(s,3.,-15.5,16),(n,9.5,-14.5,626)]:
  a=round(36*(x-strip.A));b=round(36*(d-strip.B))
  patch=strip.im[b:b+570,a:a+1584].astype('f4')
  patch,phase=course_map(strip,patch,x,d)
  angles[j:j+570,:patch.shape[1]]=cv2.resize(phase,(patch.shape[1],570))
  b1,g,r=cv2.split(patch)
  clay=np.clip((r-b1-7.)/57.,0,1)*np.clip((r-73.)/55.,0,1)
  scale=[.282,.218,.124] if strip.n else [.284,.228,.123]
  base=patch*(1-clay[:,:,None]*np.array(scale))
  gain=base-cv2.GaussianBlur(base,(7,7),1.24)
  val=np.clip(base+.349*gain,0,255).astype('u1')
  result[j:j+570,:val.shape[1]]=val
 small=cv2.resize(angles,(396,300),interpolation=cv2.INTER_AREA)
 assert cv2.imwrite(str(out/'courses.webp'),np.rint(small*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,96])
 assert cv2.imwrite(str(out/'wing.webp'),result,[cv2.IMWRITE_WEBP_QUALITY,96])
def make(out):
 check()
 plate(out)
 data={k:grid(k)for k in lots}
 res=dict(data=data,profiles=profiles,skylights=skylights,boxes=boxes)
 (out/'wing.json').write_text(json.dumps(res,separators=(',',':'))+'\n')
if __name__=='__main__':
 cli=argparse.ArgumentParser()
 cli.add_argument('--out',type=Path,required=True)
 make(cli.parse_args().out)
