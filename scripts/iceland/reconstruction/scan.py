"""Locate original film scans relative to the registered north-up previews.

The archive rotates each quicklook. Do not assume its image origin, pixel
centre, orientation, padding, or even its absolute raster dimensions. SIFT
correspondences across the negative determine an affine map. Remove the
outliers with RANSAC and test again on correspondences unseen by RANSAC.
"""
from pathlib import Path
import cv2
import numpy as np
import json,sys
from PIL import Image
from air import DIR
from geo import Ground
from stereo import SITES,read_view
from film import coords

def features(im):
    mask=cv2.erode((im>4).astype('uint8')*255,np.ones((27,27),'uint8'))
    contrast=cv2.createCLAHE(clipLimit=2.,tileGridSize=(20,20)).apply(im)
    sift=cv2.SIFT_create(nfeatures=22000,contrastThreshold=.034)
    kp,desc=sift.detectAndCompute(contrast,mask)
    return np.array([a.pt for a in kp],np.float32)+.5,desc

def register(k,raw,partial=False):
    cv2.setNumThreads(5)
    cv2.setRNGSeed(1038)
    im=Image.open(DIR/f'q{k}.webp').convert('L')
    ww,hh=raw.size
    f=4
    target=raw.resize((int(ww/f+.5),int(hh/f+.5)),Image.Resampling.LANCZOS)
    src,a=features(np.asarray(im))
    dst,b=features(np.asarray(target))
    matcher=cv2.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=96))
    hits=[m for m,n in matcher.knnMatch(a,b,k=2) if m.distance<.731*n.distance]
    x=src[[m.queryIdx for m in hits]]
    y=dst[[m.trainIdx for m in hits]]
    hold=np.arange(len(x))%6==0
    A,mask=cv2.estimateAffine2D(x[~hold],y[~hold],method=cv2.RANSAC,
                         ransacReprojThreshold=1.5,maxIters=8000,refineIters=15)
    if A is None:raise ValueError(f'No scan match {k} ({len(hits)} correspondences)')
    err=np.linalg.norm(x@A[:,:2].T+A[:,2]-y,axis=1)
    good=err<1.5
    stats=np.percentile(err[hold],[25,50,75,90])
    print(k,'tentative',len(x),'validation',hold.sum(),'inliers',good.sum(),'validation quartiles',stats.round(4),flush=True)
    print(np.round(A,6))
    if good.sum()<45 or stats[1]>.8 or abs(1-abs(np.linalg.det(A[:,:2])))>.06:
        raise ValueError('Unreliable registration')
    full=np.diag([ww/target.width,hh/target.height,1.])@np.vstack([A,[0.,0.,1.]])
    return full,dict(affine=full.tolist(),pairs=len(x),training_inliers=int((good&~hold).sum()),
        check_count=int(hold.sum()),check_error_preview_px_p25_50_75_90=stats.tolist(),
        scan_dimensions=[ww,hh],preview_dimensions=list(im.size))

def prepare(k,raw,partial=False,valid_rows=None):
    affine,info=register(k,raw,partial)
    M=affine@read_view(k,False)[0]
    site='falls' if k in SITES['falls']['views'] else 'peak'
    west,east,south,north=SITES[site]['bounds']
    if site=='falls':
        west,east,south,north=-119,152,-123,121
    else:
        west,east,south,north=-250,850,408,2210
    grid=Ground().points(west,east,south,north,5.)
    uv=coords(M,grid)
    x,y=np.maximum(0,np.floor(uv.min(axis=(0,1))-64).astype(int))
    r,b=np.minimum(raw.size,np.ceil(uv.max(axis=(0,1))+64).astype(int))
    print('bounds',x,y,r,b,flush=True)
    if partial:return
    if valid_rows is not None:
        if not valid_rows[0]<=y<b<=valid_rows[1]:
            raise ValueError(f'Photo {k} needs rows [{y},{b}) beyond {valid_rows}')
        info['source_rows']=list(map(int,valid_rows))
    image=np.asarray(raw.crop((int(x),int(y),int(r),int(b))))
    off=np.array([[1,0,-x],[0,1,-y],[0,0,1]])
    info['crop']=[int(d) for d in (x,y,r,b)]
    folder=Path(f'work/air/{k}')
    np.savez_compressed(folder/'scan.npz',image=image,M=off@M)
    (folder/'scan.json').write_text(json.dumps(info,indent=2)+'\n')
    im=Image.fromarray(image)
    im.thumbnail((1024,1024))
    im.save(folder/'survey.jpg',quality=95)

if __name__=='__main__':
    # Only for the bounded greyscale film scans downloaded by air.py.
    Image.MAX_IMAGE_PIXELS=300_000_000
    for name in sys.argv[1:]:
        k=int(name)
        src=DIR/f'original{k}.tif'
        if not src.exists():src=Path(f'refs/video/survey/{k}.tif')
        with Image.open(src) as image:
            assert image.mode=='L'
            prepare(k,image)

