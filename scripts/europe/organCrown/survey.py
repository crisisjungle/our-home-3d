"""Milan organ, registered interior plates. Run from the repository root."""
from pathlib import Path as P
import json,numpy as np
from scipy.optimize import least_squares
class Camera:
    def __init__(self, row):
        o=row['options']; c=o['camera']
        self.eye=np.array(c['eye'])
        z=self.eye-c['target']; z/=np.linalg.norm(z)
        x=np.cross([0,1,0],z); x/=np.linalg.norm(x)
        y=np.cross(z,x)
        a=o['roll']
        c,s=np.cos(a),np.sin(a)
        self.R=np.array([x*c+y*s,x*s-y*c,-z])
        w,h=self.frame=row['frame']
        self.f=.5*h/np.tan(np.radians(o['fov']*.5))
        self.uv=np.array([.5*w*(1-o['hShift']),.5*h*(1-o['shift'])])
    def project(self,p):
        d=(np.array(p)-self.eye)@self.R.T
        return d[...,:2]*self.f/d[...,2:]+self.uv
    def back(self,xy,i=2,z=9.6):
        d=np.atleast_2d((np.array(xy)-self.uv)/self.f)
        ray=np.c_[d,np.ones(len(d))]@self.R
        return self.eye+ray*(z-self.eye[i])/ray[:,i:i+1]
shots={r['key']:Camera(r)for r in json.loads(P('scripts/europe/organ/pairs.json').read_text())}
C,A,R,D=[shots['organ'+key]for key in ('Crown','Ambulatory','Ranks','Angled')]
plan=json.loads(P('web/europe/inside/organ/vault.json').read_text())
def arc(side,t,radius,z):
    x,y,w,r=plan['axis']
    a=t*np.arccos((r-w)/(r+radius))
    return np.stack([x+side*((r+radius)*np.cos(a)-(r-w)),y+(r+radius)*np.sin(a),z+0*t],-1)

