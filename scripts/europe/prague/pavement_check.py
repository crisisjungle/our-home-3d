"""Audit the Charles Bridge surface against three independent observations.

Run in the same scratch directory as build.py. The camera residuals are in a
1400 x 1050 working copy of Alberto Rodríguez's 4032 x 3024 source. Integrated
mesh heights are from 2023. The last check is a coarser independent review of
the August 2026 summer orthophoto. It cannot resolve every granite block.
"""
import cv2
import numpy as np
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d, median_filter
from atlas import WIDTH,HEIGHT,STEP
from landmarks import bridge_profile
from ortho import mosaic
from registration import project
from pavement import photograph


def camera():
    # Four pairs east of the camera. Positions follow the stone coping.
    lamps=np.asarray([
        [-104.6,14.034,-20.151],[-107.1,14.100,-11.151],
        [-74.8,14.040,-14.807],[-76.6,14.100,-5.707],
        [-44.0,14.038,-9.304],[-45.2,14.100,-.096],
        [-13.4,14.035,-3.841],[-15.3,14.100,5.245],
    ])
    tower=np.asarray([[151.03,50.88,34.71],[150.01,50.89,38.34],
                      [147.09,43.09,29.92],[144.29,43.09,40.46]])
    target=np.asarray([
        [101,587],[1316,587],[500,560],[1053,558],[622,550],[976,551],[676,550],[939,548],
        [99,216],[1315,212],[501,396],[1056,398],[621,448],[976,451],[676,474],[939,474],
        [871,102],[909,102],[827,205],[965,176],
    ])
    start=np.array([-130.853,14.444,-18.991,97.707,.295,.248,3299.905,2.83])
    scale=[5.,.4,.55,2.,.8,.2,193.,.12]
    weight=np.array([5,5,5,5,8,8,8,8,8,8,7,7,7,7,8,8,10,10,22,22])[:,None]
    def apply(params):
        world=np.concatenate((lamps,lamps+[0,params[7],0],tower))
        px,fwd,up=project(params[:7],world)
        return px+[188,237],fwd,up
    def residuals(params):
        pixels,_,_=apply(params)
        return np.r_[((pixels-target)/weight).ravel(),(params-start)/scale]
    best=least_squares(residuals,start).x
    pixels,fwd,up=apply(best)
    rmse=lambda a: np.linalg.norm(a)/len(a)**.5
    assert rmse(pixels-target)<9
    print('lamp RMS %.3f, all points %.3f'%(rmse((pixels-target)[:16]),rmse(pixels-target)))
    print('eye',best[:3],'target',best[:3]+94*fwd,'vertical FOV',np.degrees(2*np.arctan(525/best[6])),'up',up)
    photo=cv2.resize(photograph(),(1400,1050),interpolation=cv2.INTER_AREA)
    for a,b in zip(pixels,target):
        cv2.line(photo,tuple(np.rint(a).astype('i4')),tuple(b),(70,215,244),1,cv2.LINE_AA)
        cv2.circle(photo,tuple(b),4,(244,169,20),1,cv2.LINE_AA)
    cv2.imwrite('bridge-projection.jpg',photo,[cv2.IMWRITE_JPEG_QUALITY,96])


def transects():
    # The reference curve follows the bridge. Use the local tangent to
    # measure side-to-side dimensions perpendicular to each section.
    x=np.arange(-139.,114.,.10)
    z=bridge_profile(x)[0]
    angle=np.arctan(np.gradient(z,x))
    cross=np.arange(-8.,5.,.025)
    xx=x[None,:]-np.sin(angle)*cross[:,None]
    zz=z[None,:]+np.cos(angle)*cross[:,None]
    q=np.empty_like(xx)
    for i in (1,4):
        m=np.load('map%d.npz'%i)['y']
        origin=(i//3-.5)*810-HEIGHT*STEP*.5
        a=(xx+WIDTH*STEP*.5)/STEP-.5
        b=(zz-origin)/STEP-.5
        h=cv2.remap(m,a.astype('f4'),b.astype('f4'),cv2.INTER_LINEAR)
        side=(zz<0)==(i==1)
        q[side]=h[side]
    y=q[np.abs(cross).argmin()]
    for d in (-3.75,-3.,3.,3.75):
        drop=np.median(q[np.abs(cross-d).argmin()]-y)
        print('2023 median crossfall at %+.2f m is %+.3f m'%(d,drop))
        assert -.065 < drop < -.01
    # Bridge height causes a considerable lateral shift in a conventional
    # orthophoto. Estimate that offset from both bright outer parapet edges.
    image,valid=mosaic((-144,-40,120,34),.05,1)
    p=np.dstack(((xx+144.)/.05-.5,(zz+40.)/.05-.5)).astype('f4')
    assert cv2.remap(valid,p,None,cv2.INTER_NEAREST).mean()>.998
    grey=cv2.cvtColor(cv2.remap(image,p,None,cv2.INTER_LINEAR),cv2.COLOR_BGR2GRAY)
    def parapet(which):
        band=np.abs(cross-which)<1.45
        return cross[band][np.argmax(median_filter(grey[band],(1,39)),axis=0)]
    a=parapet(-6.68)
    b=parapet(3.45)
    ok=(b-a>9.5)&(b-a<10.56)&((x<53)|(x>71))
    offset=gaussian_filter1d(np.interp(x,x[ok],(a+b)[ok]*.5),8.)
    print('2026 projected rail-centre displacement %.3f m'%np.median(offset[ok]))
    strip=np.arange(-5.,5.,.025)
    v=(strip[:,None]+offset[None,:]-cross[0])/.025
    u=np.broadcast_to(np.arange(len(x)),v.shape)
    corrected=cv2.remap(grey,u.astype('f4'),v.astype('f4'),cv2.INTER_LINEAR)
    for d in (-3.,3.):
        band=np.abs(strip-d)<.41
        profile=np.median(corrected[band][:,ok],axis=1)
        among=strip[band]
        low=among[gaussian_filter1d(profile.astype(float),2).argmin()]
        print('2026 local brightness minimum near %+.1f m is %+.2f m'%(d,low))


if __name__=='__main__':
    camera()
    transects()
