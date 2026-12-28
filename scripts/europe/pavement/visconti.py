"""V2. Fit a single camera to the sarcophagus, columns and marble.

The stone squares keep the 1.800 m pitch and orientation of the nave.
Measurements on Dall'Orto IMG 6926 are at width 960. The fitted camera
is for comparison, independent of UVs for the wall of the monument.
"""
import json
import numpy as np
from scipy.optimize import least_squares
from build import SRC, VISCONTI, BAYS

# Deliberately unused in the fit. Four tips of the central motif and the
# two pale discs against black on either side of it.
CHECK = np.float64([
    (-.38,0,330,1267),(.38,0,709,1250),(0,-.38,504,1200),(0,.38,541,1334),
    (-.72,.277,129,1329),(.72,.277,928,1289)])
CAM = json.loads((SRC/'aisles/west.json').read_text())['fittings']['2']['camera']
# u from the bay centre towards the right, d perpendicular to the wall.
# Start the marble at the old wall camera's intersection with its centre.
SEED = np.r_[CAM[:4],0.,0.,np.array(CAM[4:])*1.92,.189,1.869]
SIGMA = np.r_[1.,.14,3.,.06,.1,.01,490.,50.,104.,.22,.57]


def project(params, points):
    u,y,d,tilt,yaw,roll,f,cx,cy = params[:9]
    front = np.array([np.cos(tilt)*np.sin(yaw),np.sin(tilt),-np.cos(tilt)*np.cos(yaw)])
    right = np.array([np.cos(yaw),0,np.sin(yaw)])
    up = np.cross(right,front)
    axes = [np.cos(roll)*right+np.sin(roll)*up,np.sin(roll)*right-np.cos(roll)*up,front]
    local = (points-[u,y,d])@np.array(axes).T
    return f*local[:,:2]/local[:,2:]+[cx,cy]


def floor(params,marks):
    x,z = (marks[:,:2]*1.8+params[-2:]).T
    return project(params,np.c_[x,np.zeros(len(x)),z])-marks[:,2:]


def surface(s,r,depth):
    # Same front as pierPlate.at in inside/aisles/monuments.js.
    u,y,d,t,f,cx,cy = CAM
    v = (cy-r)/f
    row = y+(d-depth)*(np.sin(t)+v*np.cos(t))/(np.cos(t)-v*np.sin(t))
    col = u+(s-cx)/f*((d-depth)*np.cos(t)+(row-y)*np.sin(t))
    return [col,row,depth]


def wall_points():
    # Four inscription and four lip corners. Use physical faces from
    # inside/aisles/south.js, and four marks on each separate column.
    corners = [(.971,[(82,132),(419,132),(82,241),(419,241)]),
               (1.011,[(75,114),(424,114),(75,129),(424,129)])]
    points = [surface(s,r,d) for d,marks in corners for s,r in marks]
    measured = [[157,258],[801,259],[157,461],[808,463],[146,213],[810,214],[144,247],[812,248]]
    for side in (-1,1):
        x = .054+side*.876
        points.extend([[x-.3365,0,.976],[x+.3365,0,.976],[x,2.734,.842],[x,.36,.83]])
    measured.extend([[206,1238],[368,1235],[278,557],[289,1137],
                     [644,1220],[797,1213],[689,557],[703,1128]])
    return np.float64(points),np.float64(measured)


def fit():
    points,measured = wall_points()
    # Regularise the previous view lightly at 19 wall positions. Those
    # are not observations and are excluded from reported errors.
    wall = np.float64([[u,y,.976] for u in (-1.31,0.,1.31) for y in (3.09,3.74,4.16)]
           +[[.054+s*.876,y,.84] for s in (-1,1) for y in (0.,.41,1.45,2.67)]
           +[[u,5.372,0.] for u in (-1.,1.)])

    def residual(p):
        ties = floor(p,VISCONTI)
        ties[0] *= 2.5
        return np.r_[ties.flatten(),.9*(project(p,points)-measured).flatten(),
                     .24*(project(p,wall)-project(SEED,wall)).flatten(),7.6*(p-SEED)/SIGMA]

    p = least_squares(residual,SEED).x
    rms = lambda d: np.sqrt((d*d).sum(axis=1).mean())
    def errors(q):
        return np.array([rms(project(q,points)-measured),rms(floor(q,VISCONTI)),rms(floor(q,CHECK))])
    original = SEED.copy()
    original[-2:] = [0,3.]
    print('RMS at 960 px. Wall 16, stone 6, reserved 6')
    print('Before',errors(original).round(3),'updated',errors(p).round(3))
    assert np.all(errors(p)<[6.3,7.4,8.6])
    u,y,d,tilt,yaw,roll,f,cx,cy,a,b = p
    origin = [16-a,28.8-b]
    print('Origin',np.round(origin,7))
    assert np.allclose(origin,next(q['origin'] for q in BAYS if q['name']=='bay2'),rtol=0,atol=1.e-5)
    x,z = 16-u,28.8-d
    w,h = 880,1286
    camera = dict(eye=[x,y,z],target=[x-np.sin(yaw),y+np.tan(tilt),z+np.cos(yaw)])
    result = dict(camera=camera, fov=np.rad2deg(2*np.arctan(480*h/(w*f))),
                  bearing=roll, hShift=1-cx/480,shift=1-cy*w/(h*480))
    print(json.dumps(result))
    return result


if __name__=='__main__':
    fit()
