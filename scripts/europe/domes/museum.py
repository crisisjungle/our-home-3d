"""Prague museum 74591, beside the southern edge of the composite Florence.

The museum's complete 2009 measured roof stays in Prague coordinates until
the rigid translation used on the composite map. The primary image is from
the municipal summer ortho zip sheets already used by prague/build.py.
IPR historical flights 64 and 132 are for checking changes, not distributed.
"""
from argparse import ArgumentParser
from pathlib import Path
import hashlib
import json
import os
import struct
import sys
import urllib.parse
import urllib.request
import zlib
import cv2 as cv
import numpy as np
from scipy.optimize import least_squares
from scipy.signal import find_peaks

from atrium import CACHE,HERE,SERVER,WEB
sys.path.insert(0,str(HERE.parent/'prague'))
from ortho import mosaic
from survey import TO_GRID,convert

MOSAIC = CACHE.parents[2]/'prague'
GRID = (-743190,-1042771,-743040,-1042621)
FLIGHTS = {64:'d16773b674d2dc8287490e3c0bdc759424c5c9e3c29c4d22ac70d1f2ebe9a587',
           132:'030e424104cfe121f99b89658fa6df7af9f336ca6523e04c4665a61f4c6b37d0'}
ORIGIN = [354.3,-422.6]
AXES = np.array([[-.246,-.969],[.969,-.246]])
# Index in the coordinate-sorted list of upper vertices of 74591.
# Rectified IPR summer sheet, columns then rows at 0.05 m / pixel.
MARKS = {
    0:[1837,970],1:[1628,971],4:[1706,932],5:[1135,994],10:[1057,977],
    11:[853,995],15:[891,975],23:[966,905],24:[1377,772],27:[1705,666],
    34:[1854,550],35:[156,955],37:[1630,545],39:[238,916],45:[967,689],
    46:[582,762],49:[236,835],54:[1059,597],58:[896,594],68:[156,706],
    72:[231,704],78:[342,542],
}
TEST = [1,15,23,24,35,72]
# Only the thirteen frames clearly present on both summer and 2018
# flights. These are actual summer pixels, not a synthesised lattice.
LIGHTS = [(469.5,640),(540.5,641),(611,641.5),(682,641.5),(752.5,643),(823.5,644.5),
          (1166.5,650),(1240,648.5),(1308.5,650.5),(1380.5,653),(1450,654.5),
          (1523.5,651.5),(1593.5,653.5)]
ARCHIVE = [(214,293),(270,293),(326,295),(381,294.5),(436,295),(487,294.5),
           (760,299.5),(816,299.5),(872,300),(926,302),(982,302),(1037,303),(1092,308)]
# Roof outlet centre, horizontal span in pixels, visible number of holes.
OUTLETS = [(257,767,31,2),(332,768,18,1),(502,765,35,3),(685,766,19,1),
           (805,768,25,2),(1288,774,18,1),(1440,774,18,1),(1626,779,18,1)]


def data():
    raw = zlib.decompress((WEB/'prague/data/city.bin').read_bytes())
    size = struct.unpack_from('<I',raw)[0]
    metadata = json.loads(raw[4:4+size])
    base = (size+7)&~3
    owner = metadata['features'].index(['74591','200908','7-1'])
    m = metadata['meshes']['roofs']
    read = lambda k,d,n:np.frombuffer(raw,d,n,base+m[k])
    ids = read('owner','<u2',m['length']//3)
    faces = read('ind','<u4',m['length']).cumsum(dtype='uint32').reshape(-1,3)
    xyz = read('pos','<i2',m['count']*3).reshape(3,-1).cumsum(axis=1).astype('<i2').T
    xyz = xyz/[m['scale'],100,m['scale']]
    shape = xyz[faces[ids==owner]]
    upper = shape[shape[:,:,1].min(axis=1)>24]
    vertices = np.unique(shape.reshape(-1,3),axis=0)
    vertices = vertices[vertices[:,1]>24]
    indices = np.argmin(np.linalg.norm(upper[:,:,None,:]-vertices,axis=-1),axis=-1)
    assert np.max(np.abs(vertices[indices]-upper))<1.e-6
    assert len(vertices)==79 and vertices[72,1]==44.01
    m = metadata['foliage']
    cloud = read('pos','<i2',3*m['count']).reshape(3,-1).T/[1,100,1]
    return owner,vertices,indices,cloud


def archive(folder,fetch):
    v,u = np.mgrid[-34:7:.064,-4:97:.064]
    x,z = ORIGIN[0]-.246*u-.969*v,ORIGIN[1]+.969*u-.246*v
    a,b = convert(x,z,TO_GRID)
    for layer,digest in FLIGHTS.items():
        image = folder/f'upm{layer}.jpg'
        if not image.exists() and fetch:
            params = dict(bbox=','.join(map(str,GRID)),bboxSR=5514,imageSR=5514,
                          size='1800,1800',format='jpg',f='image',layers='show:'+str(layer))
            with urllib.request.urlopen(SERVER+'?'+urllib.parse.urlencode(params),timeout=35) as req:
                raw = req.read()
                if raw.startswith(b'\xff\xd8'):
                    image.write_bytes(raw)
        if hashlib.sha256(image.read_bytes()).hexdigest()!=digest:
            raise RuntimeError('Check the revised IPR flight before remeasuring')
        pic = cv.remap(cv.imread(str(image)),np.float32((a-GRID[0])*12-.5),
                       np.float32((GRID[3]-b)*12-.5),cv.INTER_CUBIC)
        if fetch:
            cv.imwrite(str(folder/f'upmd{layer}.jpg'),pic)
    # An independent flight checks the spacing and count, not the
    # apparent shade of the opening or its current state.
    train = np.arange(0,13,2)
    test = np.arange(1,13,2)
    complex_form = lambda p:np.array([u+1j*v for u,v in p])
    a,b = complex_form(ARCHIVE),complex_form(LIGHTS)
    h = np.stack([a,np.ones(len(a))],axis=1)
    solution = np.linalg.lstsq(h[train],b[train],rcond=None)[0]
    err = np.abs(h@solution-b)
    print('2018 -> summer skylights (7 adjusted / 6 held out), rms %.2f / %.2f px, max %.2f px'%(
        rms(err[train]),rms(err[test]),max(err[test])))
    assert max(err[test])<9


def summer(cache):
    old = Path.cwd()
    try:
        os.chdir(cache)
        raw,valid = mosaic([308,-444,406,-314],.05,1)
    finally:
        os.chdir(old)
    assert valid.mean()>.999
    v,u = np.mgrid[-43:14:.05,-14:94:.05]
    x,z = ORIGIN[0]-.246*u-.969*v,ORIGIN[1]+.969*u-.246*v
    frame = cv.remap(raw,np.float32((x-308)/.05-.5),np.float32((z+444)/.05-.5),cv.INTER_CUBIC)
    assert frame.shape==(1140,2160,3)
    return frame


def rms(x):
    return np.sqrt(np.mean(x**2))


def match(vertices):
    # The raw JGW plane is correct on the ground. The rooftop is offset
    # by its relief relative to the camera. Fit a local affine camera
    # with height; reserve six features before applying edge corrections.
    p = np.c_[(vertices[:,[0,2]]-ORIGIN)@AXES,vertices[:,1],np.ones(len(vertices))]
    training = [i for i in MARKS if i not in TEST]
    def transform(a):
        return p@np.array(a).reshape(2,4).T
    def residual(a):
        return (transform(a)[training]-[MARKS[j] for j in training]).ravel()
    fit = least_squares(residual,[20,0,-4.4,304,0,20,3.2,840],loss='soft_l1',f_scale=3)
    pixels = transform(fit.x)
    errors = lambda l:np.linalg.norm(pixels[l]-[MARKS[j] for j in l],axis=1)
    print('IPR 74591 affine (16 adjusted / 6 held out) rms %.2f / %.2f px, held-out max %.2f px'%(
          rms(errors(training)),rms(errors(TEST)),max(errors(TEST))))
    assert rms(errors(TEST))<16
    return pixels,fit.x[[2,6]]


def folds(vertices,indices):
    # The hip has two long sides and two shorter end slopes above y=38.
    # Use the existing 22 cm projection to measure seam phase independently
    # of the closer summer aerial. Its rectification is at 6.4 cm/px.
    v,u = np.mgrid[-34:7:.064,-4:97:.064]
    x,z = ORIGIN[0]-.246*u-.969*v,ORIGIN[1]+.969*u-.246*v
    source = cv.imread(str(WEB/'prague/data/map1.webp'))
    photo = cv.remap(source,np.float32((x+450.56)/.22-.5),
                     np.float32((z+822.12)/.22-.5),cv.INTER_CUBIC)
    profile = cv.cvtColor(photo,cv.COLOR_BGR2GRAY)[218:483,764:776].mean(axis=1)
    peaks = find_peaks(-profile,distance=7,prominence=4)[0]+218
    marks = peaks[(peaks>=232)&(peaks<=479)]
    assert len(marks)==28
    stations = np.arange(len(marks))
    spacing,zero = np.polyfit(stations,marks,1)
    delta = marks-spacing*stations-zero
    print('Central pavilion, 28 observed pitches %.4f m in plan, residual rms %.3f px'%(spacing*.064,rms(delta)))
    assert rms(delta)<.62
    xy = ((vertices[:,[0,2]]-ORIGIN)@AXES+[4,34])/.064
    result = []
    for f in indices:
        if vertices[f,1].min()<38.35 or xy[f,0].min()<640 or xy[f,0].max()>797:
            continue
        if abs(cv.contourArea(np.float32(xy[f])))<1000:
            continue
        # At the two end slopes, the standing seams turn through 90°.
        axis = 0 if np.ptp(xy[f,0])>95 else 1
        positions = (np.array([669,678,688,697,705,715,725,733,742,751,762,773])
                     if axis==0 else zero+spacing*np.arange(-1,31))
        for t in positions:
            ends = []
            for a,b in zip(f,np.roll(f,-1)):
                j,k = xy[[a,b],axis]
                if (j<t)==(k<t):
                    continue
                ends.append(vertices[a]+(vertices[b]-vertices[a])*(t-j)/(k-j))
            if len(ends)==2 and np.linalg.norm(ends[0]-ends[1])>.045:
                result.append(np.round(ends,4).tolist())
    return result

# Projections of the isolated groups above the museum garden, taken from
# the IPR canopy points. The second centre avoids the final line of Via dei
# Calzaiuoli. These are estimates of support axes, not a census of trees.
SUPPORTS = [[386.2,-406.7],[398.1,-405.1],[383.2,-389.4],[389.7,-382.1],
            [368.3,-361.8],[393.2,-360.7],[377.,-346.5],[386.7,-327.1],
            [411.,-364.],[411.,-335.4],[425.,-341.7],[336.,-323.2]]


def branches(points):
    points = points[(points[:,0]>322)&(points[:,0]<436)&(points[:,2]>=-410)&(points[:,2]<-313)]
    dx = points[:,0,None]-np.array(SUPPORTS)[:,0]
    dz = points[:,2,None]-np.array(SUPPORTS)[:,1]
    dist = np.hypot(dx,dz)
    nearest = dist.argmin(axis=1)
    roots = []
    for j,root in enumerate(SUPPORTS):
        idx = np.flatnonzero((nearest==j)&(dist[:,j]<8.6))
        a = np.arctan2(dz[idx,j],dx[idx,j])
        radius = dist[idx,j]
        # Select actual branch tips near the lower envelope of the
        # canopy, up to one outer point in each of nine sectors.
        target = np.percentile(radius,76)
        merit = abs(radius-target)+abs(points[idx,1]-np.median(points[idx,1]))*.32
        bins = np.floor((a/np.pi+1)*4.5)
        tips = [idx[np.argmin(np.where(bins==k,merit,np.inf))] for k in np.unique(bins)]
        middle = idx[np.argmin(radius)]
        roots.append(dict(root=root,stem=points[middle].tolist(),tips=points[tips].tolist()))
    print('Approximate supports',len(roots),'measured lateral canopy points',sum(len(r['tips']) for r in roots))
    return roots


def surveyed_outlets(owner,estimates):
    # The existing relief pass fitted four of these on the north wing.
    # Keep its measured height, position, texture and dimensions. Add
    # only the visible upper rim and apertures there, never a second box.
    raw = zlib.decompress((WEB/'fabric/attics.bin').read_bytes())
    count,items,_ = struct.unpack_from('<III',raw)
    at = 12+10*count
    pos = np.frombuffer(raw,'<i2',count*5,12).reshape(5,-1)
    points = pos.cumsum(axis=1).astype('<i2').T[:,:3]/[25,100,25]
    owners = np.frombuffer(raw,'<u2',items//3,at)
    indices = np.frombuffer(raw,'<i4',items,at+owners.nbytes).cumsum().reshape(-1,3)
    vertices = np.unique(points[indices[owners==owner]].reshape(-1,3),axis=0)
    from scipy.cluster.hierarchy import fclusterdata
    cluster = fclusterdata(vertices[:,[0,2]],2.1,'distance')
    assert len(np.unique(cluster))==4
    axes = np.array([[-.2562358,-.9666143],[.9666143,-.2562358]])
    errors = []
    locations = np.array(estimates)[:,[0,2]]
    for group in np.unique(cluster):
        pts = vertices[cluster==group]
        center = pts[:,[0,2]].mean(axis=0)
        dist = np.linalg.norm(locations-center,axis=1)
        j = int(dist.argmin())
        assert 1<=j<=4 and dist[j]<.37
        errors.append(dist[j])
        w,d = np.ptp(pts[:,[0,2]]@axes,axis=0)
        estimates[j] = [round(center[0],4),round(float(pts[:,1].max()),4),
                        round(center[1],4),round(w+.056,4),0,estimates[j][-1],round(d+.054,4)]
    print('Four existing IPR fits, plan separation rms %.3f / max %.3f m'%(rms(np.array(errors)),max(errors)))
    return estimates


def recipe(folder,source,fetch):
    owner,points,faces,cloud = data()
    archive(folder,fetch)
    aerial = summer(source)
    uv,height_shift = match(points)
    # Keep the independent residuals above separate from the final UV
    # mesh, which pins every visible eave and ridge to its recorded mark.
    for j,location in MARKS.items():
        uv[j] = location
    # Top and bottom of the two visible hipped vents are distinct. Do
    # not stretch the whole adjoining pitch over their upper rectangles.
    for j,location in {
        52:[550,740],48:[614,742],41:[613,790],44:[551,790],
        30:[1345,748],26:[1407,749],18:[1407,795],22:[1344,793],
        12:[846,958],28:[379,954],6:[1147,964],36:[1628,556],
        71:[873,506],59:[1144,512],55:[1143,554],65:[865,544],
    }.items():
        uv[j] = location
    photo = uv[faces]
    hull = np.zeros(aerial.shape[:2],'u1')
    for f in photo:
        cv.fillConvexPoly(hull,np.int32(np.rint(f)),255)
    x,y,w,h = cv.boundingRect(hull)
    box = [x-10,y-10,w+20,h+20]
    l,t,w,h = box
    aerial[cv.dilate(hull,np.ones((17,17),'u1'))==0] = [85,81,75]
    patch = aerial[t:t+h,l:l+w]
    assert patch.shape==(h,w,3)
    ok,buf = cv.imencode('.webp',patch,[cv.IMWRITE_WEBP_QUALITY,94])
    assert ok
    if fetch:
        chart = aerial.copy()
        for j in MARKS:
            pos = np.int32(np.rint(uv[j]))
            cv.drawMarker(chart,pos,(62,212,255) if j not in TEST else (255,149,34),markerSize=11)
        for u,v in LIGHTS:
            cv.rectangle(chart,(int(u)-9,int(v)-33),(int(u)+9,int(v)+33),(199,246,58),1)
        for u,v,width,_ in OUTLETS:
            cv.circle(chart,(u,v),width//2,(255,133,224),1)
        cv.imwrite(str(folder/'museum-registration.jpg'),chart[t:t+h,l:l+w])
    def project(q):
        # Invert the projection on the real triangular survey surfaces.
        q = np.array(q,dtype=float)
        candidates = []
        for f,tri in zip(faces,photo):
            a,b,c = tri
            if not (np.all(tri.min(0)-.05<=q) and np.all(tri.max(0)+.05>=q)):
                continue
            basis = np.stack([a-c,b-c],1)
            if abs(np.linalg.det(basis))<1.e-5:
                continue
            u,v = np.linalg.solve(basis,q-c)
            if min(u,v,1-u-v)<-.0001:
                continue
            candidates.append(np.array([u,v,1-u-v])@points[f])
        if not candidates:
            raise ValueError(f'IPR: feature outside its pitch {q}')
        return max(candidates,key=lambda p:p[1])
    frame = lambda p:np.round((p-[l-.5,t-.5])/[w,h],8).tolist()
    lights = []
    for u,v in LIGHTS:
        corners = []
        for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            q = np.array([u+8.8*a-2.95*b,v+32.25*b+.17*a])
            corners.append([*np.round(project(q),5).tolist(),*frame(q)])
        lights.append(corners)
    # Estimate only the outlet thicknesses and heights from their shadows.
    outlets = []
    for u,v,width,holes in OUTLETS:
        rise = 1.06 if holes==1 else 1.26
        at = project(np.array([u,v])-height_shift*rise)
        outlets.append([*np.round(at,5).tolist(),round(width*.05,3),rise,holes])
    coords = [list(p)+frame(q) for p,q in zip(points.tolist(),uv)]
    assert all(0<x<1 and 0<y<1 for *_,x,y in coords)
    obj = dict(owner=owner,vertices=coords,lights=lights,stacks=surveyed_outlets(owner,outlets),
               seams=folds(points,faces),branches=branches(cloud))
    print('Registered museum crop',w,h,len(buf),'bytes. Lights',len(lights),
          'stacks',len(outlets),'seam runs',len(obj['seams']))
    return obj,buf.tobytes()


if __name__=='__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--cache',type=Path,default=CACHE)
    cli.add_argument('--sheets',type=Path,default=MOSAIC)
    cli.add_argument('--archive',action='store_true')
    cli.add_argument('--write',action='store_true')
    options = cli.parse_args()
    options.cache.mkdir(exist_ok=True,parents=True)
    data,picture = recipe(options.cache,options.sheets,options.archive)
    target = WEB/'place/museum.json'
    if options.write:
        target.write_text(json.dumps(data,separators=(',',':'))+'\n')
        target.with_suffix('.webp').write_bytes(picture)
    assert data==json.loads(target.read_text())
    assert picture==target.with_suffix('.webp').read_bytes()
