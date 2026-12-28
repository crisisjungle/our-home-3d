"""Plane sweep of the six independent 2026 views on the central camera's
rays. Keep local texture correlation and the distinctness of the peak.
The input lighting and view angle vary, and deep occlusions are common.
The sparse result constrains a hand-profiled relief, not a full scan.
"""
import cv2 as cv
import numpy as np
import sys
from vestryRestored import base,photo,width,height,matrix,look,project,back,calibrated
from scipy.ndimage import median_filter
cv.setNumThreads(3)
windows={1:(-1.20,3.29,.62,5.956),2:(-.78,2.53,.74,4.131),
         3:(.046,2.38,1.28,3.91),4:(-1.255,2.46,.18,4.90),6:(-.792,2.02,.77,3.18)}
def plane(c,P):
    s=(P-c[:3].astype('f'))@matrix(c).astype('f')
    q=s[...,:2]/-s[...,2,None]
    q[...,1]*=-1
    return q*(np.float32(c[6])*(1+np.float32(c[9])*(q[...,0]**2+q[...,1]**2)))[...,None]+c[7:9].astype('f')
def grey(i):
    src=cv.cvtColor(photo(i),cv.COLOR_RGB2GRAY)
    src=cv.createCLAHE(1.6,(20,20)).apply(src)
    return cv.GaussianBlur(src,(0,0),1.23 if i==7 else 2.).astype('f')
def sweep(i,C,m=274):
    x0,y0,x1,y1=windows[i]
    v,u=np.mgrid[0:round(m*(y1-y0)),0:round(m*(x1-x0))].astype('f')
    X=np.stack([x0+u/m,y1-v/m,0*u+.27],axis=-1)
    R=C[7]
    T=np.float32((X-R[:3])/(.27-R[2]))
    A=X-.27*T
    sheet=grey(7)
    U=plane(R,X)
    raw=cv.remap(sheet,U*(sheet.shape[1]/width[7]),None,cv.INTER_AREA)
    g=grey(i)
    c=C[i]
    sc=g.shape[1]/width[i]
    def box(a):return cv.boxFilter(a,-1,(11,11))
    def comp(a):
        t=a-119
        f=box(t)
        return t,f,1./np.sqrt(np.maximum(0.,box(t*t)-f*f)+32.)
    ref,ave,nrm=comp(raw)
    levels=np.arange(.025,.698,.004,dtype='f')
    score=np.empty((len(levels),*u.shape),dtype='f')
    for j,d in enumerate(levels):
        V=plane(c,A+T*d)*sc
        z=cv.remap(g,V,None,cv.INTER_LINEAR)
        w,bn,bv=comp(z)
        b=((box(ref*w)-ave*bn)*nrm)*bv
        b[(V[...,0]<44)|(V[...,1]<44)|(V[...,0]>g.shape[1]-44)|(V[...,1]>g.shape[0]-44)]=-.99
        score[j]=b
    k=score.argmax(0)
    y,x=np.indices(k.shape)
    def at(j):return score[np.clip(k+j,0,len(levels)-1),y,x]
    peak=at(0);left=at(-1);right=at(1)
    d=levels[k]+np.clip(.002*(right-left)/np.maximum(.001,2.*peak-left-right),-.002,.002)
    P=A+T*d[...,None]
    for j in range(-6,7):score[np.clip(k+j,0,len(levels)-1),y,x]=-1.
    margin=peak-score.max(0)
    s=cv.medianBlur(d,5)
    ok=(peak>.58)&(margin>.047)&(np.abs(s-d)<.013)&(k>0)&(k<len(levels)-1)
    pts=np.column_stack([P[ok],peak[ok],margin[ok]])
    print(i,ok.sum(),np.round(np.percentile(pts[:,2],[5,25,50,75,95]),4),flush=True)
    rgb=cv.applyColorMap(np.uint8(np.clip(d*390,0,255)),cv.COLORMAP_TURBO)
    rgb=np.where(ok[...,None],rgb,raw[...,None]*.16)
    cv.imwrite(str(base/f'disp{i}.jpg'),np.uint8(rgb))
    return pts
def measure(C):
    points={str(i):sweep(i,C) for i in windows}
    np.savez_compressed(base/'relief26.npz',**points)
if __name__=='__main__':measure(calibrated())
