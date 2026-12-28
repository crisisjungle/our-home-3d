"""Register Elekes Andor's two fixed-location Old Town Square films.

Use the original CC BY-SA 4.0 files in <cache>/reportage. The seven markers
per shot are measured at 1120 x 630 at 00:10. The nearest globe positions
are estimated with this material, not independent survey points. Track only
architectural features in the upper field, never faces. All 96 samples
retain the recorded small variations of camera bearing, not a moving crop.
"""
from pathlib import Path
import json
import hashlib
import subprocess
import sys

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

HOME=Path(__file__).resolve().parent
DIR=Path(sys.argv[1])/'reportage'
HASH=['7ea758c63b40698e43aff1327f4ea338e4b37adddf128c4c89b33888b9c51fea',
      'b55e75302424f61c1657e45c2cd05a1a66b516d3e0a0588716e6b040a11d6396']
head=[688.16,16.88,-133.99]
flag=[692.55,15.2,-138.64]
shots=[
    ([([778.65,86.77,-137.95],315,49,1),([784.55,86.39,-119.45],402,66,1),
      (head,383,344,.74),(flag,331,370,.64),([608.53,10.605,-142.72],256,287,.83),
      ([625.19,10.32,-146.72],135,386,.8),([625.19,6.135,-146.72],135,546,.8)],
     [600.3,9.14,-142.39,1.85,.14,-.007,925],[.36,.41,.086,.3,.11,.007,78]),
    ([([613.25,58.30,-150],67,111,1),(head,632,391,1),(flag,700,423,1),
      ([703.35,23.94,-96.54],882,9,1),([703.35,21.407,-96.54],890,83,.6),
      ([703.35,14.542,-96.54],912,304,.49),([703.35,7.677,-96.54],934,530,.65)],
     [697,8.99,-70,-.26,.22,0,841],[7,.29,6,.24,.05,.011,100])
]


def axes(pos):
    x,y,z,az,el,r,f=pos
    right=np.array([np.cos(az),0,np.sin(az)])
    front=np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)])
    up=np.cross(right,front)
    return np.array([right*np.cos(r)+up*np.sin(r),up*np.cos(r)-right*np.sin(r),front])


def photo(pos,p):
    q=(np.asarray(p)-pos[:3])@axes(pos).T
    return q[...,:2]/q[...,2:]*[pos[6],-pos[6]]+[560,315]


def pose(pos):
    right,up,front=axes(pos)
    return dict(eye=pos[:3].round(6).tolist(),target=(pos[:3]+front*50).round(6).tolist(),
                up=up.round(7).tolist(),fov=round(float(2*np.arctan(315/pos[6])*180/np.pi),6))


def fit(v,pos,sigma,profile=False):
    x=np.array([p[0] for p in v])
    u=np.array([p[1:3] for p in v])
    w=np.array([p[3] for p in v])[:,None]
    def res(t):
        offsets=photo(t,x)-u
        if not profile:
            return np.r_[(offsets*w).flatten(),(t-pos)/sigma*4]
        # The east tower wall at the height of the two upper figures is
        # set in from the eaves (northProfile.py). Its side bearing
        # constrains the position on the landing independently of the
        # seven points. The edge pixel is not an eighth complete point.
        a,b=photo(t,[[618.67,15.12,-147.20],[618.67,10,-147.20]])
        side=a[0]+(118-a[1])*(b[0]-a[0])/(b[1]-a[1])
        # Keep equal image weights. Constraining the corner too tightly
        # moves both lamp posts and the distant statue out of register.
        return np.r_[offsets.flatten(),(t-pos)/sigma*[.8,2.,2.,1.,1.2,2.1,1.8],(side-18)*1.1]
    sol=least_squares(res,pos).x
    return sol,round(float(np.mean(((photo(sol,x)-u)**2).sum(axis=1))**.5),3)


def heads(pos):
    """Fit the visible outlines at 10 seconds. Square layout assumed."""
    a=np.arange(0,2*np.pi,np.pi/12)
    directions=np.array([np.cos(a),np.sin(a)])
    def hull(p):
        return np.max(p[:,:2]@directions+p[:,2:],axis=0)
    observed=hull(np.array([[273,279,33.7],[237,301,27.3],[309,288,29.5]]))
    def error(q):
        r,arm,angle,shift,y,tip,tilt=q
        turns=np.arange(4)*np.pi/2
        x=arm*np.cos(turns+angle)
        z=arm*np.sin(turns+angle)
        pts=np.c_[608.53+x,y+tip*np.cos(turns)+tilt*np.sin(turns),-142.72+shift+z]
        d=(pts-pos[:3])@axes(pos)[2]
        projected=hull(np.c_[photo(pos,pts),pos[6]*r/d])
        return np.r_[projected-observed,max(0,2*r-np.sqrt(2)*arm)*2200,
                     tip*44,tilt*44,shift*64,(r-.25)*65,(y-10.6)*27]
    q=least_squares(error,[.234,.334,.074,.159,10.54,-.056,.046])
    print('103973 r arm angle shift elevation tip tilt',q.x.round(4),
          'median outline error',round(np.median(abs(q.fun[:24])),2))


def project_film(i):
    pos,rms=fit(*shots[i],profile=i==0)
    if i==0:heads(pos)
    name='ot'+str(i+1)
    source=DIR/(name+'.ogg')
    if '--framed' in sys.argv:
        # Only the licensed, top 630 rows are used. Do not track the model.
        inputs=['-i',str(DIR/(name+'-study.mp4'))]
        vf='crop=1120:630:0:0'
    else:
        assert hashlib.sha256(source.read_bytes()).hexdigest()==HASH[i]
        inputs=['-ss','8','-i',str(source)]
        vf='fps=12,scale=1120:630:flags=lanczos'
    # One decode and one resampling for both marker tracking and playback.
    raw=subprocess.check_output(['ffmpeg','-v','error',*inputs,'-t','8',
        '-map','0:v:0','-vf',vf,'-pix_fmt','bgr24','-f','rawvideo','-'])
    rgb=np.frombuffer(raw,np.uint8).reshape(96,630,1120,3)
    base=24
    cv.imwrite(str(DIR/(name+'-still.jpg')),rgb[base],[cv.IMWRITE_JPEG_QUALITY,98])
    grey=np.array([cv.cvtColor(frame,cv.COLOR_BGR2GRAY) for frame in rgb])
    mask=np.zeros_like(grey[base])
    if i==0:mask[10:410,40:552]=255
    else:mask[10:454,24:-30]=255
    p=cv.goodFeaturesToTrack(grey[base],300,.006,11,mask=mask,blockSize=6).reshape(-1,2)
    world=pos[:3]+np.c_[(p[:,0]-560)/pos[6],(315-p[:,1])/pos[6],np.ones(len(p))]@axes(pos)
    errors=[]
    views=[]
    for j,frame in enumerate(grey):
        q,valid,_=cv.calcOpticalFlowPyrLK(grey[base],frame,p,None,winSize=(31,31),maxLevel=3)
        ok=(valid.ravel()==1)&(np.abs(p-q).max(1)<65.)
        a,b=world[ok],q[ok]
        def from_fit(angles):
            return np.r_[pos[:3],angles,pos[6]]
        def residual(angles):
            return (photo(from_fit(angles),a)-b).ravel()
        sol=least_squares(residual,pos[3:6],loss='soft_l1',f_scale=.6,max_nfev=16)
        d=np.linalg.norm(sol.fun.reshape(-1,2),axis=1)
        err=np.median(d)
        if j==base:assert err<.02
        errors.append([float(err),int((d<1.8).sum())])
        views.append(pose(from_fit(sol.x)))
    med,used=map(float,np.median(errors,axis=0))
    result=dict(**pose(pos),rms=rms,median=round(med,3),anchors=len(p),inliers=round(used))
    print(name,result,'worst median',round(max(k[0]for k in errors),3))
    assert max(k[0]for k in errors)<2
    (DIR/(name+'-angles.json')).write_text(json.dumps(views))
    return result


if __name__=='__main__':
    plan=[project_film(i) for i in range(2)]
    out=DIR/'retracked.json' if '--framed' in sys.argv else HOME/'prague/oldSquare.json'
    out.write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
