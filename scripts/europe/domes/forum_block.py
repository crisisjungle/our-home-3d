"""Project the corner of OSM relation 2051718 in two Roman photographs.

The independent oblique view py_18 is rectified to verticals. Estimate
its principal point. The long shot d2_3 has a 175 mm tag but fixing this
as an exact field of view fails to reconcile all three depth planes.
Retain both fits. Neither is a survey of the photographer's location.
"""
import numpy as np
from scipy.optimize import least_squares
from rome_views import residual


def levels(x, z, *marks):
    return [[x, y, z, u, v] for y, u, v in marks]


# py_18 scaled to 1220 by 832. The restored capitals, Trajan and the
# church supply height controls. Only street-level corners of the block
# are used in the pose fit. Roof measurements remain independent.
OBLIQUE = np.array(
    levels(-28.05,31.75,(36.843,122,192),(33.302,120,225),(29.956,119,274)) +
    levels(-7.09,65.7,(52,388,136),(50,389,153),(44.8,388,186),(38.82,390,232)) +
    levels(-76.21,55.915,(19.207,433,327),(10.79,433,432)) +
    levels(-75.128,61.146,(19.207,497,318),(10.79,497,435)) +
    levels(-73.841,66.281,(19.207,554,324),(10.79,554,440)) +
    levels(-83.01,86.03,(0,815,566)) + levels(-86.05,87.95,(0,852,565)) +
    levels(-41.48,89.26,(0,649,538)))


def side_view():
    start = [-170,4,34,.375,1100,610,459]
    spread = [34,4,52,.32,360,90,174]

    def errors(p):
        x,y,z,a,f,c,k = p
        X,H,Z,U,V = OBLIQUE.T
        depth = (X-x)*np.cos(a)+(Z-z)*np.sin(a)
        right = (Z-z)*np.cos(a)-(X-x)*np.sin(a)
        return np.c_[right*f/depth+c-U,(y-H)*f/depth+k-V]

    def loss(p):
        return np.r_[errors(p).ravel()/6,(p-start)/spread]

    q = least_squares(loss,start,loss='soft_l1',f_scale=1.68,x_scale='jac').x
    print('py_18 camera',q.round(3))
    print('fixed controls',len(OBLIQUE),'RMS px',rms(errors(q)))
    x,y,z,a,f,c,k = q
    estimates=[]
    for X,Z,marks in [
        (-83.01,86.03,[564,494,445,395,322,272,236,215,191]),
        (-86.05,87.95,[565,495,444,395,322,270,234,215,189]),
    ]:
        depth=(X-x)*np.cos(a)+(Z-z)*np.sin(a)
        estimates.append((k-np.array(marks))*depth/f+y)
    print('corner profiles (m)',np.round(estimates,2))
    print('mean (m)',np.mean(estimates,axis=0).round(2))


# The three restored shafts have their own checks. These are the actual
# evenly spaced column centres used by ulpia() on the architrave.
SHAFTS=np.array([[-76.201,19.207,55.992,156,507],
                 [-75.021,19.207,61.137,244,507],
                 [-73.841,19.207,66.281,333,509]])
CORNER=np.array(
    levels(-83.01,86.03,(28.64,647,351),(20.04,647,504)) +
    levels(-86.05,87.95,(28.64,671,350),(20.04,673,504)) +
    levels(-85.46,97.6,(28.64,848,350),(20.04,848,502)))


def rms(delta):
    return round(float(np.linalg.norm(delta)/np.sqrt(len(delta))),4)


def as_built(q, size):
    """Reproject finished wall heights and eight marks excluded from the fit.

    For the profile marks use the OSM wall planes, not the projecting lip.
    The two upper windows use the recessed photographic plane. The step
    out from the chord and panel depth match flank() in forum-house.js.
    """
    profiles = CORNER.copy()
    profiles[::2, 1] = 28.382
    profiles[1::2, 1] = 19.739
    origin = np.array([-86.05, 87.95])
    edge = np.array([-85.46, 97.6]) - origin
    normal = np.array([-edge[1], edge[0]]) / np.linalg.norm(edge)
    pairs = []
    for fraction, u in [(.236, 713), (.583, 774)]:
        x, z = origin + edge*fraction + normal*(.133+.118)
        pairs += levels(x, z, (23.179, u, 438), (19.811, u, 502),
                        (26.70, u, 382), (25.32, u, 404))
    return dict(profileRmsPx=rms(residual(profiles, size, q)),
                windowSamples=len(pairs), windowRmsPx=rms(residual(np.array(pairs), size, q)))


def telephoto(pts, size, debug=False):
    expected=175*size[0]/36
    start=[-322,17.5,99,-.103,.061,expected]
    spread=[130,14,30,.22,.15,.12*expected]

    def loss(q):
        return np.r_[residual(pts,size,q).ravel()/6,
                     residual(SHAFTS,size,q).ravel()/4,
                     residual(CORNER,size,q).ravel()/15,(q-start)/spread]

    q=least_squares(loss,start,loss='soft_l1',f_scale=1.717,x_scale='jac').x
    fallback=least_squares(lambda p: loss(np.r_[p,expected]),start[:5],
                           loss='soft_l1',f_scale=1.717,x_scale='jac').x
    raw=np.r_[fallback,expected]
    metrics={}
    for name,sample in [('nominal',raw),('fit',q)]:
        errors=[rms(residual(p,size,sample)) for p in (pts,SHAFTS,CORNER)]
        if debug:
            print(name,'camera',sample.round(4),'church, columns, corner RMS px',errors)
        metrics[name]=dict(fPx=round(float(sample[-1]),4),churchRmsPx=errors[0],
                           columnsRmsPx=errors[1],cornerRmsPx=errors[2])
    metrics['asBuilt'] = as_built(q, size)
    if debug:
        print('profile at OSM planes and window checks', metrics['asBuilt'])
    # Preserve precision on the closely spaced reliefs. The closest
    # of the measured surfaces is more than 370 m from this lens.
    return q,dict(auxiliary=metrics,nearClip=320)


if __name__=='__main__':
    side_view()
