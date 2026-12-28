"""Bounded multi-view ridge correction, south and north shoulder.

The old DEM is smoothest at a silhouette and the height anchor must remain
at 463 m. First detect the blue-channel transition to sky in a narrow strip
around the projected crest. Vote for a displacement only at points near
that visible contour in *multiple* oblique views. The second-tightest
backprojected silhouette caps the change. Keep the original extrema and the
overall terrain datum; these are photo constraints rather than new surveys.
"""
from pathlib import Path
import cv2,json
import numpy as np
from scipy.ndimage import median_filter,gaussian_filter1d,gaussian_filter
from depth import depth
from albedo import terrain_poses,ramp
from drone import FOLDER

OBLIQUE={'caio_001','caio_013','caio2_001'}
def observations():
    for view in terrain_poses():
        photo=cv2.imread(view['file'],cv2.IMREAD_COLOR)
        scale=min(1.,2350./photo.shape[1])
        M=np.diag([scale,scale,1.])@np.array(view['P'])
        im=cv2.resize(photo,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
        yield str(view['id']),M,im[:,:,0]
    for view in json.loads((FOLDER/'hd.json').read_text()):
        if view['name'] not in OBLIQUE:continue
        img=cv2.imread(view['file'])
        yield view['name'],np.diag([.5,.5,1.])@np.array(view['M']),cv2.resize(img,(1920,1080),interpolation=cv2.INTER_AREA)[:,:,0]

def column_samples(G,M,blue):
    h,w=blue.shape
    f=np.linalg.norm(np.cross(M[0,:3],M[2,:3]))
    Z=depth(G,M,w,h)
    x=np.arange(w)
    y=np.argmax(Z<8000.,0)
    valid=(y>50)&(y<h-51)
    signal=cv2.GaussianBlur(blue.astype('f'),(5,5),1.24)
    yu=np.clip(y,46,h-46)
    density=np.maximum(.4,np.minimum(3.2,f/np.maximum(Z[y,x],140)))
    off=np.arange(-41,42)[:,None]
    d=signal[yu-2+off,x]-signal[yu+2+off,x]
    d*=np.exp(-.24*(off/(15.*density[None]))**2).astype('f')
    b=np.argmax(d,0)
    v=yu+b-41
    fit=d[b,x]
    clear=valid&(fit>18.)&(np.abs(v-median_filter(v,9))<4)&(np.abs(b-41)<39)
    contour=gaussian_filter1d(median_filter(v,5).astype('f'),1.4)
    return f,y,contour,gaussian_filter1d(clear.astype('f'),2.)

def solve(G):
    z=G[:,:,2]
    high=z>361.
    xyz=G[high]
    total=np.zeros(len(xyz),'f')
    weight=np.zeros_like(total)
    votes=np.zeros_like(total)
    limits=[]
    for name,M,blue in observations():
        f,edge,measured,mask=column_samples(G,M,blue)
        proj=xyz@M[:,:3].T+M[:,3]
        depth_m=proj[:,2]
        u,v=(proj[:,:2]/depth_m[:,None]).T
        x=u-.5
        a=np.arange(len(edge))
        view=np.interp(x,a,mask,left=0.,right=0.)
        est=np.interp(x,a,edge)
        real=np.interp(x,a,measured)
        # Terrain and video may have a small global datum difference.
        # Do not convert a discrepancy of the entire silhouette into rock.
        scale=depth_m/np.maximum(1.,v*M[2,2]-M[1,2])
        base=(v-.5-est)*scale
        diff=(est-real)*scale
        if name in OBLIQUE:diff-=3.2*ramp(355.,436.,xyz[:,2])
        support=ramp(.24,.81,view)*ramp(24.,0.,np.abs(base))
        votes+=support*(diff>1.25)
        total+=support*np.clip(diff,-4.,14.)
        weight+=support
        limits.append(np.where(view>.52,base+diff+1.2,112.))
    cap=np.partition(np.array(limits),1,axis=0)[1]
    vote=ramp(.91,2.58,votes)
    target=np.maximum(0.,np.minimum(cap,total/np.maximum(1.,weight)))*vote
    gain=gaussian_filter(np.where(high,1.,0.),1.86)
    delta=np.zeros_like(z)
    delta[high]=target
    soft=gaussian_filter(delta,1.88)/np.maximum(.1,gain)
    delta=(.72*soft+.28*gaussian_filter(delta,.72))*ramp(365.,414.,z)
    # Approach the control elevation smoothly so that the crown does
    # not become a flat tabletop. The existing peak is an exact fixed point.
    room=np.maximum(.001,462.9-z)
    amount=.96*room*(1.-np.exp(-1.16*delta/room))
    amount=np.minimum(amount,12.24*ramp(367.,428.,z))
    print('crest',np.count_nonzero(amount>.09),'max',round(float(amount.max()),2))
    return amount

def apply(grid,top):
    import base64,zlib
    _,e,n,_,_,Z=grid.layers[top['parent']]
    s=top['pitch']
    p=top
    H,W=p['ny'],p['nx']
    q=np.frombuffer(zlib.decompress(base64.b64decode(p['offsets'])),np.int8).reshape(H,W)
    G=grid.points(p['e'],p['e']+W*s,p['n']-(H-1)*s,p['n']+s,s)[::-1].copy().astype('f')
    G[:,:,2]+=q*top['unit']
    d=solve(G)
    unit=.1
    a=np.rint(d/unit).clip(0,125).astype('i1')
    rows,cols=np.where(a>0)
    start,base=rows.min(),cols.min()
    a=a[start:rows.max()+1,base:cols.max()+1]
    offsets=base64.b64encode(zlib.compress(a.tobytes(),9)).decode()
    return dict(kind='rim',parent=5,pitch=s,e=int(p['e']+base*s),n=int(p['n']-start*s),
                nx=a.shape[1],ny=a.shape[0],unit=unit,offsets=offsets)

