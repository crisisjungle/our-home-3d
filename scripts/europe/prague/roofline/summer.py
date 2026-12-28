"""Extract only angular sky radiance. The two camera records in angles.py
include the source URLs and rights for each derived light field.
"""
from pathlib import Path
from hashlib import sha256
import argparse
import numpy as np
from PIL import Image
from angles import PLATE19,PLATE16,CENTRE19,view_rays,fit19,shifted20
from daylight import radiance

# Above the stars, spires, birds and flags. Layout at half scale for the
# portrait; one pixel here corresponds to five of the 2016 wide view.
MASK19=[[0,515],[20,515],[85,515],[95,557],[260,562],[290,547],[326,556],[434,551],
        [464,553],[504,550],[540,534],[549,470],[568,393],[578,342],[589,343],
        [606,425],[616,412],[634,370],[645,370],[655,406],[672,455],[698,474],
        [714,532],[733,539],[742,513],[752,520],[810,523],[842,495],[863,507],
        [886,510],[960,493]]
MASK16=[[0,223],[38,223],[51,242],[151,241],[217,244],[220,210],[231,180],[240,180],
        [248,199],[254,189],[263,188],[287,239],[305,242],[370,233],[421,230],
        [430,198],[449,187],[462,187],[474,215],[503,215],[511,228],[553,229],
        [568,237],[575,201],[582,201],[593,232],[714,235],[752,235],[775,222],
        [790,237],[827,245],[968,239]]

def field(path,data,angles,center,bounds,step,limit,scale,mask,size):
    if sha256(path.read_bytes()).hexdigest()!=data['sha256']:
        raise ValueError('Wrong source for '+path.name)
    image=np.asarray(Image.open(path).convert('RGB'))
    u,v=np.meshgrid(np.arange(step,image.shape[1]-step,step),np.arange(step,limit,step))
    m=v<np.interp(u/scale,*np.asarray(mask).T)*scale
    u,v=u[m],v[m]
    rgb=image[v,u]
    xy=np.stack((u,v),axis=1)*(center[0]*2/image.shape[1])
    x,y,z=view_rays(angles,xy,center).T
    az,el=np.arctan2(-z,-x),np.arctan2(y,np.hypot(x,z))
    W,H=size
    a,b,w,h=bounds
    i=np.floor((az-a)*W/w).astype(int)
    j=np.floor((el-b)*H/h).astype(int)
    assert np.all((i>=0)&(i<W)&(j>=0)&(j<H))
    assert rgb.min()>(110 if data==PLATE19 else 31),rgb.min(0)
    return radiance(rgb,i+j*W,W,H)


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('cache',type=Path)
    args.add_argument('destination',type=Path)
    opts=args.parse_args()
    opts.destination.mkdir(parents=True,exist_ok=True)
    for tag,record,q,centre,domain,step,limit,scale,mask,dims in [
        (19,PLATE19,fit19()[0],CENTRE19,(-.12,.026,.66,.418),2,1150,2,MASK19,(250,158)),
        (16,PLATE16,shifted20()[0],np.array([960,600]),(-.13,.025,1.74,.606),4,1280,5,MASK16,(522,182))]:
        out=field(opts.cache/record['file'],record,q,centre,domain,step,limit,scale,mask,dims)
        (opts.destination/f'summer{tag}.bin').write_bytes(out)
