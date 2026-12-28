"""Place T3SUCS 7156 on the rail heads used by mala_floor.py.

Distances are metres. Position is the spline parameter of the midpoint
between bogies. Use chords, not arc lengths, for the two rigid bases.
No camera-dependent scaling, yaw, track offset or floor lift.
"""
from functools import lru_cache
import json
from pathlib import Path
import sys
import numpy as np
from scipy.optimize import brentq
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from mala_rails import fitted,HEAD_OFFSET
from mala_terrain import Patch

AXLE=1.90
CENTRES=6.40
COUPLER=7.60
PICKUP=3.20
# On the 960 px rendition of the 2007 V28. The small features have
# lower weight than the architectural observations in registration.py.
# Each row has forward, right, height relative to railhead and (u,v).
MARKS=[
 (7,0,3.10,225,647),          # top of motor car
 (6.929,.574,1.132,165,811),  # headlights
 (6.929,-.574,1.132,262,817),
 (7,0,.799,214,836),          # bumper
 (6.928,0,2.877,222,665),     # route box
 (6.178,-1.025,1.59,317,786), # first side pillar
 (-6.415,-1.022,2.69,386,721),
 (COUPLER,0,.474,194,881)]

@lru_cache
def ground():
    return Patch((-573,-170,-490,-88))

def normal(v):
    return v[::-1]*[-1,1]

def assemble(s,track=1):
    f=fitted(track)[0]
    def pair(t):
        half=brentq(lambda a:np.linalg.norm(f(t+a)-f(t-a))-AXLE,.83,1.09)
        return np.array([t-half,t+half])
    def pivot(u):
        return f(pair(s+u)).mean(0)
    span=brentq(lambda u:np.linalg.norm(pivot(u)-pivot(-u))-CENTRES,2.95,3.47)
    chain=np.array([pair(s-span),pair(s+span)])
    centres=f(chain)
    pins=centres.mean(1)
    forward=(pins[0]-pins[1])/CENTRES
    origin=pins.mean(0)
    heights=ground().sample(pins)
    grade=(heights[0]-heights[1])/CENTRES
    def local(t,u,y):
        x,z=origin+forward*t+normal(forward)*u
        return np.array([x,heights.mean()+grade*t+y,z])
    local.forward=forward
    local.grade=grade
    local.centres=centres
    local.chain=chain
    return local

def observations(s):
    point=assemble(s)
    return [(point(t,u,y),(x,v))for t,u,y,x,v in MARKS]

def vehicle(s):
    point=assemble(s)
    f=fitted(1)[0]
    pivots=point.centres.mean(1)
    assert abs(np.linalg.norm(pivots[1]-pivots[0])-CENTRES)<1e-8
    wheels=[]
    errors=[]
    for pair,stations in zip(point.centres,point.chain):
        v=(pair[0]-pair[1])/AXLE
        assert abs(np.linalg.norm(v)-1)<1e-8
        for a,t in zip(pair,stations):
            # Wheel axes are parallel on each bogie. Measure the miss
            # normally to the independently curved rail at each wheel.
            contact=a+np.array([[-1],[1]])*HEAD_OFFSET*normal(v)
            for p in contact:
                q=brentq(lambda u:np.dot(f(u)-p,f(u,1)),t-.12,t+.12)
                errors.append(abs(np.linalg.norm(f(q)-p)-HEAD_OFFSET))
            h=ground().sample(contact)
            wheels.append(np.c_[contact[:,0],h,contact[:,1]].round(6).tolist())
    assert max(errors)<.002
    def xyz(xz):
        return np.stack([xz[:,0],ground().sample(xz)+5.491,xz[:,1]],axis=1)
    # Match the last nodes of the existing runs at z=-124.049. The
    # collector crosses a node on run 1, not a free end between samples.
    runs=[]
    anchor=point(PICKUP,0,0)
    pickup=brentq(lambda u:np.dot(f(u)-anchor[[0,2]],point.forward),s-5,s-2)
    for i in range(2):
        path=fitted(i)[0]
        start=brentq(lambda u:path(u)[1]+124.049,155,169)
        stations=np.arange(start-.87,131,-1.18)
        if i==1:stations=np.sort(np.r_[stations,pickup])[::-1]
        runs.append(xyz(path(stations)).round(6).tolist())
    contact=xyz(f(np.array([pickup])))[0]
    offset=np.dot(contact[[0,2]]-anchor[[0,2]],normal(point.forward))
    assert abs(offset)<.51
    data=dict(station=round(s,7),origin=point(0,0,0).round(7).tolist(),
        forward=point.forward.round(9).tolist(),grade=round(point.grade,8),
        wheels=wheels,wires=runs,shoe=[PICKUP,round(contact[1]-anchor[1],6),round(offset,6)])
    print('V28 station, origin, axis',data['station'],data['origin'],data['forward'])
    print('contact error mm max',round(1000*max(errors),3),'shoe',data['shoe'])
    print('corners and couplers',np.array([point(t,u,0)[[0,2]]for a in (1,-1)
        for t,u in [(a*7,1.25),(a*7,-1.25),(a*COUPLER,0)]]).round(3).tolist())
    return data

def write_vehicle(path,s):
    path.write_text(json.dumps(vehicle(s),separators=(',',':'))+'\n')
