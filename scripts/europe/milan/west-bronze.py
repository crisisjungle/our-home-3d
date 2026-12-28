"""Read the same patches of the closed west doors in photographs and renders.

No image registration on the new material. Input comparison images use
the saved complete camera frames, including lens shift. The sampled areas
avoid the marble heads, netting over the lunette, lower inscription and
crowds by the sill. A colour difference does not measure relief depth.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
PHOTO = HERE.parents[2]/'web/europe/photographs/milan'
GATES = runpy.run_path(str(HERE/'calibrate-portal.py'))['CAMERAS']
OFFSETS = runpy.run_path(str(HERE/'west-needles-fit.py'))
# Same portal axes as milan/west.js. The centres of the bronze surfaces
# lie a little forward of the plain wall in the model. Metres, X east.
WEST = ['west', [-84.59062,.29967,.00623], [10.93236,29.75772,2.76035],
        41.85462568, 0, [-.294701,.955589,.000334]]
FRONT = ['portale22', [-28.62,1.353,-.034], [0,1.353,-.034], 38.5595548,
         0, [0,1,0], [.00360276,-.311813675]]
PHOTOS = {
    'west':'63578dba07e0b3c83ae37648649c93f34c250b5bd10477818c4cc10a75eb2ac6',
    'portale22':'d1ce00680159c1f10b53343307ce8b5ed7520d35a09853098c28f59e28af3390',
    'con':'4975d09e67cdc10bbdd2734c49343bd39761e6a7b5246ffeae2866f14b4bb46c',
    'dattola':'6191227084cd4283c250bf103b8c2d89a0f04a3de4459b2e3dc29d9cbd66e9cf'
}
WALK = [8,20,26,32,38,44,50,57,66,76,85]


def poses(wide=None):
    views = [WEST, FRONT] + [[name[1:], *rest] for name,*rest in GATES]
    if wide:
        views += [v for v in json.loads(wide.read_text()) if v[0] in ('fullSk19','fullPa8')]
    for night, prefix in enumerate(('near','dark')):
        for d in WALK:
            views.append([prefix+str(d),[-d,1.63,0],[0,4.6,0],
                          min(71,np.rad2deg(2*np.arctan(6/d))),night,[0,1,0]])
    return {v[0]:v for v in views}


def patch(image, view, z=0., aperture=None):
    _, eye, aim, angle, _, up, *shift = view
    h,w = image.shape[:2]
    def unit(r):
        return r/np.linalg.norm(r)
    normal = unit(np.array(aim)-eye)
    right = unit(np.cross(normal,up))
    down = np.cross(normal,right)
    width,height,depth = (5,10.3,-.262) if not z else (3.25,6.9,-.164)
    # A fixed physical rectangle. Perspective-corrected resampling is for
    # colour statistics only. No claim of subpixel accuracy or extra detail.
    if aperture is None:
        aperture = (-.4*width,.4*width,height*.79,max(2.84,height*.28))
    z0,z1,top,bottom = aperture
    zz,yy = np.meshgrid(np.linspace(z+z0,z+z1,144),np.linspace(top,bottom,176))
    points = np.stack([np.full_like(yy,depth),yy,zz],axis=-1)
    q = (points-eye)@np.array([right,down,normal]).T
    p = q[...,:2]/q[...,2:]*(.5*h/np.tan(.5*np.deg2rad(angle)))
    p += np.array([w,h])*(.5-np.array(shift[0] if shift else [0,0]))-.5
    assert np.all(p>=0) and np.all(p<[w-1,h-1]),view[0]
    return cv.remap(image,p.astype('f'),None,cv.INTER_LINEAR)


def stats(image):
    y = image@np.array([.2126,.7152,.0722])
    median = np.median(image,axis=(0,1))
    # Median luminance, 90-10 contrast, green excess and median RGB.
    return np.array([np.median(y),np.percentile(y,90)-np.percentile(y,10),
                    median[1]-.5*(median[0]+median[2]),*median])


def read(file):
    if not file.is_file():
        raise FileNotFoundError(file)
    return cv.imread(str(file))[:,:,::-1]


def shadow(image, view):
    # Same physical swath in all three near views. Median south strip
    # relative to the unshaded centre, excluding the jamb and sill.
    crop = patch(image,view,aperture=(-2.24,2.24,8.1,1.8))
    return stats(crop[20:140,115:140])[0]/stats(crop[20:140,4:112])[0]


def trajectory(path, directories, switches):
    track = json.loads(path.read_text())
    # These five views straddle the first west portal LOD transition.
    # Higher-resolution spot checks use their own output directory and
    # retain the original saved camera, including the fixed 58° FOV.
    for d in switches:
        poses = [q for q in track if q[0] in {'transition'+str(i) for i in range(14,19)}]
        assert len(poses)==5
        shots = [read(d/(q[0]+'.jpg')) for q in poses]
        assert len({i.shape for i in shots})==1
        y = [stats(patch(image,q))[0] for image,q in zip(shots,poses)]
        print(d.name,shots[0].shape[:2],'transition 14…18',np.round(y,1).tolist())
    for prefix,axis,aperture in [('square',0,None),('transition',0,None),
                                  ('across',2,(-.88,.88,5.3,2.18)),
                                  ('sill',0,(-.35,.35,2.06,1.42))]:
        poses = [q for q in track if q[0].startswith(prefix)]
        if len(poses)<2:
            raise ValueError('Incomplete trajectory '+prefix)
        distance = np.array([q[1][axis] for q in poses])
        print(prefix,'X' if not axis else 'Z',distance.tolist())
        for d in directories:
            y = np.array([stats(patch(read(d/(q[0]+'.jpg')),q,aperture=aperture))[0]
                          for q in poses])
            print(d.name,'Y',np.round(y,1).tolist(),'max step %.2f, max gradient %.2f/m'
                  %(np.abs(np.diff(y)).max(),np.abs(np.diff(y)/np.diff(distance)).max()))


def check(args):
    views = poses(args.wide)
    if args.views:
        args.views.write_text(json.dumps(list(views.values()),indent=2)+'\n')
    files = {k:(PHOTO/(k+'.webp'),v) for k,v in PHOTOS.items()}
    if args.plates:
        if not args.wide:
            raise ValueError('Use --wide with --plates')
        for k in ('Sk19','Pa8'):
            name,_,digest = OFFSETS['PHOTOS'][k]
            files['full'+k] = (args.plates/name,digest)
    print('Median Y, p90-p10, G-(R+B)/2, R,G,B in display units. Photo then renders.')
    for key,(file,digest) in files.items():
        assert sha256(file.read_bytes()).hexdigest()==digest,file
        shots = [read(file)] + [read(d/(key+'.jpg')) for d in args.render]
        h,w = shots[0].shape[:2]
        for shot in shots[1:]:
            if abs(shot.shape[1]/shot.shape[0]-w/h)>.005:
                raise ValueError('Wrong render aspect ratio for '+key)
        for z in ([-23.255,0.,23.115] if key in ('west','fullSk19') else [0.]):
            values = [stats(patch(image,views[key],z)) for image in shots]
            print(key,z,' | '.join(' '.join('%.1f'%x for x in value) for value in values))
        if key in ('portale22','dattola','con'):
            print(key,'south/centre',' | '.join('%.3f'%shadow(i,views[key]) for i in shots))
    for d in args.walk:
        for t in ('near','dark'):
            axes = [t+str(n) for n in WALK]
            medians = [stats(patch(read(d/(k+'.jpg')),views[k]))[0] for k in axes]
            print(d.name,t,'median Y in view order',WALK,np.round(medians,1).tolist())
    if args.trajectory:
        trajectory(args.trajectory,args.render,args.switch)
    elif args.switch:
        raise ValueError('Use --trajectory with --switch')


if __name__=='__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--views',type=Path,help='Optional local cameras for review.cjs')
    p.add_argument('--wide',type=Path,help='Original viewpoints from west-aisle-fit.py --views')
    p.add_argument('--plates',type=Path,help='Directory containing front.jpg and glass8.jpg')
    p.add_argument('--render',type=Path,action='append',default=[])
    p.add_argument('--walk',type=Path,action='append',default=[])
    p.add_argument('--trajectory',type=Path,help='Output of west-bronze-check.mjs --trajectory')
    p.add_argument('--switch',type=Path,action='append',default=[],
                   help='Optional separate output directory for transition14 through transition18')
    check(p.parse_args())
