"""Fit the cross-wall of the lower Milan terrace from two sides.

South = Zairon, Milano Cattedrale di Santa Maria Nascente Dach Strebewek 10
(Wikimedia Commons, CC BY-SA 4.0), 960 x 752 comparison. North = Josef
Moser, Mailänder Dom Dachaufgang c, same licence, 1440 x 1080 comparison.
The optional --photo accepts the 3840 x 3007 south study image used by
attic.py. It tests the repeat count in each flight by two methods.
No media are copied and no camera or model files are overwritten.

The floor rows here are the original soft constraints of the camera solve.
See calibrate-terrace-floor.py for the actual slab and held-corner errors.
Only crosscheck() is kept out of the fit. The positions of partially hidden
pier bases and background corners are approximate. Normal errors describe
only the slope of a run and its offset. Use the full centre residuals to
judge spacing. Counts and offsets describe these bays, not a survey of the
entire nave. Dimensions are relative to the established 9.6 m bay.
"""
import argparse
import importlib
from hashlib import sha256
import json
from math import cos, sin
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).parent
EYE = [35.25009, 46.70686, 11.3934]
BEFORE = np.array([*EYE, np.arctan2(12.09805, np.hypot(.15861, 15.92521)),
                   np.arctan2(-.15861, 15.92521), 0., 376/np.tan(np.deg2rad(46.02173/2)), 376.])
SCALE = [.7, 1.35, 2.7, .08, .06, .026, 101, 18]
# Foot of the mitre, coping height and grade, weathering height and grade,
# axis of the intermediate pier. All coordinates are local to lower-gallery.js.
OLD = np.array([3.548, 4.242, .664, .894, .554, 7.021])
WALL = np.array([3.71119, 7.05856, .77033, 3.06508, .65725, 7.69536])
STOP = 11.711


def count(path):
    import cv2
    from scipy.signal import find_peaks

    digest = '6dc6df9c4a021fd8ac48c68b09813368cfa6150ef248c52905f34f133205d75a'
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError('Expected the 3840-pixel Strebewek 10 image used for attic.py')
    photo = cv2.imread(str(path))
    # Interpolate the rail edges separately before sampling along the
    # rectified run. Peaks measure the dark lobe interiors, not the finials.
    for left in [False, True]:
        crop = photo[1400:2620, 700:1420][:, ::-1] if left else photo[1400:2620, 2360:3140]
        low, high, k = (129, 592, .589) if left else (161, 655, .588)
        t = np.arange(1078)[None, :]/1078
        u = k*t/(1-(1-k)*t)
        top, bottom = (382+312*u, 453+381*u) if left else (408+310*u, 467+392*u)
        y = top+(bottom-top)*np.linspace(0, 1, 120)[:, None]
        xy = np.stack(np.broadcast_arrays(low+(high-low)*u, y), -1).astype('f')
        rect = cv2.remap(crop, xy, None, cv2.INTER_LINEAR)
        image = np.clip((rect.astype(float)-147)*1.92, 0, 255).astype(np.uint8)
        values = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).mean(axis=0)
        peaks = find_peaks(-values, distance=34, prominence=13)[0]
        frequency = np.argmax(abs(np.fft.rfft(values))[14:26])+14
        print('Left' if left else 'Right', 'openings', len(peaks), 'Fourier cycles', frequency)
        assert len(peaks) == frequency == 21


def north_camera():
    # The common 21-light profile was solved with the earlier north
    # camera. Preserve that calibration when refining the seventh bay.
    row = importlib.import_module('calibrate-screens').solve(2, quiet=True)
    _, eye, target, fov, _, up, shift = row
    view = np.subtract(target, eye)
    view /= np.linalg.norm(view)
    right = np.cross(view, up)
    right /= np.linalg.norm(right)
    frame = np.stack([right, np.cross(view, right), view])
    return eye, frame, 540/np.tan(np.deg2rad(fov/2)), [1440, 1080]*(.5-np.array(shift))


NORTH = north_camera()


def axes(p):
    tilt, pan, roll = p[3:6]
    right = np.array([-cos(pan), 0, sin(pan)])
    view = np.array([sin(pan)*cos(tilt), -sin(tilt), cos(pan)*cos(tilt)])
    up = np.cross(right, view)
    return np.stack([right*cos(roll)+up*sin(roll), right*sin(roll)-up*cos(roll), view])


def project(p, xyz):
    eye, rotation, focal, centre = NORTH if p is None else (p[:3], axes(p), p[6], [480, p[7]])
    q = (xyz-eye) @ rotation.T
    return q[..., :2]/q[..., 2:]*focal+centre


def marks():
    rows = []
    # Four traces on the outer gables. Heights agree with calibrate-screens.
    for h, xs, y in [(0, [131,279,412,537,676,814,963], 663),
                     (1.168, [130,275,407,538,678,822,970], 575),
                     (1.96, [124,269,404,536,678,819,976], 509),
                     (5.377, [177,327,469,616,763,911], 214)]:
        for j, x in enumerate(xs):
            d = (len(xs)-1)*.5-j
            z = 29.791-(.175 if h in [0, 1.168] else 0)
            rows.append([35.2+d*1.274, 25.835+h, z, (x+1340)/4, (y+1570)/4+(j-3)*.21, 3.9])
    # Six axes in the near straight parapet, then two families of seams.
    for j, x in enumerate([206,360,518,688,844,1009]):
        rows.append([35.2+(2.5-j)*1.274, 34.46, 19.223, (x*1895/1200+950)/4,
                     655+(105+j*3)*387/242/4, 4.4])
    for z, y in zip([28.902,27.928,26.868,25.808,24.748], [576,603,631,660,690]):
        height = 25.835 if z > 27 else 25.36+1.959*(29.78-z)/10.551+.029
        rows.append([35.2, height, z, 478, y, 4.])
    for j, u in enumerate([365,386,409,433,455,478,500,522,544,567,589], 1):
        rows.append([40-j*.8, 25.835, 28.902, u, 576, 7.])
    # Palace from calibrate-terrace.py. Its eastern cornice is extended
    # beyond the top of the frame. Its six controls have separate errors.
    for row in [(70.08,-1,92.31,146,274), (70.08,19.84,92.31,98,56),
                (4.1,-1,131.77,689,124), (4.1,19.84,131.77,724,-34),
                (37,-1,112.04,430,208), (37,5.13,112.04,430,162)]:
        rows.append([*row, 5.6])
    return np.asarray(rows)


def crosscheck():
    # Checked after fitting, on the same south photo. These are different
    # landmarks from the four courses used in marks(). Read each plinth
    # at its underside and each trefoil at the apex of the inner opening.
    rows = []
    for h, z, xs, ys in [
        (4.601, 29.791, [181,328,473,614,765,914], [297,303,303,303,307,308]),
        (3.254, 29.640, [192,331,473,615,758,899], [407,409,409,409,412,414]),
    ]:
        for j, (x, y) in enumerate(zip(xs, ys)):
            rows.append([35.2+(2.5-j)*1.274, 25.835+h, z, (x+1340)/4, (y+1570)/4])
    return np.asarray(rows)


def observations():
    # Ring centres read along the photographed runs. The far left rail
    # is traced in a mirrored, rectified strip and mapped back to pixels.
    north = np.array([[175,865],[218,808],[271,743],[332,670],[401,588],[483,492],
                      [583,369],[701,226]])/2+[1080,0]
    x = np.array([170,186,202,217,233,250,267,284,303,322,342,364,387,413,438,
                  467,499,529,563,600,637])
    right = np.c_[x, 437+(x-161)*348/494]/4+[590,350]
    t = np.array([42,91,137,183,233,280,331,380,432,484,535,585,636,688,742,794,
                  845,895,949,1000,1046])/1078
    x = 129+463*.589*t/(1-.411*t)
    left = np.c_[720-x, 418+(x-129)*347/463]/4+[175,350]
    return [
        ('North', 1, north, [[1086,880],[1128,901],[1204,949],[1248,971],[1281,987],[1312,998]], None),
        ('Right', -1, right, [[615,562],[627,594],[644,639]], [[666,510],[673,518],[651,637],[674,643]]),
        ('Left', 1, left, [[339,562],[329,584],[313,634]], [[285,510],[279,518],[302,632],[280,640]])
    ]


MARKS = marks()
EDGES = observations()

def centres(wall, old):
    foot, cap, rise = wall[:3]
    c = 1/np.hypot(1, rise)
    s, t = rise*c, np.tan(.5*np.arctan(rise))
    # The mitre is at the intersection of two offset straight lines.
    n = 15 if old else 21
    if old:
        t = 0.
    pitch = ((STOP-foot)/c-.047*t)/(n+.461*t)
    h = .461*pitch+.047
    d = (np.arange(n)+.5)*pitch+h*t
    return foot+d*c-s*h, cap+d*s+c*h


def normal(trace, observed):
    u, v = trace[-1]-trace[0]
    return ((observed-trace[0]) @ np.array([-v, u])/np.hypot(u, v))[:, None]


def residuals(p, wall, old=False):
    foot, cap, rise, base, grade, mid = wall
    uv = centres(wall, old)
    for name, side, obs, weathering, pier in EDGES:
        north = name == 'North'

        def image(u, y, depth=0):
            x = (64 if north else 35.2)+side*(4.8-depth)
            xyz = np.stack(np.broadcast_arrays(x, 25.36+y, (31.18-u)*(-1 if north else 1)), -1)
            return project(None if north else p, xyz)

        q = image(*uv)
        yield name+' rail normal', normal(q, obs), 7 if north else 4
        # Do not force 21 centres to match the old 15-hole pattern.
        if len(obs) <= len(q):
            yield name+' ring centres', q[:len(obs)]-obs, 28 if north else 8
        x = np.array([foot, mid])
        line = image(x, base+grade*(x-foot)+(.0 if old else .044), .406 if old else .421)
        yield name+' bed normal', normal(line, weathering), 9 if north else 15
        if pier:
            x = np.array([mid-.533, mid+.533, mid-.381, mid+.392])
            y = np.r_[cap+rise*(x[:2]-foot)-.51, base+grade*(x[2:]-foot)+.10]
            yield name+' pier', image(x, y, np.array([.274,.274,.415,-.39]))-pier, 18


def objective(p, wall):
    delta = project(p, MARKS[:, :3])-MARKS[:, 3:5]
    parts = [(p-BEFORE)/SCALE, (delta/MARKS[:, 5:]).ravel()]
    parts.extend(errors.ravel()/weight for _, errors, weight in residuals(p, wall))
    return np.concatenate(parts)


def solve():
    def coupled(z):
        prior = (z[8:]-[3.74,7.043,.76,3.005,.619,7.41])/[.24,.19,.052,.147,.055,.23]
        return np.r_[objective(z[:8], z[8:]), prior]

    fit = least_squares(coupled, np.r_[BEFORE, OLD], loss='soft_l1', f_scale=1.75)
    # A free camera solution intersects the central gables in the 3D
    # model. Enforce sightline clearance, holding the physical wall fixed.
    def visible(p):
        return np.r_[objective(p, WALL), (p[2]-10.33)*30]

    constrained = least_squares(visible, fit.x[:8], loss='soft_l1', f_scale=1.75)
    assert fit.success and constrained.success
    np.testing.assert_allclose(fit.x[8:], WALL, atol=.0002)
    return constrained.x


def pose(p):
    frame = axes(p)
    eye, target = p[:3], p[:3]+20*frame[2]
    return dict(eye=eye.tolist(), target=target.tolist(), up=(-frame[1]).tolist(),
                fov=np.degrees(2*np.arctan2(376, p[6])), shift=1-p[7]/376,
                fly=(target+20*frame[1]*(376-p[7])/p[6]).tolist())


def report(p, wall, old=False):
    delta = project(p, MARKS[:, :3])-MARKS[:, 3:5]

    def metric(name, errors):
        rms = np.sqrt((errors**2).sum(axis=1).mean())
        print(f'  {name:26s} {len(errors):2d}  {rms:7.2f} px')

    metric('Outer screen', delta[:27])
    metric('Front axes', delta[27:33])
    metric('Original course proxies', delta[33:38])
    metric('Original nominal joints', delta[38:-6])
    # The central point belongs to both lines. Count it once in this figure.
    metric('Original floor priors', np.delete(delta[33:-6], 10, axis=0))
    metric('Palace', delta[-6:])
    held = crosscheck()
    metric('Held bases and apices', project(p, held[:, :3])-held[:, 3:])
    for name, errors, _ in residuals(p, wall, old):
        metric(name, errors)


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--photo', type=Path, help='also check the repeat count in Strebewek 10')
    path = args.parse_args().photo
    if path:
        count(path)
    p = solve()
    print('Before, using the same nominal control axes')
    report(BEFORE, OLD, old=True)
    print('Revised wall before moving the south camera')
    report(BEFORE, WALL)
    print('Revised wall and registered south camera')
    report(p, WALL)
    camera = pose(p)
    print(json.dumps(camera))
    saved = json.loads((HERE/'terrace-fit.json').read_text())
    for key, value in camera.items():
        np.testing.assert_allclose(value, saved[key], atol=.0003)


if __name__ == '__main__':
    main()
