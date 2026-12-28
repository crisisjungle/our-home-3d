# Slate on the south-facing roof in Ludek's F43 oblique photograph.
# Thin-plate variations are observed, not a guarantee of the slate dimensions.
import hashlib, sys, cv2 as cv
import numpy as np
from pathlib import Path
HERE=Path(__file__).resolve().parent
cache=Path(sys.argv[1])
f=cache/'prague/fri/src/f43-960.jpg'
assert hashlib.sha256(f.read_bytes()).hexdigest()=='e216e400caabb106e4e75c793b07976cdbeacb1bb3586dd228ca511fe04b5750'
src=cv.imread(str(f))
M=np.float32([[-176.94302,767.2404],[202.00342,687.6608],[411.85648,864.60034],[33.317078,1015.9976]])
dst=np.float32([[0,0],[780,0],[780,659],[0,659]])
project=cv.getPerspectiveTransform(M,dst)
plane=cv.warpPerspective(src,project,(780,659),flags=cv.INTER_CUBIC)
# In a rectified elevation at 60 pixels / m, the two strongest
# off-origin correlation peaks are (15,-12) and (13,15) pixels.
# Estimate the continuous repeat vectors from four overlapping windows.
from scipy.optimize import minimize
from scipy.ndimage import gaussian_filter
g=cv.cvtColor(plane,cv.COLOR_BGR2GRAY).astype('f')
lap=g-gaussian_filter(g,1.65)
grid=np.indices((123,128),dtype='f')[::-1]+np.float32([224,183])[:,None,None]
def patch(dx,dy):return cv.remap(lap,grid[0]+np.float32(dx),grid[1]+np.float32(dy),cv.INTER_LINEAR)
a=patch(0,0)
def score(d):return -np.corrcoef(a.ravel(),patch(*d).ravel())[0,1]
def fit(x,y):
 r=minimize(score,[x,y],method='Powell',bounds=[(x-1.6,x+1.6),(y-1.6,y+1.6)],tol=.035)
 return r.x
u,v=fit(28,2),fit(-1,26)
print('pitch, course on slope (m)',u,np.linalg.norm(u)/60,v,np.linalg.norm(v)/60)
N=512
x,y=np.indices((N,N),dtype='f')[::-1]
gutter=.38
def offset(a,b):
 pt=np.float32([212,196])[:,None,None]+(u[:,None,None]*a+v[:,None,None]*b)
 return cv.remap(plane,pt[0].astype('f'),pt[1].astype('f'),cv.INTER_CUBIC)
s=x*5/N;t=y*5/N
accum=np.zeros((N,N,3),float)
# Feather at one registered course, with no mirrored joints.
for i in (0,5):
 for j in (0,5):
  w=lambda a:np.clip(a/gutter,0,1)
  accum+=offset(s+i,t+j)*((1-w(s) if i else w(s))*(1-w(t) if j else w(t)))[:,:,None]
cv.imwrite(str(HERE.parents[2]/'web/europe/quay/slate.webp'),np.clip(accum,0,255).astype('uint8'),[cv.IMWRITE_WEBP_QUALITY,97])
