"""Plane sweeps for the two heads immediately right of the main entrance.
Depth is along the street normal, not along a viewing ray. Tie confidence
is carried through the solve. Never use a low confidence point on its own.
"""
from projection import *
def grey(i,sigma):
    a=cv.cvtColor(photograph(i),cv.COLOR_BGR2GRAY)
    return cv.GaussianBlur(a,(0,0),sigma).astype('f')
def smooth(z,n):
    return cv.boxFilter(z,-1,(n,n),normalize=True,borderType=cv.BORDER_REFLECT)
def texture(a,k):
    m=smooth(a,k)
    return m,np.sqrt(np.maximum(smooth(a*a,k)-m*m,0)+18.)
def scores(i,j,bounds,scale,levels,offset=(0,0),step=None):
    """Use near and wider support windows. Integration is performed in
    the control image. A planar patch is only an initial hypothesis."""
    x,y=np.meshgrid(np.arange(bounds[0],bounds[2],scale),np.arange(bounds[1],bounds[3],scale))
    q=np.stack([x,y],-1)
    a0=flat(i,q,0)
    dz=flat(i,q,1)-a0
    w=grey(i,scale*.38)
    a=cv.remap(w,q.astype('f'),None,cv.INTER_LINEAR)
    base=grey(j,step or max(.44,scale*camera(j)[2]/camera(i)[2]*.39))
    grids=[(7,.48),(15,.34),(31,.18)]
    params=[(k,f,*texture(a,k))for k,f in grids]
    out=[]
    for h in levels:
        uv=project(j,a0+dz*h)
        b=cv.remap(base,(uv+offset).astype('f'),None,cv.INTER_LINEAR)
        s=0.
        for k,f,m,e in params:
            bm,be=texture(b,k)
            s=s+f*(smooth(a*b,k)-m*bm)/e/be
        out.append(s)
    return q,np.stack(out)
def peaks(scores,levels):
    k=np.argmax(scores,axis=0)
    sc=np.max(scores,axis=0)
    z=levels[k]
    return z,sc
def show(a,b,lo=.04,hi=.83):
    x=np.clip((a-lo)/(hi-lo),0,1)
    c=cv.applyColorMap(np.uint8(x*255),cv.COLORMAP_TURBO)
    return np.uint8(c*np.clip(b[...,None]*1.25,.11,1))
if __name__=='__main__':
    lev=np.arange(.04,.86,.008)
    q,score=scores(15,16,[1160,1140,3060,2380],4,lev)
    z,c=peaks(score,lev)
    cv.imwrite('sweep.png',show(z,c))
    np.savez('sweep.npz',q=q,z=z,c=c)
