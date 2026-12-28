"""Register the two San Raffaele street photos without using spire tips.
Print original-resolution errors separately (different crops and scales).
The original street cameras are frozen at their V71 wall control datum.
Roof and G54 revisions are compared against them in milan/flank/crowns.py.
These are fitted image checks. They cannot validate absolute heights.
"""
from via import film, images
import numpy as np
from scipy.optimize import least_squares,brentq

def shot(v,p):
    return film(np.asarray(p)-v[:3],v[3:])

def points(index):
 # source 1 3648 2736; 2 363 810 (portrait crop)
 out=[]
 def add(x,y,z,a,b,err):
    p=a if index==1 else b
    out.append([x,y+1,z,*p,(err if index==1 else err*.59)])
 for j in [0,1]:
    x=64-9.6*j
    add(x,[5.372,5.477][j],-29.332,[(1462,1906),(1750,1901)][j],[(115,662),(246,660)][j],6)
    add(x,[21.016,20.967][j],-29.522,[(1465,1442),(1745,1446)][j],[(119,438),(246,435)][j],7)
    add(x,39.619,-9.62,[(1503,1137),(1720,1133)][j],[(144,280),(251,279)][j],10)
    add(x,44.077,-9.62,[(1503,1041),(1720,1040)][j],[(144,235),(251,232)][j],10)
    add(x,45.98,-9.62,[(1503,997),(1720,997)][j],[(144,213),(252,211)][j],12)
    add(x,25.36,-29.77,[(1466,1328),(1745,1326)][j],[(119,376),(247,376)][j],10)
    add(x,4.011,-29.99,[(1459,1936),(1747,1933)][j],[(112,681),(254,680)][j],11)
 add(59.2,4.1,-32.832,(1605,1930),(181,676),7)
 add(49.6,4.1,-32.832,(1896,1921),(323,672),14)
 add(59.2,25.44,-32.47,(1604,1321),(181,379),8)
 add(59.2,14.85,-32.64,(1605,1601),(181,511),12)
 if index==1:
    for p in [
        (52.83,0,-66.63,(1937,2156),19),
        (52.83,10.05,-66.63,(1928,1527),22),
        (52.79,0,-74.4,(2005,2190),39),
        (63.57,0,-66.55,(1362,2176),46),
        (63.57,27.32,-66.55,(1352,612),39)]:
        add(p[0],p[1]-1,p[2],p[3],None,p[4])
 return np.array(out)
def pose(i=1):
 pts=points(i)
 init=np.array([58.3,1.63,-111.75,.0,15,185.,2530,1824,1368,-.015,.005]if i==1 else [58,1.66,-88,0.,21,181,678,181.5,405,.0,.0])
 wt=np.array([1.4,.14,7,.8,1.9,3.7,67,15,16,.021,.018]if i==1 else[2.,.15,10,.84,5.,4.,113,50,73,.021,.02])
 def func(v):
    q=(shot(v,pts[:,:3])-pts[:,3:5])/pts[:,5:]
    return np.r_[((v-init)/wt),q.ravel()]
 r=least_squares(func,init,loss="soft_l1",f_scale=2)
 return r.x

# ID, X, Z, former and fitted heights at cathedral floor datum,
# manual observations [(photo, u, v)]. No extrapolated tips are scored.
tips=[
    (108,68.8,-9.62,65.22,62.2,[(1,1404,686),(2,93,56)]),
    (109,59.2,-9.62,65.22,62.2,[(1,1609,687),(2,196,51)]),
    (110,49.6,-9.62,65.22,62.2,[(1,1817,687)]),
    (93,68.8,9.62,65.22,62.43,[(1,1432,868),(2,115,141)]),
    (91,49.6,9.62,65.22,62.43,[(1,1793,868)]),
    (80,68.8,-19.25,53.24,48.89,[(2,77,146)]),
    (82,49.6,-19.25,53.24,48.89,[(1,1841,844)]),
    (54,49.6,-31.18,45.1,45.1,[(1,1866,876)])]

def report(i):
    v=pose(i)
    np.testing.assert_allclose(v,images[str(i)]['pose'],atol=.0005,rtol=.00002)
    refs=points(i)[:18]
    e=np.linalg.norm(shot(v,refs[:,:3])-refs[:,3:5],axis=1)
    print('photo',i,'window and pier median, max (px)',np.round([np.median(e),max(e)],2))
    errors=[]
    for label,x,z,before,after,marks in tips:
        for pic,u,r in marks:
            if pic!=i:continue
            def at(h):
                return shot(v,[[x,h+1,z]])[0]-[u,r]
            h=brentq(lambda t:at(t)[1],12.,80.)
            old,new=at(before),at(after)
            if label==54:
                # Excluded from V71. The two north square photos now set
                # all three coordinates independently of the street fit.
                err=shot(v,[[49.656,41.647+1,-30.815]])[0]-[u,r]
                print('G54 north fit, held out here, dx,dy',err.round(2))
                assert np.linalg.norm(err)<11
                continue
            print('G%d'%label,'height %.2f m'%h,'new dx,dy',new.round(2),'old',old.round(2))
            if before!=after:errors.append([old,new])
    errors=np.asarray(errors)
    rmse=(np.mean(np.sum(errors**2,axis=2),axis=0))**.5
    print('observed tips',len(errors),'full 2D RMSE before / after (px)',rmse.round(2))
    print('vertical MAE',np.abs(errors[:,:,1]).mean(axis=0).round(2))
    assert rmse[1]<rmse[0]*.62

if __name__=='__main__':
    for i in (1,2):
        report(i)
