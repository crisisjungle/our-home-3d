"""Western approach to Sæból. Run after registration.py, with the same work directory.

Re-read the seven registered strips from their original crops. registered.npz
ends at E1790, 110 m short of the western edge. Registration is left unchanged.
Only the signed relief corrections enter the game. The municipal traces are
control points, not a field survey, and do not encode actual sill heights.
"""
import argparse
import base64
import json
from pathlib import Path
import warnings
import zlib

import numpy as np
import rasterio as rio
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

from registration import project, samples
from yard import C, S, Ground, HERE, WEB, mean, smooth

E,N = np.meshgrid(np.arange(1680.,1961,2.),np.arange(-180.,-421,-2.))
U,V = C*(E-2146)+S*(N+78), C*(N+78)-S*(E-2146)
EDGE = np.minimum.reduce([E-1680,1960-E,-180-N,N+420])
SITE = json.loads((WEB/'map.json').read_bytes())
ROADS = {k:p for k,_,p,*_ in SITE['roads']}
MAIN = np.array(ROADS[543484977]+ROADS[543484979][1:5])
UNIT = .035


def at(z,e,n):
    return Ground._at((2,1680,-180,1960,-420,z),e,n)


def stereo(work):
    folder = work/'stereo'
    stats = json.loads((folder/'stats.json').read_bytes())
    assert list(stats)==json.loads((HERE/'sources.json').read_bytes())['registered']
    with rio.open(work.parent/'south/arctic2.tif') as src:
        pgc = ndi.map_coordinates(src.read(1),project(src,E,N),order=1,cval=np.nan)-64.6221466
    assert np.isfinite(pgc).all()
    z = np.stack([samples(folder,key,E,N)(p,1) for key,(p,*_) in stats.items()]).astype('f8')
    # PGC retains more weight where date-to-date dispersion is high.
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',RuntimeWarning)
        centre = np.nanmedian(z,axis=0)
        mad = np.nanmedian(abs(z-centre),axis=0)
        valid = (abs(z-centre)<.52+np.minimum(mad,.5)*1.6)&(abs(z-pgc)<1.8)
        estimate = np.nanmedian(np.where(valid,z,np.nan),axis=0)
    count = valid.sum(axis=0)
    weight = smooth((count-2)/3)*np.exp(-np.nan_to_num(mad)**2/.36)
    field = pgc+.56*weight*np.nan_to_num(estimate-pgc)
    return field,pgc,count,dict(strips=len(z),accepted=int(valid.sum()),three_plus=int((count>=3).sum()))


def roofs():
    # Cover former outlines as well as the eaves visible on the 2025 mosaic.
    distance = np.full_like(E,99.)
    for _,e,n,w,d,a,*_ in SITE['houses']:
        if not (1660<e<1980 and -440<n<-160):
            continue
        x = abs((E-e)*np.cos(a)+(N-n)*np.sin(a))-w*.5
        y = abs((N-n)*np.cos(a)-(E-e)*np.sin(a))-d*.5
        distance = np.minimum(distance,np.maximum(x,y))
    for group in json.loads((WEB/'saebol-approach.json').read_bytes()):
        for l,r,b,t,*_ in group['parts']:
            distance = np.minimum(distance,np.maximum.reduce([l-U,U-r,b-V,V-t]))
    return distance


def ground(z,land,dist):
    # Discard DSM roof/sea returns *before* filtering. Extend the grade from
    # all four sides, rather than assuming the ground follows the roof ridge.
    keep = land*smooth((dist-2.)/3.)
    surface = mean(z,keep,5.)
    for _ in range(54):
        surface = keep*z+(1-keep)*ndi.gaussian_filter(surface,1.05)
    opened = ndi.grey_opening(surface,size=5)
    return ndi.gaussian_filter(np.minimum(surface,opened+.23),.87)


def controls(dist,land):
    lines = json.loads((HERE/'approach-lines.json').read_bytes())['traces']
    e,n,y = np.array([(e,n,float(k)) for k,rows in lines.items() for e,n in rows]).T
    # The short 30 m arc lies entirely in the southern/eastern transition.
    # Do not use contours interpolated through buildings as control points.
    mask = (y<=25)&(at(EDGE,e,n)>=12)&(at(dist,e,n)>1.8)&(at(land,e,n)>.83)
    return np.stack([e,n,y],axis=1)[mask]


def constrain(h,points):
    e,n,y = points.T
    u,v = (e-1680)/2,(-180-n)/2
    x,j = np.floor(u).astype(int),np.floor(v).astype(int)
    h = h.copy()
    for sigma,floor in [(6.,.033),(3.1,.062),(1.6,.12)]:
        err = np.clip(y-at(h,e,n),-.87,.87)
        add = np.zeros_like(h)
        count = np.zeros_like(h)
        for i in (0,1):
            for k in (0,1):
                w = (1-abs(u-x-i))*(1-abs(v-j-k))
                np.add.at(add,(j+k,x+i),err*w)
                np.add.at(count,(j+k,x+i),w)
        h += ndi.gaussian_filter(add,sigma)/np.maximum(floor,ndi.gaussian_filter(count,sigma))
    return h


def road(z,pgc):
    # Retain the observed longitudinal profile including the flatter section
    # west of 51857859. Share one fitted grade across the carriageway, paths
    # and painted islands. The light camber is inferred from street images.
    t = np.arange(280,631,2.)
    station = np.zeros_like(E)
    radius = np.full_like(E,1e3)
    lengths = np.r_[0.,np.cumsum(np.linalg.norm(np.diff(MAIN,axis=0),axis=1))]
    for (e,n),(x,y),a,b in zip(MAIN,MAIN[1:],lengths,lengths[1:]):
        c,s = (x-e)/(b-a),(y-n)/(b-a)
        p = np.clip((E-e)*c+(N-n)*s,0,b-a)
        r = (N-n)*c-(E-e)*s
        d = np.hypot(E-e-c*p,N-n-s*p)
        near = d<abs(radius)
        station[near] = a+p[near]
        radius[near] = np.copysign(d[near],r[near])
    x,y = [np.interp(t,lengths,q) for q in MAIN.T]
    profile = ndi.gaussian_filter1d(at(pgc,x,y),4.)+.035
    r = radius
    target = np.interp(station,t,profile)-.012*abs(r)+.034*np.maximum(-r-3.,0)
    return z+(target-z)*(1-smooth((abs(r)-5.4)/5.7))


def terraces(h):
    # The three blocks below sit on sloping lots. The fitted levels are
    # constrained by the adjacent unbuilt ground and KartaView 2855622
    # (401/407) and 2855610 (492). They are not surveyed floor heights.
    def fit(l,r,b,t,profile,fade):
        edge = np.hypot(np.maximum.reduce([l-U,U-r,U*0]),np.maximum.reduce([b-V,V-t,V*0]))
        h[:] += (profile-h)*(1-smooth(edge/fade))
    def section(pairs):
        return np.interp(V,*np.array(pairs).T)
    # Seaward lanes, two forecourts and the western terrace. The 10 m
    # line lies along the downslope edge of the western plots.
    fit(-381,-375,-99,-40,section([[-99,12.42],[-80,10.75],[-72,10.06],[-62,9.62],
        [-44,8.11],[-40,7.63],[-38,7.24],[-34,5.33]]),5.25)
    fit(-308,-301,-99,-25,section([[-99,11.48],[-83,10.1],[-65,9.25],[-45,7.21],[-32,6.12],[-25,5.46]]),6)
    fit(-408,-384,-92,-74,section([[-92,11.28],[-86,11.10],[-78,10.88],[-74,10.55]])
        -.51*smooth((U+396)/6)*smooth((V+84)/7),5)
    fit(-373,-353,-91,-76,section([[-91,11.12],[-84,10.93],[-79,10.81],[-76,10.66]]),5)
    fit(-297,-279,-92,-75,section([[-92,10.5],[-85,10.34],[-75,10.11]]),5)
    fit(-276,-270,-74,-68,9.42,3.)
    # The driveway rises from the footpath to the parked cars. Keep the
    # uphill half-storey buried. The 15 m trace crosses the back of 985.
    fit(-280.5,-253,-145,-114,section([[-154,18.3],[-145,16.08],[-140,15.0],[-134,13.24],
        [-128,13.1],[-120,12.77],[-114,11.86]])-.004*(U+267),8.)
    return h


def slopes(field):
    dx,dy = np.diff(field,axis=1)/2,np.diff(field,axis=0)/2
    return np.maximum(np.hypot(dx[:-1],dy[:,:-1]),np.hypot(dx[1:],dy[:,1:]))


def offsets(z,base,weight):
    field = base+(z-base)*weight
    # Relax abrupt transverse grades at the cut behind 985 and at the
    # lane ends. Work on both triangle orientations before quantisation.
    for _ in range(12):
        steep = slopes(field)>.425
        if not steep.any():
            break
        ring = ndi.maximum_filter(np.pad(steep,((0,1),(0,1))),3)
        field += .59*weight*ring*(ndi.gaussian_filter(field,1.16)-field)
    delta = np.rint((field-base)/UNIT)
    assert np.max(abs(delta))<127 and not delta[EDGE==0].any()
    return delta.astype('i1')


def audit(points,base,cooked,bake):
    # Same source and some manual grading informed the fit. These folds test
    # sensitivity, not independent ground truth or absolute GPS accuracy.
    e,n,y = points.T
    def summary(h):
        d = abs(h-y)
        return dict(n=len(y),median=round(float(np.median(d)),4),
                    p95=round(float(np.percentile(d,95)),4),maximum=round(float(d.max()),4))
    results = dict(parent=summary(at(base,e,n)),all_inputs=summary(at(cooked,e,n)))
    for width in (12,18):
        fold = (np.floor((e-1680)/width)+2*np.floor((-180-n)/width))%5
        withheld = np.full_like(y,np.nan)
        for k in range(5):
            test = fold==k
            distance,_ = cKDTree(points[test,:2]).query(points[:,:2])
            train = (~test)&(distance>4)
            field = base+UNIT*bake(points[train])
            withheld[test] = at(field,e[test],n[test])
        assert np.isfinite(withheld).all()
        results[f'held_{width}m'] = scores = summary(withheld)
        assert scores['p95']<results['parent']['p95'] and scores['median']<results['parent']['median']
    return results


def run(work,check):
    work = work.resolve()
    output = work/'approach'
    output.mkdir(exist_ok=True)
    z,pgc,count,report = stereo(work)
    parent = Ground()
    base = parent._at(parent.layers[1],E,N)
    land = smooth((np.minimum(pgc,base)-1.55)/2.2)
    dist = roofs()
    h = ground(z,land*(count>=3),dist)
    points = controls(dist,land)
    # Retain the parent sea, the south-east corner lacking reliable
    # ground returns and the four seams. Both longitudes are 20 m nodes.
    weight = smooth(EDGE/13)*land*smooth((29-base)/4)
    def bake(pts):
        out = terraces(road(constrain(h,pts),pgc))
        return offsets(out,base,weight)
    delta = bake(points)
    cooked = base+delta*UNIT
    assert not delta[land==0].any()
    assert slopes(cooked).max()<.46
    data = dict(kind='saebol-grade',parent=1,e=1680,n=-180,pitch=2,nx=E.shape[1],ny=E.shape[0],
                unit=UNIT,offsets=base64.b64encode(zlib.compress(delta.tobytes(),9)).decode())
    report.update(changed=int(np.count_nonzero(delta)),max_change=float(abs(delta).max()*UNIT),
                  max_slope=round(float(slopes(cooked).max()),4),
                  contours=audit(points,base,cooked,bake))
    if check:
        assert json.loads((WEB/'saebol-grade.json').read_bytes())==data
        parent.details([data])
        assert np.max(abs(parent.height(E,N)-cooked))<.00005
    (output/'saebol-grade.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    (output/'checks.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    parser.add_argument('--check',action='store_true')
    args = parser.parse_args()
    run(args.work,args.check)
