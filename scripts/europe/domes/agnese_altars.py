"""Check the nave view, the oblique view and the sanctuary wall of Sant'Agnese.

The ten landmarks used for the oblique pose all lie on the high altar. The
side gallery has separate controls. The same photograph also supplied some
textures and was consulted while constructing the wall. This is a check on
the reconstruction, not independent photogrammetric surveying.
"""
from argparse import ArgumentParser
import json
from pathlib import Path
import cv2
import numpy as np
from scipy.optimize import least_squares

from agnese_vaults import CACHE, HERE, RECORDS, photo, rms
from ceiling_checks import features
from rome_views import residual

# Upper and lower corners of the central relief and three visible columns.
# Metres in the room, then pixels on the upright 500 x 750 image.
OBLIQUE = np.array([
    [30.376,8.311,-1.669,71,283],[30.376,3.270,-1.669,65,485],
    [30.376,8.311, 1.669,191,301],[30.376,3.270, 1.669,193,489],
    [29.848,8.868,-2.483,53,248],[29.848,2.511,-2.483,40,523],
    [29.848,8.868, 2.483,225,278],[29.848,2.511, 2.483,234,523],
    [30.134,8.868, 3.230,251,284],[30.134,2.511, 3.230,255,523],
])
# Corners of the three fields in the right wall. Top far, top near,
# lower far and lower near. The source is the same 500 x 750 photo.
BALCONY = [
    [(345,326),(394,309),(345,358),(394,342)],
    [(359,367),(395,355),(358,391),(396,380)],
    [(357,434),(406,413),(359,493),(407,483)],
]
SIZE = np.array([500,750])


def gallery(old):
    # X along the wall, Y above the floor, Z to the right of the axis.
    # See sanctuarySide() and gallery() in agnese-altar.js.
    centre = 25.45+5.65*.5-(0 if old else .485)
    fields = ([(2.849,7.588,8.498, .944),(1.891,6.195,7.055,.181),(2.113,3.79,5.503,.308)]
       if old else [(2.434,7.499,8.373,.487),(1.751,6.144,6.951,.145),(2.096,3.728,5.581,.288)])
    arr = []
    for (w,lo,hi,d),observed in zip(fields,BALCONY):
        for n,(u,v) in enumerate(observed):
            y = hi if n<2 else lo
            if not old:
                y = np.interp(y,[.441,3.19,5.6,7.5,8.42,11.4],[.441,2.991,5.241,6.951,7.931,11.4])
            arr.append([centre+(1 if n%2==0 else -1)*w*.5,y,(4.305 if old else 5.38)-d,u,v])
    return np.array(arr)


def plan():
    # PlanLegend.pdf raster normalized to width 3600. Opposing faces
    # measured at the throat (y 846) and doorway jambs (y 748).
    a,b = 1810-1495,1852-1459
    print(f'Plan: throat {a}, side walls {b}, inferred span {8.61*b/a:.3f} m, modeled 10.76 m')


def camera():
    # EXIF Rebel T6, 21 mm, 5184 by 3456 sensor image. Lens correction,
    # cropping and the estimated heights of the columns remain uncertain.
    start = np.array([14.3,1.739,-6.85,.526,.22,691,0])
    width = np.array([2.68,.188,1.984,.194,.206,31,.027])

    def delta(points,q):
        observed = points[:,3:]
        value = residual(points,SIZE,q[:6])+observed-.5*SIZE
        c,s = np.cos(q[-1]),np.sin(q[-1])
        return value@np.array([[c,s],[-s,c]])+.5*SIZE-observed

    def loss(q):
        return np.r_[delta(OBLIQUE,q).ravel()/3.5,(q-start)/width]

    bounds = ([3.8,1.4,-12,-1,-.3,590,-.1],[24,2.04,3,1,.91,800,.1])
    q = least_squares(loss,start,bounds=bounds,loss='soft_l1',x_scale='jac').x
    x,y,z,a,p,f,roll = q
    forward = np.array([np.cos(a)*np.cos(p),np.sin(p),np.sin(a)*np.cos(p)])
    right = np.array([-np.sin(a),0,np.cos(a)])
    up = np.cos(roll)*np.cross(right,forward)-np.sin(roll)*right
    eye = q[:3]
    pose = [*eye,*(eye+40*forward),np.degrees(2*np.arctan2(SIZE[1]/2,f)),0,*up]
    error = rms(np.linalg.norm(delta(OBLIQUE,q),axis=1))
    print('Oblique camera, position, yaw, pitch, focal length, roll:',q.round(5))
    print(f'Altar fit: {len(OBLIQUE)} landmarks, RMS {error:.3f} px')
    checks = []
    for old in (True,False):
        d = delta(gallery(old),q)
        checks.append(round(rms(np.linalg.norm(d,axis=1)),4))
        print('Right wall before' if old else 'Right wall after',f'{len(d)} points, RMS',
              f'{rms(np.linalg.norm(d,axis=1)):.3f} px, X {rms(d[:,0]):.3f}, Y {rms(d[:,1]):.3f}')
    source = 'agmaster_36-full'
    record = RECORDS[source]
    credit = {k:record[k] for k in ('title','author','license','page')}
    return dict(id='agnese',key='agmaster_36',inside=True,source=source,index=12,
                camera=np.round(pose,8).tolist(),size=SIZE.tolist(),marks=len(OBLIQUE),rmsPx=round(error,4),
                wallChecks=len(d),wallBeforeRmsPx=checks[0],wallRmsPx=checks[1],
                file='domes/photos/'+source+'.jpg',originalSize=[3456,5184],imageSize=[1920,2880],
                sha256=record['sha256'],credit=credit)


def register(cache):
    # Fold Chabe01's unobstructed dove into Fallaner's coordinates. Use
    # the high-altar crop only, without the art in the neighbouring chapels.
    detector = cv2.SIFT_create(contrastThreshold=.009)

    def read(key,w):
        im = cv2.imread(str(photo(cache,key)),0)
        return cv2.resize(im,(3*w,round(3*w*im.shape[0]/im.shape[1])),interpolation=cv2.INTER_AREA)

    def desc(im,mask):
        points,data = detector.detectAndCompute(im,mask)
        return np.array([p.pt for p in points])/3,np.sqrt(data/(data.sum(axis=1,keepdims=True)+1e-8))

    a = read('m0_1-full',500)
    mask = np.zeros(a.shape,np.uint8)
    mask[42*3:275*3,58*3:435*3] = 255
    p,c = desc(a,mask)
    q,d = desc(read('agmaster_5-raw',960),None)
    pairs = cv2.BFMatcher().knnMatch(c,d,k=2)
    x,y = np.array([(p[m.queryIdx],q[m.trainIdx]) for m,n in pairs if m.distance<.81*n.distance]).transpose(1,0,2)
    h,inliers = cv2.findHomography(x,y,cv2.RANSAC,ransacReprojThreshold=1.9,maxIters=15000)
    take = inliers[:,0].astype(bool)
    predicted = cv2.perspectiveTransform(x[None],h)[0]
    err = np.linalg.norm(predicted-y,axis=1)
    inv = np.linalg.inv(h)
    print(f'Pediment registration, {int(take.sum())}/{len(err)} matches, RMS {rms(err[take]):.4f} px at width 960')
    print('Matrix from the 960 plate to the 500 plate', (inv/inv[2,2]).round(7))


def compare(cache,key,width,regions):
    # Compare rendered textures only. Cornices are partly obscured and a
    # hanging lamp cuts across the crest. Preserve the denominator.
    render = cache/'renders'/('view-'+key+'.jpg')
    reference = photo(cache,key+'-full')
    a,x,_,_ = features(reference,2*width)
    b,y,_,_ = features(render,2*width)
    pairs = cv2.BFMatcher().knnMatch(x,y,k=2)
    obs = np.array([[*a[i.queryIdx],*b[i.trainIdx]] for i,j in pairs if i.distance<.79*j.distance])/2
    if not len(obs):
        raise ValueError('No matching points on '+key)
    for index in (0,2):
        _,first = np.unique(np.rint(obs[:,index:index+2]),axis=0,return_index=True)
        obs = obs[first]
    e = np.linalg.norm(obs[:,:2]-obs[:,2:],axis=1)
    u,v = obs[:,:2].T
    for label,l,t,r,bottom in regions:
        use = (u>l)&(u<r)&(v>t)&(v<bottom)
        keep = e[use & (e<28)]
        if len(keep):
            print(f'{key} {label}: {len(keep)}/{use.sum()} within 28 px, median {np.median(keep):.2f}, RMS {rms(keep):.2f}')
        else:
            print(f'{key} {label}: 0/{use.sum()} within 28 px')
    if key=='m0_1':
        images = [cv2.resize(cv2.imread(str(i)),(500,750),interpolation=cv2.INTER_AREA)[:,:,::-1]
                  for i in (reference,render)]
        for area,l,t,r,bottom in [('panel',182,327,315,495),('verde',124,327,145,495),
                                ('tabernacle',190,544,318,621),('lamp',251,133,276,181),
                                ('left pilaster',5,254,53,525),('right pilaster',454,291,494,516)]:
            colours = [np.mean((i[t:bottom,l:r]/255.)**2.2,axis=(0,1))**(1/2.2)*255 for i in images]
            print('  RGB photo/render',area,np.rint(colours).astype(int).tolist())


# Low views around the rope, two diagonal chapels and the crest from each side.
EYES = [
    [23.208,1.632,0,29.786,1.751,0,54],[22.773,1.629,-3.732,27.76,2.288,.114,61],
    [22.843,1.629,3.275,27.515,1.849,.911,64],[19.229,1.63,5.736,24.51,3.683,8.43,65],
    [19.229,1.63,-5.736,24.51,3.683,-8.43,65],[18.92,1.68,-4.335,29.216,9.911,.121,48],
    [18.936,1.668,3.113,29.26,10.634,-1,44],[12.115,1.63,-6.441,8.116,3.281,-7.277,63],
    [17.22,1.62,.023,30.61,2.855,-.019,48],[23.1,1.61,2.406,28.426,5.281,3.715,73],
]


if __name__=='__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--cache',type=Path,default=CACHE)
    cli.add_argument('--views',type=Path,help='write browser checks to a temporary file')
    cli.add_argument('--renders',action='store_true',help='measure the browser renders')
    cli.add_argument('--write',action='store_true',help='refresh the registered oblique-view file')
    args = cli.parse_args()
    plan()
    oblique = camera()
    register(args.cache)
    image = cv2.imread(str(photo(args.cache,oblique['source'])))
    if list(image.shape[:2][::-1])!=oblique['imageSize']:
        raise ValueError('Unexpected size of the source view')
    station = HERE/'agnese_altars.json'
    if args.write:
        station.write_text(json.dumps([oblique],ensure_ascii=False,indent=2)+'\n')
    elif json.loads(station.read_text())!=[oblique]:
        raise ValueError('Check changes before refreshing agnese_altars.json')
    if args.views:
        shots = [r for r in json.loads((HERE/'roman_stations.json').read_text()) if r['id']=='agnese']
        shots.append(oblique)
        shots.extend(dict(id='agnese',key='a0_'+str(i),inside=True,size=[960,710],camera=p) for i,p in enumerate(EYES))
        args.views.write_text(json.dumps(shots,indent=2)+'\n')
    if args.renders:
        compare(args.cache,'m0_1',500,[('crown',58,38,441,269),('relief',163,274,339,531),('tables',65,540,428,744)])
        compare(args.cache,'agmaster_36',500,[('crown',32,81,269,277),('relief',62,279,199,497),('tables',66,501,258,645)])
