"""Project small-scale tonal variation from the observed stone and bronze.

This is a high-pass signal, not vertex depth. Every value remains bounded
to avoid introducing hard sun shadows, scaffolds or people into geometry.
"""
from pathlib import Path
import argparse,base64,json
import cv2 as cv
import numpy as np
from frieze import read

BASE=Path(__file__).resolve().parent
POSES={x[0]:x for x in json.loads((BASE/'equestrian.json').read_text())}
def project(points,key,origin=(-107.5,8.9,0),height=720):
    _,cam,target,fov,_,up=POSES[key]
    z=np.subtract(target,cam)
    z=z/np.linalg.norm(z)
    x=np.cross(z,up)
    delta=points[:,:3]+origin-cam
    factor=(height*.5/np.tan(np.deg2rad(fov*.5)))/(delta@z)
    u=480+factor*(delta@x)
    v=height*.5-factor*(delta@up)
    return u,v

def sample(image,u,v,bronze):
    w=960
    h=round(image.shape[0]*w/image.shape[1])
    pic=cv.resize(image,(2*w,2*h),interpolation=cv.INTER_AREA)
    b,g,r=cv.split(pic.astype('float32'))
    y=.22*r+.68*g+.1*b
    # Strongly blue or white pixels outside the horse are sky.
    mask=np.clip((23-b+r)*.1,0,1) if bronze else np.ones_like(y)
    if bronze:mask*=np.clip((233-y)*.06,0,1)
    def blur(signal,sigma):
        return cv.GaussianBlur(signal*mask,(0,0),sigma)/np.maximum(.02,cv.GaussianBlur(mask,(0,0),sigma))
    lum=np.log(y+48)
    patina=mask*((blur(lum,1.8)-blur(lum,19))*.84+(blur(lum,4)-blur(lum,41))*.52)
    tex=np.stack([u,v],axis=1).astype('float32')*2
    # Remap has an internal dimension limit of 32767.
    return np.concatenate([cv.remap(patina,a[:,None,:],None,cv.INTER_LINEAR).flatten()
                           for a in np.array_split(tex,4)])

def bake(work):
    data={}
    for key in ['bronze','north','south']:
        points=np.fromfile(work/(key+'-normals.f32'),dtype='<f4').reshape((-1,6))
        x,y,z,nx,ny,nz=points.T
        if key=='bronze':
            fit=np.zeros(len(x))
            for cam,src,s in [('rosa74',74,1),('victor1','victor1',-1)]:
                u,v=project(points,cam)
                img=read(work,src)
                weight=np.clip((1+s*(nz*.76+z*.45))*.5,.01,1)
                fit+=weight*sample(img,u,v,True)
            fit*=np.clip((y-.105)*3,0,1)*.85
        elif key=='north':
            u,v=project(points,'rosa69',(-107.5,3.457,-2.816),1440)
            main=sample(read(work,69),u,v,False)
            u,v=544-172*x+19*z,519-170*y+15*z
            other=sample(read(work,'victor5'),u,v,False)
            facing=np.clip(.51-nz*.53,0,1)
            fit=(.895*main*facing+.296*other*(1-facing))*.92
        else:
            u,v=474+131*x+7*z,528-133*y-16*z
            fit=sample(read(work,76),u,v,False)*np.clip(.57+.52*nz,0,1)*.776
        # High pass here is in logarithmic photographic brightness.
        codes=np.clip(np.rint(128+fit*212),21,231).astype('uint8')
        assert np.all(np.isfinite(fit))
        data[key]=base64.b64encode(codes).decode('ascii')
        print(key,'tonal samples',len(x),'SD',round(float(np.std(codes)),2))
    return data
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    args=parser.parse_args()
    (args.work/'patina.json').write_text(json.dumps(bake(args.work),separators=(',',':'))+'\n')
