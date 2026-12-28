"""Recover the two nave floor perspectives and four near-field homographies.

The reference engraving Rijksmuseum RP-P-OB-39.191 locates two different
roundels in bays 2 and 3. At 1920 x 2895, the pitch between piers is about
327 pixels (= 19.846 model metres). The engraving supplies the order and
approximate relative dimensions, not the measured stonework. Coordinates
below are hand marks in the displayed reference sizes, X east, Z south.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares


HERE = Path(__file__).resolve().parent
PITCH = 19.846
# In each view: 1. landmarks at the floor plane (column centres on the
# other side, threshold of the north door), in local metres + image pixels.
# 2. Straight seams at the edge of the circular field adjoining the aisle.
# 3. Concentric arcs, sampled at the indicated points in the photographs.
# 4. Motif centres as angular indices in sixteenths of one revolution
# measured from local +Z towards +X. Radius priors are approximate. The
# second bay radii use 0.945 of the initial estimate to allow for the strip
# beside the aisle. On this carpet the first dashed line lies inside a
# border of scalloped stones. Do not equate it with the outer diameter.
CARPETS = [
    dict(key='c0_2', start=[5.7,1.64,14.22,-1.944,-.275,746.66,.021],
         anchors=[[-9.923,-9.94,288,121],[9.923,-9.94,974,152],[-9.923,-18.96,418,110],
                  [9.923,-18.96,932,136],[26.69-31.599,-18.176,526,122]],
         lines=[(8.47,[[5,265],[237,293],[462,320],[724,355],[936,388]]),
                (9.93,[[8,325],[262,366],[472,401],[718,437],[947,472]])],
         arcs=[(7.5033,[(34,184),(54,210),(98,225),(173,246),(268,257),(378,266),(491,271),
                        (604,272),(742,266),(846,252),(896,230),(889,207),(843,191)]),
               (6.96465,[(70,190),(102,210),(161,228),(239,243),(347,254),(467,261),(594,262),
                         (735,253),(824,237),(858,214),(826,198)]),
               (5.5377,[(165,183),(200,204),(283,220),(363,230),(474,235),(598,233),
                        (708,221),(754,208),(765,196)]),
               (4.9896,[(196,182),(240,203),(343,222),(422,226),(570,225),(663,217),(723,204),(737,197)]),
               (3.813075,[(279,175),(293,191),(328,204),(416,213),(499,215),(585,211),(640,202),(654,187)]),
               (2.2869,[(366,176),(413,191),(467,199),(544,196),(584,189)])],
         centres=[(0,[(0,467,177)]),
                  (6.28425,[(0,279,237),(1,469,251),(-1,149,213),(3,778,231)]),
                  (4.52655,[(0,352,214),(1,465,216),(-1,259,205),(3,680,212)])]),
    dict(key='c0_4', start=[-3.4,1.59,11.4,-1.414,-.34,746.667,.014],
         anchors=[[-9.923,-9.94,116,116],[9.923,-9.94,835,115],
                  [-9.923,-18.96,223,98],[9.923,-18.96,689,96]],
         lines=[(8.32,[[8,449],[248,440],[578,420],[737,410],[935,393]]),
                (8.7,[[6,492],[254,481],[517,469],[717,450],[936,446]])],
         arcs=[(8.422,[(88,332),(143,354),(223,373),(347,390),(481,402),(608,406),(747,405)]),
               (7.66,[(28,216),(61,243),(97,266),(197,297),(331,318),(424,332),
                      (554,341),(667,347),(796,347),(879,343)]),
               (4.33,[(315,161),(325,181),(355,197),(414,209),(524,219),
                      (649,226),(735,226),(818,220),(883,213)]),
               (2.277,[(456,162),(489,183),(573,193),(661,192),(717,181),(733,165),(714,155)])],
         centres=[(0,[(0,595,166)]),(6.37,[(0,811,283),(-4,166,166)]),
                  (3.56,[(-2,443,196),(2,830,191)]),(6.43,[(-1,464,274),(-3,155,196)]),
                  (6.45,[(-2,234,240)]),(9.473,[(-6,214,126)])]),
]


def camera_axes(q):
    a, p, _, r = q[3:7]
    c, s = np.cos(a), np.sin(a)
    h, v = np.cos(p), np.sin(p)
    front = np.array([h*c,v,h*s])
    up = np.array([-c*v,h,-s*v])*np.cos(r) - np.array([-s,0,c])*np.sin(r)
    return front, up


def transform(q):
    front, up = camera_axes(q)
    basis = np.array([np.cross(front, up), -up, front])
    ground = np.c_[basis[:,0], basis[:,2], -basis@q[:3]]
    return np.array([[q[5],0,480],[0,q[5],320],[0,0,1]])@ground


def project(h, pts):
    uv = np.asarray(pts)[:,:2] @ h[:,:2].T + h[:,2]
    return uv[:,:2]/uv[:,2:]


def arc_error(inverse, radius, pts):
    # Signed first-order pixel distance to the conic.
    pts = np.array(pts, float)
    def gap(c):
        return np.linalg.norm(project(inverse,c),axis=1)-radius
    dx = gap(pts+[.5,0])-gap(pts-[.5,0])
    dy = gap(pts+[0,.5])-gap(pts-[0,.5])
    return gap(pts)/np.hypot(dx,dy)


def line_error(h, z, pts):
    a,b = project(h,[[-.5,z],[.5,z]])
    n = np.array([a[1]-b[1], b[0]-a[0]])
    return (np.asarray(pts)-a)@n/np.linalg.norm(n)


def rms(v):
    return round(float(np.linalg.norm(v)/np.sqrt(len(v))),4)


def station(i, debug):
    ref = CARPETS[i]
    pts = np.array(ref['anchors'])
    n = len(ref['arcs'])
    prior = np.r_[ref['start'],[r for r,_ in ref['arcs']+ref['centres'][1:]]]
    scales = np.r_[3,.125,2,.28,.16,23,.024,np.full(len(prior)-7,.11)]

    def errors(v):
        h = transform(v)
        inv = np.linalg.inv(h)
        marks = np.array([[r*np.sin(k*np.pi/8), r*np.cos(k*np.pi/8), u, w]
                          for r,(_,group) in zip([0,*v[7+n:]],ref['centres']) for k,u,w in group])
        arcs = np.concatenate([arc_error(inv,r,p) for r,(_,p) in zip(v[7:7+n], ref['arcs'])])
        lines = np.concatenate([line_error(h,z,p) for z,p in ref['lines']])
        return project(h,marks)-marks[:,2:], arcs, lines, project(h,pts)-pts[:,2:]

    def loss(v):
        m,a,l,p = errors(v)
        return np.r_[m.ravel()/5.75,a/2.48,l/4.2,p.ravel()/8.8,(v-prior)/scales]

    lower, upper = np.full_like(prior,-np.inf), np.full_like(prior,np.inf)
    lower[[1,5]],upper[[1,5]] = [1.39,690],[1.81,806]
    fit = least_squares(loss,prior,bounds=(lower,upper),loss='soft_l1',f_scale=1.5,x_scale='jac')
    q = fit.x
    m,a,l,p = errors(q)
    front, up = camera_axes(q)
    eye = q[:3]+[1.83+PITCH*(i+1.5),0,0]
    cam = np.r_[eye,eye+front*20,np.degrees(2*np.arctan(320/q[5])),0,up]
    row = dict(id='fiore', key=ref['key'], source=ref['key']+'-raw', inside=True,
               walkable=True, size=[960,640], camera=cam.round(9).tolist(),
               marks=len(m), rmsPx=rms(m), arcSamples=len(a), arcRmsPx=rms(a),
               lineSamples=len(l), lineRmsPx=rms(l), wallChecks=len(p), wallRmsPx=rms(p),
               radii=q[7:].round(5).tolist())
    print(row['key'], 'motifs, arcs, seams, architecture RMS px', rms(m),rms(a),rms(l),rms(p))
    if debug:
        print('radii m', row['radii'], 'camera', row['camera'])
        print('H, XZ metres relative to bay centre to pixels',transform(q).round(7))
    return row,transform(q)

# Local unit grids on Zairon's two aisle inlays and the central grave slab.
# Widths are 720, 720 and 810. Rings on the same image share a homography.
# The near and far outer corners of the smaller scrollwork are independent
# marks on an octagon, not points on one circle.
CLOSE = [
    ('fiNav1-raw',720,[359,204,375,136,-.50,0,0,0],
     [(1,[(358,120),(201,128),(115,144),(56,160),(651,159),(579,139),(476,126),(86,474),(353,481),(597,476)]),
      (.42,[(201,209),(236,180),(358,163),(484,181),(519,209),(480,247),(358,270),(230,244)]),
      (.32,[(233,208),(356,173),(489,209),(358,248)]),
      (.18,[(294,207),(360,184),(425,208),(359,229)])]),
    ('fiNav2-raw',720,[369,245,338,118,-.49,-.02,0,0],
     [(.36,[(240,247),(277,220),(369,206),(460,218),(499,246),(462,283),(367,297),(273,286)]),
      (.3,[(260,247),(368,211),(478,247),(370,291)]),
      (.083,[(337,246),(373,235),(398,246),(371,257)])]),
    ('fiNav4-raw',810,[405,244,350,205,-.372,0,0,0],
     [(1,[(179,109),(263,98),(370,95),(451,93),(617,108),(782,149),(787,510),
          (686,542),(545,565),(381,574),(269,567),(116,526),(23,490)]),
      (.846,[(48,255),(77,336),(128,402),(230,455),(346,491),(444,495),
             (578,473),(677,436),(744,360),(770,284),(718,210),(584,148)]),
      (.734,[(119,279),(127,308),(194,379),(276,422),(406,446),(534,427),
             (634,373),(683,314),(689,265),(649,221),(564,174)]),
      (.386,[(257,258),(277,290),(318,312),(416,327),(507,306),(549,272),(543,233),(514,212)]),
      (.283,[(298,238),(316,274),(379,300),(462,292),(513,250),(490,219)])])
]


def closeup(i,debug=False):
    key,width,start,rings = CLOSE[i]
    prior = np.r_[start,[r for r,_ in rings]]
    scales = np.r_[10,7,27,21,.08,.022,.007,.008,[.002 if r==1 else .05 for r,_ in rings]]

    def uv(v,pts):
        x,y,a,d,k,j,sk,roll = v[:8]
        u,t = np.asarray(pts).T
        return np.c_[a*u+sk*t*a,d*t+roll*u*a]/(1+k*t+j*u)[:,None]+[x,y]

    def errors(v):
        out = []
        for r,(_,p) in zip(v[8:],rings):
            m = np.array(p)
            a = np.arctan2((m[:,1]-v[1])/v[3],(m[:,0]-v[0])/v[2])
            def gap(theta):
                return uv(v,np.c_[np.cos(theta)*r,np.sin(theta)*r])-m
            # Refine the closest angle on each projected arc.
            for _ in range(5):
                g = (gap(a+.0001)-gap(a-.0001))*5000
                a -= np.sum(g*gap(a),1)/np.sum(g*g,1)
            out.append(gap(a))
        if i == 1:
            t = np.sqrt(2)-1
            out.append(uv(v,[[-t,1],[t,1],[-t,-1],[t,-1]])-[[71,477],[650,484],[292,162],[461,161]])
            out.append(uv(v,[[0,1],[0,0],[0,-1]])-[[360,480],[369,246],[372,161]])
        return np.concatenate(out)

    def loss(v):
        return np.r_[errors(v).ravel()/3.25,(v-prior)/scales]
    v = least_squares(loss,prior,x_scale='jac',loss='soft_l1',f_scale=1.22).x
    h = np.array([[v[2],v[6]*v[2],0],[v[7]*v[2],v[3],0],[v[5],v[4],1.]])
    h[:2] += v[:2,None]*h[2:]
    e = errors(v)
    print(key,'width',width,'marks',len(e),'RMS px',rms(e))
    if debug:
        print('radii in local units',v[8:].round(5),'H',h.round(7))
    return h


def west_octagon():
    import cv2
    angles = np.arange(8)*np.pi/4
    xy = np.c_[np.sin(angles),np.cos(angles)]
    corners = np.array([[931,757],[1029,749],[1071,730],[1033,709],
                        [944,704],[858,709],[809,727],[837,749]])/2
    h = cv2.findHomography(xy,corners,0)[0]
    print('fi22-raw width 960 marks 8 RMS px',rms(project(h,xy)-corners))
    return h


def check_crops(pairs,upclose):
    """Recreate the ten perspective crops from the fitted planes and compare."""
    sources = json.loads((HERE/'photographs.json').read_text())
    crops = {k:(src['id'],np.asarray(rect)) for src in sources for k,rect,_ in src['details']}
    registered = {r['key']:r for r in json.loads((HERE/'intarsia.json').read_text())}
    changes = []

    def check(key,source,h,x1,z1,x2,z2):
        predicted = project(h,[[x1,z1],[x2,z1],[x2,z2],[x1,z2]]).ravel()
        identifier,corners = crops[key]
        if identifier != source:
            raise ValueError(f'{key} has wrong source {identifier}, expected {source}')
        np.testing.assert_allclose(predicted,corners,atol=.03,rtol=0,err_msg=key)
        changes.append(float(np.max(np.abs(predicted-corners))))

    for row,_ in pairs:
        prev = registered[row['key']]
        np.testing.assert_allclose(prev['camera'],row['camera'],atol=.0001,rtol=0)
    for src,h,r,key in zip([c[0] for c in CLOSE]+['fi22-raw'],upclose,
                           [1.032,1.037,1.117,1.076],['fiScroll','fiPetals','fiStar','fiLabCore']):
        check(key,src,h,-r,-r,r,r)
    for index,group in enumerate([
        [('fiRings',-2.67,1.73,6.73,8.43),('fiRingsEdge',-.18,8.218,6.64,11.066),
         ('fiWalk',1.823,9.983,6.31,11.246)],
        [('fiLeaves',-6.73,1.32,.243,8.176),('fiLeavesEdge',-4.5,8.18,-1.67,9.72),
         ('fiCrimson',-4.834,6.913,-2.21,8.201)]
    ]):
        row,h = pairs[index]
        for key,*bounds in group:
            check(key,row['source'],h,*bounds)
    print(len(changes),'crop registrations, max replay difference',round(max(changes),7),'px')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--debug',action='store_true')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--write',action='store_true')
    mode.add_argument('--check',action='store_true')
    args = parser.parse_args()
    pairs = [station(i,args.debug) for i in range(2)]
    close = [closeup(i,args.debug) for i in range(len(CLOSE))]
    close.append(west_octagon())
    if args.check:
        check_crops(pairs,close)
    if args.write:
        rows = [r for r,_ in pairs]
        (HERE/'intarsia.json').write_text(json.dumps(rows,indent=2)+'\n')


if __name__ == '__main__':
    main()
