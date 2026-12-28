"""Fixed-frame lighting checks on G12/G17 and independent G59 ray checks.

Run west-needles-fit.py --views PRIOR and west-aisle-fit.py --views FULL.
Use this checker with PRIOR FULL [--plates DIR --render DIR --render DIR].
The G59 test needs the recorded station values only. For the photometric
test provide front.jpg, glass8.jpg, glass5.jpg and renders fullSk19.jpg,
fullPa8.jpg, fullPe5.jpg. --without-shadow DIR accepts only the two front
views, captured with NO_SHADOW=1. See review.cjs, MILAN_LIGHT=1.
--oblique adds historical side frames, if available, for diagnosis only.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

M = runpy.run_path(str(Path(__file__).with_name('west-aisle-fit.py')))
F = M['f']


def first_bay(views):
    # The nominal grid axis is common to all stations. Rendered stone tips
    # (see west-needles-check.mjs) are fractionally offset from their axes.
    axes = {k:F['lens'](v) for k,v in views.items()}
    marks = F['TRAIN']+F['TEST']
    for k in ('Sk19','Pa8','Ob6','Pe5'):
        # At fixed X, what Y and Z does the photographed tip require?
        yz = np.array([axes[k][1](u,v,11.2)[1:] for key,_,u,v in marks if key==k])
        print(k,'G86 then G59, as visible, y/z (m)',yz.round(3).tolist())
        if len(yz)==2:
            print('    centre Z, half-span',np.round([yz[:,1].mean(),np.ptp(yz[:,1])/2],3))

    def residual(height,rows):
        return np.array([axes[k][0](11.2,height,s*19.25)-[u,v] for k,s,u,v in rows])

    def fit(rows):
        return least_squares(lambda h:residual(h[0],rows).ravel(),[51.067]).x[0]

    refs = [r for r in marks if r[0] in ('Sk19','Ob6')]
    south = [r for r in marks if r[0]=='Pe5']
    print('Pe5 original axis error x/y (px)',residual(51.067,south).round(2))
    print('  height (m) / Sk19+Ob6 / Pa8 / Pe5 axis RMS (px)')
    for h in (51.067,fit(refs),fit(south)):
        print(' ',round(h,3),*[round(F['rms'](residual(h,r)),2) for r in (refs,F['TEST'],south)])


def light_patches(project,key,site,marks,images):
    # Relative checks use exactly the unchanged spire and band marks from
    # west-aisle-profile.py. No image matching, crop shift or exposure fit.
    top,base_x,bottom,*_ = marks
    axis = next(u for n,u,_ in M['POSTS'][key] if n==site)
    p = lambda u,h,d:project(-1.87-d,h,u+M['PINS'][site][1])
    a,b = p(0,53.17,0),p(0,32.415,1.104)

    def sample(x,h,d,dx=.119,dy=.056):
        # Median in a short horizontal strip covering one face. Paired
        # strips on opposite sides mitigate the varying light direction.
        pair = []
        for sign in (-1,1):
            xy = np.array([p(sign*u,y,d) for y in np.linspace(h-dy,h+dy,13)
                           for u in np.linspace(x-dx,x+dx,7)])
            q = (xy[:,1:]-a[1])/(b[1]-a[1])
            ref = xy+([axis,top]-a)*(1-q)+([base_x,bottom]-b)*q
            pair.append([np.median(cv.remap(im,np.float32(ref if j==0 else xy).reshape(-1,1,2),
                                            None,cv.INTER_LINEAR)) for j,im in enumerate(images)])
        return np.array(pair)

    med = lambda *strips:np.median(np.vstack(strips),axis=0)
    rib = lambda h,dy=.056:sample(.613,h,.85,dy=dy)
    centre = lambda h,d:sample(0,h,d,.085,.08)
    ref = med(rib(40.873,.137),rib(41.891,.137))
    plaque = med(centre(42.97,.928),sample(.086,42.891,.921,.029,.214))
    return {
        'first shoulder / adjacent stone':med(rib(41.394))/ref,
        'second shoulder / adjacent stone':med(rib(42.342),rib(42.401))/ref,
        'return / adjacent stone':med(rib(42.928,.137),rib(43.21))/ref,
        'under lip / return':med(rib(43.21))/med(rib(42.928,.137)),
        'diagonal / adjacent stone':med(sample(.588,43.89,.709,dy=.137),
                                       sample(.588,44.459,.709,dy=.137))/ref,
        'lower bed / tablet':med(centre(42.439,.99),sample(.17,42.404,.994,.046,.062))/plaque,
        'upper sill / tablet':med(centre(43.565,.928),sample(.15,43.524,.961,.065,.046))/plaque,
        'jamb / adjacent stone':med(sample(.209,41.523,.989,.02,.313))/ref,
    }


def fixed(key,site,marks,images):
    # Identical integer limits to compare() in west-aisle-fit.py.
    top,x,bottom,*rows = marks
    axis = next(u for n,u,_ in M['POSTS'][key] if n==site)
    y0,y1 = rows[12],rows[6]
    u = round(np.interp((y0+y1)*.5,[top,bottom],[axis,x]))
    r = round((bottom-top)*.051)
    box(key,site,images,u-r,y0,u+r+1,y1)


def box(key,site,images,x0,y0,x1,y1):
    raw,*renders = [im[y0:y1,x0:x1].astype(float) for im in images]
    print(key,site,'box x,y,w,h',x0,y0,x1-x0,y1-y0,'observed mean %.2f' % raw.mean())
    for im in renders:
        diff = raw-im
        print('    mean %.2f MAE %.2f RMS %.2f corr %+.3f' %
              (im.mean(),np.abs(diff).mean(),np.sqrt(np.square(diff).mean()),
               np.corrcoef(raw.ravel(),im.ravel())[0,1]))


def oblique(args):
    # Deliberately keep the old image coordinates. Bounds projected from
    # local x = +/- 1.05 m, y = 40.318 to 45.069 m, front depth .924 m.
    # Ob7 north lands on sky and is retained as a failed alignment check.
    print('Side frames, diagnostic only. Ob7 G12 does not index matching stone.')
    for key,file,h,digest,ranges in [
        ('Ob6',*F['PHOTOS']['Ob6'],[(654,961,705,1079),(1495,1019,1544,1130)]),
        ('Ob7','glass7.jpg',3413,'5ecab41fbe228bd3fa47c4830519cab884bbea441f5564cdfc48d0a30ab28c2e',
         [(247,711,285,852),(1045,236,1111,442)])
    ]:
        src = args.plates/file
        assert sha256(src.read_bytes()).hexdigest()==digest,file
        files = [src]+[root/(key+'.jpg') for root in args.render]
        images = [cv.imread(str(p),cv.IMREAD_GRAYSCALE) for p in files]
        assert all(im is not None and im.shape==(h,1920) for im in images),files
        for site,xy in zip((12,17),ranges):
            box(key,site,images,*xy)


def brightness(group,views,args):
    folders = list(args.render)
    if args.without_shadow and 'Pe5' not in group:
        folders.append(args.without_shadow)
    print('columns: photo,',', '.join(map(str,folders)))
    result = []
    for key in group:
        name,height,digest = F['PHOTOS'][key]
        src = (args.plates/name).read_bytes()
        assert sha256(src).hexdigest()==digest,name
        print(name,'has EXIF',b'Exif\0\0' in src,'has XMP',b'http://ns.adobe.com/xap/' in src)
        files = [args.plates/name]+[root/('full'+key+'.jpg') for root in folders]
        images = [cv.imread(str(p),cv.IMREAD_GRAYSCALE) for p in files]
        assert all(im is not None and im.shape==(height,1920) for im in images),files
        for k,site,marks in M['DRUM']:
            if k!=key:
                continue
            fixed(k,site,marks,images)
            result.append(light_patches(F['lens'](views[key])[0],key,site,marks,images))
    print('median ratios across',len(result),'sites, and mean absolute ratio errors')
    for label in result[0]:
        r = np.array([record[label] for record in result])
        print(' ',label,np.median(r,axis=0).round(3),' / ',np.abs(r[:,1:]-r[:,:1]).mean(axis=0).round(3))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('prior',type=Path)
    parser.add_argument('full',type=Path)
    parser.add_argument('--plates',type=Path)
    parser.add_argument('--render',type=Path,action='append',default=[])
    parser.add_argument('--without-shadow',type=Path)
    parser.add_argument('--oblique',action='store_true')
    args = parser.parse_args()
    old = {v[0]:v for v in json.loads(args.prior.read_text())}
    new = {k[4:]:[k[4:],*v] for k,*v in json.loads(args.full.read_text()) if k.startswith('full')}
    print('Original stations')
    first_bay(old)
    print('Full-frame stations, same Ob6')
    first_bay({**old,**new})
    if args.render or args.without_shadow or args.plates or args.oblique:
        if not (args.render and args.plates):
            parser.error('pass --plates and at least one --render together')
        brightness(('Sk19','Pa8'),new,args)
        # The existing Pe5 camera and measurements were retained, but no
        # Pe5 colours were used for the revised palette.
        brightness(('Pe5',),new,args)
        if args.oblique:
            oblique(args)
