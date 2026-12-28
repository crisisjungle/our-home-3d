"""Cross-check the pavement against Dall'Orto's Arcimboldi monument photo.

The 1144 x 1820 file is cropped. A fit on a single wall only does not
determine focal length and depth. Include the 13 visible floor features
and keep a soft constraint on the existing frontal registration at nine
points. Do not mistake those nine constraints for fresh measurements.
See north.json for the plate revision, and the camera used for its UVs.
"""
from pathlib import Path
import json

import numpy as np
from scipy.optimize import least_squares

# Offsets in courses from the black field, then x,y in the bottom 460 rows.
A = np.array([
    (0,0,620,172),(-1,0,55,175),(.5,-.5,869,117),(-.5,-.5,361,121),
    (0,-1,589,77),(0,1,675,334),(-.5,.5,317,245),(.5,.5,961,235),
    (-.5,1.5,263,456),(-.35,-.35,432,136),(.35,-.35,788,130),
    (-.35,.35,421,218),(.35,.35,846,214)])
points = A[:,2:]
wall = np.array([[i,j,.6] for i in [-1.57,0.,1.57] for j in [.1,2.5,4.9]])
plate = json.loads((Path(__file__).parent/'aisles/north.json').read_text())
u,y,d,t,f,cx,cy = plate['fittings']['37']['camera']
w = 1144/500
frontal = np.r_[u,y,d,t,0.,0.,f*w,cx*w,cy*w-1360]
prior = np.array([0.,1.55,8.2,.04,0,0,2249,570,-450])
sigma = np.array([.55,.14,1.5,.04,.05,.012,160,80,122])


def project(x, obj):
    ex,ey,ez,tilt,yaw,roll,lens,x0,y0 = x[:9]
    front = np.array([np.cos(tilt)*np.sin(yaw),np.sin(tilt),-np.cos(tilt)*np.cos(yaw)])
    right = np.array([np.cos(yaw),0,np.sin(yaw)])
    up = np.cross(right,front)
    basis = np.array([right*np.cos(roll)+up*np.sin(roll),right*np.sin(roll)-up*np.cos(roll),front])
    xyz = (obj-[ex,ey,ez])@basis.T
    return lens*xyz[:,:2]/xyz[:,2:]+[x0,y0]


def floor_error(x):
    origin,angle,pitch,depth = x[9:]
    rotation = np.array([[np.cos(angle),np.sin(angle)],[-np.sin(angle),np.cos(angle)]])
    xz = A[:,:2]@rotation*pitch+[origin,depth]
    return project(x,np.c_[xz[:,0],np.zeros(len(xz)),xz[:,1]])-points


def residual(x):
    reg = project(x,wall)-project(frontal,wall)
    return np.r_[floor_error(x).flatten(),reg.flatten()*1.32,(x[:9]-prior)/sigma*13,
                 x[9]/.19*6,x[10]/.018*6,(x[11]-1.744)/.030*27,(x[12]-2.65)/.27*21]


fit = least_squares(residual,np.r_[prior,0.,0.,1.76,2.65]).x
rms = np.sqrt(np.mean(np.sum(floor_error(fit)**2,axis=1)))/w
print('Camera',fit[:6].round(7),'lens and principal point',((fit[6:9]+[0,0,1360])/w).round(5))
print('Paving',fit[9:].round(7),'RMS, 13 floor points at 500 px width',round(rms,3))
assert rms<3.4
