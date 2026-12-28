"""Milan west front, three photographed stations.

Use --save CAMERAS.json to export local (x east, y up, z south) parameters.
With --plates DIR and --render DIR, compare the same-size WebGL captures
(Wrose.jpg, Wwheel.jpg, Wglass.jpg) to the 960 px Commons photos. Repeat
--render for the earlier version. The three camera fits use only the outer
frame, sill and opening widths. None of the marks in DETAIL enters a fit.
"""
import argparse
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

# 960 px wide, by Jose Luiz Bernardes Ribeiro. See milan/CREDITS.txt.
SOURCES=[
    ('Wrose','grill1',1458,0,3.211,32.098,43.092,2.603),
    ('Wwheel','reliefCat87-960',1508,-13.819,2.579,21.409,29.047,2.139),
    ('Wglass','glass2',1533,0,3.211,32.098,43.092,2.603),
]
# Five pairs (apex, sill sides, aperture sides), plus only the abscissas
# of two long vertical jamb edges. The last view includes the lower sill.
FRAMES=[
    [(493,154),(217,1207),(774,1207),(335,1207),(671,1207),(335,0),(668,0)],
    [(509,486),(263,1307),(751,1307),(373,1307),(661,1307),(376,0),(661,0)],
    [(474,231),(340,772),(608,772),(398,772),(560,772),(398,0),(558,0),
     (389,1397),(558,1397)],
]
# Upper four-lobes, star, lancets, finials, gables and springings.
# In Wwheel the first eight centres are the inner beads of the wheel.
DETAIL={
    'Wrose':[(462,421,20),(540,421,20),(440,488,20),(560,488,20),(501,531,20),
             (501,471,29),(386,606,20),(616,606,20),(501,656,20),
             (386,734,31),(502,734,31),(617,734,31),(386,878,22),(502,878,22),
             (618,878,22),(386,976,26),(502,976,26),(618,976,26)],
    'Wwheel':[(520,696,16),(551,709,16),(563,742,16),(552,774,16),
              (520,785,16),(489,774,16),(476,742,16),(489,709,16),
              (419,833,23),(620,833,23),(519,886,23),(419,900,21),
              (519,948,21),(620,900,21),(420,1114,26),(519,1114,26),(620,1114,26)],
    'Wglass':[(461,367,11),(497,367,11),(449,403,11),(508,403,11),(479,425,11),
              (479,394,14),(423,465,9),(536,465,9),(479,489,8),
              (423,529,16),(479,529,16),(535,529,16),(423,609,11),(479,609,11),
              (536,609,11),(423,654,14),(479,654,14),(536,654,14)],
}

def unit(v):
    return v/np.linalg.norm(v)

def camera(t,height,key):
    distance,z,focus_y,focus_z,f,roll=t
    eye=np.array([-distance,1.61,z])
    forward=unit(np.array([distance,focus_y-eye[1],focus_z-z]))
    right=unit(np.cross(forward,[0,1,0]))
    up=unit(np.cross(right,forward))
    right,up=(right*np.cos(roll)+up*np.sin(roll),up*np.cos(roll)-right*np.sin(roll))

    def project(points):
        q=np.asarray(points)-eye
        return np.column_stack([480+f*(q@right)/(q@forward),height/2-f*(q@up)/(q@forward)])

    view=dict(key=key,eye=eye.tolist(),target=(eye+forward*72).tolist(),up=up.tolist(),
              fov=np.degrees(2*np.arctan(height/2/f)),frame=[960,height])
    return project,view

def fit(i):
    key,_,h,z,w,y,top,r=SOURCES[i]
    # The side edges are 0.935 m behind the wall. The line at the
    # projecting sill is higher on that back plane for the observer below.
    d=.935
    lo=y+(y-1.6)*.013
    hi=y+(4.62 if i==1 else 6.74)
    pts=[[-.22,top,z],[-.22,y,z-r],[-.22,y,z+r],[d,lo,z-w/2],[d,lo,z+w/2],
         [d,hi,z-w/2],[d,hi,z+w/2]]
    if i==2:
        pts.extend([[-.25,20.094,-1.715],[-.25,20.094,1.715]])
    def errors(t):
        project,_=camera(t,h,key)
        delta=project(pts)-FRAMES[i]
        delta[5:7,1]=0
        return delta
    def residual(t):
        # Soft distance and roll priors regularise the nearly planar fit.
        return np.r_[errors(t).flatten(),(t[0]-82)/6,(t[1]-z+5)/6,t[-1]/.001]
    guess=[85,z-6,(top+y)/2 if i<2 else 32,z-.1,[8500,10200,4350][i],0]
    result=least_squares(residual,guess)
    pairs=np.delete(errors(result.x),[5,6],axis=0)
    rms=np.sqrt((pairs**2).sum(axis=1).mean())
    print(key,len(pairs),'pairs RMS',round(rms,3),'px, two jamb x residuals',
          errors(result.x)[5:7,0].round(2),'px')
    return camera(result.x,h,key)[1]

def compare(plates,render):
    for key,name,height,*_ in SOURCES:
        def gray(path):
            im=cv.imread(str(path))
            assert im is not None and im.shape[:2]==(height,960),path
            return cv.cvtColor(im,cv.COLOR_BGR2GRAY)
        reference=gray(plates/(name+'.jpg'))
        model=gray(render/(key+'.jpg'))
        radius=24 if key=='Wglass' else 45
        offsets=[]
        for x,y,r in DETAIL[key]:
            template=reference[y-r:y+r+1,x-r:x+r+1]
            d=r+radius
            window=model[y-d:y+d+1,x-d:x+d+1]
            scores=cv.matchTemplate(window,template,cv.TM_CCOEFF_NORMED)
            _,score,_,(u,v)=cv.minMaxLoc(scores)
            offsets.append((u-radius,v-radius,score))
        data=np.array(offsets)
        norm=np.linalg.norm(data[:,:2],axis=1)
        print(render.name,key,len(data),'patches, RMS %.3f px, median %.3f, max %.3f, min NCC %.3f'
              %(np.sqrt(np.mean(norm**2)),np.median(norm),np.max(norm),data[:,2].min()))
        print(data[:,:2].astype(int).tolist())

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--save',type=Path)
    parser.add_argument('--views',type=Path,help='write review.cjs view arrays')
    parser.add_argument('--plates',type=Path)
    parser.add_argument('--render',type=Path,action='append',default=[])
    args=parser.parse_args()
    views=[fit(i) for i in range(3)]
    if args.save:
        args.save.write_text(json.dumps(views,indent=2)+'\n')
    if args.views:
        rows=[[q['key'],q['eye'],q['target'],q['fov'],0,q['up']] for q in views]
        args.views.write_text(json.dumps(rows,indent=2)+'\n')
    for render in args.render:
        if not args.plates:
            parser.error('--render requires --plates')
        compare(args.plates,render)
