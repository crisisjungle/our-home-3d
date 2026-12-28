"""Register the NATT negatives over the south valley.

A resection is fitted on moderate slopes via 1991 orthophotography and the
PGC mosaic. The suspect cliff and steep slopes never supply controls. A
mechanical 2D scan alignment then transfers the rays to the full negatives.
All controls, fits and test measurements stay outside the game.
"""
from pathlib import Path
import json
import sys
import warnings
from concurrent.futures import ThreadPoolExecutor

import cv2 as cv
import numpy as np
import rasterio as rio
from scipy import ndimage as ndi
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
from survey import block, dem, mosaic, LOCAL, Transformer
from plates import SHOTS

cv.setNumThreads(3)
cv.ocl.setUseOpenCL(False)


def project(p, xyz):
    c = xyz @ p[:, :3].T + p[:,3]
    return c[..., :2] / c[..., 2:]


def camera(p):
    r = Rotation.from_rotvec(p[3:6]).as_matrix() @ np.diag([1.,-1.,-1.])
    k = np.array([[p[6],0,p[7]],[0,p[6],p[8]],[0,0,1.]])
    return k @ np.column_stack((r,-r@p[:3]))


def features(src, count=14000):
    sift = cv.SIFT_create(nfeatures=count, contrastThreshold=.022, edgeThreshold=13)
    lum = cv.createCLAHE(clipLimit=2, tileGridSize=(38,38)).apply(src)
    points, desc = sift.detectAndCompute(lum, None)
    return np.array([k.pt for k in points])+.5, np.sqrt(desc/(.001+desc.sum(axis=1,keepdims=True)))


def ties(ref, other, ratio):
    a, b = ref[0], other[0]
    pair = cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=100))
    result = pair.knnMatch(ref[1],other[1],k=2)
    i,j = np.array([(m.queryIdx,m.trainIdx) for m,n in result if m.distance<ratio*n.distance]).T
    return a[i],b[j]


def align(source, negative):
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',rio.errors.NotGeoreferencedWarning)
        with rio.open(negative) as f:
            w,h = f.width//4,f.height//4
            preview = f.read(1,out_shape=(h,w),resampling=rio.enums.Resampling.average)
            scale = np.array([f.width/w,f.height/h])
    a,b = ties(features(source,8500),features(preview,8500),.73)
    b *= scale
    mat, ok = cv.estimateAffine2D(a,b,ransacReprojThreshold=2.5)
    err = np.linalg.norm(a@mat[:,:2].T+mat[:,2]-b,axis=-1)
    good = err<2.
    design = np.column_stack((a[good],np.ones(good.sum())))
    m = np.linalg.lstsq(design,b[good],rcond=None)[0].T
    assert np.isclose(np.linalg.det(m[:,:2]),16.,atol=.12) and good.sum()>250
    return np.vstack((m,[0,0,1.])), int(good.sum()), float(np.median(err[good]))


def reference(folder):
    # Northern 600 m and last 200 m are outside the high resolution DEM.
    with ThreadPoolExecutor(3) as pool:
        data = list(pool.map(lambda xy:block(folder,xy),
                    [(x,y) for y in [-600,-1800,-3000] for x in [-2000,-800,400]]))
    ortho = np.block([data[i:i+3] for i in [0,3,6]])[600:3400]
    h = dem(mosaic(folder),(-2000,-2800,1600,0),2)-64.7704
    h = ndi.map_coordinates(h,np.meshgrid(np.arange(2800)*.5+.25,np.arange(3600)*.5+.25,indexing='ij'),order=1)
    x,z = np.meshgrid(np.arange(3600,dtype='f4')-1999.5,-np.arange(2800,dtype='f4')-.5)
    xyz = np.stack((x,z,h),axis=-1)
    slope = np.hypot(*np.gradient(ndi.gaussian_filter(h,2.8)))
    ok = (slope<.52)&(h>10)&(h<680)&(np.hypot(x+1107,z+1159)>152)&(ortho>12)&(ortho<248)
    return xyz,ortho,ok,features(ortho,23000)


def principal(data, img):
    x,y,h = data['geom']['coordinates']
    e,n = Transformer.from_crs('EPSG:4326', LOCAL,always_xy=True).transform(x,y)
    v,u = img.shape
    year = data['heiti'][:4]
    dx,dy = (145,15) if year=='1993' else (0,82)
    pitch = .015 if year=='1993' else .020
    return np.array([e,n,h,0.,0.,.067,float(data['focal_mm'])/pitch/4,u/2+dx,v/2+dy])


def fit(p, init, anchors, uv, clip, stage):
    d = np.array([18.,20.,21.,.012,.012,.009,3.,9.,9.])
    def diff(q):
        return np.linalg.norm(project(camera(q),anchors)-uv,axis=-1)
    def objective(offset):
        q = p+offset*d
        err = project(camera(q),anchors[mask])-uv[mask]
        # Regularise against the physical camera prior.
        return np.r_[err.ravel(),(q-init)/d*np.array([.3,.3,.4,.6,.6,1.,3.,2.,2.])]
    fold = np.arange(len(anchors))%5==1
    for rad in clip:
        mask = (diff(p)<rad)&~fold
        if mask.sum()<9:
            raise ValueError((stage,len(mask),mask.sum(),np.percentile(diff(p),[0,1,10,50,90])))
        opt = least_squares(objective,np.zeros(9),loss='soft_l1',f_scale=max(.35,rad*.042),max_nfev=55)
        p = p+d*opt.x
    test = diff(p)[fold]
    stats = dict(step=stage,train=int(mask.sum()),test=len(test),
                 median_px=float(np.median(test)),p90_px=float(np.percentile(test,90)))
    print(stage,mask.sum(),p.round(3),'test',np.round([stats['median_px'],stats['p90_px']],3),flush=True)
    return p,stats


def fine(xyz,ref,valid,img,p,sample,patch,gap,score):
    # Project the photo to the surface to compensate local obliquity before
    # estimating a subpixel displacement of each stable ground patch.
    uv = project(camera(p).astype('f4'),xyz)
    projected = cv.remap(img,uv-.5,None,cv.INTER_LINEAR)
    def enhance(a):
        a = cv.GaussianBlur(a.astype('f4'),(0,0),.93)
        return a-cv.GaussianBlur(a,(0,0),7.)*.91
    a,b = enhance(ref),enhance(projected)
    H,W = valid.shape
    pairs = []
    radius = patch+gap+1
    xoff = lambda a,b,c: .5*(c-a)/max(1e-6,2*b-c-a)
    for y in range(radius,H-radius,sample):
        for x in range(radius,W-radius,sample):
            if not valid[y,x] or projected[y,x]<7: continue
            v = a[y-patch:y+patch+1,x-patch:x+patch+1]
            if v.std()<2.3: continue
            u = b[y-radius:y+radius+1,x-radius:x+radius+1]
            corr = cv.matchTemplate(u,v,cv.TM_CCOEFF_NORMED)
            _,s,_,(i,j) = cv.minMaxLoc(corr)
            if s<score or min(i,j)<1 or max(i,j)>=gap*2+2: continue
            core = corr[j-1:j+2,i-1:i+2].copy()
            corr[max(j-3,0):j+4,max(i-3,0):i+4] = -2
            if np.max(corr)>s-.032: continue
            r = i-gap-1+x+xoff(*core[1])
            t = j-gap-1+y+xoff(*core[:,1])
            pairs.append((x,y,r,t))
    x,y,r,t = np.array(pairs).T
    pos = xyz[y.astype(int),x.astype(int)]
    px = np.stack([ndi.map_coordinates(uv[:,:,k],[t,r],order=1) for k in range(2)],1)
    return pos,px


def solve(folder,key,meta,chart):
    cv.setRNGSeed(int(key))
    img = cv.imread(str(folder/(key+'.webp')),0)
    p0 = principal(meta,img)
    xyz,reference_img,ok,features_ref = chart
    print('seed',key,p0.round(2),flush=True)
    a,b = ties(features_ref,features(img,25000),.835)
    u,v = a.astype(int).T
    keep = ok[v,u]
    pos = np.stack([ndi.map_coordinates(xyz[:,:,j],[a[:,1]-.5,a[:,0]-.5],order=1) for j in range(3)],1)
    keep &= np.linalg.norm(project(camera(p0),pos)-b,axis=1)<284
    pos,b = pos[keep],b[keep]
    print('candidate',len(pos),flush=True)
    stats = []
    p,info = fit(p0.copy(),p0,pos,b,[292,98,48,18,9],'feature')
    stats.append(info)
    for sample,patch,gap,score in [(55,19,19,.47),(39,16,10,.53),(26,13,6,.59)]:
        pos,px = fine(xyz,reference_img,ok,img,p,sample,patch,gap,score)
        p,info = fit(p,p0,pos,px,[gap*1.8,5.,3.],f'grid{sample}')
        stats.append(info)
    assert stats[-1]['train']>260 and stats[-1]['median_px']<1.45
    affine,number,residual = align(img,folder/(key+'.tif'))
    print('scan',number,residual,flush=True)
    return dict(parameter=p.tolist(),native_projection=(affine@camera(p)).tolist(),
        quicklook_to_native=affine.tolist(),stats=stats,scan_count=number,scan_median_px=residual)


if __name__=='__main__':
    work = Path(sys.argv[1])
    chart = reference(work)
    for key in (sys.argv[2:] or ['3391','3392','7724','7725']):
        data = solve(work,key,SHOTS[key],chart)
        (work/(key+'.json')).write_text(json.dumps(data,indent=2)+'\n')
