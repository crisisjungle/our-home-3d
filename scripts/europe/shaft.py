"""Candoglia pier shafts, Chabe01 plates im149L and im146L, CC BY-SA 4.0.
Undo the oblique projection of four visible runs of blocks along the shaft.
Normalize low frequency illumination. Maintain the veining of each piece.
"""
import numpy as np
import cv2 as cv
from photoplates import warp,out,Image

def strip(id,quad):
    a=warp(id,quad,136,816,1920).astype('float32')
    broad=cv.GaussianBlur(a,(0,0),45,97)
    a=(a+6)/(broad+6)*np.float32([163,151,138])
    # Photographs contain grazing shadow across each half-rounded shaft.
    # Remove strong longitudinal gradients the renderer will already supply.
    avg=cv.GaussianBlur(a.mean(axis=0,keepdims=True),(0,0),2)
    return a/(1+(avg-avg.mean(axis=1,keepdims=True))*.005)
def make():
    parts=[
      strip('im149L',[(465,49),(567,72),(536,715),(425,710)]),
      strip('im149L',[(1439,71),(1556,39),(1590,680),(1477,688)]),
      strip('im149L',[(1195,106),(1264,88),(1271,526),(1204,535)]),
      strip('im146L',[(483,53),(550,61),(546,451),(480,453)])
    ]
    # Wrap along mortar lines. The four runs form a single four-lobe period.
    b=np.hstack(parts)
    for i in range(4):
        a=np.roll(b,-136*i,axis=1)
        for j in range(11):
            p,q=a[:,j].copy(),a[:,-1-j].copy()
            g=.49*(1-j/11)**2
            a[:,j]=p*(1-g)+q*g;a[:,-1-j]=q*(1-g)+p*g
        b=np.roll(a,136*i,axis=1)
    for j in range(11):
        p,q=b[j].copy(),b[-1-j].copy()
        g=.49*(1-j/11)**2
        b[j]=p*(1-g)+q*g;b[-1-j]=q*(1-g)+p*g
    Image.fromarray(np.uint8(np.clip(b,0,255))).save(out/'shaft.webp',quality=94,method=6)
if __name__=='__main__':make()
