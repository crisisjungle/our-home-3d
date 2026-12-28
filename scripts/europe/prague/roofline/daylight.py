"""Angular sky radiance over Mostecká in V29. No urban surfaces.

Bin rays in world azimuth/elevation, not screen coordinates. Each sample is
the robust diffuse response in a narrow cone inside a conservative sky mask.
Fill occluded directions by smooth continuation. The binary stores an angular
light field for sky.js, not a replacement for the original comparison frame.
"""
from pathlib import Path
from hashlib import sha256
import argparse
import numpy as np
from scipy.ndimage import distance_transform_edt,gaussian_filter
from PIL import Image
from registration import TIES,axes
from projection import solve,unproject,SOURCE,SIZE
from tile import SOURCE as DIGEST

# Upper bounds in the 1440-wide copy. Exclude the bird silhouettes, flagpoles,
# both monasteries, the cathedral spires and the entire ridge of Prague Castle.
limit=np.array([
    [0,214],[100,232],[144,229],[150,206],[191,206],[199,230],[304,231],
    [451,225],[466,222],[471,148],[488,88],[500,87],[514,132],[523,104],
    [538,100],[557,162],[583,194],[590,204],[613,204],[626,213],[676,201],
    [680,190],[716,193],[790,189],[875,186],[888,115],[905,109],[917,117],
    [936,100],[946,77],[955,79],[975,127],[988,101],[998,154],[1051,145],
    [1078,178],[1178,183],[1222,199],[1230,119],[1245,121],[1269,201],[1440,202]])
W,H=480,96
def survey(path):
    if sha256(path.read_bytes()).hexdigest()!=DIGEST:raise ValueError('Use V29 full file')
    img=np.asarray(Image.open(path).convert('RGB'))
    u,v=np.meshgrid(np.arange(5,8623,5),np.arange(4,1490,5))
    x,y=u*1440./8623.,v*1440./8623.
    clear=y<np.interp(x,*limit.T)
    for a,b,w,h in [(645,50,22,14),(805,6,7,8),(758,110,7,4)]:
        clear&=((x-a)/w)**2+((y-b)/h)**2>1.
    u,v=u[clear],v[clear]
    rgb=img[v,u]
    q=solve(TIES,axes)[0]
    X,Y,Z=unproject(q,np.stack([u,v],-1)*SIZE/SOURCE,axes).T
    a=np.arctan2(-Z,-X);e=np.arctan2(Y,np.hypot(X,Z))
    k=((a+.258)*W/1.44).astype(int)+W*((e-.048)*H/.288).astype(int)
    assert k.min()>=0 and k.max()<W*H and rgb.min()>112, (rgb.min(),k.min(),k.max())
    return radiance(rgb,k,W,H)


def radiance(rgb,k,W,H):
    # Linear energy. Localised highlights use a shoulder in lens.js.
    linear=((rgb.astype('f8')/255.+.055)/1.055)**2.4
    unique,counts=np.unique(k,return_counts=True)
    bins=np.zeros((W*H,3))
    for i in range(3):
        bins[unique,i]=np.bincount(k,weights=linear[:,i])[unique]/counts
    bins=bins.reshape(H,W,3)
    empty=bins[:,:,0]==0
    dist,idx=distance_transform_edt(empty,return_indices=True)
    nearest=bins[tuple(idx)]
    wide=gaussian_filter(nearest,(3.,3.,0))
    fill=nearest+(wide-nearest)*np.minimum(dist[:,:,None]*.4,1)
    energy=gaussian_filter(fill,(.46,.46,0))
    result=np.empty((H,W,4),dtype=np.uint8)
    result[:,:,:3]=np.rint(np.clip(energy,0,1)*255).astype(np.uint8)
    result[:,:,3]=np.clip(255+48-13*dist,0,255).astype(np.uint8)
    print('sky rays',len(rgb),'bins',len(unique),'of',W*H,'lowest sample',rgb.min(axis=0))
    return result.tobytes()

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path);p.add_argument('output',type=Path)
    args=p.parse_args()
    args.output.write_bytes(survey(args.source))
