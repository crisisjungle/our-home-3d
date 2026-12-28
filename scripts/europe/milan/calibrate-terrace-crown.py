"""Coping of the two lower flights in Zairon's Strebewek 10.

Read the geometry dump from terrace-crown-check.mjs. Only the southern
overhead view sets the dimensions. Strebewek 04 supplies an independent
oblique check of pair spacing and the shapes of the palmettes. Its exact
bay is unknown. The optional camera file places that LOCAL view on the
model at x=40 to inspect the carving, not to identify a public viewpoint.

All numbers are projections in the stated photo frames. Foreground
obstruction, lighting and recognition of the carved motifs are not scored.
Both pictures are by Zairon, CC BY-SA 4.0, see milan/CREDITS.txt.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).parent
FLIGHT = json.loads((HERE/'terrace-fit.json').read_text())
FOOT, CAP = 3.71119, 7.05856
ANGLE = np.arctan(.77033)
CS, SN, T = np.cos(ANGLE), np.sin(ANGLE), np.tan(ANGLE/2)
PITCH = ((11.711-FOOT)/CS-.047*T)/(21+.461*T)
CENTRE = .461*PITCH+.047
CROWN = 2*.461*PITCH+.148

# 3840 x 3007 original, in the right/left crops at (2470,1470)
# and (700,1480). Pairs at k=-3...16. The first post at the spire
# and the last four on the obscured return are not used for spacing.
SOUTH = {
    'E': (30.4, [2470,1470],
          [[50,104],[59,145],[68,190],[79,233],[94,243],[108,255],[124,261],[138,274],
           [155,282],[175,291],[192,302],[209,314],[231,318],[253,333],[277,347],[302,362],
           [327,374],[353,393],[382,406],[412,420],[445,439],[480,456],[519,474],[559,493]],
          [[200,97],[206,148],[218,186],[230,229],[249,241],[264,250],[282,257],[302,269],
           [322,279],[343,289],[366,299],[388,307],[412,321],[439,332],[467,341],[494,358],
           [530,370],[558,392],[593,402],[630,420]], [[56,311],[546,606]]),
    'W': (40., [700,1480],
          [[582,88],[575,138],[571,173],[554,210],[543,224],[527,232],[511,241],[495,249],
           [478,257],[460,269],[444,273],[425,286],[407,296],[385,302],[363,315],[342,327],
           [318,341],[282,355],[256,370],[232,385],[208,392],[185,410],[147,424],[110,444]],
          [[451,87],[443,131],[432,172],[417,215],[405,224],[393,230],[379,236],[359,246],
           [341,252],[324,259],[303,267],[279,276],[254,286],[230,296],[204,305],[177,318],
           [146,328],[116,345],[82,359],[48,376]], [[571,289],[102,594]])
}

# 3840 x 2839 original, at half scale with 390 rows removed above.
# The camera controls are two traces of the rings plus the verticals.
# The 16 pairs below were NOT used for the local camera fit.
RINGS = np.array([[243,351],[293,387],[340,419],[389,457],[439,495],[491,533],[541,573],
                  [593,613],[646,653],[702,692],[755,734],[812,778],[867,817],[925,859],
                  [984,901],[1043,944],[1099,988]])
NEXT = np.array([[1180,902],[1218,902],[1253,903],[1149,892],[1114,860],[1080,836],
                 [1044,809],[1010,788],[977,762],[942,736],[907,716]])
FRONT = np.array([[236.5,206.5],[285.5,241.5],[332,278.5],[380.5,312.5],[429,345.5],
                  [479.5,383.5],[528,413],[581,460],[631,494],[683,533],[735,571.5],
                  [792,611.5],[846.5,652.5],[902.5,694],[956,731],[1010,774]])
REAR = np.array([[297.5,234],[341,273.5],[388.5,300.5],[433.5,333],[475,368],[517,403.5],
                 [566,440.5],[615.5,472],[663,515],[713,546],[763.5,583.5],[814,621.5],
                 [865.5,658],[915,697],[969.5,736],[1028.5,778]])


def verticals(path):
    if not path:
        return np.array([-.01694068, .12319964])
    import cv2 as cv
    im = cv.imread(str(path))
    if im is None or im.shape[:2] != (2839,3840):
        raise ValueError('Expected Strebewek 04, 3840 x 2839')
    segments = cv.createLineSegmentDetector().detect(cv.cvtColor(im, cv.COLOR_BGR2GRAY))[0]
    lines = segments.reshape(-1,2,2)/2-[0,390]
    dx, dy = np.diff(lines, axis=1)[:,0].T
    use = (abs(dx)<.28*abs(dy)) & (abs(dy)>42)
    x, y = (lines[use].mean(axis=1)-[960,320]).T/1000
    def error(v):
        return (v[0]+x*v[1])*dy[use]-dx[use]*(1+v[1]*y)
    v = least_squares(error, [-.04,.1], loss='cauchy', f_scale=.65).x
    print('Vertical evidence', len(x), v)
    return v


def station(k,h):
    u = k*PITCH
    x = np.where(k<0,u-CENTRE*T,(u+CENTRE*T)*CS-h*SN)
    return FOOT+np.where(k==0,-h*T,x), CAP+np.where(k<=0,h,(u+CENTRE*T)*SN+h*CS)


def old(k):
    x, y = station(k,CROWN)
    return x, y+np.where(k%2,.558,.616), np.zeros_like(x)


def rms(q):
    return np.sqrt(np.mean(np.sum(q*q, axis=-1)))


def compare(name, near, far, before, rows):
    observed = far-near
    err = rms(rows[1]-rows[0]-observed)
    print(f'{name}, {len(near)} pairs. RMS px, near {rms(before-near):.2f} -> '
          f'{rms(rows[0]-near):.2f}, rear {rms(rows[1]-far):.2f}, '
          f'pair vector {rms(observed):.2f} -> {err:.2f}')
    assert err < .4*rms(observed)
    return err


def south(heads):
    f = FLIGHT
    v = np.subtract(f['target'], f['eye'])
    v /= np.linalg.norm(v)
    right = np.cross(v, f['up'])
    right /= np.linalg.norm(right)
    frame = np.stack([right, np.cross(v,right), v])
    focal = 1504/np.tan(np.deg2rad(f['fov']/2))
    widths = []
    for name,(x0,offset,front,back,edge) in SOUTH.items():
        def project(u, h, d):
            xyz = np.stack(np.broadcast_arrays(x0+d,25.36+h,31.18-u),-1)
            q = (xyz-f['eye']) @ frame.T
            return q[...,:2]/q[...,2:]*focal+[1920,1504*(1-f['shift'])]-offset

        a, b = np.array(front), np.array(back)
        # Project a vertical from each head to its edge of the coping.
        x, y = station(np.arange(21),CROWN)
        u, v = np.subtract(*edge)
        def normal(h):
            q = a[3:]+project(x,y,0)-project(x,y+h,0)
            return (q-edge[0]) @ np.array([-v,u])/np.hypot(u,v)
        height = least_squares(normal, np.full(21,.68)).x
        k = np.arange(-3,17)
        x, y = station(k,CROWN)
        sign = -1 if name=='E' else 1
        def relative(d):
            return (project(x,y+.685,d*sign)-project(x,y+.685,0)-(b-a[:20])).ravel()
        width = least_squares(relative, [.96]).x[0]
        widths.append(width)
        print(f'{name} median stem rise {np.median(height):.3f} m, pair spacing {width:.3f} m')
        rows = [project(*r.T) for r in heads[name][:,k+4]]
        compare(name, a[:20], b, project(*old(k)), rows)
    print(f'Shared pair spacing to 1 cm: {np.mean(widths):.2f} m')


def basis(p):
    pan, tilt, roll = p[3:6]
    x = np.array([np.cos(pan),0,-np.sin(pan)])
    v = np.array([np.sin(pan)*np.cos(tilt),np.sin(tilt),np.cos(pan)*np.cos(tilt)])
    y = np.cross(v,x)
    return np.stack([x*np.cos(roll)+y*np.sin(roll),x*np.sin(roll)-y*np.cos(roll),v])


def oblique(heads, start, vertical):
    # The inner end is hidden. Sweep plausible first-ring indices instead
    # of choosing the lowest flower residual and treating it as a survey.
    def project(p,u,h,d):
        xyz = np.stack(np.broadcast_arrays(-u,h,d),-1)
        q = (xyz-p[:3]) @ basis(p).T
        return q[...,:2]/q[...,2:]*p[6]+[960,319.75]
    def controls(p):
        close = start+.5-np.arange(len(RINGS))
        far = np.r_[[-.5,-1.5,-2.5], np.arange(8)+.5]
        c = project(p,*station(close,CENTRE),0)-RINGS
        d = project(p,*station(far,CENTRE),9.6)-NEXT
        v = basis(p)[:,1]
        upright = np.array([-v[0]/v[1],-1000*v[2]/v[1]/p[6]])-vertical
        return np.r_[c.ravel(),d.ravel(),1250*upright]
    p = least_squares(controls, [-5,9,-18,-.07,-.1,0,2250], loss='soft_l1', f_scale=4).x
    k = start+1-np.arange(len(FRONT))
    rows = [project(p,*r.T) for r in heads['W'][:,k+4]]
    print(f'04 / k={start}, 28 ring controls RMS {rms(controls(p)[:-2].reshape(-1,2)):.2f} px')
    compare('Held oblique', FRONT, REAR, project(p,*old(k)), rows)
    eye = p[[2,1,0]]+[40,25.36,31.18]
    _, down, view = basis(p)[:,::-1]
    return [f'hold{start}-40', eye.tolist(), (eye+10*view).tolist(),
            np.rad2deg(2*np.arctan(710/p[6])), 0, (-down).tolist(), [0,0]]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mesh', type=Path)
    parser.add_argument('--photo04', type=Path)
    parser.add_argument('--views', type=Path)
    args = parser.parse_args()
    geometry = {key:np.array(q) for key,q in json.loads(args.mesh.read_text()).items()}
    south(geometry)
    v = verticals(args.photo04)
    views = [oblique(geometry,k,v) for k in range(16,21)]
    if args.views:
        f = FLIGHT
        views.append(['flight', f['eye'], f['target'], f['fov'], 0, f['up'], [0,f['shift']/2]])
        args.views.write_text(json.dumps(views,indent=2)+'\n')
