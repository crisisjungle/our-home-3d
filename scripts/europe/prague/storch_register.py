"""Ground plates for Staroměstské náměstí 552/16 through 548/20.

All paths to photos are relative to the temporary Prague study folder.
The municipal coordinates are metres. Window and crest observations in
storch_control.csv are in native source pixels, on the uncorrected file.
A fit in 960 px working rasters weights the panorama and the portrait
consistently. One radial lens term per plate, shared 3D marks and no
local warp of the reference images. Only integral crops and the usual
Three.js view offset are permitted in the public camera.
"""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

from oldHall_register import basis

HERE=Path(__file__).resolve().parent
WEB=HERE.parents[2]/'web/europe/prague/storch'
ROOT=Path('storch')
MEDIA={int(i):v for i,v in json.loads((HERE/'storch_media.json').read_text()).items()}
LABEL={10:'南排五座山墙与施托赫之家的壁画',33:'沿着广场看石桌之家和拉扎尔之家',
       19:'从咖啡座外仰看石桌之家的椭圆窗'}
IDS=['80848','80866','80892','80938','80997','80847']
ENDS=np.array([
 [[759.45,-80.65],[749.8,-78.2]],
 [[749.8,-78.2],[735.8,-74.55]],
 [[735.8,-74.55],[724.45,-69.45]],
 [[724.45,-69.45],[715.85,-63.05]],
 [[714.95,-63.75],[705.6,-55.7]],
 [[781.60,-83.4],[759.45,-80.65]]
])
WIDTH=np.linalg.norm(ENDS[:,1]-ENDS[:,0],axis=1)
ORDER=[10,33,19]
SIZE={k:np.round(np.array(v['size'])*960/v['size'][0]) for k,v in MEDIA.items()}
# [eye, yaw, pitch, focal, roll, horizontal and vertical shift, lens].
# EXIF 18 mm on APS-C for A10, 34 mm equivalent for A33, 35 mm on
# full-frame in portrait orientation for A19. Leave room for cropping.
SEED=np.array([[709.,8.84,-135.,-156.,8.,775.,0.,0.,0.,-.082],
               [675.,8.8,-108.,-115.,7.5,966.,0.,0.,0.,-.051],
               [698.,9.17,-79.,-101.,20.,1410.,0.,0.,0.,-.015]])
STD=np.array([[9,.22,9,9,6,20,.5,.014,.023,.038],
              [8,.25,8,9,6,33,5.,.036,.05,.055],
              [6,.26,6,9,7,45,2.,.022,.044,.032]])

def axes(i):
    a,b=ENDS[i]
    u=(b-a)/WIDTH[i]
    return a,u,u[::-1]*[-1,1]

def world(i,u,h,d=0):
    a,b,n=axes(i)
    x=a[0]+b[0]*u+n[0]*d
    z=a[1]+b[1]*u+n[1]*d
    return np.stack(np.broadcast_arrays(x,h,z),axis=-1)

def source(k):
    item=MEDIA[k]
    path=Path(item['file'])
    if sha256(path.read_bytes()).hexdigest()!=item['sha256']:
        raise ValueError('Different Commons revision '+str(path))
    im=cv2.imread(str(path))
    assert list(im.shape[:2][::-1])==item['size']
    return im

def centre(k,p):
    return SIZE[k]*.5*(1+p[7:9])

def distort(k,p,uv):
    r=uv-centre(k,p)
    return uv+r*(p[9]/p[5]**2)*np.sum(r*r,axis=-1,keepdims=True)

def project(k,p,pts,raw=True):
    xyz=(np.asarray(pts)-p[:3])@basis(p).T
    uv=centre(k,p)+xyz[...,:2]*p[5]/np.maximum(xyz[...,2:],.2)
    return distort(k,p,uv) if raw else uv

def observations(with_lamp=True):
    points={}
    seen={k:{} for k in ORDER}
    with (HERE/'storch_control.csv').open()as f:
        for row in csv.DictReader(f):
            name=row['mark']
            points[name]=np.array([float(row[c]) for c in 'xyz'])
            for k in ORDER:
                if row['u'+str(k)]:
                    uv=np.array([float(row[c+str(k)]) for c in 'uv'])
                    seen[k][name]=uv*(960/MEDIA[k]['size'][0])
    if with_lamp:
        # The eight-head lamp is the only near observation. Keep the
        # luminous centre and foot on a common vertical. Both are free
        # inside a prior from IPR 2023 and the shadow foot in 2026.
        points['lamp']=np.array([722.32,12.36,-107.15])
        seen[10]['lamp']=np.array([1829.6,1380.8])/4
        seen[33]['lamp']=np.array([154.2,1352.3])*960/3280
    return points,seen

def solve(with_lamp=True):
    pts,seen=observations(with_lamp)
    key=list(pts)
    marks=np.array(list(pts.values()))
    idx={k:[key.index(s) for s in seen[k]] for k in ORDER}
    pixels={k:np.array(list(seen[k].values()))for k in ORDER}
    sig={k:np.array([2.2 if l.startswith('B') else 1.45 if 'w'in l else 2.75
                     for l in seen[k]])[:,None]*(2.25 if k==19 else 1.)for k in ORDER}
    prior=np.array([[.27,.18,.27] if l=='lamp' else [.07,.07,.07] if l.startswith('B')
                    else [.122,.16,.10] if 'w'in l else [.14,.12,.27] for l in key])
    def unpack(z):
        return z[:SEED.size].reshape(SEED.shape),z[SEED.size:].reshape(marks.shape)
    def residual(z):
        cc,vv=unpack(z)
        terms=[((cc-SEED)/STD).ravel(),((vv-marks)/prior).ravel()]
        for k,p in zip(ORDER,cc):
            terms.append(((project(k,p,vv[idx[k]])-pixels[k])/sig[k]).ravel())
            if with_lamp and k==33:
                x,y,z=vv[-1]
                terms.append((project(k,p,[x,7.5,z])-np.array([117.77,1714.])*960/3280)/2.7)
        return np.concatenate(terms)
    fit=least_squares(residual,np.r_[SEED.ravel(),marks.ravel()],loss='soft_l1',
                      f_scale=1.49,x_scale='jac',max_nfev=110)
    if not fit.success:raise RuntimeError(fit.message)
    cc,vv=unpack(fit.x)
    return dict(zip(ORDER,cc)),dict(zip(key,vv))

def rectify(k,p):
    src=source(k)
    w,h=MEDIA[k]['size']
    out=np.empty_like(src)
    scale=960./w
    for j in range(0,h,256):
        u,v=np.meshgrid(np.arange(w),np.arange(j,min(j+256,h)))
        uv=(np.stack([u,v],axis=-1)+.5)*scale
        sample=distort(k,p,uv)/scale-.5
        if sample.min() < -1 or sample[...,0].max()>w or sample[...,1].max()>h:
            raise ValueError('lens correction beyond source')
        out[j:j+256]=cv2.remap(src,sample.astype('f4'),None,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
    path=ROOT/'corrected'/('row%d.jpg'%k)
    path.parent.mkdir(exist_ok=True,parents=True)
    cv2.imwrite(str(path),out,[1,97])
    return path

def camera(k,p,vv,write):
    w,h=SIZE[k]
    right,down,fwd=basis(p)
    _,seen=observations()
    uv=np.array(list(seen[k].values()))
    x=np.array([vv[l]for l in seen[k]])
    err=np.linalg.norm(project(k,p,x)-uv,axis=1)
    rms=np.sqrt(np.mean(err**2))
    frame=[1200,round(h*1200/w)] if k!=19 else [900,round(h*900/w)]
    print('A%d controls %d, RMS %.2f px at 960w, p95 %.2f, eye'%(
         k,len(uv),rms,np.percentile(err,95)),p[:3].round(4))
    if rms>(5.45 if k==19 else 2.15):raise ValueError('check registration')
    if write:path=rectify(k,p)
    else:path=ROOT/'corrected'/('row%d.jpg'%k)
    photo={**MEDIA[k],'file':str(path),'original':MEDIA[k]['file'],'originalSha256':MEDIA[k]['sha256']}
    photo['sha256']=sha256(path.read_bytes()).hexdigest() if path.exists()else None
    view=dict(key='row%d'%k,label=LABEL[k],eye=p[:3].round(6).tolist(),
              target=(p[:3]+32*fwd).round(6).tolist(),up=(-down).round(8).tolist(),
              fov=round(2*np.rad2deg(np.arctan(h/(2*p[5]))),6),
              hShift=round(-p[7],8),shift=round(-p[8],8),anchors=len(uv),rms=round(rms*frame[0]/960,2),
              photo=photo,frame=frame)
    aim=fwd-(right*p[7]*w+down*p[8]*h)/(2*p[5])
    view['walk']=dict(eye=view['eye'],target=(p[:3]+32.*aim).round(5).tolist(),fov={10:58,33:57,19:58}[k])
    return view

def study_lamp(cams,marks):
    def residual(v):
        return np.r_[project(10,cams[10],v)-[457.4,345.2],
                     project(33,cams[33],v)-[45.13,395.81],
                     project(33,cams[33],[v[0],7.5,v[2]])-[34.47,501.66]]
    check=least_squares(residual,[722.,12.3,-106.8])
    print('103979 from plates',check.x.round(3),'IPR prior' if 'lamp'in marks else 'independent check')
    if 'lamp'in marks:print('shared estimate with IPR',marks['lamp'].round(3))

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--write',action='store_true')
    args.add_argument('--lamps',action='store_true')
    opt=args.parse_args()
    cams,vv=solve()
    if opt.lamps:
        study_lamp(*solve(False))
        study_lamp(cams,vv)
    views=[camera(k,cams[k],vv,opt.write) for k in [10,19,33]]
    if opt.write:
        (HERE/'storchViews.json').write_text(json.dumps(views,ensure_ascii=False,indent=2)+'\n')
