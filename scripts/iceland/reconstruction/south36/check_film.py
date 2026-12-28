"""Compare the three perspective stereo reconstructions after resection.

One similarity per date, fitted on moderate slopes only. Test on withheld
spatial blocks (not just random pixels on the same rock). Treat a missing
measurement as missing, including in the direct vicinity of a large error.
"""
import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial.transform import Rotation
from parallax import PAIRS
from register import BOUNDS

W,S,E,N = BOUNDS
TARGET = np.array([-1107.,-1159.])


def grid(a,e,n):
    return ndi.map_coordinates(a,[(N-n)/2,(e-W)/2],order=1,cval=np.nan)


def field(h):
    north,east = np.gradient(ndi.gaussian_filter(h,.95),2)
    return east,-north


def adjust(xyz,h,deriv):
    x,y,z = xyz.astype('f8').T
    exclude = np.hypot(x-TARGET[0],y-TARGET[1])<142
    # Split into 100 m blocks before the fit. Exclude unreliable outliers
    # from training, but never trim the held-out residuals reported here.
    block = (np.floor(x/100)+np.floor(y/100)*3)%5==0
    shift = np.zeros(3)
    middle = np.array([-1150.,-1300.,410.])
    # Keep the shape of a stereo solution. A small rigid rotation is
    # needed because the negatives have been registered on the peninsula.
    offset = xyz.astype('f8')-middle
    transform = np.eye(3)
    for it in range(11):
        v = offset@transform.T
        e,n,up = (v+middle+shift).T
        a,b = (grid(q,e,n) for q in deriv)
        delta = up-grid(h,e,n)
        moderate = np.isfinite(delta)&(np.hypot(a,b)<.61)&~exclude
        use = moderate&~block
        if it==0:
            shift[2] = -np.median(delta[use])
            continue
        A = np.stack([a[use],b[use],-np.ones(use.sum())],axis=1)
        d = delta[use]
        if it>=3:
            local = v[use]*.002
            A = np.column_stack((A,np.cross(local,A),np.sum(A*local,axis=1)))
        w = np.power(1+(d/(1.23 if it<4 else .64))**2,-.60)
        mat,rhs = w[:,None]*A,w*d
        prior = np.array([.4,.4,.2,1.,1.,1.,6.])[:A.shape[1]]
        ridge = np.diag(prior)*np.sqrt(len(d))*.035
        step = np.linalg.lstsq(np.r_[mat,ridge],np.r_[rhs,np.zeros(len(prior))],rcond=None)[0]
        if it>=3:
            transform=(1+step[6]*.002)*Rotation.from_rotvec(step[3:6]*.002).as_matrix()@transform
        shift += step[:3]
    assert use.sum()>800 and max(abs(shift))<32.
    assert abs(np.linalg.det(transform)-1)<.095
    cloud = offset@transform.T+middle+shift
    delta = cloud[:,2]-grid(h,*cloud[:,:2].T)
    test = moderate & block
    stats = dict(matches=len(xyz),train=int(use.sum()),shift=shift.round(4).tolist(),
        linear=transform.tolist(),origin=middle.tolist(),test=int(test.sum()),
        test_median_p90=np.percentile(abs(delta[test]),[50,90]).round(3).tolist())
    return cloud,delta,stats


def support(folder):
    source = np.load(folder/'agreement.npz')
    h = source['baseline']-64.7704
    deriv = field(h)
    info = {}
    layers = []
    for key in PAIRS:
        raw = np.load(folder/(key+'.npz'))
        pos,delta,stats = adjust(raw['pos'],h,deriv)
        e,n,z = pos.T
        radius = np.hypot(e-TARGET[0],n-TARGET[1])
        stats['nearest_m'] = round(float(np.min(radius)),2)
        stats['within_4m'] = int((radius<4).sum())
        stats['within_40m'] = int((radius<40).sum())
        stats['nearby_median_residual_m'] = round(float(np.median(delta[radius<40])),3) if np.any(radius<40) else None
        stats['agrees_2m'] = int((abs(delta)<2.).sum())
        print(key,stats,flush=True)
        info[key]=stats
        # Estimate per-date means at the 2 m nodes with bilinear weights.
        # Bound each acquisition's total influence, regardless of resolution.
        ok = (abs(delta)<3.2)&(raw['confidence']>.71)&(raw['lr']<.65)
        x,y=(e[ok]-W)/2,(N-n[ok])/2
        ix,iy=x.astype(int),y.astype(int)
        dx,dy=x-ix,y-iy
        shape=h.shape
        weight = np.zeros(shape)
        mean,second = weight.copy(),weight.copy()
        reliability=np.clip((raw['confidence'][ok]-.63)/.20,.1,1.)
        for i,j,f in [(0,0,(1-dx)*(1-dy)),(1,0,dx*(1-dy)),(0,1,(1-dx)*dy),(1,1,dx*dy)]:
            q=iy+j,ix+i
            w=f*reliability
            np.add.at(weight,q,w)
            np.add.at(mean,q,w*delta[ok])
            np.add.at(second,q,w*(delta[ok]**2))
        weight,mean,second = [ndi.gaussian_filter(q,.69) for q in (weight,mean,second)]
        val = mean/(weight+1e-8)
        std = np.sqrt(np.maximum(0,second/(weight+1e-8)-val**2))
        layers.append(np.where((weight>.42)&(std<.88),val,np.nan))
    # Film dates are votes, never substitutes for modern measurements.
    j,i=np.indices(h.shape)
    mask=np.hypot(W+2*i-TARGET[0],N-2*j-TARGET[1])>80
    vote=np.zeros_like(h)
    pairs=np.zeros_like(h)
    for a,b in [(0,1),(0,2),(1,2)]:
        u,v = layers[a],layers[b]
        valid=mask&(abs(u-v)<.84)&(u*v>0)&(np.abs(u+v)<3.44)
        pairs+=valid
        vote[valid]+=(u[valid]+v[valid])*.5
    vote /= np.maximum(1,pairs)
    good = (pairs>0)&(source['support']>.32)
    diff = source['residual']-vote
    info['overlap_2m']=int((pairs>0).sum())
    info['overlap_strips']=int(good.sum())
    if good.sum():
        info['strip_residual_median_p90']=np.percentile(abs(diff[good]),[50,90]).round(4).tolist()
    # Count only observations before interpolation into any material.
    print({k:v for k,v in info.items() if k not in PAIRS})
    np.savez_compressed(folder/'film-support.npz',vote=vote,count=pairs,profiles=np.stack(layers).astype('f4'))
    (folder/'film-check.json').write_text(json.dumps(info,indent=2)+'\n')
    return info


if __name__=='__main__':
    support(Path(sys.argv[1]))
