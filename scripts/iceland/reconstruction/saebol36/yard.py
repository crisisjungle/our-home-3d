"""Reconstruct the western residential terraces without baking the roofs into the lawn.

Work lies outside the checkout. Emit the candidate grid and source residuals,
then compare the numeric field to the version in the running game with --check.
"""
from pathlib import Path
import argparse
import base64
import json
import sys
import warnings
import zlib

import numpy as np
from scipy import ndimage as ndi

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from geo import Ground, ROOT

WEB = ROOT/'web/iceland'
E, N = np.meshgrid(np.arange(1960, 2261, 2.), np.arange(100, -261, -2.))
C, S = np.cos(.34), np.sin(.34)
U = C*(E-2146)+S*(N+78)
V = C*(N+78)-S*(E-2146)
MARGIN = np.minimum.reduce([E-1960, 2260-E, 100-N, N+260])
TOWN = json.loads((WEB/'saebol-roofs.json').read_bytes())
SHORE = json.loads((WEB/'saebol-shore.json').read_bytes())
LINES = json.loads((HERE/'isolines.json').read_bytes())['traces']


def smooth(value):
    t = np.clip(value, 0, 1)
    return t*t*(3-2*t)


def mean(field, weight, sigma):
    return ndi.gaussian_filter(field*weight, sigma)/np.maximum(1e-9, ndi.gaussian_filter(weight, sigma))


def along(rows, u=U):
    x, y = np.asarray(rows).T
    return np.interp(u, x, y)


def roofs():
    distance = np.full_like(E, 99.)
    parts = []
    for group in TOWN:
        for x0,x1,y0,y1,*_ in group['parts']:
            r = np.hypot(np.maximum(0, np.maximum(x0-U, U-x1)), np.maximum(0, np.maximum(y0-V, V-y1)))
            distance = np.minimum(distance, r)
            parts.append(r)
    # Ground control also extends into the blocks to the west and east.
    # Remove their rooftop returns before smoothing. Keep the existing
    # neighbourhood footprints there instead of inventing new facades.
    replaced = {ident for group in TOWN for ident in group['ids']} | {992429891}
    for ident,e,n,w,d,a,*_ in json.loads((WEB/'map.json').read_bytes())['houses']:
        if ident in replaced or not (1920<e<2300 and -300<n<140):
            continue
        x = (E-e)*np.cos(a)+(N-n)*np.sin(a)
        z = (N-n)*np.cos(a)-(E-e)*np.sin(a)
        r = np.hypot(np.maximum(0,abs(x)-w*.5), np.maximum(0,abs(z)-d*.5))
        distance = np.minimum(distance, r)
        if np.any(r<1):
            parts.append(r)
    return distance, parts


def stack(folder):
    data = np.load(folder/'stereo/registered.npz')
    alt = np.s_[:,20:201,85:236]
    pgc = data['pgc'][alt[1:]]
    assert np.isfinite(pgc).all() and pgc.shape == E.shape
    z = data['stack'][alt].astype('f8')
    # Prefer returns close to the repeat median. This rejects snow, failed
    # matches and oblique roofs bleeding across the edge of a courtyard.
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', RuntimeWarning)
        center = np.nanmedian(z, axis=0)
        err = np.nanmedian(abs(z-center), axis=0)
        agree = (abs(z-center) < (.58+np.minimum(.61,err)*1.61)) & (abs(z-pgc)<3.)
        est = np.nanmedian(np.where(agree,z,np.nan), axis=0)
    count = agree.sum(axis=0)
    quality = smooth((count-1)/3)*.81
    h = pgc+quality*np.nan_to_num(est-pgc)
    return h, dict(available=int(np.isfinite(z).sum()), accepted=int(agree.sum()),
                   multi=int((count>=3).sum()), scenes=len(z))


def grade(h):
    dist, parts = roofs()
    # Exclude both the photographed roof perimeter and a 1.8 m uncertainty
    # band. Estimate missing ground from adjacent road / grass observations.
    smooth_h = ndi.gaussian_filter(h, .71)
    opened = ndi.grey_opening(smooth_h, size=(6,6))
    opened = np.minimum(smooth_h,opened+.33)
    keep = smooth((dist-1.8)/2.3)
    observed = keep*opened
    fixed = mean(opened, keep, 5.5)
    for _ in range(66):
        fixed = observed+(1-keep)*ndi.gaussian_filter(fixed, 1.09)
    terrain = ndi.gaussian_filter(fixed, .87)
    for r in parts:
        pad = np.median(terrain[r<1.04])
        terrain += (pad-terrain)*.84*(1-smooth(r/4.1))
    # A lane cuts through the broad western housing terrace. Do not follow
    # individual high returns from street furniture or parked vehicles.
    across = np.maximum(abs(V+105)-4.5, abs(U+45)-120)
    down = np.maximum(abs(U+2.4)-4.3, abs(V+51)-48)
    west = np.maximum(abs(V-4.7)-1.4, abs(U+23)-24)
    north = np.maximum(abs(U-2)-1.85, abs(V-26)-21)
    R = np.minimum.reduce([across,down,west,north])
    terrain += (ndi.gaussian_filter(terrain, 2.7)-terrain)*.86*(1-smooth(R/4.))
    return terrain


def shore(h):
    # The 2025 image is a single tide. Its change in reflectance helps
    # place the lower shingle shelf, with sea level following the game.
    tide = along(SHORE['visibleSeaWest']+SHORE['visibleSeaEast'])
    upper = along(SHORE['rubbleInner'])
    algae = np.minimum(along(SHORE['algaeInner']), tide-9)
    shore = np.clip((tide-V)/np.maximum(4.,tide-algae), -1., 1.)*.77
    shore += np.maximum(0.,algae-V)*.169
    band = smooth((V-upper+3)/9)*smooth((U+154)/21)*smooth((88-U)/17)
    weight = (.41+.59*smooth((V-algae+4)/10))*band
    result = h+weight*(shore-h)
    # The east trace ends at U=85. Let the submerged edge, not the
    # stereo returns on open water, control the offshore side of the fade.
    outside = smooth((V-tide)/6)*smooth((U-61)/11)*smooth((98-U)/12)
    return result-outside*np.maximum(result+.31,0)


def terraces(h):
    # KartaView 2855622/53,84,139,146: parked vehicles and flush sills
    # rule out stereo ridges of 1–2 m immediately in front of the doors.
    # Regularise the profiles *between* open-road and lawn samples. These
    # are fitted grades, not measured foundation heights. Keep the sea
    # cliffs, the lawn west of 36 and the Route 54 cross-section intact.
    def ramp(field, u0, u1, v0, v1, target, fade=5., strength=.96):
        edge = np.maximum.reduce([u0-U,U-u1,v0-V,V-v1])
        a = strength*(1-smooth(edge/fade))
        return field+(target-field)*a

    across = along([[-44,7.88],[-15,7.94],[1,7.73],[21,7.89],[37,7.67],
                    [55,7.49],[73,7.50],[93,7.73]])
    side = np.minimum(np.maximum(abs(V)-4,0),11)
    h = ramp(h,-43,84,-6,8,across+.013*side,4)
    h = ramp(h,10,56,-27,-5,across+.047*np.clip(-V-4,0,10)+.005*side,9,.994)
    # Staggered facades, common forecourt and end walls. Maintain an
    # almost level sill within each of the three adjoining blocks.
    for (u0,u1,level) in [(13,26,8.38),(28,41,8.22),(43,56,8.03)]:
        h = ramp(h,u0,u1,-27,-13,level,3.1,.993)
    h = ramp(h,8,54,6,35,across+.039*np.minimum(V-5,12),5,.91)
    h = ramp(h,-24,-4,-21,1,7.88+.018*(-U-4)+.011*np.maximum(0,-V),5,.92)
    h = ramp(h,-36,8,9,23,across+.017*(V-8),4.7,.88)
    h = ramp(h,-52,-20,7,17,7.92+.014*(V-7)+.012*(U+28),4.5,.88)
    down = along([[-103,10.27],[-92,10.01],[-71,9.24],[-51,8.62],
                  [-28,7.97],[-12,7.79],[1,7.73],[16,7.91],[34,8.02],[49,7.51],[62,7.57]], V)
    h = ramp(h,-9,5,-93,6,down+.016*abs(U+2.3),5)
    h = ramp(h,-17,14,-86,-28,down+.032*np.minimum(abs(U+2),14),4,.91)
    h = ramp(h,-12,6,6,52,down+.023*abs(U-1.6),4,.92)
    h = ramp(h,-50,-9,-2,8,across+.025*abs(V-5),4,.89)
    h = ramp(h,-9,13,52,70,7.58+.013*U+.006*(V-58),4,.90)
    h = ramp(h,42,68,8,55,7.53+.013*(V-7)+.006*(U-54),6,.86)
    for group in TOWN:
        for l,r,s,n,*_ in group['parts']:
            if l<-60 or s<-95:
                continue
            inside = (U>=l)&(U<=r)&(V>=s)&(V<=n)
            level = np.median(h[inside])
            h = ramp(h,l,r,s,n,level,2.8,.905)
    return h

def knots(z, lines=LINES):
    for key,rows in lines.items():
        u,v = np.array(rows).T
        e,n = 2146+C*u-S*v, -78+S*u+C*v
        inside = (e>1974)&(e<2246)&(n<86)&(n>-246)
        i,j = (e[inside]-1960)*.5, (100-n[inside])*.5
        yield key, j, i, float(key)-ndi.map_coordinates(z,[j,i],order=1)


def constrain(h, lines=LINES):
    # The municipality labels the displayed contours at 5 and 10 m.
    # Do not treat the service's layer name as a 1 m spot-height survey.
    # First correct the low-frequency error on the scale of a small
    # dwelling (12 m), then localise down to the 2 m terrain samples.
    for sigma in [6.,3.1,1.9,1.26,.81]:
        add = np.zeros_like(h)
        count = np.zeros_like(h)
        for _,j,i,err in knots(h,lines):
            x,y = np.floor(i).astype(int), np.floor(j).astype(int)
            for k in range(2):
                for l in range(2):
                    w = (1-abs(i-x-k))*(1-abs(j-y-l))
                    np.add.at(add,(y+l,x+k),np.clip(err,-1.25,1.25)*w)
                    np.add.at(count,(y+l,x+k),w)
        support = .05 if sigma==6. else .113
        h += ndi.gaussian_filter(add,sigma)/np.maximum(support,ndi.gaussian_filter(count,sigma))
    return h


def offsets(h,base):
    amount = smooth(MARGIN/18)*smooth((U+164)/32)*smooth((108-U)/27)*smooth((V+155)/36)
    delta = np.rint((h-base)*amount/.035)
    d = np.clip(delta,-126,126).astype('i1')
    assert not d[MARGIN==0].any()
    return d, int((abs(delta)>126).sum())


def run(work, check):
    field, report = stack(work)
    parent = Ground()
    base = parent._at(parent.layers[1], E, N)
    h = constrain(shore(terraces(grade(field))))
    d, report['bounded'] = offsets(h,base)
    cooked = base+d*.035
    for name, values in [('before',base),('after',cooked)]:
        report[name] = {k:dict(points=len(r),median=round(float(np.median(abs(r))),4),
                               p95=round(float(np.percentile(abs(r),95)),4)) for k,_,_,r in knots(values)}
    report['changed'] = int(np.count_nonzero(d))
    data = dict(kind='saebol',parent=1,e=1960,n=100,pitch=2,nx=E.shape[1],ny=E.shape[0],unit=.035,
                offsets=base64.b64encode(zlib.compress(d.tobytes(),9)).decode())
    if check:
        assert json.loads((WEB/'saebol-grid.json').read_bytes()) == data
        assert np.max(np.abs(Ground(True).height(E,N)-cooked))<.00005
    (work/'saebol-grid.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    (work/'checks.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('work', type=Path)
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()
    run(args.work, args.check)
