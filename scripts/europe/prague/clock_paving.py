"""Register the small stone mosaic at the foot of the Prague Orloj.

The summer image and a 2019 street photograph show the same twelve petals.
Fit the radii in municipal coordinates first. The oblique photograph is
then registered against the measured rings, not an assumed perspective.
"""
from pathlib import Path
import cv2
import numpy as np

# U = distance along the tower face, D = distance outward, in metres.
CENTRE=(.1598,2.2164)
RADII=(.2704,.4094,.6608,1.0735,.2826,1.4843,1.7264)
ROTATION=-.01377
# Map (U,D) relative to CENTRE to the bottom 199 rows of the photograph.
H=np.array([[106.585086806,-250.42259734,419.817640325],
            [15.16782632,9.310510336,138.449110129],
            [-.078286567,-.088712126,1.]])


def distance(u,v,radii=RADII,t=ROTATION):
    r,r1,r2,r3,r4,r5,r6=radii
    d=np.hypot(u,v)
    angle=np.arctan2(v,u)-t
    petals=np.sqrt((d-r3)**2+2*d*r3*(1.-np.cos((angle+np.pi/12)%(np.pi/6)-np.pi/12)))
    return np.minimum.reduce([d-r,np.maximum(d-r2,r1-d),petals-r4,np.maximum(d-r6,r5-d)])


def atlas(image):
    assert image.shape[:2]==(3479,1920)
    n=876
    v,u=(np.mgrid[0:n,0:n].astype('f4')+.5)*3.612/n-1.806
    # The texture is consumed by a circular mesh. Extend its rim into
    # the unused square corners to prevent dark mipmap fringes.
    k=1.806/np.maximum(np.hypot(u,v),1.806)
    u,v=u*k,v*k
    picture=image[3280:,:938]
    # Nothing darker than the calibrated silhouette should be copied
    # from the source curb across the pale rim of the mosaic.
    model=distance(u,v)
    color=np.zeros((n,n,3),'f4')
    weight=np.zeros((n,n,1),'f4')
    # Retain photographed pavements throughout. Only for the clipped
    # edge, occlusion by a shoe, or a sharp LOD seam do we borrow a
    # different photographed petal. Angles keep the original spacing.
    for i in [0,1,-1,2,-2,3,-3,4,-4,5,-5,6]:
        a=i*np.pi/6
        x=u*np.cos(a)-v*np.sin(a)
        y=v*np.cos(a)+u*np.sin(a)
        q=np.stack([x,y,np.ones_like(x)],axis=-1)@H.T
        xy=(q[:,:,:2]/q[:,:,2:]).astype('f4')
        sample=cv2.remap(picture,xy,None,cv2.INTER_CUBIC)
        X,Y=xy.transpose(2,0,1)
        w=np.minimum(np.minimum(X-1,936-X),np.minimum((Y-80)*4,(197-Y)*4))
        w=np.minimum(w,np.maximum(X-197,(Y-113)*9))
        w=np.minimum(w,np.maximum((Y-97)*10,655-X))
        saturated=(sample.mean(axis=2)<67)|(sample.max(axis=2).astype('i2')-sample.min(axis=2)>66)
        if i!=6:w=np.where(saturated,0,w)
        w=np.clip(w/16,0,1)[:,:,None]*(1.-weight)
        color+=w*sample
        weight+=w
    if np.min(weight)<.1:raise ValueError('Missing pavement texture')
    color/=weight
    # Set the edge of each ring from the orthophoto. The foreground
    # contains short shadows on individual cubes of black basalt.
    grey=color.mean(axis=2)
    edge=np.clip(.5-model/.034,0,1)
    target=205.-107.*edge
    correction=np.clip(target/np.maximum(53,grey),.56,1.55)
    tone=.45+.55*correction
    color*=tone[:,:,None]
    return np.clip(color,0,255).astype('u1')


def measure():
    """Optional recalibration with the original 2026 IPR sheets."""
    from scipy.optimize import least_squares
    from ortho import mosaic
    from details_art import SOURCE
    image,mask=mosaic((652,-60,668,-43),.01,1)
    y,x=np.mgrid[0:576,0:1024]
    u,v=(x-512)/118,(y-1)/118
    du=np.array([8.50,-4.05])
    du/=np.linalg.norm(du)
    dv=np.array([-du[1],du[0]])
    grid=(np.array([7.1,6.125])+u[:,:,None]*du+v[:,:,None]*dv)*100
    pix=cv2.remap(image,grid.astype('f4'),None,cv2.INTER_LINEAR)
    tone=cv2.cvtColor(pix,cv2.COLOR_BGR2GRAY).astype('f4')
    y,x=np.mgrid[0:552:2,270:820:2]

    def residual(p):
        cx,cy,*radii,t,w=p
        s=distance(x-cx,y-cy,radii,t)
        n=219.-69./(1+np.exp(np.clip(s/w,-10,10)))
        return (tone[y,x]-n)[(x-531)**2+(y-262)**2<218**2]
    fit=least_squares(residual,[531,261,29,50,78,126,31,174,203,-.017,3.5],max_nfev=24)
    p=fit.x
    print('U, D, radii and angle',np.r_[p[:2]-[512,1],p[2:9]]/118,p[9])
    pic=cv2.imread(str(Path(SOURCE['q0']['file'])))[3280:,:938].astype('f8').mean(axis=-1)
    y,x=np.mgrid[85:199,0:927:3]
    xy=np.stack([x,y,np.ones_like(x)],-1)

    def matrix(params):
        cx,cy,a,b,e,f,c,d=params
        return np.array([[a+cx*c,b+cx*d,cx],[e+cy*c,f+cy*d,cy],[c,d,1.]])

    def photo_residual(params):
        q=xy@np.linalg.inv(matrix(params)).T
        u,v=(q[:,:,:2]/q[:,:,2:]).transpose(2,0,1)
        s=distance(u,v)
        pred=210.-111./(1+np.exp(np.clip(s/blur,-10,10)))
        return (pic[y,x]-pred).ravel()
    params=[417.,140.,164.,-179.,22.,15.,-.079,-.071]
    for blur in [.122,.061,.023]:
        params=least_squares(photo_residual,params,max_nfev=90,loss='soft_l1',f_scale=35).x
    print('Street photograph mapping',matrix(params))


if __name__=='__main__':
    measure()
