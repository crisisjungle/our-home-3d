"""North-bank tread, backing slope and exposed blocks at Kirkjufellsfoss.

Run from the reconstruction environment after banks.py. The 2021 aerial
centre lines are fixed in plan. The deck, both junctions and the original
water-edge survey stay on the flight datum. This is a local height *change*,
not a new DEM. The coarse model remains the source of the unseen terrain.
"""
import base64
import json
import zlib

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.interpolate import PchipInterpolator

from banks import COVE, WALKS, WEB, Ground, smooth


# Horizontal centre lines are digitised in walks.json. On the visible part
# of the upper path the two camera solutions (83,84) put the tread at
# 18.89/18.92, 15.66/15.71 and 13.50/13.64 m. To the west the grass hides
# part of the tread. Use the observed skyline as an upper bound, fading to
# the unmodified bridge landing. The eastern return is a graded estimate.
RIDGE = [
    (-14.80, 22.75), (-5.67, 22.62), (-2.16, 22.28), (1.18, 21.66),
    (5.26, 21.06), (9.43, 20.46), (14., 19.81), (19.21, 18.90),
    (22., 18.40), (26., 17.28), (31.70, 15.68), (36., 14.55),
    (39.50, 13.55), (44., 12.52), (48.30, 11.34), (57.50, 8.50),
    (62.90, 6.43), (67.30, 4.78), (73.10, 3.97)
]
# South arm. The two visible branches meet at the same elevations. The
# hidden turn follows the rope feet seen at (46.93,13.44,11.04) and the
# posts at (51.44,20.38,11.27) and (52.75,23.18,11.04), less ~0.65 m.
LOW = [13.55, 12.41, 11.90, 11.47, 11.03, 10.96, 10.69, 10.20, 9.85, 8.50]


def routes():
    crest = np.array(WALKS['splices']['473963275'][3][::-1])
    branch = np.array(WALKS['splices']['518422992'][3])
    e, z = np.asarray(RIDGE).T
    main = np.column_stack([e, np.interp(e, *crest.T), z])
    loop = np.column_stack([branch, LOW])
    assert all(np.any(np.all(np.isclose(main, p), axis=1)) for p in loop[[0,-1]])
    return main, loop


def footpaths(e,n,y,main,loop):
    # Project across each tread. Average intersecting arms and keep a
    # slight crown down the middle. Outside the compacted verge the
    # hillside takes over without a visible bank along the path.
    weight, total, active = np.zeros_like(e), np.zeros_like(e), np.zeros_like(e)
    for points, name in [(main,'473963275'), (loop,'518422992')]:
        width = WALKS['splices'][name][2]
        for a,b in zip(points,points[1:]):
            de,dn,dz = b-a
            x,z = e-a[0],n-a[1]
            t = np.clip((x*de+z*dn)/(de*de+dn*dn),0.,1.)
            d = np.hypot(x-t*de,z-t*dn)
            fade = smooth(width*.5+1.64,width*.5+.12,d)
            # A nearby segment end must not flatten the next two metres
            # into a stair. Only the shared junction has equal influence.
            w = fade/(.063+d*d)**1.5
            active = np.maximum(active,fade)
            h = a[2]+t*dz+.017*np.cos(np.pi*np.minimum(1.,d/width))
            if name=='473963275':
                # The photos record the tread, including its 42 mm
                # gravel finish. A narrow downhill apron breaks away
                # below the south edge of the compacted centre.
                cross = (z*de-x*dn)/np.hypot(de,dn)
                apron = smooth(14.,22.,e)*smooth(55.,48.,e)
                h += apron*(-.052+.061*np.clip(cross,-1.,1.)-.17*smooth(.48,1.27,-cross))
            total += w*h
            weight += w
    return y + active*(total/np.maximum(weight,.0001)-y)


def shelf(e,n):
    # South-to-north sections in local metres. The front islands are
    # separate stone meshes. This surface runs *under* those stones,
    # bends towards the free edge and meets the base of the outcrops.
    # Multi-view matches in 83,84,68,35 constrain the two visible breaks.
    # The saddle and the hollow between the two arms are interpolated.
    east = [10.,14.,18.,22.,26.,30.,33.,35.,37.,39.,41.,43.,46.,49.,52.,54.,56.]
    north = [14.,16.,18.,20.,22.,24.,26.,28.,30.,32.,34.,36.]
    z = [
        [12.2,12.5,11.8,11.7,13.4,14.1,13.9,13.5,13.0,12.3,11.9,11.6,11.0,10.5,9.9,9.4,9.4],
        [13.5,13.7,13.5,13.7,14.6,15.1,14.6,14.0,13.2,12.5,12.0,11.6,11.1,10.8,10.4,9.9,9.6],
        [15.7,14.9,14.9,14.9,15.1,15.4,14.8,14.2,13.4,12.6,12.0,11.5,11.2,11.0,10.6,10.3,9.7],
        [18.8,17.1,16.6,16.7,16.0,15.3,14.7,14.1,13.4,12.5,12.0,11.7,11.5,11.0,10.6,10.3,9.6],
        [19.8,19.0,18.0,17.3,16.6,15.6,14.7,14.1,13.5,12.6,12.0,11.8,11.3,11.0,10.6,10.2,9.7],
        [20.4,19.7,18.8,17.7,16.9,15.8,14.9,14.3,13.5,12.6,12.0,11.8,11.3,10.9,10.5,10.2,9.8],
        [20.6,19.9,19.1,18.3,17.1,15.9,15.1,14.4,13.6,12.7,12.2,11.9,11.3,10.9,10.4,10.1,9.9],
        [20.6,20.0,19.3,18.5,17.3,16.0,15.3,14.6,13.8,12.8,12.5,12.0,11.5,10.9,10.4,10.1,9.8],
        [20.7,20.2,19.5,18.6,17.4,16.2,15.4,14.8,14.2,13.4,12.9,12.2,11.6,11.0,10.4,10.0,9.6],
        [20.8,20.3,19.6,18.7,17.5,16.3,15.6,15.0,14.4,13.7,13.2,12.7,11.8,11.1,10.4,9.9,9.3],
        [20.8,20.4,19.7,18.7,17.6,16.4,15.8,15.2,14.7,13.9,13.4,12.9,12.0,11.2,10.3,9.8,9.2],
        [20.8,20.4,19.7,18.7,17.6,16.5,15.9,15.3,14.8,14.0,13.6,13.1,12.2,11.3,10.4,9.8,9.0]
    ]
    along = PchipInterpolator(east,z,axis=1)(np.clip(e[0],east[0],east[-1]))
    return PchipInterpolator(north,along,axis=0)(np.clip(n[:,0],north[0],north[-1]))


def shoulder(e,n,y,base,axis,detail):
    # Patch the abrupt corner left above the vertical sidewall. Only
    # affect ground above its cap, leaving the recessed mesh underneath.
    wall = 21.82-.16*e-.28*np.maximum(0.,axis-1.6-n)-.43*np.maximum(0.,e-4.45)
    cover = smooth(-2.8,1.,e)*smooth(10.,6.,e)*smooth(12.6,16.,n)*smooth(22.,19.,n)
    target = np.clip(wall+detail,base,base+2.35)
    y += cover*(target-y)
    # The two groups of blocks stand proud of the grass in the oblique
    # views. Shape a continuous shoulder under each surveyed group.
    west = 17.66-.16*(e-17.)+.72*(n-21.66)
    east = 14.53-.34*(e-33.)+.26*(n-15.5)
    for surface,dx,dn,a,b in [(west,e-17.,n-21.5,4.6,1.2),
                              (east,e-33.27,n-15.66,2.56,1.46)]:
        weight = smooth(1.64,.69,np.hypot(dx/a,dn/b))
        y += weight*np.minimum(0.,surface+detail-y)
    return y


def backslope(e,n):
    # Relative residuals behind the trail, in cm. Stereo from DJI 0806
    # and 0809, aligned in plan to the 2021 Kirkjufellsfoss orthomosaic.
    # Discard the common height offset. Knots span 0..12 E by 32..48 N,
    # at 1 m and 2 m spacing. Taper back to the original survey in turf.
    cm = np.array([
        [ 13,  12,   6,   0,  -4,  -9, -11, -17, -18, -15,  -8, -14, -33],
        [ 11,   9,   5,   6,   6,  -6, -11, -12, -12, -13, -13, -14, -20],
        [ 16,   7,   7,   8,   7,  -3,  -7, -12, -14, -13, -13,  -9,  -6],
        [ 19,  14,   8,   8,   9,   3,  -5,  -8, -11, -22, -22, -21, -18],
        [ 30,   6,   8,  11,   6,  -6, -12, -16, -21, -32, -33, -34, -27],
        [ 30,  12,   6,   5,  -1, -11, -20, -21, -19, -26, -28, -25, -24],
        [ 24,  12,   7,   3,   3,  -2, -20, -23, -23, -24, -32, -33, -28],
        [ 24,  22,  18,  20,  14,  12,  10,  -3, -20, -28, -40, -39, -35],
        [ 35,  34,  28,  21,  17,   9,   8,  -1, -28, -40, -44, -21, -20],
    ])
    x = np.clip(e,0.,12.)
    z = np.clip(.5*(n-32.),0.,8.)
    i,j = np.minimum(x.astype(int),11),np.minimum(z.astype(int),7)
    u,v = x-i,z-j
    a = cm[j,i]*(1.-u)+cm[j,i+1]*u
    b = cm[j+1,i]*(1.-u)+cm[j+1,i+1]*u
    w = smooth(.0,2.,e)*smooth(12.,9.15,e)*smooth(32.,35.,n)*smooth(51.,47.,n)
    return w*.01*((1.-v)*a+v*b)


def fit(e,n,base,main,loop):
    x,k,z = main.T
    axis = np.interp(e,x,k)
    # Correct the datum of the pasture behind the loop smoothly. The
    # coarse bank falls away too early. Preserve its long-wave shape.
    lift = np.interp(e,[-14.8,-10,-5,1,9,19,26,32,40,48,57.5,63,67,73],
                     [0,.55,1.65,2.17,2.53,2.42,2.48,2.37,2.11,1.83,1.77,.91,.21,0])
    foot = np.interp(e,[-14,-7,0,5,10,15,24,38,50,54,58,63,70],
                     [9,8.4,10.1,13.8,16.5,17,17.5,14,13,14,20,29,39])
    # The pasture continues to rise behind the path. Its skyline in the
    # upper right of 83 supplies a directional constraint, not depth.
    # Spread this approximate height over the existing northern shoulder.
    high = np.interp(e,[-14.,-5.,9.,15.,20.,25.,30.,35.,40.,45.,50.,54.,60.,65.,72.],
                     [0.,1.56,2.36,2.54,2.79,3.,3.30,3.49,3.35,3.46,3.96,4.26,2.72,.66,0.])
    back = smooth(axis+1.25,np.maximum(46.,axis+8.),n)
    lift += back*(high-lift)
    lift -= .423*smooth(1.,11.,e)*smooth(26.,19.,e)*smooth(axis+1.,axis+4.,n)*smooth(42.,35.,n)
    y = base + lift*smooth(foot,np.minimum(foot+5.2,axis-.6),n)
    # Retain small variations of the existing terrain in the grass.
    # The separate block tops are measured high points, not turf levels.
    detail = .64*np.clip(base-gaussian_filter(base,1.1),-.11,.11)
    detail += .054*np.sin(1.22*e-.73*n)*np.cos(.49*e+.96*n)
    face = np.interp(e,[10,15,21,25,29,34,38,43,47,51,54,56],
                     [16.5,16.9,16.9,17.,17.,15.6,12.,11.,10.7,12.8,15.,16.])
    amount = smooth(9.5,13.,e)*smooth(57.8,54.,e)*smooth(face,face+1.9,n)
    amount *= smooth(37.,32.,n)
    y += amount*(shelf(e,n)+detail-y)
    y = shoulder(e,n,y,base,axis,detail)
    y = footpaths(e,n,y,main,loop)
    # No change to the abutment, waterline, or underside of either wall.
    inland = np.interp(e,[-15,-10,0,5,10,16,22,26,32,41,46,49,52,54,58,62,69],
                        [9,8,9,13.6,15.2,16.,16.2,15.,13.,10.,10.,10.7,13.9,15.,18.,26.,37.])
    # Anchor the junction at the original landing. Rejoin the tread
    # sooner than the full-width slope to avoid a dip by the first post.
    join = smooth(-14.5,-13.,e)*smooth(2.54,.81,np.abs(n-axis))
    mask = np.maximum(smooth(-14.45,-9.27,e),join)*smooth(72.,64.,e)
    mask *= smooth(inland,inland+1.7,n)*smooth(83.,46.,n)
    return mask*(y-base) + backslope(e,n)


def generate():
    g = Ground(True)
    e,n = np.meshgrid(np.arange(-15.,72.5,.5),np.arange(83.,7.5,-.5))
    delta = fit(e,n,g.height(e,n),*routes())
    unit = .005
    q = np.rint(delta/unit).astype('<i2')
    assert np.isfinite(delta).all() and np.max(abs(q*unit-delta))<=unit*.5001
    assert not (q[[0,-1],:].any() or q[:,[0,-1]].any())
    # Preserve the 2021 outlines. New tops follow the high visible
    # quantiles in the calibrated pairs, allowing for the chipped caps.
    west = [18.62,18.33,18.08,17.84]
    east = {32.97:14.92,33.67:14.44,32.52:15.12}
    tops = west+[east.get(x,t) for x,_,t,*_ in COVE['east']]
    return dict(e=e[0,0],n=n[0,0],pitch=.5,nx=q.shape[1],ny=q.shape[0],
                unit=unit,tops=tops,
                correction=base64.b64encode(zlib.compress(q.tobytes(),9)).decode())


if __name__=='__main__':
    output = WEB/'north-walk.json'
    output.write_text(json.dumps(generate(),separators=(',',':'))+'\n')
