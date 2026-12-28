"""Estimate the springing of a two-centred pointed arch from the two
rectified photographs. No new textures are written. Different thresholds
handle the northern exposure and its bright halo differently.
"""
import json
from pathlib import Path
import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

INSIDE = Path(__file__).resolve().parents[3] / 'web/europe/inside'
atlas = cv.imread(str(INSIDE / 'wingGlass.webp'))
coords = json.loads((INSIDE / 'wingGlass.json').read_text())
W, H = 9.32, 10.56


def read(key):
    u, v, width, height = coords[key]
    h, w = atlas.shape[:2]
    return cv.cvtColor(atlas[round(h*(1-v-height)):round(h*(1-v)),
                             round(w*u):round(w*(u+width))], cv.COLOR_BGR2GRAY)


def height(gray, threshold, margin):
    h, w = gray.shape[:2]
    samples = []
    for j in range(int(h*.1), int(h*.72), 2):
        active = np.flatnonzero(gray[j] > threshold)
        if active.size and active[0] < w/2 < active[-1]:
            samples.append(((active[-1]-active[0]) * W/(2*w), (1-j/h)*H))
    half, y = np.array(samples).T

    def residual(p):
        # A threshold can remove true panes at a black lead bar. Give
        # stronger weight to bright pixels lying outside the predicted edge.
        rise = p[0]
        axis = (rise**2-(W/2)**2) / W
        outside = W/2+axis-margin - np.hypot(half+axis, np.maximum(0, y+rise-H))
        return np.where(outside < 0, outside, .33*outside)

    return least_squares(residual, [7.45], bounds=([4.5], [9.0]), loss='soft_l1', f_scale=.075).x[0]


for side in ('highN', 'highS'):
    image = read(side)
    heights = [height(image, threshold, margin) for threshold in (121, 146) for margin in (.095, .135)]
    print(side, 'rise in m', np.round(heights, 3), 'median', round(np.median(heights), 3))
    assert min(heights) < 7.48 < max(heights)
