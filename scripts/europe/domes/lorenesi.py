"""Sightlines to San Nicola dei Lorenesi, Largo Febo 17.

Coordinates are relative to the centre of the church facade, facing +X.
Each row has depth, height, half-span, then left/right pixels in the 2008
and 2010 frames. Points on the centreline have one pixel pair per frame.
Both images are sources of texture as well as perspective evidence.
Residuals measure internal agreement, not independent as-built accuracy.
"""
from argparse import ArgumentParser
from pathlib import Path
import json

import cv2
import numpy as np
from scipy.optimize import least_squares

from agnese_vaults import CACHE, HERE, RECORDS, photo, rms
from ceiling_checks import features
from rome_views import residual


SIZES = np.array([[500,750],[750,1000]])
SOURCES = ['npNic_11-full','npNic_12-full']
POINTS = {
 'lowcorn':[-.174,5.049,3.914,[[48,460],[397,434]],[[126,616],[629,516]]],
 'uppercorn':[-.35,6.172,4.199,[[39,415],[403,378]],[[104,551],[641,417]]],
 'topline':[-.328,11.244,4.19,[[52,221],[398,145]],[[133,287],[579,96]]],
 'topdoor':[-.065,3.097,.623,[[182,542],[232,539]],[[309,731],[391,721]]],
 'lowerwindow':[-.067,7.154,.478,[[192,363],[233,358]],[[314,445],[370,428]]],
 'topwindow':[-.067,8.889,.478,[[192,291],[234,282]],[[316,345],[370,328]]],
 'lowouter':[-.093,2.34,2.687,[[88,577],[335,578]],[[169,813],[572,780]]],
 'upouter':[-.071,7.641,2.676,[[96,350],[332,321]],[[203,450],[526,348]]],
 'downgable':[-.396,4.694,0,[[197,468]],[[319,600]]],
 'midgable':[-.247,10.491,0,[[209,226]],[[334,246]]],
 'roofgable':[-.287,13.287,0,[[214,107]],[[323,116]]],
}


def points(i):
    marks = []
    for depth,y,w,*photos in POINTS.values():
        zs = [-w,w] if w else [0]
        marks.extend([depth,y,z,u,v] for z,(u,v) in zip(zs,photos[i],strict=True))
    return np.array(marks)


def rotate(xyz):
    x,y,z = xyz
    c,s = np.array([-8.06,-.42])/np.hypot(-8.06,-.42)
    return np.array([c*x-s*z,y,s*x+c*z])


def station(i):
    size = SIZES[i]
    keys = points(i)
    obs = keys[:,3:]
    start = np.array([[-13.8,1.75,4.1,-.245,.3,590,0],[-8.7,1.75,4.8,-.456,.379,724,0]][i])
    prior = np.array([[4,.284,3,.32,.34,112,.109],[2,.284,2,.21,.31,68,.1]][i])

    def delta(q):
        raw = residual(keys,size,q[:6])+obs-.5*size
        c,s = np.cos(q[-1]),np.sin(q[-1])
        return raw@np.array([[c,s],[-s,c]])+.5*size-obs

    def loss(q):
        return np.r_[delta(q).ravel()/6.3,(q-start)/prior]

    q = least_squares(loss,start,loss='soft_l1',x_scale='jac').x
    x,y,z,a,p,f,roll = q
    forward = np.array([np.cos(a)*np.cos(p),np.sin(p),np.sin(a)*np.cos(p)])
    right = np.array([-np.sin(a),0,np.cos(a)])
    up = np.cos(roll)*np.cross(right,forward)-np.sin(roll)*right
    eye = [30.32,0,120.83]+rotate(q[:3])
    pose = [*eye,*(eye+20*rotate(forward)),np.degrees(2*np.arctan2(size[1]/2,f)),0,*rotate(up)]
    error = rms(np.linalg.norm(delta(q),axis=1))
    source = SOURCES[i]
    print(f'{source} | {len(keys)} marks, RMS {error:.3f} px, eye {eye.round(3)}, FOV {pose[6]:.4f}')
    record = RECORDS[source]
    credit = {k:record[k] for k in ('title','author','license','page')}
    return dict(id='agnese',key=source.split('-')[0],inside=False,source=source,
                camera=np.round(pose,7).tolist(),size=size.tolist(),marks=len(keys),rmsPx=round(error,4),
                file='domes/photos/'+source+'.jpg',originalSize=[[1000,1500],[2736,3648]][i],
                imageSize=[[1920,2880],[1920,2560]][i],sha256=record['sha256'],credit=credit)


def compare(cache,renders,shot):
    name,w = shot['key'],shot['size'][0]
    source = photo(cache,shot['source'])
    result = renders/('view-'+name+'.jpg')
    a,x,_,_ = features(source,2*w)
    b,y,_,_ = features(result,2*w)
    pairs = cv2.BFMatcher().knnMatch(x,y,k=2)
    obs = np.array([[*a[i.queryIdx],*b[i.trainIdx]] for i,j in pairs if i.distance<.79*j.distance])/2
    if not len(obs):
        raise ValueError('No matching points on '+name)
    for index in (0,2):
        _,first = np.unique(np.rint(obs[:,index:index+2]),axis=0,return_index=True)
        obs = obs[first]
    e = np.linalg.norm(obs[:,:2]-obs[:,2:],axis=1)
    u,v = obs[:,:2].T
    regions = ([('upper',57,106,397,379),('base',55,415,396,603),('street',0,93,47,571)]
               if w==500 else [('upper',145,97,576,411),('base',135,503,627,871),('street',1,141,111,855)])
    for label,l,t,r,bottom in regions:
        use = (u>l)&(u<r)&(v>t)&(v<bottom)
        keep = e[use & (e<28)]
        if len(keep):
            print(f'{name} {label} | {len(keep)}/{use.sum()} within 28 px, median {np.median(keep):.2f}, RMS {rms(keep):.2f}')
        else:
            print(f'{name} {label} | 0/{use.sum()} within 28 px')


if __name__=='__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,default=CACHE)
    parser.add_argument('--views',type=Path)
    parser.add_argument('--renders',type=Path)
    parser.add_argument('--write',action='store_true')
    args = parser.parse_args()
    views = [station(i) for i in range(2)]
    for view in views:
        im = cv2.imread(str(photo(args.cache,view['source'])))
        if list(im.shape[:2][::-1])!=view['imageSize']:
            raise ValueError('Source file size mismatch')
    path = HERE/'lorenesi.json'
    if args.write:
        path.write_text(json.dumps(views,indent=2,ensure_ascii=False)+'\n')
    elif views!=json.loads(path.read_text()):
        raise ValueError('Review differences before refreshing lorenesi.json')
    if args.views:
        args.views.write_text(json.dumps(views,indent=2,ensure_ascii=False)+'\n')
    if args.renders:
        for view in views:
            compare(args.cache,args.renders,view)
