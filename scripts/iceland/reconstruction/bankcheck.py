"""Fit the 2018 cliff to both pictures. Test against a different year.

The third view estimates camera pose only. Its colours, occlusions and
coverage do not enter the initial cloud, its geometry, or the gradients.
Use exactly the same test mask to compare a one-image fit and a two-image
fit. Mask out grass above the lip, white water, visitors and spray.
"""
from pathlib import Path
import json
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter
from cataract import DIR
from depth import depth
from eastbank import pic
from fit import cloud,fit,score
from shelf import geometry,view,fill
from tie import camera

ROCK=np.array([
    (758,219),(786,212),(815,212),(823,219),(846,218),(866,217),
    (903,216),(907,234),(954,240),(958,259),(957,393),(931,393),
    (904,396),(875,389),(841,386),(817,380),(799,376),(788,362),
    (785,340),(781,316),(783,301),(780,278),(777,254),(773,238),(761,230)
])
def holdout(G):
    p=np.load(DIR/'wet68.npy')
    M=camera(p,(960,720))
    # Retain the native 4608 by 3456 samples and the calibrated field
    # of view. Slice the area of the cliff without stretching or scaling.
    frame=cv2.imread(str(pic))
    assert frame.shape==(3456,4608,3)
    left,top=3504,960
    src=frame[top:top+1056,left:,:]
    h,w=src.shape[:2]
    P=(np.array([[4.8,0,-left],[0,4.8,-top],[0,0,1.]])@M).astype('f')
    Z=depth(G,P,w,h)
    ref=np.empty((h,w,4),'f')
    ref[:,:,:3]=src[:,:,::-1]/255.
    poly=np.rint(4.8*ROCK-[left,top]).astype('i')
    valid=cv2.fillPoly(np.zeros((h,w),'u1'),[poly],1)
    valid=cv2.erode(valid & (Z<100),np.ones((21,21),'u1'))
    assert valid.sum()>110000
    ref[:,:,3]=valid
    return dict(key=68,M=P,ref=ref)
def main(epochs):
    cv2.setNumThreads(4)
    G,n,observed,region,top=geometry()
    d=np.load(DIR/'wall.npz')
    a,b=[view(G,n,region,d,i) for i in (0,1)]
    v=holdout(G)
    # Confidence from self-visibility and the hand-drawn static masks.
    W=a['weight']+b['weight']
    rgb=(a['rgb']*a['weight'][:,:,None]+b['rgb']*b['weight'][:,:,None])/np.maximum(.001,W[:,:,None])
    pigment=fill(rgb,W)
    use=region&((W>.02)|(gaussian_filter(W,2.)>.11))
    if epochs:
        setup=cloud(G,n,use,pigment[use],.02,[a,b,v])
        setup[2][...,:2]=.0152
        setup[2][:,2]=.0038
        fit('cliff-pair',epochs,setup)
    report={}
    for label in ['cliff','cliff-pair']:
        path=Path('models')/label
        s=np.load(path/'layer.npz')['splats']
        report[label]=score(s,v,path/'third.jpg')
    print('Out-of-year test',report)
    (DIR/'third.json').write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':
    import sys
    main(int(sys.argv[1]) if len(sys.argv)>1 else 52)
