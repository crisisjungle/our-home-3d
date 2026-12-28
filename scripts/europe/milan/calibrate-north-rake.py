"""Refit FMc (Moser, Dachaufgang c, 4128 x 3096, CC BY-SA 4.0).

The original 39 axis observations remain in calibrate-screens.py.
Here a second set reads the front edges at seven actual depths. The
four midpoints on each flat run and alternating centres on the right
rake constrain a shared mitre. The remaining centres compare candidate
counts. They are not an independent test after choosing 19.

All image residuals use a 1440 x 1080 frame unless stated otherwise.
The stored 65 segments are sufficient to repeat the solve offline.
Supply --original to check their provenance. No files are overwritten.
"""
import argparse
from hashlib import sha256
import importlib
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
GUIDE = json.loads((HERE/'north-fit.json').read_text())
BAY = json.loads((HERE.parents[2]/'web/europe/milan/north-bay.json').read_text())
screen = importlib.import_module('calibrate-screens')
common = importlib.import_module('calibrate-terrace-rake')
SCALE = 1440/4128
OLD = common.NORTH
SILL = np.array([64, 25.835, -29.791])
legacy = screen.survey(2)
old_xyz, old_xy = legacy[:, :3]+SILL, legacy[:, 3:]*1.5
far_xyz = np.array([xyz for xyz, _ in screen.CORNERS[2]])
far_xy = np.array([xy for _, xy in screen.CORNERS[2]])*1.5
rake = common.EDGES[0][2]
bedding = np.asarray(common.EDGES[0][3])
flats = {
    1: (np.array([[466,303],[422,258],[383,221],[351,189]])+[2830,940])*SCALE,
    -1: (np.array([[330,207],[432,172],[522,142],[603,110]])+[0,968])*SCALE
}
left_rake = (np.array([[223,192],[89,117]])+[0,968])*SCALE
contour = np.array([[1114,795],[1120,747],[1133,689],[1146,630],[1165,570],
                    [1183,527],[1204,487],[1237,449],[1278,412],[1327,378],[1375,359]])
lamps = np.array([[1604,1175],[1764,1193],[205,1102],[59,1094]])*(2*SCALE)
gate_xy = np.array([[1733,1966],[1737,2096],[1738,2152],
                    [2031.5,1973],[2029,2109],[2030,2165]])*SCALE
gate_xyz = np.stack(np.broadcast_arrays(64+np.repeat([-.637,.637],3),
                   25.835+np.tile([3.126,2.438,2.175],2), -29.741),1)
niche = np.array([[1525,1008],[1542,837],[1547,697]])*(2*SCALE)


def strip(xs, ys, depth, height, sigma):
    xy = (np.column_stack((xs,ys))*2+[810,2110 if height<3 else 1220])*SCALE
    axis = np.arange(len(xs))*1.274-(len(xs)-1)*.637
    xyz = np.stack(np.broadcast_arrays(axis,height,depth),1)
    return np.c_[xyz+SILL,xy,np.broadcast_to(sigma,(len(xs),2))]


edges = np.vstack([
    strip([124,258,392,537,682,836,999],[214,221,228,236,244,256,265],.206,.139,[10,6]),
    strip([107,249,391,537,684,832,992],[111,119,126,134,141,149,157],.232,1.17,[6,4]),
    strip([103,245,389,536,680,831,988],[28,34,42,49,57,66,75],.217,1.962,[7,5]),
    strip([171,322,459,603,759,914],[333,337,343,351,367,377],.051,3.323,[7,8]),
    strip([149,305,456,610,759,919],[257,259,268,276,282,287],.149,3.955,[7,6]),
    strip([146,299,453,611,764,927],[190,196,203,208,215,220],.184,4.543,[4,5]),
    strip([136,295,449,608,766,930],[95,96,93,96,105,111],0,5.376,[3.6,4])
])


def verify(path):
    import cv2 as cv
    from scipy.spatial import cKDTree
    assert sha256(path.read_bytes()).hexdigest() == 'aedb61df28c2288e9a83cde26207404e641e20e1a9de7cd269efd99aaad50246'
    pixels = cv.cvtColor(cv.imread(str(path)), cv.COLOR_BGR2GRAY)
    lines = cv.createLineSegmentDetector(0,.76,.5,2.,13.).detect(pixels)[0]
    index = cKDTree(lines.reshape(-1,4)/4128*1440)
    delta, _ = index.query(np.vstack(list(GUIDE['features'].values())))
    print('Source lines', len(delta), 'max L2 endpoint error', delta.max())
    assert delta.max() < .02


def project(p, xyz):
    v = (xyz-p[:3]) @ screen.rotation(p).T
    return p[7:9]+v[..., :2]*p[6]/v[..., 2:]


def wall(side, u, y, depth=0):
    return np.stack(np.broadcast_arrays(64+side*(4.8-depth),25.36+y,u-31.18),-1)


def lines(p):
    ray = screen.rotation(p).T
    vanishing = ray[:,:2]*p[6]/ray[:,2:]+p[7:9]
    for i, axis in enumerate('XYZ'):
        a,b = np.split(np.array(GUIDE['features'][axis]),2,axis=1)
        v = vanishing[i]-(a+b)*.5
        yield (v*(b-a)[:,::-1]*[-1,1]).sum(1)/np.linalg.norm(v,axis=1)


def lights(side, params, count):
    start, cap, rise, depth, adjust = params
    c = 1/np.hypot(1,rise)
    s,t = rise*c,np.tan(.5*np.arctan(rise))
    pitch = ((common.STOP-start)/c-.047*t)/(count+.461*t)
    h = .461*pitch+.047
    level = (np.arange(4)+.5)*(pitch+adjust)
    run = (np.arange(8 if side>0 else 2)+.5)*pitch+h*t
    return (wall(side,start-h*t-level,cap+h,depth),
            wall(side,start+run*c-s*h,cap+run*s+c*h,depth))


def separation(points, path):
    a,b = path[:-1],np.diff(path,axis=0)
    v = points[:,None,:]-a
    ratio = np.sum(v*b,axis=-1)/np.sum(b*b,axis=-1)
    q = v-np.clip(ratio,0,1)[:,:,None]*b
    sense = np.where((q*b[:,::-1]*[-1,1]).sum(-1)>=0,1,-1)
    d = np.linalg.norm(q,axis=-1)
    return (d*sense)[np.arange(len(points)),d.argmin(axis=1)]


def bezier(a,b,c,d,n):
    t = np.linspace(0,1,n+1)[:,None]
    s = 1-t
    return s**3*a+3*s*s*t*b+3*s*t*t*c+t**3*d


def arris(z):
    foot,cap,rise = z[9:12]
    bed,grade,mid = z[17:20]
    offset,q,h = z[23:26]
    u,v = np.vstack((bezier([0,0],[0,.618],[.027,h],[q,h],19),
                      bezier([q,h],[.705,h],[.837,h-.011],[.993,.883],7)[1:])).T
    x = u*(mid-.532-foot-offset)+foot+offset
    base = bed+grade*(x-foot)
    y = base+v*(cap+rise*(x-foot)-.308-base)
    dx,dy = np.gradient(x),np.gradient(y)
    t = .023/np.hypot(dx,dy)
    return wall(1,x+t*dy,y-t*dx,.22)


# Three nuisance terms permit a small movement of the screen during
# fitting. The axes are fixed in the game and when reporting errors.
start = np.array([65.2,34.88,-19.41,.29,-.1,0.,1090.,726.,570.])
scale = [.82,.72,.39,.09,.12,.018,134.,66.,102.]
first = np.r_[start,common.WALL[:3],.04,0,1,1,0]
# The four lamps below are only coarse anchors. Their individual sizes,
# centres and bearings were refined afterwards in lower-gallery.js.
second = np.r_[3.06508,.65725,7.69536,.4,.36,.421,0,.492,.962,2.64,4.294,.585]
prior = [.15,.04,.21,.26,.055,.06,.089,.059,.025,.16,.15,.079]


def objective(z, count):
    p = z[:9]
    vx,vy,vz = lines(p)
    sx,sy,dz = z[14:17]
    xyz = (edges[:,:3]-SILL)*[sx,sy,1]+SILL+[0,0,dz]
    residual = (project(p,xyz)-edges[:,3:5])/edges[:,5:7]
    shape = (z[9:17]-np.r_[common.WALL[:3],.046,0,1,1,0])/[.15,.14,.029,.07,.032,.006,.009,.044]
    shape[-3:] *= 100.
    terms = [(p-start)/scale, [(p[1]-35.036)/.172,(p[2]-OLD[0][2])/.015],
             (project(p,far_xyz)-far_xy).ravel()/35., shape, vx/1.12, vy/.62, vz/1.77,
             residual.ravel(), (project(p,old_xyz)-old_xy).ravel()/10.]
    for side in [1,-1]:
        level, slope = lights(side,z[9:14],count)
        terms.append((project(p,level)-flats[side]).ravel()/(2.5*1.34))
        if side > 0:
            terms.append((project(p,slope[::2])-rake[::2]).ravel()/2.5)
    if len(z) == 17:
        return np.concatenate(terms)
    foot = z[9]
    bed,grade,_,offset,h,d = z[17:23]
    axis,sole,depth = z[26:29]
    sill = np.array([foot-.981,8.68])
    cover = wall(1,sill,bed+grade*(sill-foot)+.044,.421)
    plinth = wall(1,axis,sole+np.array([0,1.255,1.956]),depth+np.array([.061,.061,.011]))
    feet = wall(np.array([1,1,-1,-1]),foot+offset,bed+grade*offset+h,np.array([d,-d,d,-d]))
    terms.extend([(z[17:]-second)/prior, separation(bedding,project(p,cover))/3.45,
                  separation(contour,project(p,arris(z)))/5.71,
                  (project(p,gate_xyz)-gate_xy).ravel()/np.tile([2.35,5.8],6),
                  (project(p,plinth)-niche).ravel()/6.2, (project(p,feet)-lamps).ravel()/6.66])
    return np.concatenate(terms)


def fit(count):
    opts = dict(args=(count,), x_scale='jac', loss='soft_l1')
    init = least_squares(objective,first,f_scale=1.8,max_nfev=80,**opts)
    result = least_squares(objective,np.r_[init.x,second],f_scale=1.5,max_nfev=50,**opts)
    return result.x


def rms(delta):
    return np.sqrt(np.mean(np.sum(delta**2,axis=-1)))


def report(p, wall_data, n):
    print('Legacy axes, stepped edges and distant corners (px)')
    for xyz, marks in [(old_xyz,old_xy),(edges[:,:3],edges[:,3:5]),(far_xyz,far_xy)]:
        delta = project(p,xyz)-marks
        print(f'  {len(marks)}: RMS {rms(delta):.3f}, max {np.linalg.norm(delta,axis=-1).max():.3f}')
    for side in [1,-1]:
        level, slope = lights(side,wall_data,n)
        a = rms(project(p,level)-flats[side])
        b = rms(project(p,slope)-(rake if side>0 else left_rake))
        print(f'  side {side}: level RMS {a:.2f}, rake RMS {b:.2f}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--original', type=Path)
    options = parser.parse_args()
    if options.original:
        verify(options.original)
    eye, rot, f, principal = OLD
    p = np.r_[eye,np.arcsin(-rot[2,1]),np.arctan2(rot[2,0],-rot[2,2]),np.arctan2(rot[0,1],-rot[1,1]),f,principal]
    report(p, np.r_[common.WALL[:3],0,0], 21)
    trials = {}
    for n in [18,19,20,21]:
        z = fit(n)
        right = lights(1,z[9:14],n)[1]
        left = lights(-1,z[9:14],n)[1]
        test = (project(z,right)-rake)[1::2]
        trials[n] = rms(test)
        print(f'{n}: alternating right RMS {rms(test):.3f}, two left {rms(project(z,left)-left_rake):.3f}')
        if n == BAY['count']:
            chosen = z
    assert min(trials, key=trials.get) == BAY['count']
    np.testing.assert_allclose(chosen[:9], GUIDE['camera'], atol=.0002, rtol=1e-6)
    profile = np.r_[*[BAY[k] for k in ('foot','cap','rise','offset','adjust','bed','grade','mid','opening')],BAY['crown']]
    np.testing.assert_allclose(np.r_[chosen[9:14],chosen[17:20],chosen[23:26]], profile, atol=.00001)
    report(np.array(GUIDE['camera']), profile[:5], BAY['count'])
    print('Stored camera and profile match.')
    assert json.loads((HERE/'lowerGallery.json').read_text())[1] == screen.north_pose()


if __name__ == '__main__':
    main()
