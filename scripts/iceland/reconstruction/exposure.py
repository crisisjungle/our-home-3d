"""Local sky visibility and relief shadows on the final terrain triangles.
The native map remains responsible for large-scale shadowing from offsite.
Normals face the open half-space. At each azimuth integrate the clipped
cosine lobe on the visible part of the celestial hemisphere.
"""
import numpy as np
import json
import cv2
from geo import Ground,ROOT
from PIL import Image
from albedo import ramp
from runnels import deposits

def integral(horizontal,vertical,alt):
    return horizontal*(.5*alt+.25*np.sin(2.*alt))+.5*vertical*np.sin(alt)**2

def exposure():
    cv2.setNumThreads(4)
    # One metre, north up. Store only the peninsula, not the whole DEM.
    Z=Ground(details=True).points(-319.5,832.,480.5,2272.,1.)[::-1,:,2].copy().astype('float32')
    H,W=Z.shape
    def shift(dx,dy):
        return cv2.warpAffine(Z,np.array([[1,0,dx],[0,1,dy]],np.float32),(W,H),
            flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    def soften(v,s=1.):
        return cv2.GaussianBlur(v,(0,0),s)
    Y,X=np.gradient(soften(Z,.78))
    up=1./np.sqrt(1.+Y**2+X**2)
    amount=np.zeros_like(Z)
    for i in range(20):
        t=(i+.2)*np.pi/10.
        dx,dy=np.cos(t),np.sin(t)
        horiz=-(X*np.float32(dx)+Y*np.float32(dy))*up
        tan=np.zeros_like(Z)
        for dist in np.geomspace(1.65,125.,14):
            blocker=(shift(dx*dist,dy*dist)-Z-.23)/np.float32(dist)
            np.maximum(tan,blocker,out=tan)
        angle=np.maximum(np.arctan(tan),np.arctan2(-horiz,up))
        amount+=integral(horiz,up,np.pi*.5)-integral(horiz,up,angle)
    ratio=soften(amount*.2/(1.+up),.63)
    # The local silhouette below the pixel is inaccessible to diffuse sky,
    # even at a nearly vertical surface. Keep some reflected fill in a cleft.
    def relief(r):return (Z-soften(Z,r))*up
    edge=.54*np.tanh(2.5*relief(1.93))+.28*np.tanh(.97*relief(4.87))+.18*np.tanh(.43*relief(10.))
    cavity=np.clip(.52+.31*edge+.59*(ratio-.898),.021,.96)
    def direct(west,vert,north):
        flat=np.hypot(west,north)
        shade=np.zeros_like(Z)
        for d in np.geomspace(1.3,325.,62):
            block=shift(-d*west/flat,-d*north/flat)-Z-np.float32(vert*d/flat)
            np.maximum(shade,(block-.38)/np.float32(1.16+d*.018),out=shade)
        return soften(ramp(1.,.03,shade),.93)
    light=json.loads((ROOT/'web/iceland/sun.json').read_text())
    daylight=direct(*light['day'])
    sunset=direct(*light['dusk'])
    alpha=deposits(Z,-320.,2272.)
    im=Image.fromarray(np.uint8(np.rint(255.*np.dstack((daylight,cavity,sunset,alpha)))))
    im.save(ROOT/'web/iceland/exposure.webp',quality=92,method=5)
    print('sky',np.percentile(ratio,[.1,10,50,90,99.9]),'behind',float(daylight.mean()),float(sunset.mean()))
    im.thumbnail((624,880));im.convert('RGB').save('work/exposure.jpg',quality=92)
    im.getchannel('A').save('work/drainage.png')
if __name__=='__main__':exposure()
