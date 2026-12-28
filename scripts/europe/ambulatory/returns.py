#!/usr/bin/env python3
"""Engaged shafts at the two junctions of the three east windows.

Contour begins on the axial window wall and ends along the diagonal.
Plan from Vallardi V and moulding ratios from XXVI H/I. Estimate the radial
taper, bed heights and projected limits on the Arendt plate. The north
return has no corresponding close-up so only the profile transfers.
"""
from rosario import *
v=np.array(json.loads((here/'rosario.json').read_text())['pose'])
cam,ray,R=rotate(v)
X=149.684
Z=13.6825-(1.28+(X-144.724)*np.sin(.739896981))/np.cos(.739896981)
a=np.linspace(-np.pi/2,.739896981,181)
# The continuous lower rolls have a rounded arris and a flatter leading
# side. At 1.22 m six shafts emerge with deep, unequal re-entrant notches.
def section(par):
    length,start,taper,seat,lobes=par
    t=np.linspace(0.,6.,len(a))
    turn=np.mod(t,1.)
    crest=np.sin(np.pi*turn)
    d=length*(1.-taper*np.linspace(0.,1.,len(a))**1.8)
    p=(np.cos(a)*d,np.sin(a)*d)
    b=1.-.038*(1.-crest)**2
    h=1.-lobes*(1.-np.maximum(0.,crest)**.57)
    def point(y,r,top):
        m=r/start*(1.-top+top*h) if top else r/start*b
        return np.column_stack((X-m*p[0],np.full(len(a),y),Z+m*p[1]))
    return point
def project(p):return cam((p-centre)@frame)
# y and radius of contact lines, observed left/right boundary, centre y.
# No points on the two power outlets or the spotlight itself constrain the fit.
marks=np.array([
  [0.,142,38,240,534],[15,142,39,240,520],[34,141,41,238,502],
  [54,117,60,231,485],[72,125,51,232,468],[83,113,64,229,454],
  [89,117,57,228,450],[97,105,72,219,442],[249,107,68,213,0],
  [343,107,65,211,0],[427,107,62,208,0]])
def inspect(par):
    length,start,taper,seat,lobes=par
    shape=section(par)
    rows=[]
    for y,r,l,s,b in marks:
        top=np.clip((y-84.)/15,0.,1.)
        q=project(shape(y/79.7*seat,r,top))
        rows.append([q[:,0].min()-l,q[:,0].max()-s,(q[87:112,1].mean()-b) if b else 0])
    return np.array(rows)
if __name__=='__main__':
    guess=np.float64([1.36,107.,.135,.997,.159])
    sig=np.float64([.059,3.1,.088,.041,.083])
    train=[0,1,3,4,6,7,8,10]
    def loss(p):return np.r_[(p-guess)/sig,inspect(p)[train].ravel()/2.15]
    fit=least_squares(loss,guess,loss='soft_l1')
    print(fit.x.round(6))
    print(inspect(fit.x).round(2))
    P=section(fit.x)
    raw=inspect(fit.x)
    limits=raw[:,0:2]
    def rms(x):return round(float(np.mean(x*x)**.5),3)
    err=dict(trainCount=16,holdCount=6,edgeRms=rms(limits[train]),holdRms=rms(limits[[2,5,9]]))
    print(err)
    obj=dict(X=X,Z=Z,fit=fit.x.round(8).tolist(),marks=err)
    (here.parents[2]/'web/europe/inside/ambulatory/returns.json').write_text(json.dumps(obj,indent=2)+'\n')
