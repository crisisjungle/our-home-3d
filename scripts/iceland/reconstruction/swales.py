"""Rebuild the western fields of Kirkjufell from NATT aerial film.

Run from the reconstruction cache. Set I to the ortho cache. Requires
film.py poses (the 1978, 1983 and 1993 cameras below), scan.py for the
1978 frames, and geo/19910722_centre_1m.tif for the independent check.
Only the output directory is written. Missing 1983/1993 negative windows
are downloaded from the same NATT archive as strips.py. Use a new output
directory if a film scan or the parent elevation data changes.

    python /path/to/swales.py work/swales

swales.json contains local estimates of relative relief, field cover and
stone outlines. swales-metrics.json is a QA report. Vertical datums differ
between flights. The 1991 chart and 1978 frame 2984 are reserved for
checks, and no photographs are shipped with the model.
"""
import argparse
import base64
import hashlib
import json
import os
import warnings
import zlib
from itertools import combinations
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
import rasterio as rio
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree

import field_stones
from air import DIR, metadata
from film import matrix
from geo import Ground
from scan import register
from strips import window

BOUNDS = (-438, 1440, 92, 788)
KEYS = {78: [2991, 2990, 2992, 2983, 2984], 93: [3391, 3390], 83: [950,949]}
TILES = [(-396, 1144, -344, 992), (-340, 1424, -56, 788)]
cv2.setNumThreads(2)

# Sparse anchors read in the 1993 M16-M-3391 ground projection. They
# only constrain the search strip. Refine against film at 12.5 cm steps.
PICKS = [
    [(-379.6,1115.0),(-370.7,1080),(-362.2,1050),(-353.6,1018),
     (-353.7,1007),(-357.2,1002),(-372,1000)],
    [(-326.6,1198),(-322.5,1150),(-313.0,1030),(-308.7,970),(-302.1,882)],
    [(-280.5,1216),(-276.1,1150),(-267.6,1040),(-263.5,980),(-256.2,880)],
    [(-226.3,1184),(-223.3,1150),(-216.4,1070),(-211.6,1010),(-206.6,980),
     (-205.7,953),(-206.5,930),(-209.5,913),(-214,908),(-221,904),
     (-237,894),(-246,887.5),(-265,874.5)],
    [(-231.2,1184),(-229.1,1150),(-222.9,1080),(-218.7,1000),(-213.6,950)],
    [(-243.5,888.5),(-221.1,850),(-200.5,816),(-188.5,796)],
]
# The pale crossings interrupt the visible open cut in both surveys.
CROSSINGS = {2: (-259.5,921), 3: (-242.8,889)}


def original(k, stop, directory):
    path = directory/f'{k}.npz'
    if path.exists():
        return
    url = metadata()[str(k)]['url_full']
    packed = directory/f'source{k}.tif'
    head = DIR/f'{k}.head'
    if not packed.exists():
        if head.exists():
            packed.write_bytes(head.read_bytes())
        else:
            window(url, packed, 0, 160000)
    Image.MAX_IMAGE_PIXELS = 350_000_000
    with Image.open(packed) as im:
        w,h = im.size
        assert im.mode == 'L' and im.tag_v2[259] == 5 and im.tag_v2[278] == 1
        pos,count = im.tag_v2[273], im.tag_v2[279]
        assert 0 < stop <= h and len(pos) == len(count) == h
    start,end = pos[0],pos[stop-1]+count[stop-1]
    manifest = dict(url=url, rows=[0,stop], interval=[start,end])
    state = packed.with_suffix('.json')
    if state.exists() and json.loads(state.read_text()) != manifest:
        raise ValueError('Changed film window')
    state.write_text(json.dumps(manifest,indent=2)+'\n')
    window(url,packed,max(start,packed.stat().st_size),end)
    full = np.zeros((h,w),'u1')
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',rio.errors.NotGeoreferencedWarning)
        with rio.open(packed) as src:
            full[:stop] = src.read(1,window=rio.windows.Window(0,0,w,stop))
    if np.percentile(np.max(full[:stop],axis=1),5) <= 20:
        raise ValueError('Empty scanline window')
    A,info = register(k,Image.fromarray(full))
    M = A @ matrix(np.load(f'work/air/{k}/p.npy'))
    xyz = Ground(True).points(-451,277,736,1490,5.)
    q = xyz @ M[:,:3].T+M[:,3]
    uv = q[:,:,:2]/q[:,:,2:]
    x,y = np.int32(np.floor(uv.min((0,1))-56))
    r,d = np.int32(np.ceil(uv.max((0,1))+56))
    if x < 0 or y < 0 or r > w or d > stop:
        raise ValueError('Required area exceeds the downloaded window')
    info.update(manifest,sha256=hashlib.sha256(full[:stop]).hexdigest(),
                crop=list(map(int,[x,y,r,d])))
    path.with_suffix('.json').write_text(json.dumps(info,indent=2)+'\n')
    off = np.array([[1,0,-x],[0,1,-y],[0,0,1]])
    np.savez_compressed(path,M=off@M,image=full[y:d,x:r])
    cv2.setNumThreads(2)


def source(k,folder):
    path = folder/'film'/f'{k}.npz' if k not in KEYS[78] else Path(f'work/air/{k}/scan.npz')
    scan = np.load(path)
    return scan['M'].astype('f'),scan['image']


def planes(pts,views,offsets,hold):
    """Four-camera / two-camera local NCC with a 5.5 m comparison window.

    Costs are evaluated in chunks with a halo around every strip. Restrict
    this variant to the unobstructed apron well below the rock face.
    """
    def box(x):
        return cv2.boxFilter(x,cv2.CV_32F,(11,11))

    def stats(f):
        avg = box(f)
        sd = cv2.sqrt(np.maximum(box(f*f)-avg*avg,0)+2.)
        return f,avg,sd

    def similarity(a,b):
        f,x,s = a
        g,y,t = b
        return (box(f*g)-x*y)/(s*t)

    def view(cam,offset):
        q,m,im = cam
        a = q+m[:,2]*offset if np.ndim(offset)<2 else q+m[:,2]*offset[:,:,None]
        uv = a[:,:,:2]/a[:,:,2:]
        return cv2.remap(im,uv-.5,None,cv2.INTER_LINEAR).astype('f')

    cams = [(pts@m[:,:3].T+m[:,3],m,im) for m,im in views]
    use = len(cams)-hold
    # A narrow part of F16-F-2990 includes the black optical
    # margin. Remove entire affected windows before averaging NCC.
    vis = []
    for cam in cams:
        pic = view(cam,0.)
        valid = cv2.erode((pic>18.).astype('f'),np.ones((19,19),'u1')) if hold and len(vis)==1 else 1.
        vis.append(valid*(box((pic<251.).astype('f'))>.87))
    pairs = [(a,b,vis[a]*vis[b]) for a,b in combinations(range(use),2)]
    divisor = np.maximum(sum(w for _,_,w in pairs),1.)
    scores = np.empty((len(offsets),*pts.shape[:2]),'f')
    for j,z in enumerate(offsets):
        images = [stats(view(cam,z)) for cam in cams[:use]]
        scores[j] = sum(w*similarity(images[a],images[b]) for a,b,w in pairs)/divisor
    best = scores.argmax(axis=0)
    winner = best.clip(1,len(offsets)-2)

    def select(i):
        return np.take_along_axis(scores,i[None],axis=0)[0]

    a,b,c = select(winner-1),select(winner),select(winner+1)
    sub = np.clip(.5*(c-a)/np.maximum(2*b-a-c,.0001),-.5,.5)
    delta = offsets[winner]+sub*(offsets[1]-offsets[0])
    for j in range(-3,4):
        np.put_along_axis(scores,(winner+j).clip(0,len(offsets)-1)[None],-1.,axis=0)
    uniqueness = b-np.max(scores,axis=0)
    confidence = np.clip((b-.41)*2.6,0.,1.)*np.clip((uniqueness-.025)*7.,0.,1.)
    confidence *= (winner == best)&(divisor>=(3 if hold else 1))

    def validate(z):
        images = [stats(view(cam,z)) for cam in cams]
        weights = [w*vis[-1] for w in vis[:-1]]
        return sum(w*similarity(plane,images[-1]) for w,plane in zip(weights,images[:-1]))/np.maximum(sum(weights),1.)

    after = validate(delta) if hold else np.zeros_like(delta)
    before = validate(0.) if hold else np.zeros_like(delta)
    return np.stack((delta,confidence,b,uniqueness,after,before))


def grid(bounds,step):
    w,n,e,s = bounds
    return np.meshgrid(np.arange(w,e+.001,step,dtype='f'), np.arange(n,s-.001,-step,dtype='f'))


def survey(year,pts,folder):
    path = folder/f'west-ground{year}.npz'
    if not path.exists():
        views = [source(k,folder) for k in KEYS[year]]
        offsets = np.arange(-22,23,dtype='f')*.25
        output = np.empty((6,*pts.shape[:2]),'f')
        for k in range(0,pts.shape[0],160):
            first = max(k-11,0)
            last = min(k+160,pts.shape[0])
            block = planes(pts[first:last+11],views,offsets,year==78)
            output[:,k:last] = block[:,k-first:last-first]
        names = ['delta','weight','score','unique','val','ref']
        np.savez_compressed(path,bounds=BOUNDS,step=.5,dz=.25,window=11,keys=KEYS[year],
                            **dict(zip(names,output)))
    data = np.load(path)
    if tuple(data['bounds']) != BOUNDS or data['window'] != 11 or data['step'] != .5 or \
            data['dz'] != .25 or data['keys'].tolist() != KEYS[year]:
        raise ValueError('Incompatible stereo volume')
    return {k:data[k] for k in ['delta','weight','val','ref']}


def blur(field,metres):
    return cv2.GaussianBlur(field,(0,0),2.*metres)


def ramp(a,b,x):
    t = np.clip((x-a)/(b-a),0.,1.)
    return t*t*(3.-2.*t)


def aligned(view,points):
    m,photo = view
    q = points@m[:,:3].T+m[:,3]
    uv = q[:,:,:2]/q[:,:,2:]
    return cv2.remap(photo,uv-.5,None,cv2.INTER_CUBIC).astype('f')


def read(field,points):
    return map_coordinates(field,[(BOUNDS[1]-points[...,1])*2,(points[...,0]-BOUNDS[0])*2],order=1)


def station(i,film,chart):
    p = np.array(PICKS[i],float)
    arc = np.r_[0.,np.linalg.norm(np.diff(p,axis=0),axis=1).cumsum()]
    s = np.arange(0,arc[-1],.25)
    path = np.column_stack([np.interp(s,arc,a) for a in p.T])
    normal = np.gradient(gaussian_filter1d(path,5,axis=0),axis=0)[:,::-1]
    normal[:,0] *= -1
    normal /= np.linalg.norm(normal,axis=1)[:,None]
    x = np.arange(-6.,6.01,.125)
    strip = path[:,None,:]+normal[:,None,:]*x[None,:,None]

    def response(photo):
        values = gaussian_filter1d(read(photo,strip),5,axis=0)
        high = gaussian_filter1d(values,16,axis=1)-gaussian_filter1d(values,2.5,axis=1)
        # Small lateral search. Strongest shadow corresponds to the
        # visible opening, not necessarily the lowest point in a trench.
        at = np.argmax(high-1.6*x*x,axis=1)
        peak = high[np.arange(len(at)),at]
        return x[at],peak,values

    obs = [response(a) for a in [film[0],film[1],chart]]
    dx,strong,values = obs[0]
    shift = gaussian_filter1d(np.clip(dx,-1.15,1.15)*ramp(8,22,strong),10)
    path += shift[:,None]*normal
    values = np.array([np.interp(x+t,x,line) for t,line in zip(shift,values)])
    average = np.median(values,axis=0)
    base = np.mean(average[(abs(x)>=2)&(abs(x)<=3.5)])
    width = np.sum((abs(x)<2)&(average<(base+average[len(x)//2])*.5))*.125
    checks = []
    for offset,confidence,_ in obs:
        good = confidence > 11.
        checks.append({'visible':round(float(good.mean()),3),'error_m_p50_p90':
                      np.percentile(abs(offset[good]-shift[good]),[50,90]).round(3).tolist() if good.any() else []})
    rim = (abs(x)>=2.25)&(abs(x)<=3.25)
    base = np.median(values[:,rim],axis=1)
    bottoms = np.median(values[:,abs(x)<.45],axis=1)
    contrast = np.maximum(0.,1.-bottoms/np.maximum(base,12.))
    response = gaussian_filter1d(contrast,4.)
    response = np.clip(response/max(.16,np.median(response)),.44,1.22)
    return path,s,float(width),response,checks


def profile(path,volume):
    tangent = np.gradient(path,axis=0)
    normal = tangent[:,::-1].copy()
    normal[:,0] *= -1
    normal /= np.linalg.norm(normal,axis=1)[:,None]
    x = np.arange(-10.,10.01,.5)
    rays = path[:,None,:]+normal[:,None,:]*x[None,:,None]
    weights = read(volume['weight'],rays)
    z = np.where(weights>.22,read(volume['delta'],rays),np.nan)
    valid = np.isfinite(z).sum(axis=0)
    heights = np.array([np.nanmedian(a) if count else 0. for a,count in zip(z.T,valid)])
    near = abs(x)<=1
    ref = (abs(x)>=5.5)&(abs(x)<=8)
    depth = np.median(heights[ref])-np.median(heights[near])
    return {'centre_support':round(float(np.nanmean(weights[:,near]>.22)),3),
            'median_drop_m':round(float(depth),3),
            'x_step_m':.5,'profile':heights.round(3).tolist()}


def relative_relief(volume):
    z,w = volume['delta'],volume['weight']
    # Trim failed correspondences relative to the local datum, separately
    # in each year, before measuring the 1–14 m band of relief.
    wsum = blur(w,7)
    local = blur(w*z,7)/np.maximum(wsum,.002)
    use = w*(1.-ramp(.9,1.8,abs(z-local)))
    fine = blur(use,1.35)
    coarse = blur(use,14)
    base = blur(use*z,14)/np.maximum(coarse,.001)
    correction = blur(use*z,1.35)/np.maximum(fine,.001)-base
    trust = ramp(.078,.38,fine)*ramp(.04,.18,coarse)
    return base,correction,trust


def tone(year,folder,points,relief):
    # Establish the parallax at the date of each photograph. The shared
    # component of the local contrast survives different exposures, cloud,
    # mowing patterns and film characteristics better than raw luminance.
    base,correction,trust = relief
    xyz = points.copy()
    xyz[:,:,2] += base+np.clip(correction*trust,-1,1)
    signal = []
    weights = []
    for k in KEYS[year]:
        if k == 2984:
            continue
        f = aligned(source(k,folder),xyz)
        detail = f-blur(f,8.)
        weight = ramp(.90,.995,blur((f>16).astype('f'),7.))
        signal.append(weight*detail/(4.+np.sqrt(blur(detail*detail,11))))
        weights.append(weight)
    return sum(signal)/np.maximum(sum(weights),.01)


def furrows(i,xy,film,chart,volumes):
    year = 83 if i==5 else 93
    path,s,width,response,checks = station(i,film[year],chart)
    profiles = {year:profile(path,volume) for year,volume in volumes.items()}
    dist,idx = cKDTree(path).query(xy.reshape(-1,2))
    dist,idx = dist.reshape(xy.shape[:2]),idx.reshape(xy.shape[:2])
    along = s[idx]
    weight = ramp(-1,3,np.minimum(along,s[-1]-along)-dist*.46)
    if i in CROSSINGS:
        span = np.linalg.norm(xy-CROSSINGS[i],axis=2)
        weight *= ramp(1.3,2.7,span)
    # The secondary stripe west of the upper drain is HIGHER in both
    # years. Keep the dark sward but never turn it into another ditch.
    if i == 4:
        depth = 0.
        weight *= .36+.49*ramp(55,140,along)
    else:
        # Use a conservative fraction of the newer median depression.
        # Filling, vegetation and slumping can obscure old cuts.
        drop = profiles[93]['median_drop_m']
        if i:
            drop = .5*(drop+profiles[83]['median_drop_m'])
        depth = float(np.clip(.91*drop,0.,.76))
    if i == 5:
        # The terminal part is a poorer stereo match. Fade before the
        # junction with the track and limit this estimate to a shallow cut.
        depth = min(depth,.47)
        weight *= .79*ramp(0.,5.,along)*(1.-ramp(78.,102.,along))
    if i == 0:
        weight *= 1.-.5*ramp(103.,122.,along)
    sigma = np.clip(width/2.355,.68,1.06)
    core = np.exp(-.5*(dist/sigma)**2)*weight
    bank = np.exp(-.5*((dist-2.38*sigma)/(1.09*sigma))**2)*weight
    # Cross sections constrain the median drop. The smooth sub-metre
    # cross section and the precise profile at a particular point are
    # estimates, not current bathymetry.
    height = depth*(.13*bank-core)
    # Modulate the optical opening using the measured variation along
    # each shadow, independently of the estimated physical cross section.
    if i == 4:
        height = .143*core
    spread = [1.49,1.29,.90,.88,.64,1.05][i]*sigma
    strength = [.72,1.04,.948,.921,.828,.81][i]
    core = np.exp(-.5*(dist/spread)**2)*weight*strength*response[idx]
    info = dict(length_m=float(s[-1]),dark_width_m=width,
                opening_depth_m=round(depth,3),profiles=profiles,
                checks=dict(zip([*KEYS[year],'ortho91'],checks)))
    return core,bank,height,weight*(1.-ramp(2,6,dist)),info


def footprint(e,n):
    # Fields persist across surveys even though cutting dates differ.
    # Use their common extent and the well-defined eastern field edge.
    border = np.array(PICKS[3][::-1]).T
    upper = np.interp(e,[-410,-330,-280,-238,-224],[1170,1190,1209,1180,1160])
    lower = np.interp(e,[-410,-325,-301,-260,-221,-209],[964,888,882,882,913,938])
    eastern = np.interp(n,border[1],border[0])
    sign = ramp(0.,12.,upper-n)*ramp(0.,10.,n-lower)*ramp(-4.,2.8,eastern-e)
    centre = np.interp(n,*np.array(PICKS[2][::-1]).T[::-1])
    outer = np.interp(n,*np.array(PICKS[1][::-1]).T[::-1])
    return sign*(.57+.35*ramp(-1,5,e-outer)-.18*ramp(-2,3,e-centre))


def pack(a):
    return base64.b64encode(zlib.compress(a.tobytes(),9)).decode('ascii')


def stones(folder,relief):
    e,n = grid(field_stones.BOUNDS,1./field_stones.SCALE)
    points = np.stack((e,n,Ground(True).height(e,n)),axis=-1)
    images = {}
    for year,(base,correction,trust) in relief.items():
        xyz = points.copy()
        xyz[:,:,2] += read(base+np.clip(correction*trust,-1.,1.),points)
        if year == 78:
            xyz[:,:,0] += .5
        for k in KEYS[year]:
            images[k] = aligned(source(k,folder),xyz)
    check = images.pop(2984)
    samples = field_stones.detect(points,images,KEYS[78][:-1])
    return samples,field_stones.check(samples,check)


def scars(folder,points,relief,bare):
    # Small torn lips on the drier slope are clearest in 1983. Require
    # agreement in both views, with an additional vote from another year.
    def dark(year,k):
        base,correction,trust = relief[year]
        xyz = points.copy()
        xyz[:,:,2] += base+np.clip(correction*trust,-.7,.7)
        if year == 78:
            xyz[:,:,0] += .5
        image = aligned(source(k,folder),xyz)
        local = blur(image,1.83)
        return (local-blur(image,.26))/(local+32)

    def spread(v):
        return cv2.dilate(v,np.ones((3,3),'u1'))

    a,b = [dark(83,k) for k in KEYS[83]]
    both = .5*(np.maximum(0.,np.minimum(a,spread(b)))+np.maximum(0.,np.minimum(b,spread(a))))
    repeat = np.maximum.reduce([spread(dark(93,3391)),spread(dark(93,3390)),spread(dark(78,2991))])
    observed = blur(ramp(.08,.32,both)*(.3+.7*ramp(.07,.185,repeat)),.295)
    e,n,h = points.transpose(2,0,1)
    observed *= ramp(-219,-206,e)*(1.-ramp(128.,146.,h))*(1.-ramp(-78.,-56.,e))
    observed *= ramp(801.,822.,n)*(1.-ramp(1390.,1424.,n))
    observed *= ramp(.16,.6,bare)
    return np.maximum(observed,.73*spread(observed))


def encode(tile,offsets,fields,use,outcrops,scar):
    w,t,r,b = tile
    crop = np.s_[(BOUNDS[1]-t)*2:(BOUNDS[1]-b)*2+1:2,(w-BOUNDS[0])*2:(r-BOUNDS[0])*2+1:2]
    e,n = grid(tile,1.)
    edge = np.minimum.reduce((e-w,r-e,t-n,n-b))
    dz = offsets[crop]*ramp(1.,6.,edge)
    height = np.round(dz*100).clip(-127,127).astype('i1')
    shade = []
    for j,field in enumerate(fields):
        signal = field[crop]*ramp(.01,10.,edge)
        if j == 3:
            signal = .32*ramp(1.,39.,edge)*use[crop]+.68*signal
        # Finest steps in the narrow openings, 5 bits for the surrounding
        # patches and 4 bits for the broad changes between fields.
        levels = [127,15,31,31][j]
        shade.append(np.rint(np.rint(np.clip(signal,0.,1.)*levels)*255./levels).astype('u1'))
    if tile == TILES[1]:
        field_stones.contacts(shade,tile,outcrops)
        signal = np.clip(1.24*scar[crop],0.,1.)
        signal *= 1.-ramp(.10,.42,shade[0]/255.)
        shade[2] = np.maximum(shade[2],np.rint(np.rint(signal*31.)*255/31.).astype('u1'))
        pale = np.maximum(0.,shade[3].astype(float)-83)
        shade[3] = np.rint(shade[3]-.76*pale*signal).astype('u1')
        for x,y,*_ in outcrops:
            shade[2][round(t-y),round(x-w)] = 248
    assert not height[[0,-1],:].any() and not height[:,[0,-1]].any()
    return dict(e=w,n=t,nx=height.shape[1],ny=height.shape[0],
                data=pack(np.stack((height.view('u1'),*shade))))


def rebuild(folder):
    cache = folder/'film'
    cache.mkdir(exist_ok=True,parents=True)
    original(3391,4100,cache)
    original(3390,4096,cache)
    original(950,5250,cache)
    original(949,4700,cache)
    e,n = grid(BOUNDS,.5)
    p = np.stack((e,n,Ground(True).height(e,n)),axis=-1)
    volumes = {year:survey(year,p,folder) for year in KEYS}
    rel = {year:relative_relief(v) for year,v in volumes.items()}
    film = {y:[aligned(source(k,folder),p) for k in KEYS[y]] for y in (83,93)}
    # Independent check, not a texture or a height input.
    with rio.open(Path(os.environ['I'])/'geo/19910722_centre_1m.tif') as src:
        chart = map_coordinates(src.read(1).astype('f'),[2399.5-n,699.5+e],order=1)

    cut,shoulder,wall,apron = np.zeros((4,*e.shape),'f')
    paths = []
    for i in range(len(PICKS)):
        c,b,h,near,info = furrows(i,p[:,:,:2],film,chart,volumes)
        paths.append(info)
        cut = np.maximum(cut,c)
        shoulder = np.maximum(shoulder,b)
        wall = np.where(abs(h)>abs(wall),h,wall)
        apron = np.maximum(apron,near)

    # 1978 is shifted approximately half a metre west of the more recent
    # pair on the natural slope, measured by matching 60 m patches. The
    # heavily managed fields do not share a stable inter-year signal.
    corrections,weights = [],[]
    for year in KEYS:
        _,local,weight = rel[year]
        if year == 78:
            local,weight = np.roll(local,-1,axis=1),np.roll(weight,-1,axis=1)
        corrections.append(local)
        weights.append(weight)
    numerator,denominator = np.zeros((2,*e.shape),'f')
    for i,j in combinations(range(3),2):
        a,b = corrections[i],corrections[j]
        pair = np.sqrt(weights[i]*weights[j])*(1.-ramp(.17,.52,abs(a-b)))
        numerator += pair*np.clip(.5*(a+b),-.59,.59)
        denominator += pair
    agreement = np.minimum(1.,denominator)
    measured = blur(numerator/np.maximum(denominator,1.),.86)
    bare = 1.-footprint(e,n)
    use = ramp(5.6,8.6,p[:,:,2])*(1.-ramp(128.,147.,p[:,:,2]))
    correction = use*(wall+measured*(1.-apron)*(.37+.62*bare))

    old = np.roll(tone(78,folder,p,rel[78]),-1,axis=1)
    newer = tone(93,folder,p,rel[93])
    middle = tone(83,folder,p,rel[83])
    shared = np.median(np.stack((old,middle,newer)),axis=0)
    contrast = blur(np.clip(.84*shared+.16*newer,-2.,2.),.45)
    patches = blur(np.clip(newer,-1.,1.),2.8)
    exposure = np.clip(-.46*contrast-.10*patches,0.,1.)
    hay = np.clip(.51*contrast+.13*patches,0.,1.)
    ley = (1.-bare)*(1.-.23*apron)*(1.+.21*patches)
    # Suppress transient detail near the cuts. The wider, paler shoulders
    # are kept separate from the exposed dark soil and green hay strips.
    soil = (exposure*(.41+.66*bare)*(1.-.74*apron)+.18*ramp(.065,.31,-measured))
    stubble = hay*(.47+.65*bare)*(1.-.72*apron)+shoulder*.365
    fields = [cut*use,ley*use,soil*use,stubble*use]
    outcrops,repeat = stones(folder,rel)
    scar = scars(folder,p,rel,bare)
    data = [encode(tile,correction,fields,use,outcrops,scar) for tile in TILES]
    asset = dict(source='Náttúrufræðistofnun, F16 (1978), H04 (1983) and M16 (1993), CC BY 4.0. Local relative heights and field cover estimates.',
                 url='https://www.natt.is/en/resources/open-data/aerial-photos',
                 tiles=data,stones=field_stones.encode(outcrops,pack))
    (folder/'swales.json').write_text(json.dumps(asset,ensure_ascii=False,separators=(',',':'))+'\n')

    inside = np.zeros_like(e,dtype=bool)
    for l,t,r,s in TILES:
        inside |= (e>=l)&(e<=r)&(n>=s)&(n<=t)
    v = volumes[78]
    good = inside & (use>.8) & (v['weight']>.26)
    matched = inside & (agreement>.3) & (use>.8) & (apron<.05)
    report = dict(planes=KEYS,traces=paths,inside_pixels=int(inside.sum()),stable=int(matched.sum()),
                  stones=repeat,
                  old_holdout=dict(id=2984,count=int(good.sum()),before=float(v['ref'][good].mean()),
                              raw_stereo=float(v['val'][good].mean())),
                  consensus=dict(correlation=float(np.corrcoef(corrections[1][matched],corrections[2][matched])[0,1]),
                                 relief_m_p10_50_90=np.percentile(measured[matched],[10,50,90]).round(3).tolist()))
    (folder/'swales-metrics.json').write_text(json.dumps(report,indent=2)+'\n')
    return report


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('output',type=Path)
    args = cli.parse_args()
    print(rebuild(args.output)['old_holdout'])

