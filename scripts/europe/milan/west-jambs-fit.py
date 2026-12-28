"""Evaluate the four individual west figures from the existing public cameras.

Run west-jambs-fit.py --plates DIR --render BEFORE --render AFTER. Use the
unresized Wrose, Wwheel and Wglass captures from west-lights-fit.py. Report
both the position of the strongest match in each third of the figure and
the correlation of the original fixed crop without shifting it. Only the
two Wglass test crops within the central window are independent of the
materials. The edge strips of that photo supply the outer piers.
"""
import argparse
from pathlib import Path

import cv2 as cv
import numpy as np

AREAS = {
    'Wrose': ('grill1', 1458, [(234,296,777,1072), (686,757,777,1065)]),
    'Wwheel': ('reliefCat87-960', 1508, [(279,352,903,1212), (670,739,903,1212)]),
    'Wglass': ('glass2', 1533, [(342,382,555,724), (562,602,555,724)]),
}

def measure(photo, capture, area):
    l, r, t, b = area
    def fixed(im):
        q = im[t:b, l:r].astype(np.float32)
        return cv.GaussianBlur(q, (3, 3), .68).ravel()
    ncc = np.corrcoef(fixed(photo), fixed(capture))[0,1]
    out = []
    for k in range(3):
        top, bottom = t + k * (b-t) // 3, t + (k+1) * (b-t) // 3
        pad = 13
        panel = photo[top:bottom, l:r]
        field = capture[top-pad:bottom+pad, l-pad:r+pad]
        scores = cv.matchTemplate(field, panel, cv.TM_CCOEFF_NORMED)
        _, score, _, (x, y) = cv.minMaxLoc(scores)
        out.append((x - pad, y - pad, round(score, 3)))
    return ncc, np.array(out)

def compare(directory, render):
    for key, (name, h, bounds) in AREAS.items():
        def load(path):
            a = cv.imread(str(path))
            assert a is not None and a.shape[:2] == (h, 960), path
            return cv.cvtColor(a, cv.COLOR_BGR2GRAY)
        ref, model = load(directory/(name+'.jpg')), load(render/(key+'.jpg'))
        values = [measure(ref, model, area) for area in bounds]
        marks = np.vstack([m for _,m in values])
        delta = marks[:, :2]
        rms = np.sqrt((delta**2).sum(1).mean())
        print(render.name, key, '6 regions, RMS %.3f px, min peak %.3f' % (rms, marks[:, 2].min()),
              'fixed NCC', [round(float(n),3) for n,_ in values], 'shifts', delta.astype(int).tolist())

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--plates', type=Path, required=True)
    p.add_argument('--render', type=Path, required=True, action='append')
    args = p.parse_args()
    for folder in args.render:
        compare(args.plates, folder)
