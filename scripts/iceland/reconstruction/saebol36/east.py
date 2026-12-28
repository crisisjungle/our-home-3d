"""Hill above the western approach. Use the work directory from registration.py.

E1960 joins the western approach, N-260 the village. Neither neighbouring
mesh may be displaced. Use only static land observations, not roof returns.
"""
import argparse
import base64
import json
from pathlib import Path
import warnings
import zlib

import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

from approach import C, S, Ground, HERE, WEB, SITE, UNIT, ground, slopes, smooth

E,N = np.meshgrid(np.arange(1960.,2081.,2.),np.arange(-260.,-361.,-2.))
U,V = C*(E-2146)+S*(N+78), C*(N+78)-S*(E-2146)
EDGE = np.minimum.reduce([E-1960,2080-E,-260-N,N+360])


def sample(z,e,n):
    return Ground._at((2,1960,-260,2080,-360,z),e,n)


def observations(work):
    # Same seven transforms and bitmask/matchtag as the neighbouring mesh.
    stack = np.load(work/'stereo/registered.npz')
    pgc = stack['pgc'][200:251,85:146].astype(float)
    z = stack['stack'][:,200:251,85:146].astype(float)
    assert z.shape==(7,*E.shape) and np.isfinite(pgc).all() and pgc.min()>5.
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',RuntimeWarning)
        centre = np.nanmedian(z,axis=0)
        mad = np.nanmedian(abs(z-centre),axis=0)
        ok = (abs(z-centre)<.52+np.minimum(.5,mad)*1.6)&(abs(z-pgc)<1.8)
        clean = np.nanmedian(np.where(ok,z,np.nan),axis=0)
    count = ok.sum(axis=0)
    strength = smooth((count-2)/3)*np.exp(-np.nan_to_num(mad)**2/.36)
    surface = pgc+.56*strength*np.nan_to_num(clean-pgc)
    dist = np.full_like(E,99.)
    for _,e,n,w,d,a,*_ in SITE['houses']:
        if not (1940<e<2100 and -380<n<-240):
            continue
        x = abs((E-e)*np.cos(a)+(N-n)*np.sin(a))-w*.5
        y = abs((N-n)*np.cos(a)-(E-e)*np.sin(a))-d*.5
        dist = np.minimum(dist,np.maximum(x,y))
    for group in json.loads((WEB/'saebol-approach.json').read_bytes()):
        for l,r,b,t,*_ in group['parts']:
            dist = np.minimum(dist,np.maximum.reduce([l-U,U-r,b-V,V-t]))
    lines = json.loads((HERE/'approach-east.json').read_bytes())['traces']
    e,n,y = np.array([(e,n,float(k)) for k,rows in lines.items() for e,n in rows]).T
    use = (y<=20)&(sample(EDGE,e,n)>6)&(sample(dist,e,n)>1.8)
    return (ground(surface,count>=3,dist),np.array([e,n,y]).T[use],
            dict(strips=len(z),three_plus=int((count>=3).sum()),masked=int((dist<=2).sum())))


def correct(h,points):
    h = h.copy()
    e,n,y = points.T
    u,v = (e-1960)/2,(-260-n)/2
    i,j = u.astype(int),v.astype(int)
    for spread,floor in [(5.,.04),(2.5,.085),(1.45,.16)]:
        error = np.clip(y-sample(h,e,n),-.82,.82)
        count,step = np.zeros_like(h),np.zeros_like(h)
        for a in (0,1):
            for b in (0,1):
                w = (1-abs(u-i-a))*(1-abs(v-j-b))
                np.add.at(count,(j+b,i+a),w)
                np.add.at(step,(j+b,i+a),w*error)
        h += ndi.gaussian_filter(step,spread)/np.maximum(floor,ndi.gaussian_filter(count,spread))
    return h


def lots(h):
    # KartaView 2855622/394,401: the raised parking area continues to
    # the lower-storey stairs. Fit the empty verge and spaces between the
    # bays, not returns from the cars. The 15 m contour crosses the back
    # half of both roofs. The 20 m contour is close to the uphill road.
    def profile(rows):
        return np.interp(V,*np.array(rows).T)
    # The east end of 942 is just 2.3 m from the fixed northern seam.
    # Match the return at that end instead of cutting a trench in front.
    west = profile([[-155,17.78],[-148,16.14],[-145,15.58],[-143,15.37],
        [-140.4,15.0],[-135,13.38],[-132,13.21],[-127,12.82],
        [-123,12.57],[-120,12.35],[-117,12.13],[-111,11.58]])
    east = profile([[-155,17.71],[-148,16.03],[-145,15.51],[-143,15.23],
        [-141.6,15.0],[-135,14.02],[-131,13.97],[-127,13.68],[-120,12.79]])
    east += smooth((U+188)/14)*.19*smooth((V+142)/8)
    field = west+(east-west)*smooth((U+209)/15)
    pad = (1-smooth(np.maximum(-239-U,U+173)/9))*(1-smooth((-149-V)/7))
    h += pad*(field-h)
    # Round isolated steps on 51857857 without displacing its endpoints.
    shoulder = np.maximum(abs(V+164)-2.,abs(U+198)-45.)
    h += (1-smooth(shoulder/5.))*(ndi.gaussian_filter(h,2.2)-h)*.81
    return h


def bake(h,base,points):
    z = lots(correct(h,points))
    rim = smooth(np.minimum.reduce([E-1960,2080-E,N+360])/9)
    north = smooth((-260-N)/(5.-2.8*smooth((U+205)/16)*smooth((-156-U)/14)))
    # Beyond the plateau the 25 m line runs through a different block.
    # Preserve the existing uphill access road and its driveways.
    band = rim*north*smooth((V+197)/26)
    field = base+(z-base)*band
    for _ in range(12):
        steep = slopes(field)>.375
        if not steep.any():
            break
        ring = ndi.maximum_filter(np.pad(steep,((0,1),(0,1))),3)
        field += .64*band*ring*(ndi.gaussian_filter(field,1.12)-field)
    d = np.rint((field-base)/UNIT)
    assert np.max(abs(d))<127 and not d[EDGE==0].any()
    return d.astype('i1')


def audit(h,base,cooked,points):
    # Same-source sensitivity only. The grading itself took account of
    # the municipal profile, so these are not independent survey checks.
    e,n,y = points.T
    def stats(v):
        return [round(float(x),4) for x in np.percentile(abs(v-y),[50,95,100])]
    result = dict(points=len(y),parent=stats(sample(base,e,n)),fitted=stats(sample(cooked,e,n)))
    for width in (12,18):
        fold = (np.floor((e-1960)/width)+2*np.floor((-260-n)/width))%5
        held = np.full_like(y,np.nan)
        for k in range(5):
            test = fold==k
            d,_ = cKDTree(points[test,:2]).query(points[:,:2])
            grid = base+UNIT*bake(h,base,points[(~test)&(d>4)])
            held[test] = sample(grid,e[test],n[test])
        assert np.isfinite(held).all()
        result[f'held_{width}m'] = stats(held)
    return result


def run(work,check):
    work = work.resolve()
    output = work/'approach'
    output.mkdir(exist_ok=True)
    parent = Ground()
    base = parent._at(parent.layers[1],E,N)
    h,points,report = observations(work)
    delta = bake(h,base,points)
    cooked = base+delta*UNIT
    assert not delta[V<=-197].any() and slopes(cooked).max()<.41
    data = dict(kind='saebol-east',parent=1,e=1960,n=-260,pitch=2,nx=E.shape[1],ny=E.shape[0],
                unit=UNIT,offsets=base64.b64encode(zlib.compress(delta.tobytes(),9)).decode())
    report.update(changed=int(np.count_nonzero(delta)),max_change=round(float(abs(delta).max()*UNIT),3),
                  max_slope=round(float(slopes(cooked).max()),4),
                  contour_errors_median_p95_max=audit(h,base,cooked,points))
    results = report['contour_errors_median_p95_max']
    for label in ('held_12m','held_18m'):
        assert all(a<b for a,b in zip(results[label],results['parent']))
    if check:
        assert json.loads((WEB/'saebol-east.json').read_bytes())==data
        parent.details([data])
        assert np.max(abs(parent.height(E,N)-cooked))<.00005
    (output/'saebol-east.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    (output/'east-checks.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    parser.add_argument('--check',action='store_true')
    args = parser.parse_args()
    run(args.work,args.check)
