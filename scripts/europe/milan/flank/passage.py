"""North gallery, east to west. Daniel Case DC54 and DC196. All measured
coordinates refer to the two source renditions before rescaling. Refit
and compare the two raking screens with the cold-start model, then check
the second row on the portrait plate. The verticals set roll. The nearly
parallel optical axes constrain the relative poses but NOT absolute height.

python passage.py [--source folder] [--stereo] [--plates folder]
Case54 occupies 3840 by 2820 pixels. Use the two files in passage.json.
"""
import json
from argparse import ArgumentParser
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from survey import here, orient, project, rotation
from summit import photo, back

obs = json.loads((here/'passage.json').read_text())
keys = ('DC54', 'DC196')
poses = [np.array(obs[k]['pose']) for k in keys]
datum = np.array([49.6, 32.625, -20.57])
# Heights and offsets follow the surveyed first terrace at 30.89 m,
# assuming an eye 1.735 m above the walk. Only relative heights can
# be inferred from the two photographs at this station.
bays = 9.6


def primary():
    lines = np.array(obs['DC54']['pilasters']).reshape(-1, 2, 2)
    def state(p):
        return np.r_[p[0], datum[1:], p[1:4], 8310, 1920, 1410, 0, 0]
    def err(p):
        v = state(p)
        direction = rotation(v[3:])[:, 0]
        vp = v[7:9] + v[6]*direction[:2]/direction[2]
        errors = [orient(v, lines, 1)/1.3, (p[:1]-59.2)/.315, p[4:]/.27]
        for i, (track, offset) in enumerate(obs['tracks']):
            # Wall, rail and jamb are parallel tracks, not coplanar.
            d = v[0]-datum[0]-offset+p[4+i]
            pts = np.arange(1, len(track))[:, None]
            q = vp + (np.array(track[0])-vp)*d/(d+bays*pts)
            errors.append((q-track[1:]).ravel()/(7 if i < 2 else 13))
        return np.concatenate(errors)
    sol = least_squares(err, [59.13, 1.83, 4.75, -87.3, 0., 0., 0.],
                        loss='soft_l1', f_scale=1.6, x_scale='jac')
    return state(sol.x)


def source(folder, key):
    info = obs[key]
    return photo(folder, info['file'], info['sha256'])


def links(folder):
    # The optical centres are only about 46 mm apart. Triangulated
    # depth is poorly conditioned. Use this to transfer orientation
    # instead, and check the second projection of the same nine roses.
    cv.setRNGSeed(0)
    sift = cv.SIFT_create(nOctaveLayers=3, contrastThreshold=.034, nfeatures=46000)
    out = []
    for key, f in zip(keys, (.91, .673)):
        image = cv.cvtColor(source(folder,key), cv.COLOR_BGR2GRAY)
        image = cv.resize(image, None, fx=f, fy=f, interpolation=cv.INTER_AREA)
        k, d = sift.detectAndCompute(image, None)
        out.append((np.array([i.pt for i in k])/f,d))
    (x,u),(y,v) = out
    matcher = cv.FlannBasedMatcher(dict(algorithm=1,trees=4),dict(checks=38))
    indices = np.array([(m.queryIdx,m.trainIdx) for m,n in matcher.knnMatch(u,v,k=2)
                        if m.distance < .74*n.distance])
    a, b = x[indices[:,0]], y[indices[:,1]]
    _, keep = cv.findFundamentalMat(a,b,cv.USAC_MAGSAC,1.36,.999,6000)
    return np.column_stack((a,b))[np.flatnonzero(keep)]

def classify(src):
 u,w=src.T
 # Sample evenly over the two main planes, away from the foreshortened edges.
 a=np.zeros_like(u)+np.nan
 a[(u<849)&(u>536)&(w>485)&(w<2400)]=.781
 a[(u>2380)&(w<450)]=.386
 a[(u>2650)&(w>2349)]=.201
 a[(u>1813)&(u<2450)&(w>610)&(w<1460)&(abs(w-.645*u+263)<84)]=-9.6+.184
 a[(u>1478)&(u<2200)&(w>700)&(w<1248)&(abs(w-.645*u+256)<64)]=-9.6+.184
 a[(u>1830)&(u<2166)&(w>2213)&(w<2500)]=-9.6+.21
 a[(u>940)&(u<1151)&(w>1187)&(w<2332)]=-9.6+.782
 # Farther repeated stone edges.
 a[(u>1236)&(u<1280)&(w>1620)&(w<2115)]=-19.2+.518
 return a
def rays(v,a):
 u=(a-v[7:9])/v[6]
 ss=(u**2).sum(-1,keepdims=True)
 u=u/(1.+ss*(v[9]+v[10]*ss))
 return np.concatenate((u,np.ones_like(u[...,:1])),-1)@rotation(v[3:])
def fit(v,s):
 a,b=s[:,:2],s[:,2:]
 X=classify(a)
 sel=np.isfinite(X)
 pts=back(v,a[sel],X[sel])
 sa=rays(v,a)
 seed=np.r_[9.48,0,.066,-1.,-1.1,-86.76,11458,1912,3024,0.,0.]
 scale=np.r_[.1,.048,.12,1.4,.9,.9,95,121,21,.06,.05]
 def loss(p):
  d=project(p,pts)-b[sel]
  u=rays(p,b)
  n=np.cross(sa,p[:3]-v[:3])
  e=(u*n).sum(-1)/np.linalg.norm(n,axis=1)
  return np.r_[(p-seed)/scale*3,(d/1.7).ravel(),e*p[6]]
 bounds = (seed-12*scale, seed+12*scale)
 q=least_squares(loss,seed,x_scale='jac',bounds=bounds,loss='soft_l1',f_scale=.95).x
 return q

def separate(v, q, matches):
    # Only compare distributions. With this short baseline, single
    # triangulated points are unreliable at this range. The outer band
    # includes the lower relief on the front edge of the pierced stone.
    first = rays(v, matches[:, :2])
    second = rays(q, matches[:, 2:])
    normal = np.cross(first, second)
    t = np.sum(np.cross(q[:3]-v[:3], second)*normal, axis=-1)/np.sum(normal**2, axis=-1)
    x = v[0]+first[:, 0]*t
    d = np.linalg.norm(matches[:, None, :2]-np.array(obs['ring1']), axis=-1).min(axis=1)
    for label, sample in [('core', x[d < 68]), ('rim', x[(d > 188) & (d < 242)])]:
        print('x distribution, m', label, len(sample), np.percentile(sample, [25, 50, 75]).round(3))


def refit(folder):
    matches = links(folder)
    v = primary()
    v[:3] -= datum
    q = fit(v, matches[::3])
    q[:3] += datum
    print('stereo inliers', len(matches), 'portrait pose', q.round(5))
    assert len(matches) > 7000
    separate(primary(), q, matches)
    return q


def camera(v, key):
    r = rotation(v[3:])
    size = np.array(obs[key]['size'])
    return dict(eye=list(v[:3].round(7)), target=list((v[:3]+13*r[2]).round(7)),
                fov=round(float(np.degrees(2*np.arctan(.5*size[1]/v[6]))), 6),
                up=list((-r[1]).round(7)), shift=list((.5-v[7:9]/size).round(7)))


def marks(near):
    r, y, step, drop = (21.955,34.77,.463,.326) if near else (20.257,35.961,.462,.317)
    ind = np.arange(3 if near else 9)
    return np.array([(50.185 if near else 40.585,y-i*drop,-r-i*step) for i in ind])


def check(pose):
    errors=[]
    for i, key in enumerate(('ring1','ring2','ring3')):
        near = i == 0
        v = pose[int(i==2)]
        xy = np.array(obs[key])
        rad = marks(near)
        d = back(v,xy,rad[:,0])
        print(key, len(xy), 'start and pitch, y / z',
              np.polyfit(np.arange(len(d)), d[:,1:], 1).round(4))
        delta = np.linalg.norm(project(v,rad)-xy,axis=1)
        err = np.sqrt((delta**2).mean())
        print(key, 'RMS, raw pixels', err.round(3), 'max',delta.max().round(3))
        errors.append(err)
        assert err < 4.
    for i,key in enumerate(('eye1','eye2')):
        p = back(pose[0], obs[key],49.761-i*bays)
        print(key,'curl pivot estimate, m', (p.mean(0)-[.161,-.65606*.255,.75471*.255]).round(4))
    g = back(pose[0],obs['sign'],50.46)
    print('plate centre, m',g.mean(0).round(4),'width, height',np.ptp(g,0)[[2,1]].round(4))
    assert np.max(abs(g.mean(0)-[50.46,33.457,-19.222]))<.005


def plates(v, folder, out):
    out.mkdir(parents=True, exist_ok=True)
    for cam,key in zip(v,keys):
        size = np.array(obs[key]['size'])
        w,h = obs[key]['work']
        xy = np.mgrid[:h,:w][::-1].transpose(1,2,0)
        uv = (xy+.5)*size/[w,h]-.5
        r = np.concatenate(((uv-cam[7:9])/cam[6], np.ones((h,w,1))), -1)
        q = project(cam,cam[:3]+r@rotation(cam[3:]))
        print(key,json.dumps(camera(cam,key)))
        plate = cv.remap(source(folder,key),np.float32(q),None,cv.INTER_AREA,
                         borderMode=cv.BORDER_REPLICATE)
        model = camera(cam, key)
        model['frame'] = [w, h]
        dx, dy = model['shift']
        model.update(hShift=dx*2, shift=dy*2)
        (out/(key+'.json')).write_text(json.dumps(model)+'\n')
        if not cv.imwrite(str(out/(key+'.jpg')),plate,[cv.IMWRITE_JPEG_QUALITY,96]):
            raise IOError(out)


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--source',type=Path)
    parser.add_argument('--plates',type=Path)
    parser.add_argument('--stereo',action='store_true')
    args=parser.parse_args()
    if (args.stereo or args.plates) and not args.source:
        parser.error('provide --source')
    est = primary()
    assert np.max(abs(est-poses[0])) < .001
    check([est, refit(args.source) if args.stereo else poses[1]])
    if args.plates:
        plates(poses,args.source,args.plates)
