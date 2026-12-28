"""Recheck paired high and ground observations of SS. Nome di Maria.

The street view is cropped. EXIF and accepted heights enter as soft priors.
This is a camera fit, not an architectural survey. Pixel residuals use the
specified half-size comparison plates. Use --write only after inspection.
"""
from pathlib import Path
import argparse
import json
import numpy as np
from scipy.optimize import least_squares

VIEWS = Path(__file__).with_name('views.json')
# From the piazza corner in the Loreto frame, looking at the Nome drum.
CENTRE = (-7.09, 65.7)
# Upper cross, ball, main lip and capital, arch crown, window foot, lantern
# sill, oculus, lead spring, flashing, architrave, hood, drum opening top
# and sill, string course, terrace, entablature, cap, lintel, two aperture
# radii and balustrade radius.
INITIAL = np.array([52, 50.1, 46.3, 45.7, 44.9, 41.7, 39.09, 31.31, 28.08,
                    27.48, 26.65, 25.58, 24.3, 19.6, 18.4, 16.32, 14.27,
                    11.5, 8.03, 10.41, 10.51, 13])
SIGMA = np.array([.06,.49,.95,1,1,1,.76,.77,1,1,1,1,.9,1,1,.7,.6,.6,.6,.61,.55,.7])
PROFILES = {
    'd2_10': [(945,238),(942,347),(943,568),(941,601),(937,629),(936,807),(943,878),
              (912,1253),(910,1372),(910,1417),(912,1464),(910,1543),(910,1634),
              (910,1845),(909,1896),(909,2051),(909,2193)],
    'm6_1': [(1000,43),(1000,153),(979,367),(978,393),(978,409),(978,571),(992,633),
             (901,934),(901,1061),(900,1097),(900,1142),(901,1258),(901,1342),
             (901,1587),(901,1633),(877,1771),(877,1940),(875,2064),(875,2238)],
}
CAMERAS = [
    # position, yaw, pitch, focal length in resized pixels, standard deviations
    ('d2_10', [925,1400], [-138.31,36.1,-55,.742,-.077,4052], [21,5.4,19,.22,.21,247]),
    ('m6_1', [919,1321], [-100,1.75,81,-.17,.232,2164], [19,1,4,.25,.31,280]),
]


def controls(key, v):
    def item(y, r, u, w, i, z=0.):
        t = np.pi+i*np.pi/4
        return [CENTRE[0]+np.cos(t)*r+np.sin(t)*z, y,
                CENTRE[1]+np.sin(t)*r-np.cos(t)*z, u*.5,w*.5]
    high = key == 'd2_10'
    radius = [0,0,2.9,2.92,2.74,2.74,3.09,v[19],11.13,12.18,12.3,
              v[20]+.439,v[20],v[20],v[20]+.18,v[21],v[21],12.73,13]
    marks = [item(y,r,u,w,int(high)) for y,r,(u,w) in zip(v,radius,PROFILES[key])]
    if high:
        marks.extend([item(v[7],v[19],592,1256,2), item(v[7],v[19],1235,1253,0),
                      item(v[12],v[20],558,1638,2), item(v[12],v[20],1256,1638,0),
                      [-28.05,36.84,31.75,182,450.5]])
    else:
        marks.extend([item(v[7],v[19],564,973,1), item(v[7],v[19],1314,973,-1),
                      item(v[12],v[20],520,1395,1), item(v[12],v[20],1361,1395,-1),
                      item(.68,12.85,875,2614,0), item(7.77,12.86,750,2238,0,-2.21),
                      item(7.77,12.86,991,2238,0,2.21)])
    return np.array(marks)


def residual(plate, size, cam):
    x,y,z,a,p,f = cam
    u,h,v = plate[:,:3].T
    depth = (u-x)*np.cos(a)+(v-z)*np.sin(a)
    den = depth*np.cos(p)+(h-y)*np.sin(p)
    du = ((v-z)*np.cos(a)-(u-x)*np.sin(a))*f/den
    dv = (depth*np.sin(p)-(h-y)*np.cos(p))*f/den
    return np.c_[du,dv] + np.array(size)*.5 - plate[:,3:]


def objective(q):
    profile = q[:len(INITIAL)]
    costs = [(profile-INITIAL)/SIGMA]
    for params, (key,size,start,spread) in zip(q[len(INITIAL):].reshape(-1,6),CAMERAS):
        costs.extend([(params-start)/spread,
                      residual(controls(key,profile),size,params).ravel()/4.75])
    return np.concatenate(costs)


def fit():
    q = least_squares(objective,np.r_[INITIAL,*[p[2] for p in CAMERAS]],
                      loss='soft_l1',f_scale=2).x
    print('Estimated levels and radii (m)',q[:len(INITIAL)].round(3))
    rows = []
    for cam,(key,size,_,_) in zip(q[len(INITIAL):].reshape(-1,6),CAMERAS):
        err = residual(controls(key,q[:len(INITIAL)]),size,cam)
        x,y,z,a,p,f = cam
        pose = [x,y,z,x+100*np.cos(a),y+100*np.tan(p),z+100*np.sin(a),
                np.degrees(2*np.arctan(size[1]/(2*f)))]
        print(f'{key} {len(err)} points  radial RMS {np.mean(np.sum(err**2,axis=1))**.5:.3f} px')
        rows.append(dict(key=key,id='loreto',size=size,camera=np.round(pose,4).tolist()))
    return rows


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--write',action='store_true')
    rows = fit()
    if parser.parse_args().write:
        views = json.loads(VIEWS.read_text())
        for row in rows:
            i = next((i for i,old in enumerate(views) if old['key']==row['key']),None)
            if i is None:
                views.append(row)
            else:
                views[i] = row
        VIEWS.write_text('[\n  '+',\n  '.join(json.dumps(s,separators=(',',':')) for s in views)+'\n]\n')
