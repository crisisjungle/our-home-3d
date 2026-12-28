#!/usr/bin/env python3
"""Register Gerda Arendt's Milan Cathedral, floor (CC0) at 1248 x 936.
u runs right from the window's axis, d towards the viewer, y is elevation.
The 23 mm equivalent in EXIF gives about 829 px on the full diagonal.
All plate coordinates are read on the same 4:3 crop. Estimated pose only.
"""
import numpy as np
from pathlib import Path
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
import json
here=Path(__file__).resolve().parent
field=np.float64([[0,0,558,655],[1,0,855,708],[0,1,296,758],[-1,0,362,620],[0,-1,696,599],[-1,-1,524,576],[1,1,670,882],[-2,0,219,596],[-1,1,90,691],[1,-1,934,624],[0.5,0.5,596,730],[0.5,-0.5,761,640],[-0.5,0.5,337,672],[-0.5,-0.5,540,604],[1.5,0.5,1041,827],[1.5,-0.5,1089,690]])
# Vertical easel, bottom of the coping, and visible points on the floor.
rim=np.float64([[464,150],[704,83],[701,521],[476,508]])
sill=np.float64([[232,204],[467,149],[714,79],[997,0]])
ground=np.float64([[249,526],[458,544],[716,569],[988,598],[1230,627]])
s,c=np.sin(.739896981),np.cos(.739896981)
frame=np.array([[-c,0,-s],[0,1,0],[s,0,-c]])
centre=np.r_[144.724-1.28*s,0.,13.6825-1.28*c]
def rotate(v):
    x,y,d,yaw,pitch,roll,f,tx,ty,lens=v[:10]
    R=Rotation.from_euler('YXZ',v[3:6]).as_matrix()
    def cam(q):
        p=(np.asarray(q)-v[:3])@R
        uv=p[...,:2]/(-p[...,2:])*[1,-1]
        return uv*(f*(1+lens*np.sum(uv*uv,axis=-1,keepdims=True)))+[624+tx,468+ty]
    def ray(q,z=0,axis=2):
        pix=(np.asarray(q)-[624+tx,468+ty])/f
        uv=pix.copy()
        for i in range(7):
            uv=pix/(1+lens*np.sum(uv*uv,axis=-1,keepdims=True))
        sight=np.c_[uv*[1,-1],-np.ones(len(pix))]@R.T
        return v[:3]+(z-v[axis])*sight/sight[:,axis:axis+1]
    return cam,ray,R
def data(v):
    cam,ray,R=rotate(v)
    u0,d0,theta,sx,sz,c,w,b,h,depth,e,ds=v[10:]
    def world(q):
        a,z=(np.asarray(q)*[sx,sz]).T
        return np.column_stack((u0+a*np.cos(theta)-z*np.sin(theta),np.zeros_like(a),d0+z*np.cos(theta)+a*np.sin(theta)))
    def detail():
        return [[c-w,b+h,depth],[c+w,b+h,depth],[c+w,b,depth],[c-w,b,depth]]
    def height(obs,y,d):
        q=ray(obs,d)
        q[:,1]=y
        return (cam(q)-obs)[:,1]
    ctrl=cam([[-6.338,e,ds],[6.338,e,ds]])
    return cam(world(field[:,:2]))-field[:,2:],cam(detail())-rim,height(sill,e,ds),height(ground,0,0),ctrl
initial=np.float64([4.53,1.14,6.722,.594,-.04,.024,829,0,0,.003,2.016,2.948,0,1.761,1.761,0,1.213,.421,3.924,.186,4.546,.102])
spread=np.float64([1.02,.207,1.71,.41,.123,.043,53,17,18,.024,1.51,.48,.133,.059,.059,.142,.28,.078,.26,.104,.117,.074])
def solve(hold):
    def residual(q):
        floor,case,lip,feet,ctrl=data(q)
        train=[i not in hold for i in range(len(floor))]
        X,Y,Z=centre+frame@q[:3]
        clearance=max(0,2.182-np.hypot(X-134.4,Z-9.6))
        return np.r_[clearance/.003,(q-initial)/spread,(floor[train]/2.64).ravel(),(case/2.1).ravel(),
            lip/3.35,feet/2.71,(ctrl[0]-[231,205])/7.51,(q[13]-q[14])/.04]
    res=least_squares(residual,initial,x_scale='jac',loss='soft_l1',f_scale=2,max_nfev=600)
    return res.x
if __name__=='__main__':
    hold=[4,5,12,15]
    q=solve(hold)
    print(q.round(5))
    floor,case,lip,feet,ctrl=data(q)
    print('Floor',floor.round(1).tolist(),'frame',case.round(1).tolist(),'lip',lip.round(1),'feet',feet.round(1),'end',ctrl[0].round(1))
    cam,ray,R=rotate(q)
    for corners,H in [([[384,267],[467,251],[472,418],[402,420]],.09),
        ([[730,137],[903,121],[910,378],[733,380],[812,302],[815,107],[753,445],[874,445]],.059),
        ([[207,216],[242,518],[477,512],[715,518],[87,441],[219,442],[1104,436]],0.)]:
        print(ray(corners,H).round(3).tolist())
    E=centre+frame@q[:3]
    camUp=frame@R[:,1]
    def asList(a):return np.array(a).round(8).tolist()
    def metric(m):return round(float(np.mean(np.sum(m**2,axis=1))**.5),4)
    training=floor[[i not in hold for i in range(len(floor))]]
    print('world',asList(E),'V19',asList(q[10:]),metric(training),metric(floor[hold]),metric(case))
    photo=dict(w=1248,h=936,eye=asList(E),target=asList(E-6*frame@R[:,2]),up=asList(camUp),
        fov=round(float(np.degrees(2*np.arctan(468/q[6]))),7),
        hShift=round(float(-q[7]/624),7),shift=round(float(-q[8]/468),7),
        n=len(training),check=len(hold),floorPx=metric(training),holdPx=metric(floor[hold]),casePx=metric(case))
    r=ray(np.float64([[1384,943],[1558,961],[1523,999],[1336,975],[1391,960],[1511,977]])*.65,0.,1)
    angle=q[12]
    uv=(r[:,[0,2]]-q[10:12])@[[np.cos(angle),-np.sin(angle)],[np.sin(angle),np.cos(angle)]]
    print('Access cover',uv.round(4))
    data=dict(plate=photo,pose=asList(q),hatch=asList(uv))
    (here/'rosario.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
