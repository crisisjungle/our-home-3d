"""North terrace rail registration on a 960 px long edge.

Five visible horizontal courses are traced from Zairon's Falconatura 2/3
and Josef Moser's Dachaufgang c. Fixed dimensions below are rounded estimates
from these photographs relative to the 9.6 m pier grid. The gallery corner
and Rinascente parapet constrain the bay. Camera distance is limited to the
outer edge of the upper parapet so the sightline clears its coping.

This is a projection fit, not independent validation. The EXIF focal length
is only a weak prior because the distributed images are cropped and differ
in perspective correction. The second Zairon plate is not located, so no
view is exported for it. Origin is the sill, +Z looks inward on the north.
"""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares


PITCH = 1.274
HEIGHTS = [1.168, 1.96, 3.953, 4.601, 5.377]
FOCAL = [1205, 841, 782]
CENTER = [339.5, 375.5, 360.]
INITIAL = [
    [-.03, 6.8, 13.23, .311, 0, 0, FOCAL[0], CENTER[0]],
    [-.12, 3.93, 10.13, .146, 0, 0, FOCAL[1], CENTER[1]],
    [.58, 7.19, 13.99, .304, -.052, 0, FOCAL[2], CENTER[2]]
]
CORNERS = [
    [([52.83, 29.67, -66.9], (683, 22)), ([52.83, 20.74, -66.9], (682, 244))],
    [],
    [([52.83, 29.67, -66.9], (346, 164)), ([52.83, 20.74, -66.9], (351, 323)),
     ([63.57, 26.3, -66.55], (513, 221)), ([63.57, 21.86, -66.55], (524, 290))]
]
BAYS = [44.8, None, 64.]


def survey(index):
    coords = []

    def guides(xs, ys, height, depth=0.):
        if np.isscalar(ys):
            ys = [ys]*len(xs)
        for j, (u, v) in enumerate(zip(xs, ys)):
            coords.append([(j-(len(xs)-1)*.5)*PITCH, height, depth, u, v])

    t, s, g, b, c = HEIGHTS
    if index == 0:
        guides([218,320,423,525,628,735],663,0)
        guides([165,267,371,477,582,687,791],588,t,.157)
        guides([155,263,369,476,584,689,796],525,s)
        guides([191,304,418,534,646,763],373,g)
        guides([187,300,417,536,648,765],313,b)
        guides([181,297,417,535,649,768],242,c)
    elif index == 1:
        guides([153,263,366,471,577,686,791],675,t,.157)
        guides([153,263,365,470,578,686,791],607,s)
        guides([212,317,424,530,635,739],448,g)
        guides([211,321,426,531,635,739],396,b)
        guides([213,320,425,531,635,738],335,c)
    else:
        guides([250,314,379,444,511,577,649],[598,600,602,606,609,614,618],0)
        guides([247,312,377,443,512,578,651],[545,546,549,553,556,560,565],t,.157)
        guides([245,310,376,443,510,579,652],[503,505,507,510,515,519,525],s)
        guides([274,332,401,472,546,618],[400,398,398,398,403,405],g)
        guides([267,331,401,471,546,619],[369,370,371,374,378,380],b)
        guides([261,330,399,470,544,619],[331,331,331,332,333,335],c)
    return np.asarray(coords)


def rotation(camera):
    tilt, yaw, roll = camera[3:6]
    s, c = math.sin, math.cos
    right = np.array([c(yaw), 0., s(yaw)])
    view = np.array([s(yaw)*c(tilt), -s(tilt), -c(yaw)*c(tilt)])
    up = np.cross(right, view)
    return np.stack([right*c(roll)+up*s(roll), right*s(roll)-up*c(roll), view])


def project(a, points):
    xy = (points-np.asarray(a[:3])) @ rotation(a).T
    return np.array([480, a[-1]])+a[6]*xy[:, :2]/xy[:, 2, None]


def solve(i, quiet=False):
    area = survey(i)
    origin = np.asarray([BAYS[i] or 0., 25.835, -29.791])

    def errors(a):
        loss = list((project(a, area[:, :3])-area[:, 3:]).ravel())
        loss.extend([(a[6]-FOCAL[i])/(58 if i != 1 else 12),
                     (a[7]-CENTER[i])/(30 if i != 1 else 9)])
        if i != 1:
            loss.extend([(a[1]-(9.28 if i == 0 else 9.49))/.04, (a[2]-10.36)/.009])
            for pt, uv in CORNERS[i]:
                loss.extend((project(a, [np.asarray(pt)-origin])[0]-uv)/3.5)
        return np.asarray(loss)

    cam = least_squares(errors, INITIAL[i], loss='soft_l1', f_scale=3).x
    diff = project(cam, area[:, :3])-area[:, 3:]
    rms = np.sqrt(np.mean(np.sum(diff**2, axis=1)))
    if not quiet:
        print(f'Rail {i}: {len(area)} marks, RMS {rms:.3f} px')
    if not CORNERS[i]:
        return None
    corners = np.array([uv for _, uv in CORNERS[i]])
    local = np.array([pt for pt, _ in CORNERS[i]])-origin
    offsets = np.linalg.norm(project(cam, local)-corners, axis=1)
    if not quiet:
        print('Background errors (px)', offsets.round(1))
    r, loc = rotation(cam), cam[:3]+origin
    return ['FZ2' if i == 0 else 'FMc', loc.tolist(), (loc+r[2]*12).tolist(),
            math.degrees(2*math.atan2(CENTER[i], cam[6])), 0,
            (-r[1]).tolist(), [0, (CENTER[i]-cam[7])/(2*CENTER[i])]]


def north_pose():
    # Joint registration with the raking parapet, at the native guide
    # resolution. See calibrate-north-rake.py for the observations.
    data = json.loads(Path(__file__).with_name('north-fit.json').read_text())
    p = np.array(data['camera'])
    frame = rotation(p)
    shift = .5-p[7:9]/[1440, 1080]
    return ['FMc', p[:3].tolist(), (p[:3]+12*frame[2]).tolist(),
            2*np.rad2deg(np.arctan(540/p[6])), 0, (-frame[1]).tolist(), shift.tolist()]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('views', type=Path)
    args = parser.parse_args()
    poses = [solve(i) for i in range(3)]
    print('Replacing historical camera 2 with joint FMc registration')
    poses[2] = north_pose()
    args.views.write_text(json.dumps([row for row in poses if row])+'\n')
