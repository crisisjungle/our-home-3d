"""Optional independent control of the 2023 → 2026 aerial registration.

Statistics refer to accepted local matches, not an accuracy bound for
every structure. Tiles were repointed, trees moved and 553 was rebuilt.
"""
from storch_ipr import read,FRONT,RES,X,Z,WIDTH,axes
import numpy as np
import cv2
from scipy.optimize import least_squares
src,h=read();aerial=cv2.imread(str(FRONT/'aerial26.png'))
res=RES
v,u=np.indices(h.shape,dtype='f4')
x=X+(u+.5)*res;z=Z+(v+.5)*res
s=np.maximum(h-7.6,0.)
def projection(t):
 px=x+s*(t[0]+t[1]*(x-745)+t[2]*(z+72))
 pz=z+s*(t[3]+t[4]*(x-745)+t[5]*(z+72))
 r=np.stack([(px-690)*20-.5,(pz+121)*20-.5],axis=-1).astype('f4')
 return cv2.remap(aerial,r,None,cv2.INTER_CUBIC)
def gray(im):
 y=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4')
 y=cv2.GaussianBlur(y,(0,0),1.42)
 mu=cv2.GaussianBlur(y,(0,0),17.1)
 sd=np.maximum(5.,np.sqrt(np.maximum(0.,cv2.GaussianBlur((y-mu)**2,(0,0),14.47))))
 return np.clip(128.+56.*(y-mu)/sd,0,255).astype('u1')
p=np.array([-.142,0.,0.,-.107,0.,0.])
m=projection(p)
a,b=gray(src),gray(m)
ys,xs=np.where((h>24)&(x<783)&(x>705)&(z<-52)&(z>-86))
picker=np.random.default_rng(66354).choice(len(ys),size=6700,replace=False)
R=[]
for r,c in zip(ys[picker],xs[picker]):
 w=31;l=69
 sample=a[r-w:r+w,c-w:c+w]
 if sample.std()<24:continue
 tests=b[r-l:r+l,c-l:c+l]
 score=cv2.matchTemplate(tests,sample,cv2.TM_CCOEFF_NORMED)
 _,mx,_,(du,dv)=cv2.minMaxLoc(score)
 if mx<.655:continue
 du+=w-l;dv+=w-l
 if abs(s[r+dv,c+du]-s[r,c])>.8:continue
 R.append([x[r,c],z[r,c],s[r,c],du*res,dv*res,mx])
R=np.array(R)
print("verified matches",len(R))
height=R[:,2]
B=np.c_[np.ones(len(R)),R[:,0]-745.,R[:,1]+72.]
for j in range(2):
 t0=p[3*j:3*j+3]
 err=R[:,3+j]
 fit=least_squares(lambda t:(B@t*height-err)*R[:,5]**3,[0.,0.,0.],loss='soft_l1',f_scale=.067)
 print((fit.x+t0).round(7),np.percentile(err-fit.x@B.T*height,[5,25,50,75,95]).round(3))
for i in range(6):
 o,u,d=axes(i);pp=R[:,:2]-o;xx=pp@u;zz=-pp@d
 m=(xx>0)&(xx<WIDTH[i])&(zz>0)&(zz<(15 if i!=4 else 10))
 if m.any():
    r=R[m,3:5]
    print(i,m.sum(),np.median(r,axis=0).round(3),np.percentile(r,[10,90],axis=0).round(3).ravel())
np.savetxt(FRONT/'ties.txt',R,fmt='%.5f')
