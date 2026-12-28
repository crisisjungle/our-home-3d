#!/usr/bin/env python3
"""Independent scale check on the EXTERIOR stone at the lower registers.
Use the original study/milan/choir51-1920.jpg, not an interior view.
Zairon, CC BY-SA 4.0, Milano Cattedrale di Santa Maria Nascente
Chorfenster 2.jpg. No direct metric width measurement is implied.
"""
import numpy as np, cv2 as cv
from scipy.optimize import least_squares
from pathlib import Path
import hashlib,sys
path=Path(sys.argv[1])/'milan/choir51-1920.jpg'
assert hashlib.sha256(path.read_bytes()).hexdigest()=='c6f881d8ebf7a6de385ffc962ac60c26d4d9ac9ae6b4c3de2d174bd939147915'
img=cv.imread(str(path),cv.IMREAD_GRAYSCALE).astype('f4')
# Vertical coordinates of ten crossbars at 980 x 1408. The lowest is
# the edge of the masonry, not one of the lead lines. The left and right
# boundaries are followed in the full-size image between stone sculpture
# shelves. The penultimate wire crosses the nine-row joint, so discard it.
baseline=[1330,1269.5,1210,1153,1095,1039,983,928,874,818,765]
scale=img.shape[1]/980
obs=[]
for i,y in enumerate(baseline):
    u=int(y*scale)
    if not i:u-=9
    sides=[]
    for x,sign in [(241+1.3*i,-1),(718-.85*i,1)]:
        area=img[u-8:u+8,round(x*scale)-16:round(x*scale)+17]
        edge=np.median(np.diff(cv.GaussianBlur(area,(5,1),.934),axis=1),axis=0)*sign
        sides.append((round(x*scale)-16+np.argmax(edge)+.5)/scale)
    obs.append([y,*sides])
obs=np.array(obs)
t=1.2*np.arange(11) # physical pitch assumption
def proj(p):
    z,b,f,w,x0,slope=p
    h=(z-b*t)/(1.+t*f)
    return np.column_stack((h,(x0+slope*t-w*.5)/(1.+t*f),(x0+slope*t+w*.5)/(1.+t*f)))
mask=[0,1,2,4,5,6,7,8,10]
initial=[1330,44,.0039,474,479,1.99]
p=least_squares(lambda p: (proj(p)-obs)[mask].ravel(),initial,loss='soft_l1').x
print(np.round(obs,1))
print('fit',p.round(5),'check',np.round((proj(p)-obs)[[3,9]],2))
# Fronto-parallel approximation at y=0. Unknown focal length, principal
# point and small residual tilt in the oblique capture limit accuracy.
print('Approximate width along sill',round(p[3]/(p[1]+p[0]*p[2]),4),'m')
