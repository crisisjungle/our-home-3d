"""Bake the south front of the *Old Town* St Nicholas, not Malá Strana.

Run with the external Europe reference cache. Outputs are small registered
material maps. Original Commons photographs, derivatives and rights records
remain separate. The camera is solved against IPR levels and its own residual
is reported separately from the local corrections applied to the texture.
"""
import hashlib
import json
from pathlib import Path
import sys
import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'web/europe/oldSquare'
REF=Path(sys.argv[1])/'reference'
RIGHTS=json.loads((HERE.parent/'fabric.json').read_text())
A=np.array([.98335,-.18172])
AXES=np.array([A,[-A[1],A[0]]])
ORIGIN=[601.,-142.82]
TIES=np.float64([
    [-13.12,57.91,-4.69,574,116],[13.35,58.3,-4.83,1038,49],[.63,56.22,-12.78,842,228],
    [-18.93,6.32,-.08,125,1136],[18.22,6.2,-.33,1290,1134],[-13.25,6.4,-.22,274,1135],
    [13.35,6.24,-.23,1115,1132],[0,6.29,.36,645,1140],[7.39,10.605,1.47,929,970],
    [24.496,10.347,.561,1552,954],[-18.91,25.99,.26,274,569],[-8.3,25.98,.27,506,548],
    [8.92,25.94,0,934,506],[18.48,25.98,0,1214,479],[-5.94,26.02,.14,553,548],[6.23,26.04,.1,885,516]
])

def read(key):
    raw=(REF/(key+'.jpg')).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==RIGHTS[key]['sha256']
    return cv.imdecode(np.frombuffer(raw,np.uint8),cv.IMREAD_COLOR)

def world(v,vector=False):
    p=np.float64(v).copy()
    p[..., [0,2]]=p[..., [0,2]]@AXES+(0 if vector else ORIGIN)
    return p.round(7).tolist()

def basis(t):
    az,el,r=t[3:6]
    right=[np.cos(az),0,np.sin(az)]
    front=np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)])
    up=np.cross(right,front)
    return np.array([np.array(right)*np.cos(r)+up*np.sin(r),up*np.cos(r)-np.array(right)*np.sin(r),front])

def project(t,pts):
    p=(np.asarray(pts)[...,:3]-t[:3])@basis(t).T
    u=p[...,:2]/p[...,2:]
    d=(u**2).sum(-1)
    return u*(1+t[7]*d)[...,None]*np.array([t[6],-t[6]])+np.array([960,637.5])

def fit():
    seed=np.array([12,8.32,29.4,-.14,.414,.004,1000,0])
    prior=np.array([7,.33,8,.43,.21,.023,420,.03])
    def err(t):return np.r_[(project(t,TIES)-TIES[:,3:]).flatten(),(t-seed)/prior*8]
    t=least_squares(err,seed,loss='soft_l1',f_scale=11).x
    # The guide renders a conventional perspective camera, so report that
    # residual. The lens term is used for the spatial registration only.
    def pinhole(s):return err(np.r_[s,0])
    camera=np.r_[least_squares(pinhole,t[:7]).x,0.]
    eye=camera[:3];right,up,front=basis(camera)
    rms=np.mean(((project(camera,TIES)-TIES[:,3:])**2).sum(1))**.5
    result=dict(eye=world(eye),target=world(eye+40*front),up=world(up,True),
                fov=round(float(np.rad2deg(2*np.arctan2(637.5,camera[6]))),7),
                rms=round(float(rms),3),marks=len(TIES),size=[1920,1275],source='so23L')
    (HERE/'oldNicholas.json').write_text(json.dumps(result,indent=2)+'\n')
    print('South portal',result)
    return t

def secondary(base,detail,roi):
    # USAC alignment of a second photograph of the same area. Refuse a
    # fit with too few geometrically consistent inliers.
    x,y,w,h=roi
    f=cv.SIFT_create(nfeatures=12000,contrastThreshold=.019)
    a,b=[f.detectAndCompute(cv.cvtColor(i,cv.COLOR_BGR2GRAY),None) for i in (base[y:h,x:w],detail)]
    pairs=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=78)).knnMatch(a[1],b[1],k=2)
    p,q=[],[]
    for m,n in pairs:
        if m.distance<.84*n.distance:
            p.append(a[0][m.queryIdx].pt);q.append(b[0][m.trainIdx].pt)
    p=np.float64(p)+[x,y];q=np.float32(q)
    H,mask=cv.findHomography(q,p,cv.USAC_MAGSAC,4.2,None,15000,.9999)
    good=mask.ravel()>0
    size=int(good.sum())
    rms=np.mean(((cv.perspectiveTransform(q[None],H)[0][good]-p[good])**2).sum(1))**.5
    print('Secondary observation',size,'points',round(float(rms),3),'px on 46 samples/m')
    assert size>=24 and rms<3.4
    return H

def smooth(v):return np.clip(v,0,1).astype(np.float32)
def blend(a,b,w):
    return cv.convertScaleAbs(a+(b.astype(np.float32)-a)*smooth(w)[...,None])

def south():
    cv.setNumThreads(2)
    cv.setRNGSeed(92)
    t=fit()
    main,high,east=[read(k) for k in ['so23L','so27L','so65L']]
    def src(x,y):return project(t,np.stack([x,y,np.full_like(x,-.47)],axis=-1)).astype('f4')
    x,y=np.meshgrid(np.arange(1716)/46-19,27-np.arange(971)/46)
    ref=cv.remap(main,src(x,y),None,cv.INTER_CUBIC)
    h1=secondary(ref,high,(570,80,1190,920))
    h2=secondary(ref,east,(1360,540,1716,900))
    # Horizontal and vertical ties in the rectified view. The entrance
    # and each flanking bay are separate projections. Heights here are
    # absolute IPR levels in the local coordinate system, not storey counts.
    X=[-18.93,-17.91,-13.35,-9.03,-7.37,-5.68,-3.84,0,3.84,5.68,7.37,9.03,13.35,17.64,18.22]
    measures=[
       (6.2,[10,38,164,319,385,410,482,627,761,829,886,939,1072,1203,1220],[696,696,693]),
       (8.13,[9,34,166,320,383,411,486,626,761,829,881,932,1070,1208,1221],[621,630,632]),
       (9.90,[13,35,171,322,383,433,484,628,758,829,882,935,1072,1203,1208],[562,570,573]),
       (12.17,[17,47,175,326,385,442,488,628,757,829,882,937,1072,1202,1206],[491,495,502]),
       (16.06,[29,53,187,328,393,449,501,642,765,824,885,941,1073,1203,1206],[359,366,367]),
       (20.38,[37,72,191,326,391,456,509,646,768,824,885,942,1074,1204,1206],[201,194,209]),
       (23.2,[39,72,193,326,393,452,516,646,770,825,880,941,1074,1203,1207],[119,124,134]),
       (25.99,[44,72,193,327,390,450,516,646,770,825,887,946,1074,1205,1208],[2,20,18])]
    width,height=2580,1435
    xx=np.linspace(-18.93,18.22,width);yy=np.linspace(26.06,5.49,height)
    def sample(v):
        return np.stack([np.interp(yy,[m[0] for m in measures],v[:,j])for j in range(len(xx))],1)
    tx=sample(np.array([np.interp(xx,X,m[1])for m in measures]))
    ty=sample(np.array([np.interp(xx,[-13.35,0,13.35],m[2])for m in measures]))
    a=tx*(1716/1240);b=ty*(1716/1240)
    mainUV=src(a/46-19,27-b/46)
    raw=cv.remap(main,mainUV,None,cv.INTER_CUBIC)
    coords=np.stack([a,b],-1).astype(np.float32)
    def patch(im,H):
        return cv.remap(im,cv.perspectiveTransform(coords,np.linalg.inv(H)),None,cv.INTER_CUBIC)
    x,y=np.meshgrid(xx,yy)
    mask=smooth((5.26-np.abs(x))/.57)*smooth((y-15.98)/.61)*smooth((24.85-y)/1.05)
    raw=blend(raw,patch(high,h1),.93*mask)
    eastMask=smooth((x-12.08)/.61)*smooth((18.15-x)/.61)*smooth((y-8.44)/.38)*smooth((13.42-y)/.73)
    raw=blend(raw,patch(east,h2)*np.float32([1.,1.016,.989]),eastMask*.94)
    # Remove the recorded lamp, mobile sign, passers-by and grey sky at
    # the two edges. Use only another unobstructed part of the same stone.
    # The five windows are paired. Preserve the plaque at the far right.
    def at(q,r):return cv.remap(raw,((q+18.93)*((width-1)/37.15)).astype('f4'),
                               ((26.06-r)*((height-1)/20.57)).astype('f4'),cv.INTER_CUBIC)
    def copy(q,r,where):
        nonlocal raw
        raw=blend(raw,at(q,r),cv.GaussianBlur(where.astype('f4'),(9,9),1.7))
    copy(-x,y,(x>6.25)&(x<8.84)&(y>8.45)&(y<11.32))
    copy(4.66+(x+5.79)*.9,y,(x>-6.63)&(x<-5.19)&(y<10.17)&(y>8))
    copy(-4.435+.553*np.cos(x*3.473),y,(x<-1.55)&(x>-3.79)&(y>8.05)&(y<9.58))
    copy(-4.31+.42*np.cos(3*x),y,(x>1.93)&(x<2.11)&(y>8.08)&(y<9.4))
    copy(-x,y,(x>6.37)&(x<8.95)&(y>7.9)&(y<9.05))
    copy(15.4-.49*np.cos(5*x),y,(x<-17.81)&(y>23.59))
    # A continuous unobstructed course below the standing figures in
    # Láscar's plate is used across the base. Steps are 3D in the model.
    q=10.89+.48*(2/np.pi)*np.arcsin(np.sin(x*2.237))
    plinth=at(q,np.maximum(6.54,y))
    raw=blend(raw,plinth,smooth((8.118-y)/.063))
    # Retain the cool stone neutrals under the renderer's warm sun.
    raw=np.clip(raw.astype('f4')*[.995,1.047,1.056]+2.,0,255).astype('u1')
    cv.imwrite(str(OUT/'nikolas.webp'),raw,[cv.IMWRITE_WEBP_QUALITY,95])
    # Select the dark contours of the two flanking saints, including
    # the hints of a staff and drapery. Precompress the relief for the
    # wall grid. Its depth is estimated, not a photogrammetric scan.
    import zlib
    dark=cv.cvtColor(raw,cv.COLOR_BGR2GRAY)<133
    sel=(np.abs(x)>2.61)&(np.abs(x)<5.12)&(y>12.713)&(y<16.022)
    inside=cv.morphologyEx(np.uint8(sel&dark),cv.MORPH_CLOSE,np.ones((14,14),np.uint8))
    d=cv.distanceTransform(inside,cv.DIST_L2,5)
    gradient=cv.GaussianBlur(smooth(d/59.)**.548,(0,0),3.)
    w=cv.resize(gradient,(507,287),interpolation=cv.INTER_AREA)
    (OUT/'statues.bin').write_bytes(zlib.compress(np.uint8(255*w[::-1]).tobytes(),9))
    # In photo 23 the stone noses are the horizontal brightness peaks.
    # Sample the unobstructed centre only. The top landing is separate.
    yy=np.array([1141,1131,1122,1114,1106,1097,1089,1082,1074,1067])
    data=np.stack([main[j-2:j+5,601:689] for j in yy])
    sample=np.uint8(np.clip(data.astype('f4')*1.13+17.,0,255))
    cv.imwrite(str(OUT/'steps.webp'),sample.reshape(70,88,3),[cv.IMWRITE_WEBP_QUALITY,100])
    print('Old Town church front',raw.shape)
if __name__=='__main__':south()
