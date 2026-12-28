"""The 17. listopadu tramway outside IPR feature 74591.

Reproject only the exposed strip immediately outside the southern seam.
Sample the local IPR summer sheet at 0.05 m. The atlas overlies identical
terrain vertices in the composite map and adds no new traffic or heights.
"""
import json
import os
from argparse import ArgumentParser
from pathlib import Path
import numpy as np
import cv2 as cv
from museum import CACHE,WEB,MOSAIC,mosaic

ORIGIN = np.array([354.3,-422.6])
AXIS = np.array([-.2562358,.9666143])
NORMAL = np.array([-AXIS[1],AXIS[0]])
# Boxes determined on the rotated 1880 × 460 ortho. Use immediately
# adjacent unobstructed pixels in that same lane, parallel to its axis.
CLEAR = [
    (190,136,255,170,108), (192,394,256,438,-96),
    (403,359,531,410,154), (968,358,1099,404,-154), (1630,148,1700,183,-106),
]


def street(source):
    old = os.getcwd()
    try:
        os.chdir(source)
        im,valid = mosaic([301,-432,357,-327],.05,1)
    finally:
        os.chdir(old)
    assert valid.mean()>.99
    v,u = np.mgrid[0:23:.05,2:96:.05]
    x = ORIGIN[0]+AXIS[0]*u+NORMAL[0]*v
    z = ORIGIN[1]+AXIS[1]*u+NORMAL[1]*v
    orig = cv.remap(im,np.float32((x-301)/.05-.5),np.float32((z+432)/.05-.5),cv.INTER_CUBIC)
    return x,z,u,v,orig


def smooth(a,b,v):
    s = np.clip((v-a)/(b-a),0.,1.)
    return s*s*(3-2*s)


def rails(image):
    gray = cv.cvtColor(image,cv.COLOR_BGR2GRAY).astype(float)
    stations = np.array([408,508,678,742,860,970,1171,1256,1364,1435,1520,1633,1780])
    train = np.arange(len(stations))%2==0
    centers = []
    for x in stations:
        p = gray[:,x-28:x+29].mean(1)
        picks = []
        for j in (234,262,294,322):
            # Follow the dark, inset steel-line samples. Reject alternate
            # peaks in the larger painted lettering between the rails.
            q = j-4+p[j-4:j+5].argmin()
            picks.append(q)
        centers.append(picks)
    fit = np.polyfit(stations[train],np.array(centers)[train],1)
    estimate = stations[:,None]*fit[0]+fit[1]
    dist = (np.array(centers)-estimate)*.05
    spacing = (estimate[:,[1,3]]-estimate[:,[0,2]])*.05
    rms = lambda m:np.sqrt(np.mean(m**2))
    print('Tramway, 7 training and 6 held stations, 4 lines each, rms %.3f / %.3f m'%(rms(dist[train]),rms(dist[~train])))
    print('Two projected separations at middle station',spacing[len(estimate)//2].round(3))
    assert rms(dist[~train])<.082
    return np.round(fit,7).tolist()


def prepare(source,cache,check):
    x,z,u,v,orig = street(source)
    fits = rails(orig)
    data = orig.copy()
    for l,t,r,b,delta in CLEAR:
        sy,sx = np.mgrid[t:b,l:r]
        w = smooth(0,5,np.minimum.reduce([sy-t,b-sy-1,sx-l,r-sx-1]))[:,:,None]
        data[t:b,l:r] = np.rint(data[t:b,l:r]*(1-w)+orig[t:b,l+delta:r+delta]*w)
    # The street here is in building shadow on the existing IPR mesh.
    # Match the local exposure at the two ends without transferring
    # the older traffic or a repeated piece of the road surface.
    plate = cv.imread(str(WEB/'prague/data/map1.webp'))
    ground = cv.remap(plate,np.float32((x+450.56)/.22-.5),
                      np.float32((z+822.12)/.22-.5),cv.INTER_CUBIC)
    median = np.median(cv.cvtColor(ground,cv.COLOR_BGR2GRAY)[205:388],axis=0)[None,:]
    light = cv.GaussianBlur(median,(0,1),29)
    ink = .667+.319*smooth(22,101,light)
    data = np.uint8(np.clip(np.rint(data*ink[:,:,None]),0,255))
    # Fade across the final few metres in plan, following the actual
    # tram direction rather than ending on the old rectangular mask.
    alpha = smooth(10.,22.,u)*smooth(-411.88,-406.88,z)*(1-smooth(79.,94.,u))
    alpha *= smooth(5.92,7.12,v)*(1.-smooth(18.93,20.48,v))
    # Keep the real tree and platforms outside the street atlas.
    alpha *= 1-smooth(17.61,20.31,v)*smooth(62.,67.,u)*(1-smooth(75.,79.,u))
    color = np.dstack([data,np.uint8(np.rint(alpha*255))])
    box = [120,114,1750,302]
    left,top,w,h = box
    plate = np.ascontiguousarray(color[top:top+h,left:left+w])
    ok,buf = cv.imencode('.webp',plate,[cv.IMWRITE_WEBP_QUALITY,94])
    assert ok
    print('Registered lane crop',plate.shape[:2],len(buf),'bytes')
    if check:
        preview = orig.copy()
        for j in range(4):
            ends = [(i,round(i*fits[0][j]+fits[1][j])) for i in (360,1800)]
            cv.line(preview,*ends,(51,215,191),1)
        for l,t,r,b,_ in CLEAR:
            cv.rectangle(preview,(l,t),(r,b),(221,89,126),1)
        cv.imwrite(str(cache/'avenue-registration.jpg'),preview)
    return dict(origin=ORIGIN.tolist(),axis=AXIS.tolist(),box=box,fit=fits),buf.tobytes()


if __name__=='__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--sheets',type=Path,default=MOSAIC)
    cli.add_argument('--cache',type=Path,default=CACHE)
    cli.add_argument('--write',action='store_true')
    cli.add_argument('--check',action='store_true')
    options = cli.parse_args()
    options.cache.mkdir(exist_ok=True,parents=True)
    record,atlas = prepare(options.sheets,options.cache,options.check)
    path = WEB/'place/avenue.json'
    if options.write:
        path.write_text(json.dumps(record,separators=(',',':'))+'\n')
        path.with_suffix('.webp').write_bytes(atlas)
    assert record==json.loads(path.read_text())
    assert atlas==path.with_suffix('.webp').read_bytes()
