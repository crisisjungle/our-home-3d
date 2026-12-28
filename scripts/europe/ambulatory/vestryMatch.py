"""Match restored south vestry details across March 2026 photographs and
the 2007 station cameras. No changes to the historic camera solutions.
Use a bounded disk cache only for the retained cross-image coordinates.
"""
import json,sys
from pathlib import Path
import cv2 as cv
import numpy as np
from plates import here,work,image,sources
cv.setNumThreads(2)
base=work/'milan/sacrestia'
ids=[7,1,2,3,4,6,195,196,197,198] # 5 is a crop of 4, not a separate camera
def photo(i):
    return image(('cd' if i<100 else 'da')+str(i))
def features(i):
    a=cv.cvtColor(photo(i),cv.COLOR_RGB2GRAY)
    sc=min(1,2300/max(a.shape))
    t=cv.resize(a,None,fx=sc,fy=sc,interpolation=cv.INTER_AREA)
    t=cv.createCLAHE(2.1,(11,11)).apply(t)
    kp,d=cv.SIFT_create(nfeatures=10240,contrastThreshold=.021,edgeThreshold=13).detectAndCompute(t,None)
    v=np.array([q.pt for q in kp])/sc
    d=np.sqrt(d/(d.sum(1,keepdims=True)+1e-9))
    nn=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=90))
    nn.add([d])
    nn.train()
    return v,d,nn
def pair(a,b):
    (u,d,f),(v,e,g)=a,b
    def keep(aa,bb,lim):
        return {i.queryIdx:i.trainIdx for i,j in bb.knnMatch(aa,k=2) if i.distance<lim*j.distance}
    m=keep(d,g,.874)
    n=keep(e,f,.874)
    common=np.asarray([u[i].tolist()+v[j].tolist() for i,j in m.items() if n.get(j)==i])
    if len(common)<16:return np.zeros((0,4))
    P,Q=common[:,:2],common[:,2:]
    H,t=cv.findHomography(P,Q,cv.USAC_MAGSAC,8.,maxIters=6000,confidence=.999)
    if H is None:return np.zeros((0,4))
    p=cv.perspectiveTransform(P[:,None,:],H)[:,0,:]
    cand=common[np.linalg.norm(p-Q,axis=1)<230.]
    if len(cand)<14:return np.zeros((0,4))
    F,k=cv.findFundamentalMat(cand[:,:2],cand[:,2:],cv.USAC_MAGSAC,3.4,.999,4500)
    return cand[k.ravel()>0] if k is not None else np.zeros((0,4))
def generate():
    cv.setRNGSeed(36)
    F={}
    q={}
    for r,i in enumerate(ids):
        x=F[i]=features(i)
        print(i,end=' : ')
        for j in ids[:r]:
            if j>100 and i>100:continue
            E=pair(x,F[j])
            print(j,len(E),end='; ',flush=True)
            if len(E)>13:q[f'{i}-{j}']=np.round(E,3)
        print(flush=True)
    np.savez_compressed(base/'portal-matches.npz',**q)
if __name__=='__main__':generate()
