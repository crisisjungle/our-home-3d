"""Low meadows and foot of the southern scarp from five aerial views.

At a low angle a single bad depth sample can stretch the meadow through
the crest. Project only first-hit ground, use the measured depth residual
only where supported, and trim the windbreak, road and courtyard from
the texture. Leave all of those objects to the runtime geometry.
"""
from pathlib import Path
import cv2,numpy as np,json
from PIL import Image
from geo import Ground
from depth import centre,depth,frontal
from albedo import ramp
from drone import FOLDER,REGION,SHOTS

BOX=(-218,532,300,1040,.5)
def sample(a,x,y):return cv2.remap(a,x-.5,y-.5,cv2.INTER_LINEAR)
def smooth(a,r):return cv2.GaussianBlur(a,(0,0),r)
def low(a,r):
    p=cv2.resize(a,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA)
    return cv2.resize(smooth(p,r/8.),a.shape[::-1],interpolation=cv2.INTER_CUBIC)

def terrain(g):
    w,e,s,n,d=BOX
    return g.points(w+d/2,e,s+d/2,n,d)[::-1].copy().astype('f')

def survey():
    cv2.setNumThreads(4)
    g=Ground()
    point=terrain(g)
    E,N,H=point.transpose(2,0,1)
    pts=g.points(-325,670,130,1390,.75)[::-1].copy().astype('f')
    normal=frontal(point)
    meta={e['name']:e for e in json.loads((FOLDER/'hd.json').read_text())}
    w,e,s,n,d=REGION
    sft=np.load(FOLDER/'stereo.npz')
    dx=(E-w)/d
    dy=(n-N)/d-1.
    dist=cv2.remap(sft['distance'],dx,dy,cv2.INTER_LINEAR)
    good=cv2.remap(sft['weight'],dx,dy,cv2.INTER_LINEAR)
    anchor=centre(np.array(meta['caio_013']['M'])).astype('f')-point
    query=point+anchor*(dist/np.linalg.norm(anchor,axis=-1))[:,:,None]
    sums=np.zeros((len(E),E.shape[1],5),'f')
    for k,name in enumerate(SHOTS[:-1]):
        row=meta[name]
        M=np.array(row['M'],'f')
        im=cv2.imread(row['file']).astype('f')
        Z=depth(pts,M,im.shape[1],im.shape[0])
        Q=query@M[:,:3].T+M[:,3]
        den=Q[:,:,2]
        x,y=(Q[:,:,:2]/np.maximum(den[:,:,None],1.)).transpose(2,0,1)
        view=centre(M)-point
        incidence=(view*normal).sum(2)/np.maximum(1.,np.linalg.norm(view,axis=-1))
        error=np.abs(sample(Z,x,y)-den)*np.maximum(.044,incidence)
        margin=np.minimum.reduce([x,y,im.shape[1]-x,im.shape[0]-y])
        weight=ramp(12.,105.,margin)*ramp(.009,.156,incidence)*ramp(2.35,.36,error)
        weight*=ramp(13.,93.,den)
        lum=np.dot(im,np.array([.15,.55,.30],'f'))
        log=np.log(lum+8.)
        high=smooth(log,1.63)
        mid=low(log,20.)
        coarse=low(log,91.)
        broad=low(log,255.)
        # Reduce the large-scale shadow while retaining wet ground and
        # the granular structure of the dried grass along a drainage line.
        detail=(log-high)*.97+(high-mid)*1.49+(mid-coarse)*1.23+(coarse-broad)*.49
        rel=sample(detail,x,y)
        hue=sample((im[:,:,2]-im[:,:,0])/(im[:,:,2]+9.),x,y)
        strength=(.82,2.8,.91,.87,.63)[k]
        gain=weight**1.9*strength
        sums[:,:,0]+=gain
        sums[:,:,1]+=gain*rel
        sums[:,:,2]+=gain*rel**2
        sums[:,:,3]+=gain*hue
        sums[:,:,4]+=weight
        print(name,round(float(np.mean(weight)),4),flush=True)
    mean,power,hue=(sums[:,:,1:4]/np.maximum(.001,sums[:,:,:1])).transpose(2,0,1)
    disagreement=np.maximum(0.,power-mean**2)
    weight=ramp(.06,.88,sums[:,:,4])*(.72+.28*ramp(.0,.45,good))
    weight*=ramp(.183,.013,disagreement)
    # The road lies south-west of this field. Leave an unprojected buffer
    # either side of the actual tree line and around each farm building.
    edge=np.minimum.reduce([E-BOX[0],BOX[1]-E,N-BOX[2],BOX[3]-N])
    wind=np.interp(E,[-137,-101,-66,-44,-12,19,48,71],[685,692,696,709,712,721,726,714])
    band=ramp(16.,33.,np.abs(N-wind))
    band=np.maximum(band,ramp(53.,84.,E))
    house=ramp(.81,1.32,((E+92.)/96.)**2+((N-659.)/69.)**2)
    track=ramp(-32.,-13.,E+.14*(N-409.))
    conf=smooth(weight,2.1)*ramp(15.,76.,edge)*ramp(7.,25.,H)*ramp(183.,115.,H)*house*band*track
    # Keep coverage smooth even where the lens is grazing the field.
    response=np.tanh((mean-.17*smooth(mean,24.))*3.82)
    pigment=ramp(.47,.19,hue+.07*response)
    detail=np.stack([response,pigment,conf],axis=2).astype('f')
    np.save(FOLDER/'meadow.npy',detail)
    out=Image.fromarray(np.uint8(np.clip(128.+115.*response*conf,0.,255.)))
    out.thumbnail((703,698))
    out.save('work/meadow.jpg',quality=97)
    print('observed',np.count_nonzero(conf>.52))

def apply(grid,rock,grass,detail):
    w,e,s,n,d=BOX
    a=np.load(FOLDER/'meadow.npy')
    for y0 in range(0,len(grid),256):
        sl=slice(y0,y0+256)
        E,N,H=grid[sl].transpose(2,0,1)
        x=(E-w)/d-.5
        y=(n-N)/d-.5
        rel,stone,weight=cv2.remap(a,x,y,cv2.INTER_LINEAR).transpose(2,0,1)
        green=grass[sl]
        surface=rock[sl]
        brightness=detail[sl]
        wet=np.clip(.61*stone-.28*rel,0.,1.)
        surface+=weight*((.57*wet+.055)-.60*surface)
        green+=weight*(.19*rel-.16*wet-.031)
        brightness+=weight*(.395*rel-.78*brightness)
if __name__=='__main__':survey()
