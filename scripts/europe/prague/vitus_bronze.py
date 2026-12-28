"""W2, from the pavement immediately in front of the west bronze doors.

The Commons category points to a lateral entrance. The five panels,
corner plaques and central mullion match U31, left leaf of the central
opening. Fit U31 to W2 after a RANSAC planar inlier test. Record residuals
in the W2 frame. The close range of this view makes the 3-D projection
of the mullion a useful check, independent of the fitted bronze plane.
"""
import argparse
import json
import numpy as np
import cv2
from vitus_square import MEDIA,HERE,solve,world,record
from vitus_west_art import photo,fetch_and_verify

def match():
    cv2.setRNGSeed(0)
    u=photo(MEDIA,'u31')[1190:2132,384:723].copy()
    w=photo(MEDIA,'w2').copy()
    sift=cv2.SIFT_create(contrastThreshold=.019,nfeatures=5000)
    a,desc=sift.detectAndCompute(cv2.cvtColor(u,cv2.COLOR_BGR2GRAY),None)
    b,second=sift.detectAndCompute(cv2.cvtColor(w,cv2.COLOR_BGR2GRAY),None)
    matches=cv2.BFMatcher().knnMatch(desc,second,k=2)
    good=[m for m,n in matches if m.distance<.69*n.distance]
    p=np.array([a[m.queryIdx].pt for m in good])+[384,1190]
    q=np.array([b[m.trainIdx].pt for m in good])
    mat,mask=cv2.findHomography(p,q,cv2.RANSAC,2.7)
    p,q=p[mask.ravel()>0],q[mask.ravel()>0]
    if len(p)<60:raise ValueError('Verify the two bronze leaves before recalibrating')
    return p,q

def landmark(px,py):
    y=73.336+5.12*(1064-.5*py)/(1064-605)
    z=(.5*px-386.47+.234*(y-78.4))/91.12-.073
    return [-3.645,y,z]
def fit(d):
    return solve((960,1440),[-9.8,74.38,-1.12,3.12,.122,.0,1600.,720.],
                 [.92,.285,1.3,.21,.124,.061,66.,55.],lambda p:d,tolerance=4.12)


def bronze():
    p,t=match()
    d={i:(landmark(*u),q)for i,(u,q)in enumerate(zip(p,t))}
    return fit(d)


def compare(path):
    """Match the rendered left leaf to W2 without re-fitting the camera."""
    cv2.setRNGSeed(0)
    render=cv2.imread(path,cv2.IMREAD_GRAYSCALE)
    reference=cv2.imread(MEDIA['w2']['file'],cv2.IMREAD_GRAYSCALE)
    if render is None or render.shape!=reference.shape:
        raise ValueError('Render w2 at 960 by 1440 before checking this shot')
    sift=cv2.SIFT_create(contrastThreshold=.015,nfeatures=9000)
    rect=(slice(97,1393),slice(235,600))
    a,one=sift.detectAndCompute(render[rect],None)
    b,two=sift.detectAndCompute(reference[rect],None)
    def best(x,y):
        return {m.queryIdx:m.trainIdx for m,n in cv2.BFMatcher().knnMatch(x,y,k=2)
                if m.distance<.69*n.distance}
    p,q=best(one,two),best(two,one)
    pairs=np.asarray([(a[i].pt,b[j].pt) for i,j in p.items() if q.get(j)==i])
    if len(pairs)<60:
        raise ValueError('Too few corresponding points on the bronze panels')
    d=np.linalg.norm(pairs[:,0]-pairs[:,1],axis=1)
    print('W2 • %d mutual matches • %d within 4 px • median %.2f px • P90 %.2f px'%(
        len(d),np.sum(d<=4),np.median(d),np.quantile(d,.9)))
    if np.median(d)>4 or np.quantile(d,.9)>8:
        raise ValueError('Check bronze relief against W2')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',metavar='RENDER')
    parser.add_argument('--fetch',action='store_true')
    opt=parser.parse_args()
    fetch_and_verify({k:MEDIA[k]for k in ('w2','u31')},opt.fetch)
    if opt.check:
        compare(opt.check)
        raise SystemExit(0)
    walk={'eye':[-841.510603,74.326583,-465.943034],
          'target':np.round(world([-3.645,75.986,-.714]),7).tolist(),'fov':53.2}
    out={'w2':record('w2',bronze,[960,1440],walk,local=True)}
    (HERE/'vitusBronze.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
