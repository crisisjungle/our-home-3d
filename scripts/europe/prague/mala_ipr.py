"""Orthogonal wall and depth extractions on the retained IPR project axes."""
from hill_ipr import bake
from mala_survey import TEMP
from functools import lru_cache
import numpy as np
import cv2

FACES={
 # South to north turns left of the church. The six arcades are on 76178.
 'B':([-482.476,-218.074],[-484.765,-185.807]),
 'L':([-461.67,-216.62],[-482.476,-218.074]),
 'H':([-498.15,-229.75],[-483.30,-228.60]),
 'N':([-517.45,-230.85],[-498.15,-229.4]),
 'A':([-484.76,-185.81],[-486.58,-163.77]),
 'K':([-486.58,-163.77],[-488.94,-143.66]),
 'G':([-545.9,-169.02],[-518.56,-155.37])
}
class Wall:
    def __init__(self,a,b):
        self.a=np.array(a)
        self.w=np.linalg.norm(np.subtract(b,a))
        self.r=np.subtract(b,a)/self.w
        self.n=self.r[::-1]*[-1.,1.]
    def __call__(self,u,y,d=0.):
        x,z=self.a+self.r*u+self.n*d
        return np.array([x,y,z])
    def grid(self,u,d):
        return self.a+u[...,None]*self.r+d[...,None]*self.n
    def local(self,p):
        return (np.asarray(p)-self.a)@np.column_stack([self.r,self.n])

F={k:Wall(*p)for k,p in FACES.items()}
Y0=47.
DX=.025
W0=-2.
def walls():
    def view(reader,tex):
        for key,f in F.items():
            width=round((f.w-2*W0)/DX)
            h=round((Y0-8.)/DX)
            x,z=f.a+f.r*W0
            q=([x,Y0,z],[f.r[0],0,f.r[1]],[0,-1,0],[f.n[0],0,f.n[1]],DX,DX,2.65,0,0,width,h)
            img,y=tex.sample(width,h,[q])
            cv2.imwrite(str(TEMP/f'ipr{key}.jpg'),img,[1,96])
            np.savez_compressed(TEMP/f'ipr{key}.npz',d=np.int16(np.clip(np.rint(y*1000),-32768,32767)))
    bake((-555,-248,-449,-132),view)

@lru_cache
def load(k):
    return cv2.imread(str(TEMP/f'ipr{k}.jpg')),np.load(TEMP/f'ipr{k}.npz')['d']*.001
if __name__=='__main__':walls()
