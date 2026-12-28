"""Compare the cornice against its original fixed west cameras.

Use --views FILE to export the three existing west cameras plus the
W74 check fitted to its jambs and sill. Frames are 960 px wide, heights below. Wglass
upper is a cross-view check. No pixels from it are in the cornice atlas.
Left/right visibility at the edge of each return is deliberately retained.
"""
import argparse
import json
from pathlib import Path
import runpy

import cv2 as cv
import numpy as np

# Every support on the two close views. Compare the openings of the
# fully visible flowers separately from their lower consoles.
# x, y and half-window widths/heights in the supplied public photographs.
MARKS = {
    'Wrose': ('grill1', 1458, [
        ('corbels', [52, 176, 301, 427, 552, 678, 803, 930], 51, 28, 30)]),
    'Wwheel': ('reliefCat87-960', 1508, [
        ('corbels', [200, 349, 498, 648, 798], 379, 35, 39),
        ('openwork', [276, 425, 574, 723], 192, 61, 51),
        ('ogees', [276, 425, 574, 723], 298, 65, 44)]),
    'W74': ('W74-3840', 1389, [
        ('corbels', [62, 178, 296, 414, 531, 650, 768, 886], 163, 29, 32),
        ('ogees', [120, 237, 355, 472, 590, 708, 827], 99, 50, 31)]),
    'Wglass': ('glass2', 1533, [
        ('corbels', [263, 322, 383, 443, 504, 565, 625, 686], 178, 15, 17),
        ('openwork', [293, 353, 413, 473, 534, 595, 656], 95, 25, 21),
        ('ogees', [293, 353, 413, 473, 534, 595, 656], 143, 25, 20)]),
}


def cameras():
    # Only window-frame ties, no part of the upper ornament.
    tools = runpy.run_path(str(Path(__file__).with_name('west-lights-fit.py')))
    result = [tools['fit'](i) for i in range(3)]
    tools['SOURCES'][0] = ('W74', 'W74-3840', 1389, 0, 3.317, 32.812, 44.397, 2.689)
    tools['FRAMES'][0] = [(473, 264), (208, 1247), (746, 1244), (318, 1247),
                          (639, 1245), (318, 0), (636, 0)]
    result.append(tools['fit'](0))
    return [[v['key'], v['eye'], v['target'], v['fov'], 0, v['up']] for v in result]


def measure(im, rendered, marks, radius, verbose):
    regions = []
    for group, xs, y, rw, rh in marks:
        samples = []
        for x in xs:
            a, c, t, b = x-rw, x+rw+1, y-rh, y+rh+1
            u, v = max(a-radius, 0), max(t-radius, 0)
            panel = im[t:b, a:c]
            scores = cv.matchTemplate(rendered[v:b+radius, u:c+radius], panel, cv.TM_CCOEFF_NORMED)
            _, best, _, (xx, yy) = cv.minMaxLoc(scores)
            samples.append([scores[t-v, a-u], best, xx+u-a, yy+v-t])
        s = np.asarray(samples)
        regions.append(s)
        rms = np.sqrt(np.mean(np.sum(s[:, 2:]**2, axis=1)))
        print('  %-9s %2d fixed NCC % .3f, best NCC %.3f, best shift RMS %.2f px' %
              (group, len(xs), s[:, 0].mean(), s[:, 1].mean(), rms))
        if verbose:
            print('   shifts', s[:, 2:].astype(int).tolist())
    return np.vstack(regions)


def summary(label, data):
    rms = np.sqrt(np.mean(np.sum(data[:, 2:]**2, axis=1)))
    print(label, len(data), 'patches, fixed NCC %.3f, best NCC %.3f, best shift RMS %.2f px'
          % (data[:, 0].mean(), data[:, 1].mean(), rms))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--views', type=Path)
    parser.add_argument('--plates', type=Path)
    parser.add_argument('--render', type=Path, action='append', default=[])
    parser.add_argument('--verbose', action='store_true')
    args = parser.parse_args()
    if args.views:
        args.views.write_text(json.dumps(cameras(), indent=2)+'\n')
    if args.render and not args.plates:
        parser.error('--render requires --plates')
    for directory in args.render:
        result = {}
        for view, (name, h, marks) in MARKS.items():
            files = [args.plates/(name+'.jpg'), directory/(view+'.jpg')]
            original, model = [cv.imread(str(f), cv.IMREAD_GRAYSCALE) for f in files]
            if view == 'W74':
                original = cv.resize(original, (960, h), interpolation=cv.INTER_AREA)
            assert original.shape == model.shape == (h, 960), files
            print(directory.name, view)
            result[view] = measure(original, model, marks, 14 if view == 'Wglass' else 19, args.verbose)
        summary(directory.name+' Wglass upper', result['Wglass'])
        summary(directory.name+' all', np.vstack(list(result.values())))
