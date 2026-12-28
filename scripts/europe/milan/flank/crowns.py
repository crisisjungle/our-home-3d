"""Measure the northern silhouettes independently of the control lines.

The working grid is defined in cameras.json. ZN49 and ZN48 show 5 and
4 of the western needles, numbered G54 to G58. ZN20 and ZN49 constrain
the heads of G52 and G53, with the shafts fixed to Moser's closer view.
The covered or clipped sections of the roof are deliberately not scored.
"""
import json
import subprocess
from scipy.optimize import least_squares

from survey import here, np, pose, project
from via import images


def locations():
    code = "import {locations} from './web/europe/milan/spires.js';console.log(JSON.stringify(locations()))"
    items = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code],
                                               cwd=here.parents[3]))
    return {item['id']: item for item in items}


def rms(a):
    return np.mean(np.sum(a ** 2, axis=-1)) ** .5


def predict(key, points):
    return project(pose(key), points)


def outer(key, q):
    dx, z, height = q
    primary = key == 'ZN49'
    raw = ([[1247,113], [1974,91], [2701,95], [3442,73], [4170,74]] if primary
           else [[1492,750], [1733,549], [2031,329], [2404,20]])
    points = [[49.6 + dx - 9.6*j, height, z] for j in range(len(raw))]
    observed = np.asarray(raw) * (1134/4534 if primary else 1136/4542)
    return predict(key, points) - observed


def close_pair(h):
    return np.stack([predict('ZN49', [[59.376,h,-29.215]])[0] - [130.,32.],
                     predict('ZN20', [[68.976,h,-29.215]])[0] - [296.,94.]])


# The nearer heads observed in the San Raffaele studies are left fixed.
# The two further west rows have a smaller common height in ZN49.
middle = {'ZN49': [(83,513,100.5), (84,659,100), (85,799,101.5)],
          'ZN48': [(83,555,117.3)]}
ridge = {'ZN49': [(111,526,76.5), (112,640,75), (113,757,75)],
         'ZN48': [(111,634,39.7)]}


def upper(grid, h, ridge_z=-9.62):
    n, z = (86, -19.25) if grid is middle else (114, ridge_z)
    return np.array([predict(k, [[11.2 + 9.6*(n-j), h, z]])[0] - [x,y]
                     for k, rows in grid.items() for j,x,y in rows])


def report(verify=True):
    sites = locations()
    keys = ['ZN49', 'ZN48']
    fit = least_squares(lambda x: np.concatenate([outer(k,x).ravel() for k in keys]),
                        [0,-30.6,41.7], loss='soft_l1', f_scale=3.2)
    q = np.round(fit.x, 3)
    print('G54–58 X adjustment, Z, height', q)
    if verify:
        for j in range(54,59):
            v = sites[j]
            np.testing.assert_allclose([v['x']-(11.2+9.6*(58-j)),v['z'],v['tip']], q, atol=.0006)
    for k in keys:
        e = outer(k,q)
        print(k, len(e), 'photo RMS px before / after',
              np.round([rms(outer(k,[0,-31.18,45.10])), rms(e)], 2))
        assert rms(e) < 4
    # Do not let the held-out street photo change the outer fit.
    def test(p):
        x, z, h = p
        return project(np.array(images['1']['pose']), [[49.6+x,h+1,z]])[0] - [1866,876]
    print('SV1 G54 check, native pixels', test([0,-31.18,45.1]).round(2), test(q).round(2))
    assert np.linalg.norm(test(q)) < 11

    # The terrace photograph sees both rows at once. Resolve the depth
    # ambiguity of the street views before re-estimating the eight tips.
    from summit import fit as summit_fit, model, obs, columns
    q = summit_fit()
    z = round(float(q[13]), 3)
    observed = model(q, 'heads')[:, 2:, 1].ravel()
    def combined(a):
        return np.r_[(observed-a[0])/.137, upper(ridge, a[0], -z)[:, 1]/2.1]
    height = round(float(least_squares(combined, [60.84]).x[0]), 2)
    print('Nave, six crowns and four street marks |Z|, Y', z, height)
    if verify:
        for i in (87, 88, 89, 90, 111, 112, 113, 114):
            assert (abs(sites[i]['z']), sites[i]['tip']) == (z, height)
    prior = np.array([[[x, 65.22, 9.62] for x in columns[2:]],
                      [[x, 65.22 if j == 0 else 60.84, -9.62] for j, x in enumerate(columns[2:])]])
    actual = np.array([[[x, height, sign*z] for x in columns[2:]] for sign in (1, -1)])
    for name, grid in [('old', prior), ('new', actual)]:
        err = project(q[:11], grid)-np.array(obs['heads'])[:, 2:]
        print('DC110', name, 'RMS 6 head centres, full-size px', round(rms(err), 2))
    assert rms(err) < 25
    print('ZN49 + ZN48 4 points RMS before / after', round(rms(upper(ridge, 60.84)), 2),
          round(rms(upper(ridge, height, -z)), 2))
    assert rms(upper(ridge, height, -z)) < rms(upper(ridge, 60.84))

    solves = [(close_pair, 45.10, [52,53]), (lambda h: upper(middle,h),53.24,[83,84,85])]
    for func, old, ids in solves:
        y = round(float(least_squares(lambda a: func(a[0])[:,1],[old]).x[0]), 2)
        print(ids, 'height', y, 'vertical old / new', func(old)[:,1].round(2),
              func(y)[:,1].round(2), 'horizontal remaining', func(y)[:,0].round(2))
        if verify:
            for i in ids:
                assert sites[i]['tip'] == y
        assert rms(func(y)) < rms(func(old)) * .5


if __name__ == '__main__':
    report()
