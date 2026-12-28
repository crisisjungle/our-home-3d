"""Register the carved jambs against the 2016 fragment.
Run alongside depth and fragment.glb. The southern garland alone is on the
scan. The northern one has its own photograph and shares only the moulding.
"""
import base64
import hashlib
import json
from pathlib import Path
import register as g
import numpy as np
import cv2 as cv
from scipy.optimize import least_squares
from surface import open_scan,texture

def camera(plate,photo):
    gray=cv.imdecode(cv.imencode('.png',plate[:1810,:1145])[1],0)
    small=photo[:4925,953:3150]
    def seed(uv):
        x,y,z=g.obj(uv).T
        return np.column_stack((1775-953+x*285.6*(1+z*.038),4888-y*279-(y-1.6)*z*11))
    world,origin=[],[]
    for k in [1,.82,.55]:
        a,b=[cv.resize(im,None,fx=fac*k,fy=fac*k,interpolation=cv.INTER_AREA)
             for im,fac in [(g.gamma(gray),1),(small,150/285)]]
        u,r=g.match(a,b,lambda uv:seed(uv/k)*(k*150/285),.968,73*k)
        world.append(g.obj(u/k))
        origin.append(r/(k*150/285)+[953,0])
    p,r=map(np.vstack,(world,origin))
    # Independent scales since the source is already perspective corrected.
    def calc(v):
        x,y,z=p.T
        x0,y0,sx,sy,f,dx,dy,a=v
        return np.column_stack((x0+sx*(x-dx*z*f)/(1-z*f)+a*y,
                                y0-sy*(y-dy*z*f)/(1-z*f)+a*x))
    start=[1774,4885,286,280,.034,0,1.65,-.36]
    width=[5,8,4,6,.015,.6,.45,.55]
    def residual(v):
        e=calc(v)-r
        return np.r_[(np.sign(e)*np.sqrt(np.log1p(np.square(e/6)))).ravel(),(v-start)/width]
    v=least_squares(residual,start,x_scale='jac').x
    dx=np.linalg.norm(calc(v)-r,axis=1)
    ok=(p[:,2]>1.48)&(p[:,2]<2.7)&(p[:,0]<4.015)
    print('jamb correspondences / median (includes outliers)',ok.sum(),np.median(dx[ok]))
    print('camera',v.round(4))
    assert np.median(dx[ok])<10 and ok.sum()>119
    return v

def pack(a):
    return base64.b64encode(np.ascontiguousarray(a.astype('uint8'))).decode()

def rowmap(x,t,south):
    # Refer to the photographs separately, at the ribbon and below the
    # paws. Small changes in centreline follow the corrected image.
    if south:
        return 2812+2*t+(x-3.486)*298.3,2219+(4384-2219)*t
    return 719-5*t-(x-3.486)*298.3,2233+(4378-2233)*t

def panels(D,plate):
    n,m=31,258
    x,t=np.meshgrid(np.linspace(3.082,3.892,n+1),np.linspace(0,1,m+1))
    y=9.049-7.296*t
    u=(x+3)*150-.5
    v=(12-y)*150-.5
    clean=cv.GaussianBlur(D,(0,0),1.114)
    z=cv.remap(clean,u.astype('f'),v.astype('f'),cv.INTER_LINEAR)
    assert z.min()>1.66 and z.max()<2.08
    # Only the observed south face uses absolute depths. A single row
    # smoothed across heights is the symmetric moulding datum.
    mean=np.median(z,axis=0)
    def micro(south):
        x0,y0=rowmap(x,t,south)
        gray=cv.GaussianBlur(plate,(0,0),2.17)
        light=cv.remap(gray,np.float32(x0),np.float32(y0),cv.INTER_CUBIC).astype('f')
        local=light-cv.GaussianBlur(light,(0,0),2.16)
        q=np.clip(.65*(light-155)/90+.35*local/78,-1,1)
        # Soften the ends at the intersections with frame and pedestal.
        a=np.clip(np.minimum(t,1-t)*90,0,1)*np.clip(np.minimum(x-3.102,3.856-x)*16,0,1)
        return np.rint(q*a*(10 if south else 39))
    code=lambda a:pack(np.clip(np.rint((a-1.62)*500),0,255))
    return dict(n=n,m=m,S=code(z+.001*micro(True)),N=code(mean+.001*micro(False)))

if __name__=='__main__':
    cv.setNumThreads(4)
    cv.setRNGSeed(8497)
    path=Path('../milan/portalCat17-full.jpg')
    assert hashlib.sha256(path.read_bytes()).hexdigest()=='178a9757c27d4a4284df50b7382d5275d6d7153cea78a48a72b2b41737475711'
    photo=cv.imread(str(path),0)
    D,A=texture(open_scan('fragment.glb'),[0,1,2],[-3,-.54,12,12],150,.61,(-.5,4.9))
    g.Z=D[::-1]
    camera(A[::-1],photo)
    record=panels(g.Z,photo)
    dest=Path(__file__).resolve().parents[3]/'web/europe/milan/jamb.json'
    dest.write_text(json.dumps(record,separators=(',',':'))+'\n')
