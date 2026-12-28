"""Fit each rail separately to IPR 2026 and 2023 and check staff clearances.

OSM gives centreline coordinates, the physical 1435 mm gauge and the
direction of each service. A point between two bends of a tramway is
not a line segment. Offset observations are centimetres normal to each
unwrapped OSM path. No interval in shadow is assigned a zero observation.
"""
from mala_survey import *
from mala_zps import rows,shapely
from scipy.interpolate import BSpline
from functools import lru_cache
from mostecka_grade import regions

# Offsets read between the rail-head responses in the two image strips.
# At lines 42–62 and 108–121 only one of the two years resolves both rails.
# Keep the 2023 witnesses separate for independent checks.
OBS=[
   [(42,-15),(45,-12),(48,-20),(50,-21),(52,-14),(55,-2),(58,-4),(60,-6),(63,-7),
    (65,-8),(68,-17),(70,-18),(73,-11),(75,-3),(78,6),(80,8),(84,10),(86,9),
    (90,4),(95,-4),(100,-10),(103,-10),(105,-7),(107,-9),(110,-12),(113,-8),
    (115,-5),(120,-1),(125,-5),(128,-19),(130,-29),(132,-30),(135,-25),
    (153,-7),(155,-8),(160,-16),(165,-14),(170,-7),(175,10),(180,14)],
   [(48,-12),(51,-13),(54,-17),(58,-19),(60,-15),(62,-14),(65,-11),(68,-9),
    (70,-9),(73,-12),(75,-14),(78,-15),(80,-14),(85,-10),(90,-5),(95,4),
    (100,10),(103,11),(105,1),(108,-17),(110,-23),(114,-23),(120,-18),
    (125,-17),(130,-18),(135,-22),(150,-17),(164,-39),(165,-45),(170,-30),
    (175,-26),(180,-19)]]
CHECK=[
  [(65,-6),(70,-19),(73,-10),(75,-4),(78,6),(83,10),(90,4),(97,-7),(103,-9),(113,-10),(117,-3),(163,-10)],
  [(60,-19),(64,-11),(71,-9),(77,-16),(82,-13),(86,-8),(95,3),(102,11),(107,-12),
   (110,-19),(116,-25),(120,-17),(151,-16),(157,-16),(160,-22)]]
GAUGE=1.435
HEAD=.0555
LIP=.0235
GROOVE=.036
HEAD_OFFSET=(GAUGE+HEAD)/2

@lru_cache
def osm():
    rows=json.loads((HERE/'mala_railways.json').read_text())
    return {int(k):v for k,v in rows['features'].items()}

@lru_cache
def fitted(i):
    prior=path(ORDER[i],osm())
    f,last=curve(prior)
    s=np.arange(0,218.01,1.)
    a=np.arange(0,s[-1],3.0)
    knots=np.r_[[s[0]]*3,a,[s[-1]]*4]
    basis=BSpline(knots,np.eye(len(knots)-4),3)
    j,d=np.array(OBS[i]).T
    target=f(j)+normals(f(j,1))*(d*.01)[:,None]
    M=np.vstack([basis(j)/.041,basis(s)/.436,basis(s,2)/.154,basis(a[1:]-.01,3)/.004])
    b=np.vstack([target/.041,f(s)/.436,np.zeros((len(s)+len(a)-1,2))])
    ctrl=np.linalg.lstsq(M,b,rcond=None)[0]
    return BSpline(knots,ctrl,3),f

def metrics(i):
    fit,p=fitted(i)
    s=np.arange(2,195,.025)
    curve2=np.linalg.norm(fit(s,2),axis=-1)
    speed=np.linalg.norm(fit(s,1),axis=-1)
    points=fit(s)
    check=np.array(CHECK[i])
    j=check[:,0]
    errors=np.sum((fit(j)-p(j))*normals(p(j,1)),axis=1)-check[:,1]*.01
    print(i,'radius',round(1/curve2.max(),2),'velocity',speed.min(),speed.max(),
          'holdout cm',np.round(100*np.percentile(abs(errors),[50,90,100]),2))
    j,d=np.array(OBS[i]).T
    e=(np.sum((fit(j)-p(j))*normals(p(j,1)),axis=1)-d*.01)
    print('fit cm',np.round(100*np.percentile(abs(e),[50,90,100]),2))
    road=shapely.union_all([g for k,r,g,t in rows('OPL',kinds=['road'])])
    paths=LineString(points)
    v=normals(fit(s,1))
    for side in [-1,1]:
        lip=LineString(points+v*(side*(GAUGE*.5+HEAD+.013)))
        print('rail',side,'off road',round(lip.difference(road).length,3),'Mostecka overlap',round(lip.intersection(regions()[0]).length,3))
    x=shapely.points(fit(np.arange(72,98)))
    print('boarding distance',np.round(shapely.distance(x,road.boundary),2))
    return paths

def proof():
    for date in [26,23]:
        im=plan() if date==26 else cv2.imread(str(TEMP/'tram23.png'))
        for i in range(2):
            f,p=fitted(i)
            s=np.arange(0,210,.036)
            for side in [-1,1]:
                a=f(s)+normals(f(s,1))*side*HEAD_OFFSET
                cv2.polylines(im,[np.int32(np.round(plan_at(a)*16))],False,(161,220,32) if i else(37,138,244),1,cv2.LINE_AA,4)
        cv2.imwrite(str(TEMP/f'fit{date}.jpg'),im,[1,96])
if __name__=='__main__':
    p0,p1=(metrics(i)for i in range(2))
    print('min track separation',p0.distance(p1))
    proof()
