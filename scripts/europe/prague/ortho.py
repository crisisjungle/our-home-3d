"""Reproject IPR's summer orthophoto sheets to the horizontal physical grid."""
import io
from zipfile import ZipFile
import cv2
from pathlib import Path
import numpy as np
from survey import convert,TO_GRID

def mosaic(bounds, resolution, reduced=4):
    x0,z0,x1,z1 = bounds
    gridx,gridz = np.meshgrid(np.arange(round((x1-x0)/resolution))*resolution+x0+resolution/2,
                              np.arange(round((z1-z0)/resolution))*resolution+z0+resolution/2)
    sx,sy = convert(gridx,gridz,TO_GRID)
    image = np.zeros((*sx.shape,3),np.uint8)
    del gridx,gridz
    valid = np.zeros(sx.shape,np.uint8)
    for path in sorted(Path('.').glob('Prah_?-?-??.zip')):
        with ZipFile(path) as sheet:
            def read(ext):return sheet.read(next(x for x in sheet.namelist() if x.lower().endswith(ext)))
            step,_,_,dy,x,y = map(float,read('.jgw').split())
            assert step == -dy
            if x>sx.max()+step or x+625<sx.min()-step or y<sy.min()-step or y-500>sy.max()+step:
                continue
            raw = np.frombuffer(read('.jpg'),np.uint8)
            jpg = cv2.imdecode(raw,{1:cv2.IMREAD_COLOR,2:cv2.IMREAD_REDUCED_COLOR_2,
                                    4:cv2.IMREAD_REDUCED_COLOR_4,8:cv2.IMREAD_REDUCED_COLOR_8}[reduced])
        assert jpg is not None
        u = ((sx-x+.5*step)/(reduced*step)-.5).astype(np.float32)
        v = ((sy-y+.5*dy)/(reduced*dy)-.5).astype(np.float32)
        mask = (u>=-.5)&(v>=-.5)&(u<625/(step*reduced)-.5)&(v<500/(step*reduced)-.5)
        if not mask.any():continue
        dst = cv2.remap(jpg,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        image[mask]=dst[mask]
        valid[mask]=1
    return image,valid


def tone(im):
    a=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    # Match structural gradients across the different light conditions.
    high=cv2.GaussianBlur(a,(3,3),.72)
    low=cv2.GaussianBlur(high,(0,0),3.)
    return cv2.addWeighted(high,1.3,low,-.85,79)


# A conventional orthophoto is rectified at the ground, so the offset
# of an eave depends on its height. Estimate the two local lean slopes
# using normalized neighbourhood contrasts across the measured 3-D roof.
# Street samples have zero height and are immobile in this pass.
def local(im):
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4')
    mean=cv2.blur(g,(9,9))
    sd=np.sqrt(np.maximum(cv2.blur(g*g,(9,9))-mean**2,25))
    return np.clip((g-mean)/sd,-2.1,2.1)
def sweep(reference,photo,above,step):
    h,w=above.shape
    k=.61
    size=(round(w*step/k),round(h*step/k))
    def small(im):return cv2.resize(im,size,interpolation=cv2.INTER_AREA)
    a=local(small(reference));b=local(small(photo))
    elev=np.clip(small(above)/k,0,80)
    z,x=np.mgrid[:size[1],:size[0]].astype('f4')
    use=(elev>3.2/k).astype('f4')
    a*=use
    score=np.full_like(a,-1)
    flow=np.zeros((*a.shape,2),'f4')
    for j in range(-11,12):
        vz=z+elev*(j*.035)
        for i in range(-11,12):
            ux=x+elev*(i*.035)
            c=cv2.remap(b,ux,vz,cv2.INTER_LINEAR)
            val=cv2.blur(a*c,(45,45))
            better=val>score
            cv2.copyTo(val,better.astype('u1'),score)
            flow[:,:,0][better]=i*.035
            flow[:,:,1][better]=j*.035
    smooth=np.stack([cv2.medianBlur(f,5) for f in cv2.split(flow)],axis=2)
    shape=cv2.resize(cv2.GaussianBlur(smooth,(7,7),1.1),(w,h))
    uv=np.mgrid[:h,:w][::-1].transpose(1,2,0).astype('f4')
    result=cv2.remap(photo,uv+shape*(np.maximum(0,above)/step)[:,:,None],None,cv2.INTER_LINEAR)
    return result,shape


# A second, small residual search accommodates sub-metre survey differences.
def refine(R,W,step,maxdiff=.69):
    h,w=R.shape[:2];r=max(step,.228)
    size=(round(w*step/r),round(h*step/r))
    a,b=[local(cv2.resize(im,size,interpolation=cv2.INTER_AREA))for im in (R,W)]
    z,x=np.mgrid[:size[1],:size[0]].astype('f4')
    score=np.full(a.shape,-1.,'f4');flow=np.zeros((*a.shape,2),'f4')
    radius=round(maxdiff/r)
    for j in range(-radius,radius+1):
        for i in range(-radius,radius+1):
            c=cv2.remap(b,x+i,z+j,cv2.INTER_LINEAR)
            value=cv2.blur(a*c,(15,15))-.009*(i*i+j*j)
            higher=value>score; score[higher]=value[higher]
            flow[:,:,0][higher]=i;flow[:,:,1][higher]=j
    flow=cv2.GaussianBlur(flow,(15,15),2.1)
    flow=cv2.resize(flow,(w,h))*(r/step)
    uv=np.mgrid[:h,:w][::-1].transpose(1,2,0).astype('f4')
    return cv2.remap(W,uv+flow,None,cv2.INTER_LINEAR),flow


def blend(reference,warp,step,quality):
    a,b=[cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4') for im in (reference,warp)]
    size=2*round(1.6/step)+1
    def average(x):
        return cv2.boxFilter(x,cv2.CV_32F,(size,size))
    ma,mb=average(a),average(b)
    var_a=np.maximum(1,average(a*a)-ma*ma)
    var_b=np.maximum(1,average(b*b)-mb*mb)
    corr=(average(a*b)-ma*mb)/np.sqrt((var_a+11)*(var_b+11))
    confidence=np.clip((corr-.30)*2.35,0,1)
    confidence*=np.clip(1.4-np.abs(a-ma-b+mb)/54,0,1)
    quality_weight=np.where(quality>=99,.16,np.where(quality>=91,.65,.94))
    confidence*=quality_weight
    delta=(b-cv2.GaussianBlur(b,(0,0),.40/step))-(a-cv2.GaussianBlur(a,(0,0),.40/step))*.68
    color=np.clip(reference.astype('f4')+(confidence*np.clip(delta,-55,55))[:,:,None],0,255).astype('u1')
    return color,confidence


from functools import lru_cache


@lru_cache(maxsize=1)
def elevation():
    from survey import surface,tin
    raw=[tin(k) for k in ('TER_Prah_7-1_shp.zip','TER_Prah_6-1_shp.zip')]
    return surface(raw,(-1320,-844,1320,844))


def enhance(reference,quality,observed,x,z,step):
    h,w=quality.shape
    a,valid=mosaic((x,z,x+w*step,z+h*step),step,2 if step<.19 else 4)
    u,v=np.meshgrid(np.arange(w,dtype='f4'),np.arange(h,dtype='f4'))
    bare=cv2.remap(elevation(),x+1320+(u+.5)*step,z+844+(v+.5)*step,cv2.INTER_LINEAR)
    del u,v
    above=np.clip(observed-bare,0,80)
    estimated,flow=sweep(reference,a,above,step)
    del a,flow
    warp,flow=refine(reference,estimated,step)
    del estimated,flow
    improved,confidence=blend(reference,warp,step,quality)
    accepted=float((confidence>.25).mean())
    report={'coverage':round(float(valid.mean()),5),'accepted':round(accepted,5)}
    print('JGW registration',report,flush=True)
    return improved,report
