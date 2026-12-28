"""City terrain snapshots, no duplicate elevation model."""
from mala_survey import terrain,SHEET
from functools import lru_cache
import numpy as np
import shapely as sh

class Patch:
    def __init__(self,bounds=SHEET):
        vertices,indices=terrain()
        pts=vertices[indices]
        x,z,e,s=bounds
        q=(pts[:,:,0].min(1)<e)&(pts[:,:,0].max(1)>x)&(pts[:,:,2].min(1)<s)&(pts[:,:,2].max(1)>z)
        self.raw=pts[q]
        uv=self.raw[:,:,[0,2]]
        norm=np.cross(self.raw[:,1]-self.raw[:,0],self.raw[:,2]-self.raw[:,0])
        m=np.abs(norm[:,1])>1e-7
        self.ids=np.where(q)[0][m]
        self.points=self.raw[m]
        self.uv=uv[m]
        self.polys=sh.polygons(self.uv)
        self.look=sh.STRtree(self.polys)
        self.dy=-norm[m][:,[0,2]]/norm[m][:,1:2]
        self.intercept=self.points[:,0,1]-np.sum(self.uv[:,0]*self.dy,axis=1)

    def sample(self,xz):
        n=np.asarray(xz).shape
        pts=np.reshape(xz,(-1,2))
        u,t=self.look.query(sh.points(pts),predicate='intersects')
        y=np.full(len(pts),-np.inf)
        np.maximum.at(y,u,self.intercept[t]+(self.dy[t]*pts[u]).sum(1))
        y[~np.isfinite(y)]=np.nan
        return y.reshape(n[:-1])

    def overlap(self,geo):
        t=self.look.query(geo,predicate='intersects')
        return t,sh.intersection(geo,self.polys[t])

@lru_cache
def patch():return Patch()
