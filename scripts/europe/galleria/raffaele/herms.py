"""Unwrap six head surfaces by ray intersection in the registered photos.
The overlap between the frontal and lateral portraits remains continuous as
the visitor moves. The back of the neck falls into shadow behind the pier.
"""
import subprocess
from projection import *
def ramp(x,a,b):
    s=np.clip((x-a)/(b-a),0.,1.)
    return s*s*(3-2*s)

def heads(js):
    data=subprocess.check_output(['node','--input-type=module','-e',
        "import {heads,portraitGrid} from "+json.dumps((js/'term-profiles.js').resolve().as_uri())+
        "; console.log(JSON.stringify(heads.map((_,id)=>portraitGrid(id,160))))"])
    for k,obj in enumerate(json.loads(data)):
        ring=np.array(obj['rings'])
        rows=np.array(obj['weights'])
        W,H=[(492,304),(702,445),(702,445),(1296,827),(1296,827),(492,304)][k]
        # Give more texels to the carved surfaces than the plain rear.
        angle=np.linspace(-np.pi,np.pi,ring.shape[1]+1)
        u=angle/np.pi
        T=.5+.5*u*(1.81-.81*np.abs(u))
        a=np.interp(np.linspace(0,1,W),T,angle)
        y=np.linspace(1,0,H)
        xy=np.stack(np.meshgrid(np.interp(a,angle,np.arange(len(angle))),
                                 np.interp(y,rows,np.arange(len(rows)))),-1)
        xyz=cv.remap(np.concatenate((ring,ring[:,:1]),1),xy.astype('f'),None,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
        ox=ring[...,0].mean()
        front=[14,12,12,15,15,14][k]
        A=sample(front,xyz).astype('f')
        if k in [3,4]:
            # Mean colour of the shared field after the 2015 -> 2022
            # surface cleaning. Retain the underlying contrasts.
            B=sample(10,xyz).astype('f')
            pre=(abs(a)<.63)[None,:] & (y[:,None]>.31)&(y[:,None]<.842)
            gain=np.clip(np.median((A[pre]+8)/(B[pre]+8),axis=0),.53,1.43)
            B=B*gain
            mix=ramp(a,.34,1.002)[None,:,None]
            A=A*(1-mix)+B*mix
        elif k==5:
            B=sample(11,xyz).astype('f')
            pre=(abs(a)<.51)[None,:] & (y[:,None]>.3)&(y[:,None]<.89)
            gain=np.clip(np.median((A[pre]+8)/(B[pre]+8),axis=0),.55,1.4)
            mix=ramp(a,.04,.918)[None,:,None]
            A=A*(1-mix)+B*mix*gain
        # At grazing angles the counterpart is no longer visible. Close
        # the shape behind the exposed curls with a shaded colour sample.
        view=[.489,.312,.227,0,0,-.12][k]
        cut=[1.47,1.55,1.6,1.811,1.84,1.81][k]
        rear=ramp(abs(a-view),cut-.175,cut+.184)[None,:,None]
        colour=np.percentile(A[(y>.18)&(y<.789)][:,abs(a)<1.1],27,axis=(0,1))
        A=A*(1-rear)+np.maximum(colour*.75,[48,52,63])*rear
        yield 'herm'+str(k),np.uint8(np.clip(A,0,255))
