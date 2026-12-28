"""A colour reconstruction of the south face from Joe deSousa's CC0 photos.

The 31 mm view is kept for scoring. Only near-vertical engineering film
drives the stereo heights. The four ground images are from a single day
but the sun frequently moves behind cloud, so do not infer albedo directly
from the low frequency brightness of just one exposure.
"""
from pathlib import Path
import json,sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt,binary_erosion
from geo import Ground
from depth import frontal,depth,backproject,visibility
from fit import cloud,fit

def projected(info,G,N,ground,ratio):
    k=info['id']
    im=Image.open(info['file']).convert('RGB')
    width,height=round(im.width*ratio),round(im.height*ratio)
    P=np.diag([width/im.width,height/im.height,1.])@np.array(info['P'])
    image=np.asarray(im.resize((width,height),Image.Resampling.LANCZOS),np.float32)/255.
    Q=G@P[:,:3].T+P[:,3]
    uv=(Q[:,:,:2]/Q[:,:,2:]).reshape(-1,2)
    l,t=np.maximum(np.floor(uv.min(0)-7).astype(int),0)
    r,b=np.minimum(np.ceil(uv.max(0)+8).astype(int),(width,height))
    P[0]-=l*P[2];P[1]-=t*P[2]
    P=P.astype(np.float32)
    rgb=image[t:b,l:r].copy()
    h,w=rgb.shape[:2]
    Z=depth(ground,P,w,h)
    D=depth(G,P,w,h)
    wt,x,y=visibility(G,N,P,Z,epsilon=6.,edge=12)
    visible=(Z>D-19.)&(D<8500.)&(Z<8500.)
    mask=binary_erosion(visible,iterations=6)
    wt*=map_coordinates(mask.astype(np.float32),[y-.5,x-.5],order=1)
    col=np.stack([map_coordinates(c,[y-.5,x-.5],order=1) for c in rgb.transpose(2,0,1)],-1)
    ref=np.concatenate((rgb,mask[:,:,None]),axis=2)
    print('photo',k,ref.shape,'valid',mask.sum(),flush=True)
    return dict(key=k,M=P,ref=ref,weight=wt,col=col)

def south(pitch=.7,detail=False,registered=False):
    cfg=Path('work/tie/south.json') if registered else Path(__file__).with_name('south-cameras.json')
    cameras={e['id']:e for e in json.loads(cfg.read_text())}
    g=Ground()
    G=g.points(-16,488,815,1515,pitch)[::-1].copy().astype(np.float32)
    # Only use bounded high-confidence height corrections in the rock face.
    sm=np.load('work/peak/mvs.npz')
    x,y=G[:,:,:2].transpose(2,0,1)
    delta=gaussian_filter(sm['weight']*sm['delta'],1.5)
    G[:,:,2]+=np.clip(map_coordinates(delta,[1661.-y,x+60.],order=1),-1.6,1.6)
    ground=g.points(-250,780,370,2050,2)[::-1].copy().astype(np.float32)
    N=frontal(G)
    scales=[(82,.78),(99,1.),(100,1.),(98,.61)] if detail else [(82,.36),(99,.76),(100,.71),(98,.61)]
    views=[projected(cameras[k],G,N,ground,ratio) for k,ratio in scales]
    return initialise(G,N,pitch,views)

def initialise(G,N,pitch,views):
    train=views[:-1]
    W=sum(v['weight'] for v in train)
    col=sum(v['weight'][:,:,None]*v['col'] for v in train)/np.maximum(W[:,:,None],.001)
    miss=W<.04
    near=distance_transform_edt(miss,return_indices=True,return_distances=False)
    col[miss]=col[near[0,miss],near[1,miss]]
    # Start with a smoothed radiance field projected onto the stereo mesh.
    # Store high frequency per-primitive colour only if supported by training.
    valid=distance_transform_edt(miss)<=3.
    col=gaussian_filter(col,(.94,.94,0.))
    return cloud(G,N,valid,col[valid],pitch,views)

if __name__=='__main__':
    detail='hd' in sys.argv
    registered='registered' in sys.argv
    label='face'+('-hd' if detail else '')+('-registered' if registered else '')
    fit(label,int(sys.argv[1]) if len(sys.argv)>1 else 48,
        south(float(sys.argv[2]) if len(sys.argv)>2 else .7,detail,registered))

