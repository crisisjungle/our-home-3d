"""Independent check of the west gables from the two wide views.

The cameras are fit to points on the sill, the outer window and the
corbels below the screen. The triangular field, perforations and sculpture
regions being checked are deliberately excluded from that fit.
"""
import argparse
import json
from pathlib import Path
import runpy

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

# Side windows and central window, outer rim and sill. The row of console
# heads sits in front of the screen. Coordinates given at half width.
C = [[-.22, 44.397, 0], [-.464, 32.825, -3.4], [-.464, 32.825, 3.4]]
N = [[-.22, 29.899, -13.819], [-.464, 22.274, -16.467], [-.464, 22.274, -11.171]]
S = [[-.22, 29.853, 13.696], [-.464, 22.345, 11.048], [-.464, 22.345, 16.344]]
CENTRE = [[-.622, 45.466, -.044+1.278*(i-3.5)] for i in range(8)]
LEFT = [[-.622, 30.849, -13.896+1.354*(i-2)] for i in range(5)]
RIGHT = [[-.622, 30.849, 13.896+1.354*(i-2)] for i in range(5)]
SITES = {
    'Pe5': (720, C+S[:1]+CENTRE+RIGHT, [
        [297, 339], [194, 543], [364, 541], [638, 610],
        [205, 322], [233, 322], [260, 321], [287, 321], [314, 321], [342, 321], [369, 321], [397, 320],
        [568, 580], [602, 580], [636, 579], [669, 579], [702, 579]], [52, 23, 43, 10, 1490, 0]),
    'Pa8': (1280, C+N+S+CENTRE+LEFT+RIGHT, [
        [509, 306], [450, 489], [579, 488],
        [239, 549], [181, 681], [287, 681], [789, 547], [756, 677], [855, 677],
        [428, 286], [451, 286], [474, 286], [497, 286], [520, 286], [543, 286], [566, 286], [589, 286],
        [185, 528], [212, 528], [238, 528], [265, 528], [291, 528],
        [739, 525], [765, 525], [790, 525], [815, 525], [839, 525]], [52, -1, 25, -1, 1270, 0]),
}


def fit(key):
    camera = runpy.run_path(str(Path(__file__).with_name('west-lights-fit.py')))['camera']
    h, xyz, coords, guess = SITES[key]

    def points(t):
        return camera(t, h, key)[0](xyz)-coords

    sol = least_squares(lambda t: points(t).ravel(), guess, loss='soft_l1', f_scale=2)
    view = camera(sol.x, h, key)[1]
    return [key, view['eye'], view['target'], view['fov'], 0, view['up']], points(sol.x)


# Positions in the original 1920-wide photos. Pe5 and Pa8 details were
# digitised on 2x zoomed crops, the full west front on 3x and 4x crops.
# Use the same two west views as the existing image comparisons.
WEST = ['west', [-84.59061698807555, .2996722197127174, .0062302304926032896],
        [10.932355104802284, 29.757721162943394, 2.7603462413956437], 41.85462568388288,
        0, [-.29470105223283954, .9555894402166061, .0003340050456958621]]
SIZES = {'west': (1200, 800), 'Wwheel': (960, 1508),
         'Pe5': (1920, 1440), 'Pa8': (1920, 2560)}
ZOOM = {'PeC': ('Pe5', 379, 296), 'PeS': ('Pe5', 1060, 600),
        'PaC': ('Pa8', 816, 202), 'PaN': ('Pa8', 312, 521), 'PaS': ('Pa8', 1395, 532)}
PEAKS = {
    'PeC': [(190, 283), (301, 207), (407, 140), (515, 71), (607, 135), (700, 199), (800, 267)],
    'PeS': [(165, 94), (286, 181), (416, 269), (546, 359)],
    'PaC': [(123, 326), (210, 255), (292, 192), (379, 120), (469, 190), (557, 257), (647, 330)],
    'PaN': [(209, 393), (312, 312), (418, 224), (518, 140)],
    'PaS': [(131, 120), (226, 206), (330, 291), (439, 371)]}
FRONT = {
    'SkC': (785, 80, [(182, 405), (248, 349), (313, 292), (379, 232), (444, 293), (511, 349), (577, 405)]),
    'SkN': (525, 260, [(272, 421), (349, 355), (424, 289), (500, 221)]),
    'SkS': (1095, 260, [(335, 426), (262, 359), (186, 294), (111, 229)])}
FOILS = {
    'PeS': [(182, 485), (313, 581), (446, 684), (584, 775)],
    'PaN': [(499, 498), (398, 588), (299, 675), (195, 766)],
    'PaS': [(155, 480), (259, 563), (362, 657), (470, 739)]}


def photo_to_ray(view):
    key, eye, target, angle, _, up = view
    eye, up = np.array(eye), np.array(up)
    forward = np.array(target)-eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, up)
    w, h = SIZES[key]
    f = h*.5/np.tan(np.radians(angle*.5))

    def inverse(u, v, d):
        ray = forward+right*((u-w*.5)/f)+up*((h*.5-v)/f)
        p = eye+(-d-eye[0])*ray/ray[0]
        return p[2], p[1]

    def project(x, y, d):
        p = np.array([-d, y, x])-eye
        return w*.5+f*(p @ right)/(p @ forward)

    return inverse, project


def rms(x):
    return np.sqrt(np.mean(np.square(x)))


def horizontal(rays):
    samples = [
        ('Wwheel', -1, [(2-j, x*.75, 40, .10) for j, x in enumerate([296, 492, 688, 884, 1084])]),
        ('Pe5', 1, [(j-2, 1100+x/3, 1055, .10) for j, x in enumerate([70, 272, 470, 667, 869])]),
        ('Pa8', -1, [(2-j, 308+x/3, 972, .10) for j, x in enumerate([220, 375, 529, 685, 838])])]
    for k, points in FOILS.items():
        view, x0, y0 = ZOOM[k]
        samples.append((view, -1 if k == 'PaN' else 1, [
            (j-1.5, x0+x/2, y0+y/2, .02) for j, (x, y) in enumerate(points)]))
    for side, x0, y0, points in [
            (-1, 540, 260, [(595, 662), (497, 750), (393, 850), (294, 939)]),
            (1, 1100, 266, [(140, 637), (240, 740), (342, 835), (440, 921)])]:
        samples.append(('west', side, [(j-1.5, (x0+x/4)*.625, (y0+y/4)*.625, .02)
                                       for j, (x, y) in enumerate(points)]))

    def residual(parameters, report=False):
        axis, step = parameters
        out = []
        for key, side, points in samples:
            inverse, project = rays[key]
            dx = [project(side*(axis+i*step), inverse(u, v, d)[1], d)-u for i, u, v, d in points]
            if report:
                print('  %-6s %-4s %-5s horizontal RMS %5.2f frame px' %
                      (key, 'N' if side < 0 else 'S', 'posts' if len(dx) == 5 else 'foils', rms(dx)))
            # Sample densities are 1635 px and 1920 px at source. Pa8 is
            # reserved for the out-of-fit check, never a source of weights.
            if key != 'Pa8':
                out.extend(np.array(dx)*{'Wwheel': 1635/960, 'west': 1.6, 'Pe5': 1}[key])
        return np.array(out)

    old = [13.78, 1.359]
    optimum = least_squares(residual, old).x
    new = [round(optimum[0], 3), round(optimum[1], 4)]
    assert new == [13.816, 1.3564]
    for params in [old, new]:
        print('axis, pitch (m)', params)
        print('  native fit rms %.3f px' % rms(residual(params, True)))


def geometry(views):
    wheel = next(o for o in json.loads(Path(__file__).with_name('west-views.json').read_text())
                 if o['key'] == 'Wwheel')
    w = ['Wwheel', wheel['eye'], wheel['target'], wheel['fov'], 0, wheel['up']]
    rays = {v[0]: photo_to_ray(v) for v in [*views, WEST, w]}
    horizontal(rays)
    # The overlap at the last two southern tips is from a different
    # object. Pe5 and Pa8 disagree too much to reposition that spire
    # from these two alone. This diagnostic runs after the screen fit.
    def tip(view, x, y, z):
        _, eye, target, angle, _, up = view
        forward = np.array(target)-eye
        forward /= np.linalg.norm(forward)
        right = np.cross(forward, up)
        w, h = SIZES[view[0]]
        f = h*.5/np.tan(np.radians(angle*.5))
        p = np.array([x, y, z])-eye
        return np.array([w*.5+f*(p @ right)/(p @ forward), h*.5-f*(p @ up)/(p @ forward)])

    lookup = {v[0]: v for v in views}
    for key, sign, measured in [('Pa8', -1, [385, 640]), ('Pa8', 1, [1578, 641]), ('Pe5', 1, [1372, 772])]:
        p = tip(lookup[key], 11.2, 53.24, 19.25*sign)
        print('spire', 86 if sign < 0 else 59, key, 'measured', measured, 'previous 53.24 m site', p.round(2))

    def disagreement(p):
        return np.r_[tip(lookup['Pa8'], *p)-[1578, 641], tip(lookup['Pe5'], *p)-[1372, 772]]

    attempt = least_squares(disagreement, [11.2, 53.24, 19.25])
    print('single #59 tip, remaining Pa8 and Pe5 errors (px)', attempt.fun.round(2))
    # Depth of a stem centre at the tip. Compare first differences,
    # cancelling per-view height bias. Keep the smaller change that both
    # the oblique and wide estimates support. Do not fit using Pa8.
    gradients = {}
    for k in [*FRONT, *PEAKS]:
        if k in FRONT:
            u, v, p = FRONT[k]
            xy = (np.array(p)/3+[u, v])*.625
            view = 'west'
        else:
            view, u, v = ZOOM[k]
            xy = np.array(PEAKS[k])/2+[u, v]
        ys = np.array([rays[view][0](a, b, -.059)[1] for a, b in xy])
        i = -abs(np.arange(-3, 4)) if k.endswith('C') else np.arange(1, 5)
        if k in ['PeS', 'PaS']:
            i = i[::-1]
        gradients[k] = np.polyfit(i, ys, 1)[0]
        print('  %s peak slope %.4f m/bay' % (k, gradients[k]))
    print('C slope adjustment %.3f, side %.3f' %
          (min(gradients['PeC'], gradients['SkC'])-1.158,
           min(gradients['PeS'], gradients['SkN'], gradients['SkS'])-1.264))
    print('Wglass relative foot height N %.4f S %.4f' %
          ((1098-1021)/(1098-846), (1113-1032.5)/(1113-847)))


def assess(directory, plates, verbose):
    checks = runpy.run_path(str(Path(__file__).with_name('west-arcade-fit.py')))
    for key, filename in [('Pe5', 'glass5.jpg'), ('Pa8', 'glass8.jpg')]:
        photo = cv.imread(str(plates/filename))
        model = cv.imread(str(directory/(key+'.jpg')))
        assert model.shape == photo.shape == (*SIZES[key][::-1], 3)
        print(directory.name, key, 'holdout' if key == 'Pa8' else 'oblique')
        marks = []
        errors, clear = [], []
        for zone, points in PEAKS.items():
            view, u, v = ZOOM[zone]
            if view != key:
                continue
            for j, (a, b) in enumerate(points):
                x, y = round(u+a/2), round(v+b/2)
                # Crest, upper lights and the lower arch at fixed coordinates.
                # No per-view scaling of rendered images or matching regions.
                marks.append((zone, [x], y+76, 27, 89))
                # Horizontal radius smaller than half a bay. A finite height
                # bound prevents a missing tip becoming a very long ray hit.
                def top(im):
                    crop = im[y-42:y+92, x-15:x+16].astype('int16')
                    stone = crop[:, :, 0]-crop[:, :, 2] < 7
                    found = np.flatnonzero(stone.sum(axis=1) >= 4)
                    return int(found[0]) if len(found) else len(stone)
                errors.append(top(model)-top(photo))
                # Keep the same pre-correction overlap exclusions. See
                # west-needles-check.mjs for current and prior coverage.
                if (zone, j) not in [('PaN', 0), ('PeS', 3), ('PaS', 3)]:
                    clear.append(errors[-1])
        print('  %d peaks, fixed-column top RMS %.2f px' % (len(errors), rms(errors)))
        print('  %d peaks outside the original overlap RMS %.2f px' % (len(clear), rms(clear)))
        if verbose:
            print('  vertical offsets', errors)
        gray = [cv.cvtColor(f, cv.COLOR_BGR2GRAY) for f in [photo, model]]
        results = checks['measure'](*gray, marks, 34, verbose)
        checks['summary']('  '+key+' gables', results)


def courses(directory, plates):
    # Wwheel and Wglass are near views used for both shape and material;
    # the lightness measurements here do not imply spatial accuracy.
    for key, file, boxes in [
        ('Wwheel', 'reliefCat87-960.jpg', [
            ('outer', 126, 436, 289, 1297), ('inner', 738, 436, 960, 1297),
            ('inner-foot', 751, 807, 960, 1115), ('arch', 133, 381, 873, 739),
            ('return', 114, 127, 199, 344), ('carved-strip', 115, 413, 162, 1070)]),
        ('Wglass', 'glass2.jpg', [('S-tympana', 701, 540, 960, 850), ('S-foot', 701, 916, 960, 1198)])]:
        photo = cv.imread(str(plates/file), cv.IMREAD_GRAYSCALE)
        model = cv.imread(str(directory/(key+'.jpg')), cv.IMREAD_GRAYSCALE)
        assert photo.shape == model.shape
        for name, l, t, r, b in boxes:
            a, c = [im[t:b, l:r].astype('float32') for im in (photo, model)]
            print('%s %s %-13s mean luma %.1f vs %.1f, MAE %.2f' %
                  (directory.name, key, name, a.mean(), c.mean(), np.abs(a-c).mean()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--views', type=Path, help='export the Pe5 and Pa8 control cameras')
    parser.add_argument('--plates', type=Path, help='directory containing glass5.jpg and glass8.jpg')
    parser.add_argument('--close', type=Path, help='directory containing glass2.jpg and reliefCat87-960.jpg')
    parser.add_argument('--render', type=Path, action='append', default=[], help='Pe5.jpg and Pa8.jpg')
    parser.add_argument('--verbose', action='store_true')
    args = parser.parse_args()
    views = []
    for key in SITES:
        view, errors = fit(key)
        print(key, 'frame anchor RMS %.2f px at 960 wide' % rms(np.linalg.norm(errors, axis=1)))
        views.append(view)
    geometry(views)
    if args.views:
        args.views.write_text(json.dumps(views, indent=2)+'\n')
    if args.render and not args.plates:
        parser.error('--render requires --plates')
    for directory in args.render:
        assess(directory, args.plates, args.verbose)
        if args.close:
            courses(directory, args.close)
