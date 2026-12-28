"""Fine 3D Gaussian layer on a slanted sampling lattice for the south face.

Horizontal placement undersamples near-vertical faces. Equal increments of
(north + height) / sqrt(2) distribute the centres across the steep relief.
Use the *actual* surface and retain the frontmost intersection in a cleft.
Opacity, RGB, scale and position are then solved with the same differentiable
renderer as the wide survey. Only Joe deSousa CC0 images enter this fit.
"""
from pathlib import Path
import json,sys
import numpy as np
from PIL import Image
from geo import Ground
from colour import projected,initialise
from fit import fit

def surface(g,pitch):
    east=np.arange(85.,458.,pitch,dtype='f')
    north=np.arange(887.,1960.,.25,dtype='f')
    z=g.height(east[None,:],north[:,None])
    q=np.maximum.accumulate((z+north[:,None]-1000.)*np.float32(.5**.5),axis=0)
    samples=np.arange(667.,142.,-pitch,dtype='f')
    y=np.array([np.interp(samples,row,north) for row in q.T],dtype='f').T
    x=np.broadcast_to(east,y.shape)
    h=g.height(x,y)
    G=np.stack([x,y,h],axis=2)
    d=pitch*.83
    N=np.stack([g.height(x-d,y)-g.height(x+d,y),g.height(x,y-d)-g.height(x,y+d),
                np.full_like(y,2*d)],axis=2)
    N/=np.linalg.norm(N,axis=2,keepdims=True)
    return G,N

def native(info):
    info=info.copy()
    path='refs/native/82.jpg'
    w,h=Image.open(info['file']).size
    assert Image.open(path).size==(5995,4001)
    info.update(P=np.diag([5995/w,4001/h,1.])@info['P'],file=path)
    return info

def setup(pitch=.32):
    cameras={item['id']:item for item in json.loads(Path('work/tie/south.json').read_text())}
    cameras[82]=native(cameras[82])
    g=Ground(details=True)
    G,N=surface(g,pitch)
    land=g.points(-51,603,724,2130,.5)[::-1].copy().astype('f')
    views=[projected(cameras[k],G,N,land,ratio) for k,ratio in [(82,.83),(99,1.),(100,1.),(98,.61)]]
    # Give comparable areas in the long and wide lenses comparable weight.
    # Without this the 82 crop accounts for >70% of all training pixels.
    # Do not re-white-balance a wide-angle exposure to the deep shadows of
    # the rock close-up. Both wide photos are near the same position.
    train=views[:-1]
    density=np.array([v['ref'][:,:,3].sum() for v in train])
    for v,weight in zip(train,(density.mean()/density)**.84):
        v['ref'][:,:,3]*=np.float32(weight)
    p,rot,scale,pitch,views,grid,mask=initialise(G,N,pitch,views)
    # Preserve tangential area in oblique coordinates. Limit exaggerated
    # stretch at grazing angles. Unsupported geometry retains its mesh.
    normal=N[mask]
    incidence=(normal[:,2]-normal[:,1])*np.float32(.5**.5)
    scale[:,1]=.722*pitch/np.clip(incidence,.32,1.)
    scale[:,2]=.142*pitch
    print('Oblique lattice',G.shape,'centres',mask.sum(),'pitch',pitch,
          'incidence',np.percentile(incidence,[5,50,95]),flush=True)
    return p,rot,scale,pitch,views,grid,mask
if __name__=='__main__':
    fit('crown',int(sys.argv[1]) if len(sys.argv)>1 else 56,setup(float(sys.argv[2]) if len(sys.argv)>2 else .32))

