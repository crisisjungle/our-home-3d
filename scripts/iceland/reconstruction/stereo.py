"""Multi-view stereo in local east/north/up coordinates.

Plane sweep around the measured relief, with local NCC, sub-sample peak
selection, uniqueness, foreground checks and optional full-film refinement.
A horizontal shift in an ortho is never interpreted as a height directly.
"""
from pathlib import Path
import json, sys
from itertools import combinations
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, uniform_filter, median_filter, map_coordinates
from film import matrix,coords,strip,take
from geo import Ground,ROOT
from depth import frontal,depth,visibility,centre

# The last film is reserved for validation, including its photograph.
# None of its pixels enter cost-volume search or Gaussian optimisation.
SITES={
    'peak':dict(bounds=(-60,548,886,1662),views=[2991,2983,2990,2992,2984],pitch=1.,dz=.5,count=17),
    'falls':dict(bounds=(-41,111,-61,71),views=[3375,3376,3374],pitch=.27,dz=.14,count=18),
}

def read_view(k,hi=False):
    if hi and Path(f'work/air/{k}/scan.npz').exists():
        scan=np.load(f'work/air/{k}/scan.npz')
        return scan['M'],scan['image'].astype(np.float32)
    p=np.load(f'work/air/{k}/p.npy')
    return matrix(p),strip(k)[1]

def channel(G):
    e,n,z=G.transpose(2,0,1)
    a=np.array(json.loads((ROOT/'web/iceland/river.json').read_text())).T
    dist=np.abs(n-np.interp(e,a[0],a[1]))-np.interp(e,a[0],a[2])
    return dist

def sweep(site,g,hi=False):
    conf=SITES[site]
    step=conf['pitch']*(.5 if hi else 1.)
    dz=conf['dz']*(.75 if hi else 1.)
    G=g.points(*conf['bounds'],step)[::-1].copy().astype(np.float32)
    normal=frontal(G)
    shape=G.shape[:2]
    folder=Path('work')/(site+('-hd' if hi else ''))
    folder.mkdir(parents=True,exist_ok=True)
    cams=[]
    for k in conf['views'][:-1]:
        M,im=read_view(k,hi)
        M=M.astype(np.float32)
        h,w=im.shape
        proj=G@M[:,:3].T+M[:,3]
        Z=depth(G,M,w,h)
        wt,x,y=visibility(G,normal,M,Z,epsilon=max(2.*step,.85))
        photo=take(im,np.stack((x,y),axis=-1))
        wt*=(photo>12)&(photo<249)
        # Don't allow single-camera shadows to dominate a multi-view match.
        cams.append((M,proj,im,wt))
        Image.fromarray(np.uint8(photo)).save(folder/f'ortho-{k}.jpg',quality=96)
        print(k,'visibility',np.mean(wt>.05).round(3),flush=True)
    count=conf['count']
    offsets=np.arange(-count,count+1,dtype=np.float32)*dz
    scores=np.zeros((len(offsets),)+shape,np.float32)
    box=lambda x:uniform_filter(x,size=9 if not hi else 13)
    wsum=np.zeros(shape,np.float32)
    pairs=[]
    for i,j in combinations(range(len(cams)),2):
        wt=cams[i][-1]*cams[j][-1]
        wsum+=wt
        pairs.append((i,j,wt))
    for l,z in enumerate(offsets):
        stats=[]
        for M,proj,im,_ in cams:
            q=proj+M[:,2]*z
            f=map_coordinates(im,[q[:,:,1]/q[:,:,2]-.5,q[:,:,0]/q[:,:,2]-.5],order=1)
            avg=box(f)
            dev=np.sqrt(np.maximum(box(f*f)-avg**2,0)+5.)
            stats.append((f,avg,dev))
        for i,j,wt in pairs:
            a,m,s=stats[i]
            b,n,t=stats[j]
            scores[l]+=wt*(box(a*b)-m*n)/(s*t)
        scores[l]/=np.maximum(wsum,.01)
    # Subpixel parabolic peak on the height axis, then compare with
    # competitors at least 3 levels away. Guard the search interval ends.
    best=np.argmax(scores,axis=0)
    winner=best.clip(1,len(scores)-2)
    pick=lambda i:np.take_along_axis(scores,i[None],axis=0)[0]
    s0,s1,s2=pick(winner-1),pick(winner),pick(winner+1)
    t=np.clip(.5*(s2-s0)/np.maximum(2*s1-s0-s2,.0001),-.5,.5)
    dz_raw=offsets[winner]+t*dz
    for j in range(-3,4):
        np.put_along_axis(scores,(winner+j).clip(0,len(scores)-1)[None],-1.,axis=0)
    uniqueness=s1-np.max(scores,axis=0)
    weight=np.clip((s1-.46)*3.8,0.,1.)*np.clip((uniqueness-.016)*10.,0.,1.)
    weight*=(wsum>.035)&(winner==best)
    if site=='falls':
        # Exclude the river, moving foam, bridge, intertidal sediment and
        # historically displaced road from the derived terrain surface.
        e,n,h=G.transpose(2,0,1)
        weight*=(channel(G)>1.)&(h>2.4)&(np.abs(e+10+n*.35)>3.2)
    med=median_filter(dz_raw,size=5)
    weight*=np.exp(-((dz_raw-med)/(3.3*dz))**2)
    avg=gaussian_filter(weight*dz_raw,1.35)/np.maximum(gaussian_filter(weight,1.35),.01)
    accepted=weight>.25
    print(site,shape,accepted.sum(),'reliable samples',np.percentile(dz_raw[accepted],[5,25,50,75,95]).round(3),flush=True)
    np.savez_compressed(folder/'mvs.npz',grid=G,weight=weight,delta=avg,raw=dz_raw,score=s1)
    Image.fromarray(np.uint8(255*weight)).save(folder/'confidence.png')
    Image.fromarray(np.uint8(255*np.clip(.5+avg/(dz*16),0,1))).save(folder/'height.png')
    return folder

if __name__=='__main__':
    g=Ground()
    for site in sys.argv[1:]:sweep(site.split('-')[0],g,site.endswith('-hd'))

