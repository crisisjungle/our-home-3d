"""Compare original night/day glass sources and fixed interior screenshots.

Run west-interior.cjs first. Supply the folder with the *original* sg23L.jpg
and mn77L.jpg and one or more folders with the resulting JPGs. The 523 film
is represented solely by its two earlier row observations in ../westfit.py.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
RECORDS = json.loads((HERE.parent/'plates.json').read_text())
# Coordinates for the untouched eye-level presets, in original image units.
# The rendered and photographed centres differ horizontally. Measure both,
# never translate the rendered image onto the photograph.
sg23 = json.loads((HERE.parents[2]/'web/europe/inside/west-axis.json').read_text())
VIEWS = {
    'sg23': tuple(sg23[name] for name in ('eye','target','fov','frame')),
    'mn77': ([49.32,1.63,0],[1.668,17.86,-.37],51.65,[1920,1459]),
    'video': ([33.1,1.63,.11],[1.668,34.12,.625],39.43,[640,360]),
}
# Reference and render search boxes, half-sizes, half-width under the
# three lancets, bottom row estimate. Fixed across all versions.
BOXES = {
    'sg23': ((905,253),(905,253),(37,41),146,890),
    'mn77': ((944,183),(951,178),(11,13),37,352),
    'video': ((320,137),(327,137),(3.2,3.6),13,190),
}

def normalized(x):
    return x/np.linalg.norm(x)

def ray(cam,point):
    eye = np.asarray(cam['eye'])
    axis = normalized(np.asarray(cam['target'])-eye)
    right = normalized(np.cross(axis,cam.get('up',[0,1,0])))
    up = np.cross(right,axis)
    w,h = cam['frame']
    f = .5*h/np.tan(np.deg2rad(cam['fov']*.5))
    x,y = point
    return eye,normalized(f*axis+(x-.5*w)*right+(.5*h-y)*up)

def crossing(a,u,b,v):
    # Intersect lines in the vertical X,Y section only. The old presets
    # are approximate in yaw. Keep the out-of-plane discrepancy visible.
    p,s = ray(a,u)
    q,t = ray(b,v)
    i,j = np.linalg.solve(np.stack([s[:2],-t[:2]],axis=1),q[:2]-p[:2])
    left,right = p+i*s,q+j*t
    return left[0],left[1],left[2]-right[2]

def geometry():
    spec = importlib.util.spec_from_file_location('west_fit',HERE/'west-lights-fit.py')
    fit = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(fit)
    outer = fit.fit(0)
    eye,target,fov,frame = VIEWS['sg23']
    inner = dict(eye=eye,target=target,fov=fov,frame=frame,up=sg23["up"])
    # Star, mean row of the two high lancet lights, middle lancet, trefoils.
    pairs = [((501,471),(905,253)),((501,606),(907,373)),
             ((501,656),(910,419)),((501,878),(913,611))]
    section = np.array([crossing(outer,a,inner,b) for a,b in pairs])
    print('Wrose x sg23L: x, y, uncorrected z discrepancy in metres')
    print(section.round(3))
    return section

def bright(image,key,reference=False):
    x0,x1,(rx,ry),r,base = BOXES[key]
    x,y = x0 if reference else x1
    scale = VIEWS[key][3][0]/image.shape[1]
    l,t = round((x-rx)/scale),round((y-ry)/scale)
    roi = image[t:round((y+ry)/scale),l:round((x+rx)/scale)]
    blue,green,red = cv.split(roi)
    mask = np.uint8((red>200)&(green>200)&(blue>70))
    count,_,stats,centres = cv.connectedComponentsWithStats(mask)
    assert count>1,key
    peak = centres[1+np.argmax(stats[1:,-1])]
    axis = (peak+np.array([l+.5,t+.5]))*scale
    below = image[:round((base+ry)/scale),round((x-r)/scale):round((x+r)/scale)]
    # The last row with at least 24% illuminated pixels. Restrict the
    # horizontal band to the glass, so the statues are not sampled.
    active = (below.max(axis=2)>156).mean(axis=1)>.24
    foot = (np.flatnonzero(active)[-1]+.5)*scale
    return np.r_[axis,foot]

def read(path):
    image = cv.imread(str(path))
    assert image is not None,path
    return image

# Luma here is a display-space Rec. 709 weighted level, not a luminance
# measurement in cd/m². The regions are fixed, relative to visible motifs.
# The second photo uses its own image scale. No camera parameter changes.
def light(image,key,reference=False):
    if key=='sg23':
        x,y,s,t = (905,253,1,1) if reference else (905,253,.97,1)
    else:
        x,y,s,t = (944.5,183,.265,.263) if reference else (950,173,.259,.277)
    f = image.shape[1]/1920
    a,b = np.meshgrid(np.linspace(-183,183,366),np.linspace(-170,641,811))
    crop = cv.remap(image,np.float32(f*(x+a*s)),np.float32(f*(y+b*t)),cv.INTER_LINEAR)
    blue,green,red = (crop.astype(float)/255).transpose(2,0,1)
    luma = .2126*red+.7152*green+.0722*blue
    bright = crop.max(2)>153
    cool = (blue-red>.14)&(blue>.49)
    masks = [
        (a/140)**2+(b/115)**2<=1,
        (abs(a)>129)&(abs(a)<169)&(b>5)&(b<95),
        (abs(a)<160)&(b>98)&(b<184),
        (abs(a)<160)&(b>188)&(b<388),
        (abs(a)<160)&(b>398)&(b<542),
    ]
    return np.asarray([[v[m].mean() for v in (luma,bright,cool)] for m in masks])

def variants(path):
    # The windows do not overlap the seasonal paintings. Compare only
    # those fixed screen rectangles, plus the full image separately.
    regions = {'sg23':(416,42,654,511),'mn77':(652,85,783,278),
               'video':(901,350,1064,607),'south':(374,132,596,422)}
    for key,(x,y,u,v) in regions.items():
        luma = []
        for suffix in ['', '-night']:
            a,b = [read(path/(key+suffix+extra+'.jpg')) for extra in ['', '-clear']]
            delta = cv.absdiff(a,b)
            local = delta[y:v,x:u]
            assert local.max()<=3,(key,local.max())
            level = (a[y:v,x:u].astype(float)@[.0722,.7152,.2126]).mean()/255
            luma.append(level)
            print(key+suffix,'max delta after removing paintings: window',local.max(),
                  'full frame',delta.max(),'mean window luma',round(float(level),3))
        assert luma[0]>luma[1],key

def compare(plates,renders):
    for path in renders:
        file = path/'cameras.json'
        if file.exists():
            for view in json.loads(file.read_text()):
                if view['key'] not in VIEWS:
                    continue
                expected = VIEWS[view['key']][:3]
                assert (view['eye'],view['target'],view['fov'])==expected
                assert view['up']==(sg23['up'] if view['key']=='sg23' else [0,1,0])
    print('Screen x, star row, sill row in original image pixels')
    for key in VIEWS:
        if key=='video':
            observed = np.array([np.nan,137.,189.])
            print('523: historic R and U rows only. R is not a precise star centroid.')
        else:
            source = key+'L'
            file = plates/(source+'.jpg')
            assert hashlib.sha256(file.read_bytes()).hexdigest()==RECORDS[source]['sha256']
            reference = read(file)
            observed = bright(reference,key,True)
            print('Mean display level, bright share, blue share (%)')
            print('Swirl, cyan spandrels, lancets, stems, figures')
            print(key,'measured',np.round(100*light(reference,key,True),1).tolist())
        print(key,'measured',observed.round(2))
        for path in renders:
            image = read(path/(key+'.jpg'))
            result = bright(image,key)
            if key!='video':
                print(' ',path.name,'exposure',np.round(100*light(image,key),1).tolist())
            print(' ',path.name,result.round(2),'delta', (result-observed).round(2))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plates',type=Path)
    parser.add_argument('render',nargs='+',type=Path)
    args=parser.parse_args()
    geometry()
    compare(args.plates,args.render)
    for folder in args.render:
        if (folder/'sg23-night-clear.jpg').exists():
            variants(folder)
