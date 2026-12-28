"""Compact bright outcrops in the western apron of Kirkjufell.

All inputs are registered greyscale scans from the three survey flights.
A bright patch in just one year can easily be a sheep, a glint or a film
scratch. Retain compact features independently visible in all three
flights. A fifth 1978 camera is used only to report repeatability.
"""

import cv2
import numpy as np
from scipy.ndimage import map_coordinates

BOUNDS = (-235, 1420, -53, 795)
SCALE = 4  # detection samples per metre, not absolute position accuracy


def response(image):
    luminance = np.log(.07+image/255.)
    a,b,c,d = [cv2.GaussianBlur(luminance,(0,0),s) for s in (.6,1.7,3.8,7.2)]
    return np.maximum(.88*(a-c)+.28*(a-b),b-d)


def detect(points,images,old):
    scores = {k:response(im) for k,im in images.items()}
    # Black optical margin on this frame.
    scores[2990] *= cv2.erode((images[2990]>18).astype('f'),np.ones((31,31),'u1'))
    peak = scores[3391]
    i,j = np.nonzero((peak>=cv2.dilate(peak,np.ones((7,7),'u1')))&(peak>.265))
    e,n,h = points[i,j].T
    valid = (h>24)&(h<139)&(e>-202)&(e< -63)&(n<1410)&(n>820)
    i,j,e,n = [a[valid] for a in [i,j,e,n]]
    q = peak[i,j]

    # Follow 12 radial cuts until the local contrast boundary or 1.75 m.
    # Reject elongated features, including linear marks on the film.
    g = cv2.GaussianBlur(np.log(.07+images[3391]/255.),(0,0),.72)
    threshold = g[i,j]-np.clip(.48*q,.117,.278)
    angle = np.arange(12)[:,None]*np.pi/6
    width = np.zeros((len(angle),len(i)))
    active = np.ones_like(width,dtype=bool)
    for d in range(1,8):
        rays = [i+d*np.sin(angle),j+d*np.cos(angle)]
        active &= map_coordinates(g,rays,order=1)>threshold
        width += active/SCALE
    radial = width+.5/SCALE
    whole = radial[:6]+radial[6:]
    minor,major = np.percentile(whole,[20,78],axis=0)
    axis = whole.argmax(axis=0)*np.pi/6
    r = np.clip(.44*np.sqrt(minor*major),.245,.84)
    shape = (minor/major>.51)&(major<=2.)&((width>=1.75).sum(0)<=2)

    def nearby(k):
        # Positions can differ due to stereo error or parallax at the top
        # of a boulder. Penalise, then reject shifts over a metre.
        v = scores[k]
        peaks = v*(v>=cv2.dilate(v,np.ones((3,3),'u1')))
        match = np.zeros_like(i,dtype='f')
        for x in range(-SCALE,SCALE+1):
            for y in range(-SCALE,SCALE+1):
                d2 = x*x+y*y
                if d2<=SCALE*SCALE:
                    match = np.maximum(match,peaks[i+y,j+x]-.023*d2**.66)
        return match

    alternate = nearby(3390)
    first = np.sort(np.stack([nearby(k) for k in old]),axis=0)[-2]
    middle = np.minimum(nearby(950),nearby(949))
    use = shape&(alternate>.123)&(first>.08)&(middle>.085)
    strength = q+.4*alternate+.7*first
    quality = np.clip(.2+.25*q+.13*first,.17,.40)
    candidates = np.column_stack((e,n,r,np.clip(minor/major,.51,1),axis,quality,radial.T))
    keep = []
    ids = np.where(use)[0]
    for k in ids[strength[ids].argsort()[::-1]]:
        if not any((e[a]-e[k])**2+(n[a]-n[k])**2<(.96*(r[k]+r[a])+.18)**2 for a in keep):
            keep.append(k)
    return candidates[keep]


def check(samples,holdout):
    # Compare the support under the chosen centres against four translated
    # sets on the same hillside. No holdout samples are used to select sites.
    v = response(holdout)
    peaks = cv2.dilate(v,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    e,n,r = samples[:,:3].T
    i = np.rint((BOUNDS[1]-n)*SCALE).astype(int)
    j = np.rint((e-BOUNDS[0])*SCALE).astype(int)

    def hits(dx,dy):
        return int((peaks[i+dy,j+dx]>.11).sum())

    return dict(count=len(samples),radii_m_p05_50_95=np.percentile(r,[5,50,95]).round(3).tolist(),
                id=2984,repeat=hits(0,0),controls=[hits(x,y) for x,y in [(21,0),(-21,0),(0,20),(0,-20)]])


def encode(samples,pack):
    e,n,r,q,angle,tone = samples[:,:6].T
    code = np.zeros((len(samples),20),dtype='u1')
    xy = np.stack([e-BOUNDS[0],BOUNDS[1]-n],axis=1)*SCALE
    code[:,:4] = np.rint(xy).astype('<u2').view('u1')
    code[:,4:8] = np.rint(np.stack([r,q,angle/np.pi,tone*.7],axis=1)*255).astype('u1')
    shape = samples[:,6:]
    smoothed = .78*shape+.11*np.roll(shape,-1,axis=1)+.11*np.roll(shape,1,axis=1)
    aspect = smoothed/np.mean(smoothed,axis=1,keepdims=True)
    code[:,8:] = np.rint(np.clip(.66+(aspect-1.)*.85,.19,1)*255)
    return dict(west=BOUNDS[0],north=BOUNDS[1],scale=SCALE,count=len(samples),data=pack(code.T.copy()))


def contacts(cover,tile,samples):
    # Fade the grass and add contact darkness on the same one metre grid
    # that supports the mesh. Force its densest LOD at each anchor.
    soil,stubble = cover[2:4]
    for e,n,r,*_ in samples:
        x,y = e-tile[0],tile[1]-n
        patch = np.s_[int(y)-2:int(y)+4,int(x)-2:int(x)+4]
        v,u = np.mgrid[patch]
        dist = np.hypot(u-x,v-y)
        shadow = np.exp(-.5*(dist/np.clip(r*.82+.42,.66,1.3))**2)
        soil[patch] = np.rint(np.maximum(soil[patch],255*shadow))
        pale = np.maximum(0.,stubble[patch].astype(float)-83)
        stubble[patch] = np.rint(stubble[patch]-.79*pale*shadow)

