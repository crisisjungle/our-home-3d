"""Cross-date stereo agreement on the south-west wall and foot of the valley.

The horizontal reference is the same 2 m PGC mosaic as the peninsula. Fit a
translation per acquisition on moderate, non-occluded slopes. The robust
residual and inlier count are kept separately from the main elevation grid.
"""
import json
from pathlib import Path
import warnings
import sys
import numpy as np
import rasterio as rio
from pyproj import Transformer
from scipy import ndimage as ndi
from survey import LOCAL, mosaic, dem
from strips import STRIPS

BOUNDS = (-1840, -2200, 300, -240)


def project(src, e, n):
    tx = Transformer.from_crs(LOCAL, src.crs, always_xy=True)
    x, y = tx.transform(e, n)
    u, v = (~src.transform)*(x, y)
    return np.array([v-.5, u-.5])


def samples(folder, name, e, n):
    with rio.open(folder/(name+'.tif')) as src:
        z = src.read(1)
        for suffix in ['bitmask', 'matchtag']:
            with rio.open(folder/(name+'_'+suffix+'.tif')) as qc:
                assert qc.transform == src.transform and qc.crs == src.crs
                flags = qc.read(1)
                z[flags != (1 if suffix == 'matchtag' else 0)] = np.nan
        z[z < 25] = np.nan
        def read(x, y):
            return ndi.map_coordinates(z, project(src, x, y), order=1, mode='constant', cval=np.nan)
        def sample(motion, stride):
            dx, dy, dh = motion
            return read(e[::stride, ::stride]-dx, n[::stride, ::stride]-dy)-dh
        return sample


def registration(read, reference):
    stride = 5
    region = reference[::stride, ::stride]
    north, east = np.gradient(ndi.gaussian_filter(reference, 1.2), 2.)
    x, y = east[::stride, ::stride], -north[::stride, ::stride]
    slope = np.hypot(x, y)
    smooth = (region > 96) & (region < 550) & (slope < .53)
    motion = np.zeros(3)
    for it in range(6):
        dz = read(motion, stride)-region
        good = smooth & np.isfinite(dz)
        if good.sum() < 2200:
            return None
        residual = dz[good]
        if it == 0:
            motion[2] = np.median(residual)
            continue
        # Downweight ridges, moving scree, snow and mismatches. Re-sample
        # at the translated coordinates, not on an already filtered strip.
        design = np.stack([x[good], y[good], np.ones(len(residual))], axis=1)
        strength = .87 if it == 1 else .32
        w = np.power(1+(residual/strength)**2, -.52)
        step = np.linalg.lstsq(w[:, None]*design, w*residual, rcond=None)[0]
        motion += step
        if np.max(abs(motion)) > 12:
            return None
    med = np.median(abs(residual))
    if med > .60:
        return None
    return motion, dict(n=int(good.sum()), shift=motion.round(4).tolist(),
                        residual_m=float(med.round(4)))


def register(folder):
    w, s, r, t = BOUNDS
    e, n = np.meshgrid(np.arange(w,r+1,2.), np.arange(t,s-1,-2.))
    reference = dem(mosaic(folder), BOUNDS, 2)
    reference = reference.astype('f4')
    stack, meta, rejected = [], {}, []
    for name in STRIPS:
        read = samples(folder, name, e, n)
        result = registration(read, reference)
        if not result:
            rejected.append(name)
            continue
        motion, info = result
        dz = read(motion, 1).astype('f4')-reference
        stack.append(dz)
        meta[name] = info
        print(name, info, 'valid', np.isfinite(dz).sum(), flush=True)
    assert len(stack) >= 4
    data = np.array(stack)
    slope = np.hypot(*np.gradient(ndi.gaussian_filter(reference, 1.), 2.))
    scale = .48+.79*slope
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', RuntimeWarning)
        median = np.nanmedian(data, axis=0)
        inliers = np.abs(data-median) <= 2*scale
        count = inliers.sum(axis=0)
        data[~inliers] = np.nan
        delta = np.nanmedian(data, axis=0)
        mad = np.nanmedian(abs(data-delta), axis=0)
    # Where dates disagree by metres do not push a vertex toward an
    # arbitrary side of a cliff. Blend weak support out within two nodes.
    valid = (count>=3) & (abs(delta)<4.5*scale) & (mad<scale)
    confidence = (np.clip((count-2.)*.35,0,1)*np.exp(-.5*(mad/scale)**2)*
                  np.clip(4.5-abs(delta)/scale,0,1))
    confidence = np.where(valid,confidence,.0).astype('f4')
    support = np.minimum(ndi.gaussian_filter(confidence, 1.28),confidence)
    residual = np.where(valid,delta,.0).astype('f4')
    correction = np.clip(residual,-1.82,1.82)*support*.76
    correction *= np.clip(np.minimum.reduce([e-w,r-e,t-n,n-s])/36.,0,1)
    identity = {**meta,'excluded':rejected,'good':int(valid.sum()),
                'changed_10cm':int((abs(correction)>.1).sum()),
                'shift_max':float(abs(correction).max())}
    print('points:',identity['good'],'changes:',identity['changed_10cm'],'excluded',rejected)
    np.savez_compressed(folder/'agreement.npz', correction=correction, support=support,
                        baseline=reference, count=count.astype('u1'), residual=residual)
    (folder/'registration.json').write_text(json.dumps(identity, indent=2)+'\n')


if __name__ == '__main__':
    register(Path(sys.argv[1]))
