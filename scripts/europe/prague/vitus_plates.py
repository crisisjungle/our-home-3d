"""Infer St Vitus glazing and Wenceslas Chapel viewpoints from the
rectification quads in vitus_art.py. These are in-sample errors. Even a
perfect overlay cannot determine the depth of an object or the viewpoint
uniquely from a planar surface, so we also bound camera and eye height.
"""
import numpy as np
import json
from pathlib import Path
from scipy.optimize import least_squares

def project(values, corners):
    x,y,z,tilt,roll,f,cx,cy=values
    X,Y=np.asarray(corners).T
    X,Y=X-x,Y-y
    depth=z*np.cos(tilt)+Y*np.sin(tilt)
    v=z*np.sin(tilt)-Y*np.cos(tilt)
    return np.array([cx+f*(X*np.cos(roll)-v*np.sin(roll))/depth,
                     cy+f*(v*np.cos(roll)+X*np.sin(roll))/depth]).T

def align(key,w,h,quad,W,low,high,initial,transform):
    marks=[[-W/2,high],[W/2,high],[W/2,low],[-W/2,low]]
    x0=np.array([0,1.68,*initial[:2],0,initial[2],w/2,h/2])
    scale=np.array([1,.28,2,.21,.03,w*.25,w*.032,h*.047])
    def loss(t):
        d=(project(t,marks)-quad).flatten()
        return np.r_[d/2,(t-x0)/scale]
    fit=least_squares(loss,x0,bounds=([-2,1.10,1.21,.09,-.18,.2*w,.35*w,.28*h],[2.3,2.16,13,1.42,.18,2*w,.65*w,.72*h]))
    x,y,z,tilt,roll,f,cx,cy=fit.x
    err=project(fit.x,marks)-quad
    eye=transform(x,y,z)
    target=transform(x,y+z*np.tan(tilt),0)
    rms=np.sqrt(np.mean(np.sum(err**2,axis=1)))
    print(key,fit.x.round(5),'px',np.round(err,2),round(rms,2))
    return dict(key=key,eye=eye,target=target,fov=np.degrees(2*np.arctan2(h/2,f)),
      bearing=roll,hShift=1-2*cx/w,shift=1-2*cy/h,marks=len(quad),rms=round(rms,2),fitWidth=w)


if __name__=='__main__':
    rows=[
        align('u12',280,420,[[61,53],[227,53],[269,402],[15,402]],5.08,2.4,12.26,
              [7,.61,330],lambda x,y,z:[26.30+x,y,z-20.32]),
        align('c8_65',500,500*2/3,[[185,46],[307,46],[394,310],[110,310]],10.51*.508-.052,4.088,12.54,
              [5.3,.88,286],lambda x,y,z:[69.895-z,y,20.635+x])]
    Path(__file__).with_name('vitus_inside.json').write_text(json.dumps(rows,indent=2)+'\n')
