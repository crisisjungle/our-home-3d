"""V90, Falk2, 22 Feb 2015, Old Town Hall east gallery.

Landmarks are in the *whole* 1920×2880 image, including the corners
of the distant hotel's roof to constrain scale. The public view is an
integer crop with no resampling, skew, perspective correction or lens
warp. It tests the west pitch of 551. In 2015 the Sixt roof behind it
had not yet been refurbished.
"""
import argparse
import json
from hashlib import sha256
import numpy as np
import cv2
from scipy.optimize import least_squares
from storch_register import HERE,ROOT,MEDIA,basis,project,source,world
from oldHall_register import world as H
def parse(station):
    i,u,y,d,*_=station
    return world(i,u,y,-d) if i>=0 else [u,y,d]
# screen coords relative to raw
marks=[
 [-1,828.3,28.92,-86.65,614,1928,.721,'ventana'],
 [-1,828.3,30.23,-86.65,616,1864,.742,'ventana_upper'],
 [-1,831.8,34.4,-90.,482,1631,.78,'ventana_ridge'],

 [1,7.518,37.926,.125,573,2068,.73,'iron'],
 [1,7.518,36.624,.125,573,2201,.88,'ball'],
 [1,11.118,34.919,.53,634,2424,1.05,'bronze R'],
 [1,7.177,35.386,.83,622,2329,.86,'ridge'],
 [1,8.87,32.352,5.54,1045,2585,.85,'hood1'],
 [1,7.59,32.647,12.56,1661,2550,.85,'hood2'],
 [0,5.621,35.39,.083,421,2142,.68,'storch'],
 [0,8.408,35.398,7.014,1017,2191,.62,'stack0'],
 [5,10.644,35.796,9.601,1048,1958,1.56,'sixt-ridge'],
 [1,4.301,35.12,16.839,1902,2263,.76,'ridgeB'],
 ]


def register():
    points=np.array([parse(k) for k in marks])
    xy=np.array([v[4:6] for v in marks])
    sig=np.array([v[6]for v in marks])[:,None]
    seed=np.array([*H([3.096,50.344,5.072]),-85.19,-3.39,3841.,.592,0,0,0])
    std=np.array([.036,.173,.031,2.18,2.4,177.,.173,.013,.018,.012])
    def X(p):return project(90,p,points,False)*2-xy
    def loss(p):return np.r_[(X(p)/(14.67*sig)).ravel(),(p-seed)/std]
    p=least_squares(loss,seed,loss='linear',x_scale='jac').x
    print('fit',p.round(7))
    print('RMS',np.sqrt(np.mean(np.sum(X(p)**2,axis=1))))
    for k,v in zip(marks,X(p)):
       print(k[-1],v.round(1))
    return p,X(p),xy

def reference(write=False):
    p,errors,xy=register()
    x0,y0,w,h=383,2044,1472,828
    frame=[1280,720]
    rms=lambda e:float(np.sqrt(np.mean(np.sum(e*e,axis=1))))
    in_frame=(xy[:,0]>=x0)&(xy[:,0]<x0+w)&(xy[:,1]>=y0)&(xy[:,1]<y0+h)
    # Fit the perspective on the original plate. Principal coordinates
    # are transferred to the crop via Three's signed setViewOffset.
    centre=np.array([1920,2880])*.5*(1+p[7:9])
    delta=np.array([x0+w*.5,y0+h*.5])-centre
    offset=2*delta/[w,h]
    f=2*p[5]
    right,down,look=basis(p)
    heading=look+(delta[0]*right+delta[1]*down)/f
    where=ROOT/'corrected'/'row90.jpg'
    if write:
        where.parent.mkdir(exist_ok=True,parents=True)
        crop=source(90)[y0:y0+h,x0:x0+w]
        assert crop.shape[:2]==(h,w)
        cv2.imwrite(str(where),crop,[1,99])
    orig=MEDIA[90]
    photo={**orig,'size':[w,h],'file':str(where),'original':orig['file'],
           'originalSize':orig['size'],'originalSha256':orig['sha256'],'crop':[x0,y0,w,h],
           'sha256':sha256(where.read_bytes()).hexdigest() if where.exists() else None}
    # The camera was close to the iron grille. For free flight put the
    # eye outside the parapet to keep a wide field of view.
    fly=p[:3]+1.42*heading
    result=dict(key='row90',label='从老市政厅数石羔羊之家的瓦垄',
        eye=p[:3].round(6).tolist(),target=(p[:3]+look*96.).round(6).tolist(),
        up=(-down).round(8).tolist(),frame=frame,
        fov=round(float(2*np.rad2deg(np.arctan(.5*h/f))),6),
        hShift=round(float(offset[0]),8),shift=round(float(offset[1]),8),
        anchors=len(xy),rms=round(rms(errors)*frame[0]/w,2),
        fullRms=round(rms(errors),2),cropAnchors=int(in_frame.sum()),
        cropRms=round(rms(errors[in_frame])*frame[0]/w,2),photo=photo,
        fly=dict(eye=fly.round(6).tolist(),target=(fly+92.*heading).round(6).tolist(),fov=31))
    if rms(errors)>21.1:raise ValueError('Verify the rooftop registration again')
    if write:(HERE/'storchLookout.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--write',action='store_true')
    reference(parser.parse_args().write)
