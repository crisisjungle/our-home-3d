"""Orient unrectified survey photographs against the 1991 map and terrain.

Recover a perspective camera for each negative. Match terrain-normalised
patches at successively finer scales by NCC. Only tie points with a single
clear peak enter the robust resection. All units are metres and pixels.
"""
import os, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, uniform_filter
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
from scipy.signal import fftconvolve
from geo import Ground
from air import DIR, metadata

def matrix(p):
    R=Rotation.from_rotvec(p[3:6]).as_matrix() @ np.diag([1.,-1.,-1.])
    C=np.array([[p[6],0,p[7]],[0,p[6],p[8]],[0,0,1.]])
    return C @ np.column_stack((R,-R@p[:3]))

def coords(M,xyz):
    proj=xyz @ M[:,:3].T + M[:,3]
    return proj[...,:2]/proj[...,2:]

def take(tex,uv,order=1):
    return map_coordinates(tex,[uv[...,1]-.5,uv[...,0]-.5],order=order,mode='constant',cval=0)

def strip(code):
    img=Image.open(DIR/f'q{code}.webp').convert('L')
    item=metadata()[str(code)]
    lon,lat,alt=item['geom']['coordinates']
    E,N=(lon+23.312376)*47301,(lat-64.926214)*111486
    w,h=img.size
    # Contact sheets use 1/4 of each film axis. The instrument strip sits
    # beyond the left or right frame edge after rotation to approximate north.
    pitch=.015 if item['Ar']=='1993' else .020
    f=item['focal_mm']/pitch/4.
    offsets={3375:(145,40),3376:(145,40),3374:(145,40),3390:(145,15),3391:(145,15),
             2991:(80,52),2990:(80,52),2992:(80,52),2983:(-80,-52),2984:(-80,-52),
             949:(108,-21),950:(108,-21)}
    du,dv=offsets.get(int(code),(0,0))
    p0=np.array([E,N,alt,0.,0.,.067,f,w/2+du,h/2+dv])
    return p0,np.asarray(img,np.float32)

def chart(small):
    if small:
        return np.asarray(Image.open(Path(os.environ['I'])/'ortho/19910722_falls_05m.tif'),np.float32),-400,400,.5
    return np.asarray(Image.open(Path(os.environ['I'])/'geo/19910722_centre_1m.tif'),np.float32),-700,2400,1.

def samples(g,small):
    img,l,t,d=chart(small)
    x=np.arange(img.shape[1])*d+l+.5*d
    y=t-(np.arange(img.shape[0])+.5)*d
    X,Y=np.meshgrid(x,y)
    z=g.height(X,Y)
    return np.stack((X,Y,z),axis=2).astype(np.float32),img

def ncc(search,patch):
    # Remove mean of both windows. The FFT computes cross terms for all
    # possible offsets and sliding box integrals give the denominator.
    size=patch.shape[0]
    zero=patch-patch.mean()
    n=np.sum(zero*zero)
    if n<size*size*4:return None
    r=size//2
    avg=uniform_filter(search,size)[r:-r,r:-r]
    ssq=uniform_filter(search*search,size)[r:-r,r:-r]
    score=fftconvolve(search,zero[::-1,::-1],mode='valid')/(np.sqrt(np.maximum(ssq-avg*avg,1)*n)*size)
    i,j=np.unravel_index(score.argmax(),score.shape)
    a=score[i,j]
    if a<.23 or min(i,j,score.shape[0]-1-i,score.shape[1]-1-j)<1:return None
    peak=score[i-1:i+2,j-1:j+2].copy()
    score[max(0,i-4):i+5,max(0,j-4):j+5]=-2
    if a<score.max()+.032:return None
    offset=lambda a,b,c:.5*(c-a)/max(1e-5,2*b-c-a)
    return j+offset(*peak[1]),i+offset(*peak[:,1]),a

def matches(M,img,xyz,ref,sub,r,search,gap,blur):
    points=xyz[::sub,::sub]
    target=ref[::sub,::sub]
    uv=coords(M.astype(np.float32),points)
    sample=take(img,uv)
    if blur>0:sample=gaussian_filter(sample,blur)
    ok=sample>6
    src=sample-gaussian_filter(sample,7.)*.8
    tgt=target-gaussian_filter(target,7.)*.8
    # Skip areas without stable detail, including the open water.
    pairs=[]
    H,W=tgt.shape
    pad=search+r
    for y in range(pad,H-pad,gap):
        for x in range(pad,W-pad,gap):
            if points[y,x,2]<2 or not ok[y,x]:continue
            s=src[y-pad:y+pad+1,x-pad:x+pad+1]
            patch=tgt[y-r:y+r+1,x-r:x+r+1]
            result=ncc(s,patch)
            if result is None:continue
            u,v,c=result
            j,i=x+u-search,y+v-search
            pairs.append((points[y,x],j,i,c))
    if not pairs:raise ValueError('No tie points. Check contact sheet orientation.')
    world=np.array([p[0] for p in pairs],float)
    x,y,confidence=np.array([p[1:] for p in pairs]).T
    xy=np.stack([map_coordinates(q,[y,x],order=1) for q in uv.transpose(2,0,1)],1)
    return world,xy,confidence

def adjust(p,p0,data,pixels,small):
    X,im,c=data
    prior=np.array([35,35,30,.04,.04,.045,3.,24 if small else 45,24 if small else 45])
    def err(v):
        err=(coords(matrix(v),X)-im)/pixels
        z=(err*(c[:,None]**1.8)*4.).ravel()
        return np.r_[np.sign(z)*np.sqrt(np.log1p(z*z)),(v-p0)/prior*3]
    fit=least_squares(err,p,x_scale='jac',max_nfev=80)
    return fit.x

def orient(code,g):
    p0,img=strip(code)
    small=p0[2]<1100
    xyz,ref=samples(g,small)
    p=p0.copy()
    if small:
        steps=[(5,23,28,15,10.),(4,19,19,14,6.),(2,24,15,21,4.),(1,27,12,28,2.),(1,19,8,22,1.3)]
        filt=gaussian_filter(img,1.25)
    else:
        steps=[(6,24,33,14,15.),(4,20,24,14,9.),(3,18,19,16,5.),(2,20,16,21,3.),(1,26,12,32,2.),(1,23,9,24,1.4)]
        filt=gaussian_filter(img,1.15)
    out=Path(f'work/air/{code}')
    out.mkdir(exist_ok=True,parents=True)
    for sub,r,search,gap,pixels in steps:
        data=matches(matrix(p),filt if sub>1 else img,xyz,ref,sub,r,search,gap,.4 if sub==1 else .7)
        test=np.arange(len(data[0]))%8==5
        p=adjust(p,p0,[a[~test] for a in data],pixels,small)
        X,im,c=data
        err=np.linalg.norm(coords(matrix(p),X)-im,axis=1)
        print(code,sub,len(X),np.sum(err<pixels*2),round(p[6],2),np.percentile(err,[25,50,75]).round(2),flush=True)
    np.save(out/'p.npy',p)
    np.savez_compressed(out/'match.npz',xyz=X,uv=im,confidence=c,test=test,resid=err)
    view=take(img,coords(matrix(p).astype(np.float32),xyz))
    proof=Image.fromarray(np.uint8(view))
    proof.thumbnail((850,850));proof.save(out/'alignment.jpg',quality=95)
    return p

if __name__=='__main__':
    g=Ground()
    for code in sys.argv[1:]:orient(code,g)

