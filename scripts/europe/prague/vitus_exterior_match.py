"""From the south tower of St Vitus. Three independent registration checks.

W14 is the left half of a stereoscopic pair. V19 faces east across the
southern arm of the transept. V60 looks almost straight down. Markers on
the first two are in the cathedral frame used by vitus.py. The third uses
the paving grid fitted to IPR's 5 cm ortho. Its origin is the circular inlet
east of the circular rail below St George. Heights here are in the *city*
datum, including for the cathedral frame. No interior transform is applied.
Run outside the repo with the plates from vitus_exterior_media.json.
"""
import argparse
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares
import cv2
from vitus_west_art import photo,fetch_and_verify,HERE
from vitus_west_match import project,rotation

MEDIA=json.loads((HERE/'vitus_exterior_media.json').read_text())
C=np.array([-832.24,0,-467.56])
U=np.array([20.4,0,-7.68])
U/=np.linalg.norm(U)
V=np.array([-U[2],0,U[0]])
R=np.stack((U,[0,1,0],V))
GAMMA=.739
AXIS=np.array([[np.cos(GAMMA),np.sin(GAMMA)],[-np.sin(GAMMA),np.cos(GAMMA)]])
ZERO=np.array([-852.,-467.])+([1165,942]+AXIS.T@np.array([190,-57]))*.05
def world(arr):
    return np.asarray(arr)@R+C

def pavement(xy,height=72.62):
    xz=ZERO+np.asarray(xy)@AXIS
    return (np.stack((xz[...,0],xz[...,0]*0+height,xz[...,1]),axis=-1)-C)@R.T

W={
 'sTop':([-.17,153.68,10.72],[290,18]),'nTop':([-.15,153.54,-10.94],[717,196]),
 'crest':([-3.31,126.68,.01],[482,765]),'ridge':([-2.32,123.87,-.029],[494,836]),
 'sw':([3.094,134.059,12.085],[270,564]),'swL':([1.081,134.14,14.05],[181,566]),
 'swR':([2.406,134.387,9.058],[351,563]),'swFoot':([3.709,127.992,11.902],[275,769]),
 'swLFoot':([1.789,128.968,12.797],[231,730]),'swRFoot':([2.743,128.975,10.369],[319,731]),
 'swSplit':([3.664,125.572,11.977],[272,839]),'swCrown':([2.99,135.221,12.237],[268,528]),
 'nw':([2.179,134.385,-8.656],[718,603]),'nwArc':([2.84,127.492,-6.856],[694,752]),
 'nwRFoot':([3.62,128.357,-10.492],[779,744]),'nwLFoot':([-.251,128.617,-8.04],[671,737]),
}
E={
 'north':([211.45,108.68,4.39],[433,148]),'south':([211.89,108.67,23.95],[511,145]),
 'nBaseL':([208.43,98.23,1.92],[423,188]),'nBaseR':([208.59,98.23,7.16],[442,188]),
 'sBaseL':([208.56,98.22,20.88],[497,188]),'sBaseR':([208.58,98.22,27.35],[520,188]),
 'front':([178.33,89.5,14.47],[461,254]),'ground':([178.33,68.86,14.47],[461,336]),
 'archRoof':([116.57,85.7,27.39],[518,426]),'archL':([116.48,82.49,23.77],[494,445]),
 'archR':([116.61,82.49,31.09],[542,445]),'triLeft':([123.05,89.35,23.36],[490,380]),
 'triRight':([123.65,89.35,49.87],[688,383]),'triTop':([132.19,97.73,31.02],[550,299]),
 'chapel':([96.4,124,.36],[181,136])
}

# Three brass drain surrounds, the lower rim of the circular railing and
# perpendicular bands. (i+.5,j+.5) are *intersections*, not slab centres.
CORNERS=[
 (-7,-3,612,440),(-7,-1,702,385),(-7,1,788,335),(-7,3,871,285),
 (-5,-9,250,510),(-5,-7,356,452),(-5,-5,456,397),(-5,-3,551,346),(-5,1,726,250),(-5,3,805,205),
 (-3,-11,89,466),(-3,-9,200,409),(-3,-7,304,355),(-3,-5,402,306),(-3,-3,495,258),(-3,-1,583,212),
 (-3,1,666,170),(-3,3,746,129),(-1,-11,45,367),(-1,-9,153,315),(-1,-7,255,266),
 (-1,-5,351,220),(-1,-3,443,176),(-1,-1,529,134),(-1,1,612,95),(-1,3,690,57),
 (1,-7,210,182),(1,-5,304,140),(1,-3,394,99),(1,-1,479,61),(1,1,560,24),
 (3,-9,69,145),(3,-7,167,103),(3,-5,260,64),(3,-3,348,26)]
F={
 'inlet1':(pavement([0,-14]),[362.7,188.5]),'inlet2':(pavement([0,0]),[537.4,106.1]),
 'inlet3':(pavement([0,14]),[694.,32.]),'rim':(pavement([-14,0]),[647,264]),
 **{f'{i}_{j}':(pavement([(i+.5)*3.5,(j+.5)*3.5]),[u,v])for i,j,u,v in CORNERS}}
FRAMES={
 'w14':(W,[918,1298],[29.758762,131.318854,21.865247,.557995,.039336,.017357,914.678929,621.268989],
        [.86,.65,1.6,.09,.075,.019,118,33],4.),
 'v19':(E,[960,640],[47.,131.,19.4,3.12,-.37,.00,705,320],[.56,.55,2.5,.2,.15,.04,118,12],4.),
 'v60':(F,[960,637.5],[36.1,130.4,28.1,-1.355,-1.17,.169,956,284],[.08,.17,.07,.12,.07,.12,51,25],1.9)}

def solve(key):
    marks,size,prior,sigma,tol=FRAMES[key]
    xyz=np.array([point for point,_ in marks.values()])
    xy=np.array([pixel for _,pixel in marks.values()])
    def residual(q):
        return project(q,size,xyz)-xy
    def scaled(q):
        return np.r_[residual(q).ravel()/tol,(q-prior)/sigma]
    result=least_squares(scaled,prior,loss='soft_l1',f_scale=2.)
    error=np.linalg.norm(residual(result.x),axis=1)
    return result.x,np.mean(error**2)**.5

def record(key):
    marks,(w,h),*_=FRAMES[key]
    q,rms=solve(key)
    print(key,len(marks),'RMS',round(rms,3),'px @',w,'max-width station',np.round(q,6))
    mat=rotation(q)
    def vec(a):return np.round(a,8).tolist()
    file={k:MEDIA[key][k] for k in ('file','source','author','license')}
    if key=='w14':
        file['file']='vri/w14left.jpg'
        cv2.imwrite(file['file'],photo(MEDIA,key)[:2596,:1836],[cv2.IMWRITE_JPEG_QUALITY,97])
    return {'w':w,'h':round(h),'n':len(marks),'rms':round(rms,2),
            'eye':vec(world(q[:3])),'target':vec(world(q[:3]+mat[2]*80.)),
            'up':vec(-mat[1]@R),'shift':round(1-2*q[7]/h,8),
            'fov':round(np.degrees(2*np.arctan(.5*h/q[6])),8),'photo':file}

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',action='store_true')
    fetch_and_verify(MEDIA,parser.parse_args().fetch)
    out={key:record(key)for key in FRAMES}
    (HERE/'vitusExterior.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
