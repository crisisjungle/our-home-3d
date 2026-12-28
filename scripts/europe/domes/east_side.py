"""Align IPR building 86516 to the 2018 roof equipment near the east join.

Archive layer 64 predates the September 2011 survey. Layer 132 shows the
four banks of paired cooling fans, also present in the later IPR texture.
Use only measurements of that roof. The historical imagery is not bundled.
"""
import argparse
import hashlib
import json
import struct
import sys
import urllib.parse
import urllib.request
import zlib
from pathlib import Path

import cv2 as cv
import numpy as np
from atrium import CACHE,HERE,SERVER,WEB

# Czech S-JTSK. 1536 pixels across 128 metres. The rotated window sampled
# at 20 px/m oversamples the archive. Its marking precision is not the
# accuracy of the city mesh, the camera position, or a survey of heights.
GRID = (-742633,-1043465,-742505,-1043337)
FLIGHTS = {
    64:'20c3009f1080b69202ef11c4ea62c566498f2676c7631fe827388c153c0de23d',
    132:'a27684ecff2399cceb38597c0c86926ba72b166c7a684eb9ca3d4db399d026ce',
}
DECK = np.array([[988.25,233.85],[999.4,245.55],[989.05,255.1],[978.4,243.65]])
MARKS = np.array([[164.8,156.5],[499.5,162.2],[506.7,463.4],[171.6,458.9]])


def frames(cache,fetch):
    sys.path.insert(0,str(HERE.parent/'prague'))
    from survey import TO_GRID,convert
    cache.mkdir(exist_ok=True,parents=True)
    aligned = {}
    for layer,sha in FLIGHTS.items():
        path = cache/f'east{layer}.jpg'
        if fetch and not path.exists():
            params = dict(bbox=','.join(map(str,GRID)),bboxSR=5514,imageSR=5514,
                          size='1536,1536',format='jpg',f='image',layers=f'show:{layer}')
            with urllib.request.urlopen(SERVER+'?'+urllib.parse.urlencode(params),timeout=36) as resp:
                data = resp.read()
            if not data.startswith(b'\xff\xd8'):
                raise ValueError('IPR export unavailable')
            path.write_bytes(data)
        if hashlib.sha256(path.read_bytes()).hexdigest()!=sha:
            raise ValueError('Check the IPR archive and remeasure roof marks')
        raw = cv.imread(str(path))
        assert raw.shape==(1536,1536,3)
        z,x = np.mgrid[-8:25:.05,-8:25:.05]
        a,b = convert(988.25+.696*x-.718*z,233.85+.718*x+.696*z,TO_GRID)
        aligned[layer] = cv.remap(raw,np.float32((a-GRID[0])*12-.5),
                                  np.float32((GRID[3]-b)*12-.5),cv.INTER_CUBIC)
        if fetch:
            cv.imwrite(str(cache/f'skyeast{layer}.jpg'),aligned[layer])
    return aligned


def deck():
    raw = zlib.decompress((WEB/'prague/data/city.bin').read_bytes())
    size = struct.unpack_from('<I',raw)[0]
    metadata = json.loads(raw[4:4+size])
    base = (size+7)&~3
    owner = metadata['features'].index(['86516','201109','7-1'])
    m = metadata['meshes']['roofs']
    read = lambda k,ty,n:np.frombuffer(raw,ty,n,base+m[k])
    ids = read('owner','<u2',m['length']//3)
    faces = read('ind','<u4',m['length']).cumsum(dtype='uint32').reshape(-1,3)
    xyz = read('pos','<i2',m['count']*3).reshape(3,-1).cumsum(axis=1).astype('<i2').T
    xyz = xyz/[m['scale'],100,m['scale']]
    shell = np.unique(xyz[faces[ids==owner]].reshape(-1,3),axis=0)
    level = shell[:,1].max()
    ring = shell[shell[:,1]==level][:,[0,2]]
    assert all(np.linalg.norm(ring-p,axis=1).min()<.01 for p in DECK)
    # Collinear points are kept, including the tiny re-entrant corner.
    center = ring.mean(axis=0)
    order = np.argsort(np.arctan2(*(ring-center).T[::-1]))
    return int(owner),float(level),ring[order]


def centres(image):
    z,x = np.indices(image.shape)
    result = []
    for j in range(4):
        for k in range(2):
            for i in range(4):
                u,v = 302.9+43.08*i-1.06*j,194.5+.63*i+70.46*j+22.9*k
                # Limit location estimate to each dark fan, excluding
                # cabinet shadows and the gaps between the four banks.
                for _ in range(4):
                    mask = (x-u)**2+(z-v)**2<=9.3**2
                    w = np.maximum(0.,205.-image[mask])
                    u,v = np.average(x[mask],weights=w),np.average(z[mask],weights=w)
                result.append([u,v])
    return np.array(result)


def fit(cache,fetch):
    aligned = frames(cache,fetch)
    owner,level,ring = deck()
    complex_pair = lambda p:p[:,0]+1j*p[:,1]
    p = complex_pair(MARKS)
    ref = complex_pair(DECK)
    scale,origin = np.linalg.lstsq(np.stack([p,np.ones(len(p))],1),ref,rcond=None)[0]
    disparity = np.abs(p*scale+origin-ref)
    actual = centres(cv.cvtColor(aligned[132],cv.COLOR_BGR2GRAY))
    j,k,i = np.mgrid[0:4,0:2,0:4].reshape(3,-1)
    # Adjust one mean spacing per axis and a single rotation; constrain
    # the paired rows and all four banks to be parallel and perpendicular.
    from scipy.optimize import least_squares
    def stations(p):
        u,v,c,s,b,t = p
        local = (i-1.5)*c+1j*((j-1.5)*s+(k-.5)*b)
        return (u+1j*v)+np.exp(1j*t)*local
    def residual(p):
        err = stations(p)-complex_pair(actual)
        return np.concatenate([err.real,err.imag])
    keep = np.flatnonzero((i+j+k)%2==0)
    test = np.flatnonzero((i+j+k)%2==1)
    fit = least_squares(lambda p:residual(p)[np.r_[keep,keep+len(i)]],
                        [366.,313.,43.,70.,22.6,.0147])
    values = stations(fit.x)
    err = np.abs(values-complex_pair(actual))
    rms = lambda d:np.sqrt(np.mean(d**2))
    print('IPR 86516 · four parapet corners (fit) rms %.3f m / max %.3f m'%(rms(disparity),max(disparity)))
    print('32 vents · rotated archive fit / held out rms %.3f / %.3f px, held out max %.3f px'%(
        rms(err[keep]),rms(err[test]),max(err[test])))
    assert max(disparity)<.38 and max(err)<.6
    if fetch:
        check = aligned[132].copy()
        for t in range(len(values)):
            a = round(values[t].real),round(values[t].imag)
            cv.drawMarker(check,a,(48,166,235) if t in keep else (245,156,35),markerSize=8)
        cv.polylines(check,[np.int32(np.rint(MARKS))],True,(209,169,0),1)
        cv.imwrite(str(cache/'east_phases.jpg'),check)
    u,v,c,s,b,t = fit.x
    center = (u+1j*v)*scale+origin
    print('Fan pitch / bank pitch / row pitch %.3f / %.3f / %.3f m'%(c*abs(scale),s*abs(scale),b*abs(scale)))
    fix = lambda a:[float(v) for v in np.round(a,7)]
    return dict(id='86516',owner=owner,deck=level,ring=ring.tolist(),
        center=fix([center.real,center.imag]),unit=fix([scale.real,scale.imag]),
        pixels=fix([u,v]),axes=fix([c,s,b,t]))


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cache',type=Path,default=CACHE)
    cli.add_argument('--archive',action='store_true',help='Fetch missing IPR inputs and mark registration')
    cli.add_argument('--write',action='store_true')
    args = cli.parse_args()
    parsed = fit(args.cache,args.archive)
    target = WEB/'place/plant.json'
    if args.write:
        target.write_text(json.dumps(parsed,separators=(',',':'))+'\n')
    assert parsed==json.loads(target.read_text())
