"""Local section checks on G12/G17, using the unmodified full-view cameras.

Run west-aisle-fit.py --views FULL first, then west-aisle-profile.py FULL
[--plates DIR --render BEFORE --render AFTER]. All observations are in
the uncropped native 1920-wide frames, except the CC0 west.webp tablet.
Sk19 and Pa8 constrain the new cross section. Pe5 checks this revision
only. Its camera and the earlier tier heights used Pe5 controls.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares
from scipy.signal import find_peaks

ROOT = Path(__file__).parent
M = runpy.run_path(str(ROOT/'west-aisle-fit.py'))
F = M['f']
# Each side is read left to right in the photograph, throughout.
# Niche axis at the middle ledge, then the two ends and peak of each fold.
SITES = [
 ('Pa8',12,305.0, [[273,649],[282,645],[293,650]], [[320,651],[329,645],[339,649]]),
 ('Pa8',17,1727.0, [[1691,652],[1702,648],[1712,652]], [[1736,652],[1747,648],[1756,651]]),
 ('Sk19',12,560.0, [[545,367],[549,365.5],[554,367.5]], [[569,367],[573,365],[578,367]]),
 ('Sk19',17,1263.0, [[1246,369.5],[1251,368],[1256,370]], [[1270,368],[1274,366],[1278,368]]) ]
# Front sill, lateral slot heads, then both small caps.
UPPER = [
 ('Pa8',12,[308,573], [285,534],[345,531], [292,483],[347,483]),
 ('Pa8',17,[1716.5,576], [1675,536],[1736,536], [1669,488],[1719,488]),
 ('Sk19',12,[562.5,328], [550,305.5],[580,304.5], [554,278.5],[581,278.5]),
 ('Sk19',17,[1261,332], [1242,308],[1274,307.5], [1241,280],[1266.5,280]) ]
FOLD_TEST = [('Pe5',17,1462, [[1419,688],[1432,681],[1444,688]], [[1476,687],[1489,680],[1498,685]])]
HOOD_TEST = [('Pe5',17,[1449,601],[1405.5,566],[1477,570],[1399.5,519],[1461,518])]

# For the old straight band take the endpoints and midpoint of the bevel.
# Its distance from the centre was 1.018 m, half of its width .414 m.
BEVEL = np.array([[1.018-u,1.018+u] for u in [.414,0,-.414]])/np.sqrt(2)
CREASE = [[.360,.670],[.617,.883],[.870,.697]]
# Reference height and depth of the front sill remain unchanged.
OLD = [[.902,45.268,.163],[.902,46.452,0]]
# The local hood fit has correlated height/depth uncertainty. Constrain
# depth to the actual jamb support and preserve the direct through-rays.
NEW = [[.852,45.138,.447],[.720,46.914,.151]]


def point(k,site):
    p = project[k]
    return lambda x,y,z:p(-1.87-z,y,x+M['PINS'][site][1])


def fold(points,site,level):
    k,n,axis,left,right = site
    p = point(k,n)
    xyz = np.reshape(points,(3,2))
    predicted = np.array([[p(s*x,level,d) for x,d in xyz] for s in [-1,1]])
    predicted -= p(0,level,.989)
    observed = np.array([left[::-1],right],float)
    observed[:,:,0] -= axis
    # Relative heights of both slopes. No attempt to solve the camera
    # or absolute position from the same small section that is being tested.
    for a in [predicted,observed]:
        a[:,:,1] -= a[:,1:2,1]
    return (predicted-observed).reshape(-1,2)


def hood(points,site):
    k,n,sill,*marks = site
    p = point(k,n)
    xy = np.array([p(s*x,y,d) for x,y,d in np.reshape(points,(2,3)) for s in [-1,1]])
    return xy-p(0,43.544,.931)-(np.array(marks)-sill)


def profile():
    for label,fn,old,new,sites in [
        ('band',lambda a,b:fold(a,b,41.41),BEVEL,CREASE,SITES),
        ('hoods',hood,OLD,NEW,UPPER)
    ]:
        # Sk19 has approximately half the scale of Pa8 at the side towers.
        def err(x):
            return np.concatenate([fn(x,s)/(1 if s[0]=='Sk19' else 2) for s in sites]).ravel()
        x = least_squares(err,np.ravel(old),loss='soft_l1').x
        print(label,'fit',x.round(3),'built geometry',np.ravel(new))
    print('local offsets, native RMS px, before and after')
    for a,b in zip(SITES+FOLD_TEST,UPPER+HOOD_TEST):
        assert a[:2]==b[:2]
        prior = [fold(BEVEL,a,41.3685), *np.split(hood(OLD,b),2)]
        now = [fold(CREASE,a,41.41), *np.split(hood(NEW,b),2)]
        print(a[0],a[1],'fold / slot / cap',*[f'{F["rms"](x):.2f} -> {F["rms"](y):.2f}' for x,y in zip(prior,now)])


def shift(k,n):
    top,x,bottom,*rows = next(m for t,s,m in M['DRUM'] if t==k and s==n)
    axis = next(u for site,u,_ in M['POSTS'][k] if site==n)
    p = point(k,n)
    a,b = p(0,53.17,0),p(0,32.415,1.104)
    return top,axis,bottom,x,a,b,rows


def ornament():
    # Rectification in photos.py, with y directed down the image. These are
    # local highlights on an arris, not an identification of the carvings.
    image = ROOT.parents[2]/'web/europe/milan/west.webp'
    assert sha256(image.read_bytes()).hexdigest()=='33033b23846dc6652914c3ea733fae6922638291c47bb02705ada55720d7925c'
    front = cv.cvtColor(cv.imread(str(image)),cv.COLOR_BGR2GRAY).astype(np.float32)
    for n,s,left,right,start,end in [
        (12,-1,496,502,77,136),(12,1,540,547,77,136),
        (17,-1,1769,1775,80,141),(17,1,1812,1818,80,141)
    ]:
        top,_,base,_,a,b,_ = shift('Sk19',n)
        p = point('Sk19',n)
        values = front[start:end,left:right].mean(axis=1)
        smooth = cv.GaussianBlur(values[:,None],(1,17),3)[:,0]
        rows = start+find_peaks(values-smooth,distance=6,prominence=8)[0]

        def row(y):
            v = p(s*.607,y,.846)[1]
            v = top+(base-top)*(v-a[1])/(b[1]-a[1])
            q = 578-v*.5
            return (48-q/(10.32-.00275*q))*34-.5

        heights = [least_squares(lambda t:[row(t[0])-r],[43.544]).x[0] for r in rows]
        print('west.webp',n,s,rows,'height estimates',np.round(heights,3))


def compare(folder,photos):
    # Same pixels as the legacy upper-region check. The auxiliary local
    # measure interpolates the shifts of the unchanged tip and lower band,
    # with no motion inferred from either the new image or the old render.
    print('upper openings',folder)
    for k,n,_ in M['DRUM']:
        src = cv.imread(str(photos/F['PHOTOS'][k][0]),cv.IMREAD_GRAYSCALE)
        img = cv.imread(str(folder/('full'+k+'.jpg')),cv.IMREAD_GRAYSCALE)
        assert img.shape==src.shape
        t,u,b,v,a,c,rows = shift(k,n)
        y0,y1 = rows[12],rows[6]
        x = round(np.interp((y0+y1)*.5,[t,b],[u,v]))
        r = round((b-t)*.051)
        yy,xx = np.mgrid[y0:y1,x-r:x+r+1]
        f = (yy-t)/(b-t)
        dx = (a[0]-u)*(1-f)+(c[0]-v)*f
        dy = (a[1]-t)*(1-f)+(c[1]-b)*f
        shifted = cv.remap(img,np.float32(xx+dx),np.float32(yy+dy),cv.INTER_LINEAR)
        corr = lambda mask:np.corrcoef(src[yy,xx].ravel(),mask.ravel())[0,1]
        print(k,n,'fixed %.3f relative %.3f mean shift (%.2f, %.2f)' %
              (corr(img[yy,xx]),corr(shifted),dx.mean(),dy.mean()))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('views',type=Path)
    parser.add_argument('--plates',type=Path)
    parser.add_argument('--render',type=Path,action='append',default=[])
    args = parser.parse_args()
    project = {k[4:]:F['lens']([k[4:],*v])[0] for k,*v in json.loads(args.views.read_text())}
    profile()
    ornament()
    if args.plates:
        for k in project:
            file,_,digest = F['PHOTOS'][k]
            assert sha256((args.plates/file).read_bytes()).hexdigest()==digest,file
        # The pale openings in Pa8 show sky above the knees of the
        # supports. This conservative colour test is not a geometry mask.
        im = cv.imread(str(args.plates/'glass8.jpg')).astype(np.int16)
        for x0,x1 in [(280,291),(341,351),(1671,1684),(1728,1739)]:
            blue,green,red = im[540:586,x0:x1].transpose(2,0,1)
            sky = (blue-red>=20)&(green-red>=4)&(blue>185)
            print('Pa8 blue',x0,x1,'rows 540–562 and 563–585',sky[:23].sum(),sky[23:].sum())
    for folder in args.render:
        if not args.plates:
            parser.error('--render requires --plates')
        compare(folder,args.plates)
