"""Cut the visible mouldings into the geometry's own material coordinates."""
import argparse,hashlib
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from survey import C,arc,plan

def atlas(im):
    board=np.zeros((512,768,3),'uint8')
    def patch(x,y,tex,pad=6):
        h,w=tex.shape[:2]
        board[y-pad:y+h+pad,x-pad:x+w+pad]=np.pad(tex,((pad,pad),(pad,pad),(0,0)),'edge')
    def sample(u,v):
        return cv2.remap(im,np.float32(u-.5),np.float32(v-.5),cv2.INTER_CUBIC)
    # Arc-length directions are along each voussoir run, not screen X.
    # The ends under the lamps and above the crop repeat the adjacent
    # marble alone. Exclude lantern, sculpture, wire and clipped highlights.
    v,u=np.indices((136,512))/np.array([135.,511.])[:,None,None]
    order=np.arange(len(plan['profile']))
    rr,z=(np.interp(order[-1]*v,order,p)for p in np.array(plan['profile']).T)
    for side,top in [(-1,8),(1,160)]:
        lo,hi=(.261,.715)if side<0 else(.21,.726)
        t=np.where(u<lo,2*lo-u,np.where(u>hi,2*hi-u,u))
        xy=C.project(arc(side,t,rr,z))
        color=sample(xy[...,0],xy[...,1])
        patch(8,top,color)
    # Two intact stretches on different ribs. The right diagonal is
    # behind the statue. Borrow the adjacent unobscured gilded strip.
    v,u=np.indices((336,96))/np.array([335.,95.])[:,None,None]
    for col,traces in [(544,[(79,333,33),(138,313,35),(199,295,35),
                              (278,273,37),(362,252,39)]),
                       (656,[(189,673,45),(232,674,49),(304,677,53),(369,679,53)])]:
        rows,xs,width=np.asarray(traces).T
        y=rows[0]+v*(rows[-1]-rows[0])
        x=np.interp(y,rows,xs)+(u-.5)*np.interp(y,rows,width)
        patch(col,8,sample(x,y))
    # Unobstructed, pale portions of the two webs. Mirror the edges
    # instead of copying the flanking carved strips onto the plaster.
    def tile(x,y,width,height,box):
        a,b,c,d=box
        part=im[b:d,a:c]
        double=np.concatenate([part,part[:,::-1]],axis=1)
        t=np.concatenate([double,double[::-1]],axis=0)
        patch(x,y,cv2.resize(t,(width,height),interpolation=cv2.INTER_CUBIC))
    tile(8,316,240,180,(373,73,417,193))
    tile(270,316,246,180,(184,3,242,43))
    # Cut out the relief on two adjacent curved stone faces. These
    # samples are fixed to the surveyed vertices in spill.js. Alpha
    # falls off at the crop, the tie and the face of the organ.
    result=np.full((512,1024,4),255,'uint8')
    result[:,:768,:3]=board
    v,u=np.indices((236,236))/235
    for west,top in [(True,10),(False,266)]:
        x=(0 if west else 752)+235*u
        q=255+235*v
        if west:
            roof=np.interp(x,[0,88,126,158],[278,304,338,382])
            base=501-.425*x
            dx=np.minimum(x,164-x)
        else:
            roof=np.interp(x,[778,839,905,981],[362,302,275,274])
            base=409+.389*(x-780)
            dx=np.minimum(985-x,x-776)
        mask=np.clip(np.minimum.reduce([dx,q-roof,base-q,490-q])/9.,0,1)
        rgb=sample(x,q)
        rg=rgb.astype(float)
        rg+=(rg-cv2.GaussianBlur(rg,(0,0),1))*.445
        rgba=np.dstack([np.clip(rg,0,255),mask*255]).astype('uint8')
        result[top:top+236,778:1014]=rgba
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('reference',type=Path,help='organCrown.webp from a registered gallery')
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    photo=Image.open(args.reference).convert('RGB')
    assert tuple(C.frame)==photo.size
    Image.fromarray(atlas(np.array(photo))).save(args.out,quality=94,method=6)
    print('source sha256',hashlib.sha256(args.reference.read_bytes()).hexdigest())
    print('atlas sha256',hashlib.sha256(args.out.read_bytes()).hexdigest())

