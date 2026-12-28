"""Fit the two sides of the Cihelná entrance from Bricks scenes 1 and 2.

The two groups are independent panoramic centres, not 24 positions.
Source image coordinates are 1376 by 815. Relative bearings fitted by
robust least squares on inlier SIFT pairs in the overlapping fields,
masked below row 691. Units of the local axes are metres. Details of
the two widths, stations and rectified survey are in sources.md.
"""

import sys, json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from registration import project
from plates import AXES

street = (
    530.9236633,
    Rotation.from_rotvec(
        [
            [0.0, 0.0, 0.0],
            [0.125405295, -1.221355266, 0.087489479],
            [0.063545387, -2.441878877, 0.175035217],
            [0.069447098, 2.599783909, -0.253497723],
            [0.163127319, 1.38220699, -0.134715673],
            [0.112863663, 0.161202898, -0.009015911],
            [0.933184114, 1.086081155, -0.644025972],
            [0.624687981, 1.911258002, -1.643522715],
            [1.255124723, -1.134341471, 1.133848941],
            [0.414080961, -0.27292348, 0.057600534],
            [-0.711763114, 0.882901353, 0.357339882],
            [-0.885682374, 1.61308041, 1.613996374],
            [-0.190428812, -2.318272258, -1.866801769],
            [-0.660249249, -1.597820986, -0.775574982],
            [-0.711035511, -0.499430707, -0.190712877],
            [-0.689920355, 0.644909864, 0.241849572],
            [-0.427724777, 1.809365563, 0.585413361],
        ]
    ).as_matrix(),
)
court = (
    530.951683,
    Rotation.from_rotvec(
        [
            [0.0, 0.0, 0.0],
            [-0.009059467, 1.193818383, 0.006012216],
            [-0.024002456, 2.390872727, 0.061698295],
            [-0.013032878, -2.686505444, -0.055672329],
            [-0.024932054, -1.494987256, -0.023339348],
            [-0.0306579, -0.291643413, -0.00452001],
            [-0.066482815, 0.950485405, 0.034066017],
        ]
    ).as_matrix(),
)


def ray(x, f):
    r = np.c_[x - [688, 407.5], np.ones(len(x)) * f]
    return r / np.linalg.norm(r, axis=1)[:, None]


def frame(a, b):
    A = np.array(a)
    e = np.subtract(b, a)
    e = e / np.linalg.norm(e)
    return lambda u, y, d=0: np.array([a[0] + u * e[0] - d * e[1], y, a[1] + u * e[1] + d * e[0]])


def plane(f, point):
    x = point - f(0, 0)
    return np.array([x @ (f(1, 0) - f(0, 0)), point[1], x @ (f(0, 0, 1) - f(0, 0))])


W5 = frame([-102.7, -172.95], [-112.8, -170.6])
W8 = frame([-106.95, -183.4], [-101.4, -180.85])
W7 = frame([-94.95, -214.85], [-106.95, -183.4])
W9 = frame([-113.15, -172.2], [-122.5, -170.05])
p = W5(4.982, 0, 2.012)
q = W5(3.171, 0, 7.229)
gate = frame(p[::2], q[::2])
span = np.linalg.norm(q - p)


def matrix(ps, i, cal=street):
    F, rot = cal
    _, z, y = project([0.0, 0.0, 0.0, *ps[3:6], F], [[0, 0, 1]])
    return np.array([np.cross(z, y), -y, z]).T @ rot[i]


def proj(ps, i, pt, cal=street):
    F, rot = cal
    v = (pt - ps[:3]) @ matrix(ps, i, cal)
    return v[..., :2] / v[..., 2:] * F + [688.0, 407.5]


def foot(ps, i, uv, pt, n):
    v = matrix(ps, i) @ np.r_[uv - [688.0, 407.5], street[0]]
    return ps[:3] + v * ((pt - ps[:3]) @ n / (v @ n))


def to(ps, i, uv, f, d=0):
    uv = np.array(uv)
    return plane(f, foot(ps, i, uv, f(0, 0, d), f(0, 0, 1) - f(0, 0)))


def floor(ps, i, uv, y):
    return foot(ps, i, np.array(uv), np.array([0, y, 0]), np.array([0, 1, 0]))


def street_marks():
    initial = np.r_[gate(span / 2, 9.13, -3.075), 96.0, 1.0, 0.0]
    obs = [
        (0, [-62.7, 19.769, -173.3], [668.0, 285.0], 5),
        (0, gate(0.431, 7.729, -0.431), [1162, 687], [24, 44]),
        (0, gate(span - 0.431, 7.448, -0.431), [138, 703], [19, 55]),
        (0, gate(0.431, 7.686, 0.431), [1085, 667], 24),
        (0, gate(span - 0.431, 7.455, 0.431), [264, 660], 20),
        (0, gate(0.431, 10.87, -0.431), [1167, 24], 30),
        (0, gate(span - 0.431, 10.87, -0.431), [165, 4], 30),
        (4, gate(0, 11.364), [335, 106], 26),
        (4, W5(7.323, 10.226, -0.654), [650, 424], 12),
        (4, W5(9.711, 10.226, -0.654), [845, 433], 12),
        (4, W5(7.323, 13.907, -0.654), [657, 117], 11),
        (4, W5(9.711, 13.907, -0.654), [831, 141], 12),
        (6, W5(2.457, 17.659, -0.654), [485, 481], 9),
        (6, W5(7.323, 17.659, -0.654), [726, 479], 9),
        (6, W5(9.711, 17.659, -0.654), [856, 479], 9),
        (6, W5(2.457, 13.907, -0.654), [394, 633], 12),
        (6, W5(7.323, 13.907, -0.654), [737, 641], 12),
        (6, W5(9.711, 13.907, -0.654), [913, 641], 12),
    ]

    def res(p):
        more = [
            (to(p, 4, [651, 607], W5, -0.488)[1] - 7.908) / 0.079,
            (to(p, 4, [836, 585], W5, -0.501)[1] - 7.949) / 0.104,
            (to(p, 4, [652, 492], W5, -0.445)[1] - 9.217) / 0.071,
            (to(p, 4, [650, 356], W5, -0.625)[1] - 10.952) / 0.117,
            (to(p, 4, [656, 219], W5, -0.445)[1] - 12.723) / 0.081,
            *(floor(p, 16, [726, 507], 7.559)[::2] - W5(7.53, 7.559, 4.739)[::2]) / 0.153,
            *(floor(p, 16, [990, 479], 7.54)[::2] - W5(8.072, 7.54, 5.391)[::2]) / 0.181,
        ]
        return np.r_[
            more,
            (p - initial) / [0.69, 0.348, 0.69, 14.0, 1.0, 0.4],
            np.concatenate([(proj(p, i, pt) - uv) / sig for i, pt, uv, sig in obs]),
        ]

    return initial, res, obs


W1, W2, W3, W4 = [frame(*AXES["W" + str(i)]) for i in [1, 2, 3, 4]]


def yard_marks():
    obs = []

    def mark(i, frame, rows, d, w=9.0):
        for u, y, x, v in rows:
            obs.append((i, frame(u, y, d), [x, v], w))

    mark(
        1,
        W1,
        [
            [3.115, 10.227, 89, 318],
            [6.49, 10.227, 144, 305],
            [10.58, 10.227, 248, 278],
            [14.01, 10.227, 413, 211],
        ],
        -0.717,
    )
    mark(
        3,
        W2,
        [
            [1.87, 12.38, 682, 141],
            [4.178, 12.38, 775, 175],
            [6.589, 12.38, 835, 204],
            [8.88, 12.389, 878, 221],
            [1.86, 9.155, 692, 354],
            [4.15, 9.158, 782, 365],
            [6.49, 8.348, 838, 392],
        ],
        -0.586,
        9.0,
    )
    mark(3, W8, [[3.371, 12.358, 426, 121]], -0.216, 23)
    mark(3, W4, [[1.115, 8.743, 268, 384], [2.88, 8.296, 462, 408]], -0.11, 24)
    mark(1, gate, [[0.0, 10.939, 1103, 162]], 0.351, 19)
    mark(2, gate, [[span, 12.012, 776, 148], [0.0, 11.956, 345, 81]], 0.0, 19)
    mark(2, gate, [[span, 7.465, 788, 469], [0.0, 7.594, 389, 469]], 0.216, 24)
    mark(3, W2, [[10.66, 13.647, 911, 161]], 0.051, 14.0)
    mark(3, W4, [[4.063, 9.828, 599, 279], [0.0, 9.832, 45, 195]], 0.04, 16.0)
    mark(1, W1, [[16.653, 7.28, 626, 626]], -0.361, 18)
    init = np.r_[-100.37, 8.64, -174.291, 154.0, 0.0, 0.0]

    def err(ps):
        penalty = (ps - init) / [2.65, 0.164, 2.79, 32, 4, 1.74]
        rays = [
            (
                matrix(ps, i, court) @ ray(np.array([uv]), court[0])[0]
                - (pt - ps[:3]) / np.linalg.norm(pt - ps[:3])
            )
            * court[0]
            / s
            for i, pt, uv, s in obs
        ]
        return np.r_[penalty, np.concatenate(rays)]

    return init, err, obs


def view(eye, i, cal):
    M = matrix(eye, i, cal)
    return dict(
        eye=eye[:3].round(6).tolist(),
        target=(eye[:3] + M[:, 2] * 10).round(8).tolist(),
        up=(-M[:, 1]).round(7).tolist(),
        fov=round(float(2 * np.rad2deg(np.arctan(407.5 / cal[0]))), 7),
    )


def project_set(a, b):
    out = {}
    for name, ps, cal, select in [
        ("street", a, street, [0, 1, 2, 3, 4, 5, 6, 9, 16]),
        ("inside", b, court, [1, 2, 3, 4, 5, 6]),
    ]:
        for i in select:
            out[name + str(i)] = view(ps, i, cal)
    return out


def door_marks(a, b):
    """Upper and lower silhouette at both ends of each leaf, same 2 cameras.
    Keep the rail tips out of the solve. The hinges near the caps are
    partially obscured, so the worst silhouette mark remains less certain.
    """
    c0 = np.array(
        [
            [0.465, 0.217, 7.681, 10.49],
            [0.497, 2.494, 7.681, 11.311],
            [5.016, 0.215, 7.616, 10.49],
            [4.606, 2.447, 7.616, 11.311],
        ]
    )
    bottom = [(1083, 635, 393, 462), (913, 536, 317, 509), (284, 635, 755, 448), (505, 536, 824, 473)]
    tops = [(1077, 155, 389, 202), (918, 181, 304, 4), (299, 143, 766, 213), (503, 175, 823, 103)]
    held = [(1072, 404, 389, 347), (917, 407, 319, 328), (296, 405, 756, 355), (504, 400, 825, 342)]

    def view2(p, i):
        return np.r_[proj(a, 0, p), proj(b, 2, p, court)]

    def residual(c, h=9.028, report=False):
        vals = c.reshape(-1, 4)
        for i, (u, d, y, t) in enumerate(vals):
            for j, (z, q) in enumerate([(y, bottom[i]), (t, tops[i]), (h, held[i])]):
                e = view2(gate(u, z, d), i) - q

                yield i, j, e

    def error(c):
        es = np.r_[[e for _, j, e in residual(c) if j != 2]].ravel()
        q = c.reshape(4, 4)
        return np.r_[
            es / 7.0, ((q - c0) / [0.143, 0.171, 0.116, 0.227]).ravel(), (q[::2, 2] - q[1::2, 2]) / 0.022
        ]

    return error, residual, c0

def bearings(rows):
    a=np.asarray(rows)
    def r(k,cal):
        x=ray(a[:,2+k*2:4+k*2]*1.e-4,cal[0])
        # Calibrated positions relative to the common panorama centre.
        return np.einsum('nij,nj->ni',cal[1][a[:,k]],x)
    return r(0,street),r(1,court)

def epipolar(a,b,pair):
    u=pair[0]@matrix(a,0).T
    v=pair[1]@matrix(b,0,court).T
    d=b[:3]-a[:3]
    d/=np.linalg.norm(d)
    # First-order angular residual in equivalent pixels at image centre.
    sigma=np.sqrt(2-(u@d)**2-(v@d)**2)
    return np.cross(u,v)@d/sigma*530.94

def vertical(a,b):
    # Robust vertical planes from 297 and 286 long lines, respectively.
    # Camera elevation and roll are priors, not fixed constraints.
    return np.r_[a[4:]-[-.29,.5],b[4:]-[-.015,.678]]

def robust(r,delta):
    return np.sqrt(np.log1p((r/delta)**2))*np.sign(r)

def solve(report=False):
    s,e1,o1=street_marks()
    y,e2,o2=yard_marks()
    s=least_squares(e1,s,loss="soft_l1",diff_step=.00001).x
    y=least_squares(e2,y,loss="soft_l1").x
    raw=json.loads(Path(__file__).with_name("stereo.json").read_text())
    train,check=[bearings(raw[k])for k in ('fit','check')]
    prior=np.r_[s,y]
    p=prior.copy()
    # Recover the relative rotation and baseline direction from the
    # different panorama stations. Keep the metric scale from the street.
    for delta in [3.19,1.19,.569,.263]:
        def align(q):
            a,b=q[:6],q[6:]
            return np.r_[(q-prior)/np.tile([.089,.129,.089,.327,.49,.364],2),
                         vertical(a,b)/.106,robust(epipolar(a,b,train),delta)]
        p=least_squares(align,p,x_scale="jac",diff_step=.00001,max_nfev=34).x
    def joint(w):
        a,b,u=w[:6],w[6:12],w[12:]
        do=door_marks(a,b)[0](u)
        q=u.reshape(4,4)
        extra=np.r_[q[:2,3]-q[2:,3],np.ptp(q[:,2])-.038,
             np.linalg.norm(q[1,:2]-q[0,:2])-np.linalg.norm(q[3,:2]-q[2,:2])]
        return np.r_[e1(a),e2(b),vertical(a,b)/.147,
            robust(epipolar(a,b,train),.313)*1.24,do,extra/[.055,.053,.051,.04]]
    guess=door_marks(s,y)[2]
    w=least_squares(joint,np.r_[p,guess.ravel()],x_scale='jac',loss='soft_l1',
        max_nfev=17,diff_step=.000003).x
    a,b,q=w[:6],w[6:12],w[12:].reshape(4,4)

    # Sill centres measured in the inner part of the two rails on S0.
    # Avoid the tips used to check the hinges. Depth here is the front
    # edge of the rail, unlike the endpoint marks on the stiles.
    rail=[]
    for j,xs,ys,v in [(0,[946.5,968,989,1010,1031],[407,407,408,408,408.5],-.078),
                      (2,[328,363,398,432.5,466.5],[401,401,401,400.5,400.5],.066)]:
        f=frame(*(gate(u,0,d)[::2]for u,d in q[j:j+2,:2]))
        rail.extend(to(a,0,[x,y],f,v)[1]for x,y in zip(xs,ys))
    height=round(float(np.median(rail)),4)
    if report:
        def show(name,values):
            print(name,len(values),np.percentile(np.abs(values),[50,90,100]).round(3))
        for left,right,leaves,h in [(s,y,guess,9.028),(a,b,q,height)]:
            for name,tie in [('training',train),('held',check)]:
                show('epipolar '+name,epipolar(left,right,tie))
            for o,p,cal in [(o1,left,street),(o2,right,court)]:
                show('marks',[np.linalg.norm(proj(p,i,pt,cal)-uv)for i,pt,uv,_ in o])
            for test in [False,True]:
                e=np.vstack([r.reshape(2,2)for _,k,r in door_marks(left,right)[1](leaves,h)if (k==2)==test])
                show('rail tips' if test else 'gate',np.linalg.norm(e,axis=1))
        print('mid-rails',np.round(rail,4),height)
        print(a.round(5),b.round(5))
    return a,b,q.round(5).tolist(),height

if __name__=='__main__':
    a,b,hinges,rail=solve(True)
    if len(sys.argv)>1:
        Path(sys.argv[1]).write_text(json.dumps({**project_set(a,b),"hinges":hinges,"rail":rail},
                                         separators=(',',':'))+'\n')
