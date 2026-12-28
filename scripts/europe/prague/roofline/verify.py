"""Camera checks for Mostecká. The four small gable tips are withheld
from both camera fits. The photographs also informed the geometry.
See CREDITS.txt for the original image names and terms.
"""
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from registration import TIES, match, project

V20_PIX = np.array([
    [467.4,370.5],[512.5,388],[900.2,385],[875.8,416],[858.7,411],[1144.5,416.8],
    [486,655],[926,647],[868,711],[839,705],[730,716],[600,725]
])
# Six spires and six eave/gable intersections, including one partially
# obscured return. Fit this photograph independently of V29, at 1920 × 1200.
V20_PTS = np.vstack([TIES[:11,:3],[-398.4,24.59,-118.9]])


def match20():
    start=np.array([-338.2,35.15,-93.,-136.,-1.,859,0.])
    def err(q):
        return project(np.r_[q,0.,0.],V20_PTS,[960,600])-V20_PIX
    def cost(q):
        return np.r_[err(q).ravel(),(q-start)*[4.,10.,1,.1,.1,.003,.01]]
    q=least_squares(cost,start,loss='soft_l1',f_scale=3.).x
    return np.r_[q,0.,0.],np.linalg.norm(err(q),axis=1)


# A.Savin, 20 July 2016, Canon EOS 7D Mark II, 9 mm. New readings in
# the full 4839 x 3025 raster, with a common set of physical vertices
# for both tower photographs. The chimney references are the masonry
# tops below the pipes. Keep the old 12-point pose as a separate check.
MEASURE20=np.array([[1179,938],[1292,982],[2269,969],[2207,1053],[2165,1039],[2883,1047],
 [1233,1658],[2336,1635],[2175,1807],[2114,1787],[1844,1813],[744,1973],[1588,1878],
 [1271,1604],[1492,1596],[1789,1587],[2057,1578],[1201,1623],[2222,1609],[40,1147],[145,1154]])

def shifted20():
    from projection import marks
    world=marks(TIES)[:,:3]
    start=match20()[0]
    def err(q):
        return project(q,world,[960.,600.])-MEASURE20*(1920./4839)
    def cost(q):
        weight=[2.,4.,1.9,.18,.1,.016,.02,.014,.012]
        return np.r_[err(q).ravel(),(q-start)*weight]
    q=least_squares(cost,start,loss='soft_l1',f_scale=2.).x
    return q,np.linalg.norm(err(q),axis=1)

def camera20():
    from registration import axes
    q=shifted20()[0]
    _,down,axis=axes(q)
    return dict(eye=q[:3].round(7).tolist(),target=(q[:3]+axis*20).round(7).tolist(),
                up=(-down).round(8).tolist(),fov=round(float(np.degrees(2*np.arctan(600./q[5]))),7),
                hShift=round(float(-q[7]/960.),9),shift=round(float(-q[8]/600.),9),
                w=1920,h=1200,nearClip=3.2)


def rms(d):
    return np.sqrt(np.mean(d**2))


if __name__=='__main__':
    marks=json.loads(Path(__file__).with_name('crests.json').read_text())
    new,checks=shifted20()
    residual=project(new,marks['world'],[960.,600.])-np.array(marks['v20'])*1920./4839
    caps=np.linalg.norm(residual,axis=1)
    print('2016 revised pose',round(rms(checks),3),'caps',round(rms(caps),3),'max',round(max(caps),3))
    assert rms(checks)<2.5 and rms(caps)<1.65 and max(caps)<2.25
    for key,fit,width,center in [('v29',match,8623,[960,365.5]),('v20',match20,4839,[960,600])]:
        pose,errors=fit()
        uv=1920./width*np.array(marks[key])
        d=project(pose,marks['world'],center)-uv
        gaps=np.linalg.norm(d,axis=1)
        print(key,len(errors),'ties RMS',round(rms(errors),3),'max',round(max(errors),3))
        print(key,'dormer RMS',round(rms(gaps),3),'max',round(max(gaps),3),d.round(2).tolist())
        assert rms(errors)<(6.5 if key=='v29' else 4.3)
        assert rms(gaps)<6 and max(gaps)<8
