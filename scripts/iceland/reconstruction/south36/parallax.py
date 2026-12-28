"""Metric, epipolar stereo from NATT aerial negatives. No DEM prior.

Pair only negatives from the same sortie. Calibrations were fitted over
the peninsula in north17 and the moderate slopes in orient.py. We refine
an epipolar shear and offset here. No control heights or depth maps enter
stereo matching itself. Different dates need separate datum registration.
"""
import json
from pathlib import Path
import sys
import warnings
import cv2 as cv
import numpy as np
import rasterio as rio

CAMERAS = json.loads((Path(__file__).resolve().parents[1]/'north17'/'cameras.json').read_text())

cv.setNumThreads(3)
cv.ocl.setUseOpenCL(False)
cv.setRNGSeed(795)
F = 8900
W, H = 2776, 2224
AT = np.array([-1160, -1310, 438.])
PAIRS = {'parallax': ('7654','7655'), 'm16': ('3392','3391'), 'd26': ('7724','7725')}


def unit(v):
    return v/np.linalg.norm(v)


def base(files, folder):
    def read(k):
        if k in ('7654','7655'): return CAMERAS[k]
        return json.loads((folder/(k+'.json')).read_text())
    projections = [np.asarray(read(k)['native_projection']) for k in files]
    a,b = [-np.linalg.solve(p[:,:3],p[:,3]) for p in projections]
    delta = b-a
    right = unit(delta)
    down = unit(np.cross(np.array([0,0,-1.]),right))
    forward = unit(np.cross(right,down))
    R = np.stack((right,down,forward))
    assert np.allclose(R@delta,[np.linalg.norm(delta),0,0])
    u,v,d = R@(AT-a)
    shift = round(F*np.linalg.norm(delta)/d)
    x0,y0 = round(F*u/d-W/2),round(F*v/d-H/2)
    return projections, a, R, np.linalg.norm(delta), shift, x0, y0


def plane(folder, name, p, rot, u, v):
    # Sample only the footprint corresponding to the analysis window.
    rays = rot.T@np.array([[1.,0.,u+.5],[0.,1.,v+.5],[0.,0.,F]])
    m = p[:,:3]@rays
    corners = m@np.array([[0,W-1,0,W-1],[0,0,H-1,H-1],[1,1,1,1]])
    corners = corners[:2]/corners[2]
    x0,y0 = np.floor(corners.min(1)).astype(int)-5
    x1,y1 = np.ceil(corners.max(1)).astype(int)+5
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', rio.errors.NotGeoreferencedWarning)
        with rio.open(folder/(name+'.tif')) as src:
            assert 0<=x0<x1<src.width and 0<=y0<y1<src.height
            data = src.read(1,window=((y0,y1),(x0,x1)))
    m[:2] -= np.array([[x0+.5],[y0+.5]])*m[2:]
    return cv.warpPerspective(data,m,(W,H),flags=cv.INTER_LINEAR|cv.WARP_INVERSE_MAP)


def descriptors(src):
    # Local gradient normalisation for matching in differently exposed shadows.
    a = src.astype('f4')
    b = cv.GaussianBlur(a,(0,0),3.8)
    delta = a-b
    scale = np.sqrt(41.+cv.GaussianBlur(delta*delta,(0,0),2.57))
    return np.clip(128+delta*56/scale,0,255).astype('u1')


def ties(a,b):
    sift = cv.SIFT_create(nfeatures=18500,contrastThreshold=.014,edgeThreshold=15)
    left,lf = sift.detectAndCompute(a,None)
    right,rf = sift.detectAndCompute(b,None)
    matches = cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=48))
    pairs = matches.knnMatch(lf,rf,k=2)
    x,y,u,v = np.array([[*left[m.queryIdx].pt,*right[m.trainIdx].pt]
                         for m,n in pairs if m.distance<.78*n.distance]).T
    ok = (abs(x-u)<470)&(abs(y-v)<35)
    X = np.stack((u/W-.5,v/H-.5,np.ones(len(x))),1)
    dy = v-y
    train = np.arange(len(x))%5!=0
    # Freeze the test fold before any residual-based trimming of the fit.
    keep = ok&~train
    for radius in (11.,4.,2.,1.25):
        coef = np.linalg.lstsq(X[ok&train],dy[ok&train],rcond=None)[0]
        delta = abs(dy-X@coef)
        ok &= delta<radius
    corr = X@coef
    report = dict(used=int((ok&train).sum()),check=int(keep.sum()),vertical=coef.tolist(),
          heldout_y_median=float(np.median(abs(dy[keep]-corr[keep]))),
          heldout_y_p90=float(np.percentile(abs(dy[keep]-corr[keep]),90)))
    print('ties', report, 'x bounds',np.percentile((x-u)[ok],[0,50,100]),flush=True)
    assert report['used']>100 and report['heldout_y_median']<.59
    return coef, report


def stereo(a,b,dmin,width):
    assert width%16==0
    # Left-right consistency and a separate photometric check follow.
    algo = cv.StereoSGBM_create(minDisparity=dmin,numDisparities=width,
        blockSize=5,P1=8*5**2,P2=32*5**2,disp12MaxDiff=1,preFilterCap=41,
        uniquenessRatio=8,speckleWindowSize=32,speckleRange=2,mode=cv.STEREO_SGBM_MODE_SGBM_3WAY)
    out = algo.compute(a,b).astype('f4')/16.
    out[out<dmin] = np.nan
    return out


def estimate(folder,key):
    files=PAIRS[key]
    projections, center, rot, baseline, shift, x0, y0 = base(files,folder)
    a,b = [plane(folder,name,p,rot,x0-shift*i,y0) for i,(name,p) in enumerate(zip(files,projections))]
    coef, report = ties(a,b)
    yy,xx = np.indices(a.shape,dtype='f4')
    epiline = yy+coef[0]*(xx/W-.5)+coef[1]*(yy/H-.5)+coef[2]
    ref = cv.remap(b,xx,epiline.astype('f4'),cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT)
    size = 1280 if key=='m16' else 960
    la,rb = descriptors(a),descriptors(ref)
    d = stereo(la,rb,-size//2,size)
    r = stereo(rb,la,-size//2,size)
    uu = xx-d
    reverse = cv.remap(r,uu,yy,cv.INTER_LINEAR,borderValue=float('nan'))
    lr = abs(reverse+d)
    valid = np.isfinite(d)&np.isfinite(reverse)&(lr<.88)
    print('mutual',valid.sum(),flush=True)
    # Compare corresponding patches after warping, accounting for foreshortening.
    v = cv.remap(rb,uu,yy,cv.INTER_LINEAR).astype('f4')-128
    u = la.astype('f4')-128
    avg = lambda q: cv.boxFilter(q.astype('f4'),cv.CV_32F,(7,7))
    uv = avg(u*v)
    ncc = uv/np.maximum(1,np.sqrt(avg(u*u)*avg(v*v)))
    valid &= (ncc>.674)&(avg(valid)>.74)&(avg(u*u)>129)
    depth = F*baseline/(d[valid].astype('f8')+shift)
    xyz = (np.stack((xx[valid]+.5+x0,yy[valid]+.5+y0,np.full(len(depth),F)),1)@rot)*(depth[:,None]/F)+center
    xyz = xyz.astype('f4')
    score = ncc[valid]
    print('accepted',len(xyz),'metric extent',xyz.min(0),xyz.max(0))
    np.savez_compressed(folder/(key+'.npz'),pos=xyz,confidence=score,lr=lr[valid])
    report.update(accepted=len(xyz),width=W,height=H,focus=F,baseline=baseline,files=files)
    return report


if __name__=='__main__':
    work=Path(sys.argv[1])
    for key in (sys.argv[2:] or PAIRS):
        report=estimate(work,key)
        (work/(key+'.json')).write_text(json.dumps(report,indent=2)+'\n')
