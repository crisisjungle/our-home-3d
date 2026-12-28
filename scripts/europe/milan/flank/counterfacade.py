"""Axis of the two glazed openings seen from within the west arm.

Picks in Botev (sg23L, half resolution) and Zairon (mn77L, native).
The carved sill, the five-lobed star and the two statue bases constrain
each camera. The Assumption window is left out when finding its depth.
The azimuth and roll here are estimated independently of the exterior.
"""
from argparse import ArgumentParser
import json

from summit import back, output, least_squares, np, project, rotation

# Elevation of the four upper landmarks on the shared tracer web. Column
# 1 is the trinity star, followed by the two crown levels and the trefoil.
control = [
    [.636, 40.004, .01766], [.636, 38.57145, .028],
    [.636, 38.03154, .027], [.636, 35.71539, .027],
    [2.442, 31.626, 1.661], [2.442, 31.626, -1.635],
    [3.095, 19.96, 4.57], [3.095, 19.96, -4.57],
    [3.35, 18.46, 4.57], [3.35, 18.46, -4.57]]
rows = {
    'sg23': [[452.57,127.65], [453.5,186.5], [455,209.5], [456.5,305.5],
             [364,448], [549,442], [175,1062], [763,1053], [176,1150], [770,1142]],
    'mn77': [[944.6,183.0], [945,213], [946,225], [946,274],
             [900,352], [992,351], [818,662], [1087,660], [818,701], [1088,699]]}
held = {'sg23': [[465.5,745], [367.5,844], [569,843]],
        'mn77': [[950,511], [900,558], [1000,558]]}
views = {'sg23': [45.528,1.63,0,0.,31.,-90.,2918.,480.,640.],
         'mn77': [49.32,1.63,0,0.,18.8,-89.5,1506.,960.,729.5]}


def solve(k):
    seed = np.array(views[k])
    scale = [7, .016, .45, 1.5, 4, .9, seed[6]*.22]

    def residual(p):
        v = np.r_[p, seed[-2:], 0., 0.]
        pixels = project(v, control)-rows[k]
        return np.r_[(p-seed[:7])/scale, pixels.ravel()/(3.7 if k=='sg23' else 2.1)]

    return np.r_[least_squares(residual, seed[:7], x_scale='jac', loss='soft_l1').x, seed[7:], 0., 0.]


def lower(x):
    return [[x,26.64,0], [x,24.925,1.715], [x,24.925,-1.715]]


def readback(k, v):
    r = rotation(v[3:])
    xyz = v[:3]+r[2]*(1.668-v[0])/r[2,0]
    fov = np.rad2deg(2*np.arctan(v[8]/v[6]))
    return dict(key=k, eye=v[:3].round(7).tolist(), target=xyz.round(7).tolist(),
                up=(-r[1]).round(7).tolist(), fov=round(fov,7),
                frame=(v[7:9]*(4 if k=='sg23' else 2)).astype(int).tolist())


def verify(k):
    v = solve(k)
    camera = readback(k, v)
    print(json.dumps(camera))
    print('controls', (project(v, control)-rows[k]).round(1).T)
    err = lambda x: project(v, lower(x))-held[k]
    fit = least_squares(lambda x: err(x[0]).ravel(), [.7])
    print('free lower plane', fit.x, 'old/new RMS', *[np.sqrt((err(x)**2).sum(axis=1).mean()).round(3) for x in (1.667,.636)])
    if k=='sg23':
        print('pediment',back(v,[[459,511],[244,578],[663,573]],2.91)[:,1])
        print('tablet',back(v,[[460,636],[460,687]],2.233)[:,1])
    assert np.linalg.norm(err(.636)) < np.linalg.norm(err(1.667)) * .5
    return camera


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--save', action='store_true')
    args = parser.parse_args()
    sg23 = verify('sg23')
    # The nave-wide mn77 and the video keep their previous poses.
    verify('mn77')
    if args.save:
        filename = output.parent / 'inside/west-axis.json'
        filename.write_text(json.dumps(sg23, indent=2)+'\n')
