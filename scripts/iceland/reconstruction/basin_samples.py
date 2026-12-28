"""Foreground support for the lower basin from six views and a withheld pair.

All coordinates in ENU metres. Downstream rock observations only. #68 is
used here only for cross-view depth consistency. #137 is a high flow check.
The first two plates were exposed five minutes apart on 26 June 2018.
Motion-blurred white water does not constrain the permanent bed.
"""
import json
from functools import lru_cache
import cv2
import numpy as np
from basin_views import DIR,IMAGES,rays,observations,radial,P,candidate,dims

# A narrow intersection angle makes range much noisier than altitude.
# Group single-station pairs only when there is useful parallax.
SOURCES=[(83,84),(83,106),(83,23),(83,114),(84,35),(84,114),(35,106),(35,23),(23,114),(106,114)]
TEST=[(83,68),(35,68),(68,114)]
@lru_cache(None)
def cameras():
    return {int(k): np.array(v['p']) for k,v in json.loads((DIR/'rig.json').read_text()).items()}

@lru_cache(4)
def pixels(k):
    return cv2.imread(IMAGES[k][0],cv2.IMREAD_COLOR|cv2.IMREAD_IGNORE_ORIENTATION)
def read(k,uv):
    w,h=dims(k)
    u,v=np.clip(uv.astype(int),0,[w-1,h-1]).T
    return pixels(k)[v,u,::-1]
def land(k,c):
    r,g,b=np.asarray(c,'f').T
    gray=.278*r+.542*g+.18*b
    # Midtones are admitted even on the monochrome camera. Blue-grey
    # regions (open water, foam, bright spray) cannot initialise a face.
    strict=(b<g+4)&(b<r+6)&(gray<147)
    winter=k==114
    return (strict|((g>1.13*b+2)&(r>b+2)&(gray<177)))&(gray>(7 if winter else 12))

def pair(i,j,group):
    q=observations(i,j,.31,.91,group)
    if not len(q):return None
    q=q[candidate(q,i)&candidate(q[:,2:],j)]
    f,g=cameras()[i],cameras()[j]
    A,B=P(i,f),P(j,g)
    a=radial(i,f,q[:,:2],True)
    b=radial(j,g,q[:,2:4],True)
    x=rays(np.c_[a,b],A,B)
    e,n,z=x.T
    keep=(49<e)&(e<64.54)&(n> -3.7)&(n<16.9)&(2.12<z)&(z<11.5)
    x,a,b,q=x[keep],a[keep],b[keep],q[keep]
    def direction(origin):
        r=x-origin[:3]
        return r/np.linalg.norm(r,axis=1,keepdims=True)
    aa,bb=direction(f),direction(g)
    angle=np.linalg.norm(np.cross(aa,bb),axis=1)
    def residual(point,projection):
        p=x@projection[:,:3].T+projection[:,3]
        return np.linalg.norm(point-p[:,:2]/p[:,2:],axis=1)
    err=np.hypot(residual(a,A),residual(b,B))
    c=read(i,q[:,:2]);d=read(j,q[:,2:4])
    keep=(err<1.93)&(angle>.094)&land(i,c)&land(j,d)
    # Repeated crops are correlated. Track cameras and native pixel
    # coordinates to merge the observations from each pair downstream.
    score=q[:,4]**1.26*np.exp(-.62*err**2-.74*q[:,5]**2)*np.clip(angle/.31,.19,1.)
    return np.c_[x,score,q[:,:4],err,c,d][keep]

def combine(i,j):
    a=[p for name in ('band','core','ledge') if (p:=pair(i,j,name)) is not None]
    data=np.concatenate(a)
    order=np.argsort(-data[:,3])
    cell=np.floor(data[order,4:6]/2).astype(int)
    _,use=np.unique(cell[:,0]*8192+cell[:,1],return_index=True)
    return data[order[use]].astype('f')
def build(pairs,name):
    arrays={}
    counts={}
    for i,j in pairs:
        a=combine(i,j)
        key=f'{i}-{j}'
        arrays[key]=a
        counts[key]=[len(a),*np.percentile(a[:,8],[50,90]).round(4).tolist()]
        print(key,len(a),np.round(counts[key][1:],3),flush=True)
    np.savez_compressed(DIR/f'{name}.npz',**arrays)
    return counts

if __name__=='__main__':
    r={'fitted':build(SOURCES,'support'),'cross':build(TEST,'check')}
    (DIR/'measurements.json').write_text(json.dumps(r,indent=1)+'\n')

