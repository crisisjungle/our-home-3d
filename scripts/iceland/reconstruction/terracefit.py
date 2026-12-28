"""South-facing basalt ribs below 170 m, using four CC0 views.

The sampling chart is inclined 30 degrees towards the south. A chart
sample is an intersection with the current terrain. The Z coordinate
does not come from the brightness of the reference image. The last view
(98) supplies the validation loss alone. The two almost equal positions
99 and 100 are distinct exposures, not a stereo baseline.
"""
from pathlib import Path
import json,sys
import numpy as np
from geo import Ground
from crown import native
from albedo import terrain_poses
from colour import projected,initialise
from fit import fit

def surface(terrain,pitch):
    east=np.arange(87.,521.,pitch,dtype='f')
    north=np.arange(446.,1105.,.23,dtype='f')
    c=np.float32(.75**.5)
    z=terrain.height(east[None,:],north[:,None])
    distance=np.maximum.accumulate((north[:,None]-480.)*c+.5*z,axis=0)
    samples=np.arange(506.,65.,-pitch,dtype='f')
    y=np.array([np.interp(samples,row,north) for row in distance.T],dtype='f').T
    x=np.broadcast_to(east,y.shape)
    h=terrain.height(x,y)
    G=np.stack([x,y,h],axis=2)
    d=pitch*.94
    N=np.stack([terrain.height(x-d,y)-terrain.height(x+d,y),
                terrain.height(x,y-d)-terrain.height(x,y+d),np.full_like(x,2*d)],axis=2)
    N/=np.linalg.norm(N,axis=2,keepdims=True)
    return G,N

def setup(pitch):
    views={v['id']:v for v in terrain_poses()}
    views.update({a['id']:a for a in json.loads(Path('work/tie/south.json').read_text())})
    views[82]=native(views[82])
    terrain=Ground(details=True)
    G,N=surface(terrain,pitch)
    base=terrain.points(-184.,904.,160.,1140.,.5)[::-1].copy().astype('f')
    cameras=[projected(views[k],G,N,base,scale) for k,scale in [(82,.88),(99,.92),(81,.86),(100,.98),(98,.77)]]
    density=np.array([v['ref'][:,:,3].sum() for v in cameras[:-1]])
    assert density.min()>4500
    for v,w in zip(cameras,(density.mean()/density)**.71):
        v['ref'][:,:,3]*=np.float32(w)
    p,rot,sigma,pitch,views,grid,mask=initialise(G,N,pitch,cameras)
    incidence=N[mask,2]*np.float32(.75**.5)-N[mask,1]*.5
    sigma[:,1]=.744*pitch/np.clip(incidence,.3,1.)
    sigma[:,2]=.176*pitch
    print('South slopes',G.shape,'visible centres',mask.sum(),'pitch',pitch,flush=True)
    return p,rot,sigma,pitch,views,grid,mask
if __name__=='__main__':
    fit('terrace',int(sys.argv[1]) if len(sys.argv)>1 else 48,setup(float(sys.argv[2]) if len(sys.argv)>2 else .34))
