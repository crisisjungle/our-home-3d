"""Trace repeating roll lines on the two visible pitches of Cihelná.

The measured quantity is a line of contrast on an orthoprojection. It is
neither a tile count nor a millimetre survey of relief. Each strip keeps
its own orientation and phase. Dormer occlusions break the traces.
"""
import json
from pathlib import Path
from argparse import ArgumentParser
import numpy as np
import cv2 as cv
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks
from plates import BOUNDS, RES, AXES, axis, roofs

PITCH = .205
DU = .017


def regions(key, upper):
    a, b = AXES[key]
    e, n, length = axis(a, b)
    owner = '77297' if key in ('R4', 'R5') else '77645'
    polys = []
    for tri in roofs(owner):
        norm = np.cross(tri[1] - tri[0], tri[2] - tri[0])
        level = tri[:, 1]
        if level.min() < 9. or level.max() > 17. or norm[1] < .02:
            continue
        if upper != (level.min() > 11.91):
            continue
        normal = norm[[0, 2]]
        if normal @ n < .993 * np.linalg.norm(normal):
            continue
        poly = (tri[:, [0, 2]] - a) @ np.stack([e, n], 1)
        polys.append(poly)
    if not polys:
        raise ValueError('Check roof indices for ' + key)
    return polys


def measure(key, upper, image):
    a, b = AXES[key]
    e, n, length = axis(a, b)
    u = np.arange(0., length, DU)
    dv = -.22 if upper else -.132
    v0 = -1.235 if upper else -.027
    v = np.arange(v0, -5.68 if upper else -1.51, dv)
    mask = np.zeros([len(v), len(u)], np.uint8)
    for tri in regions(key, upper):
        uv = (tri - [0., v0]) * [1 / DU, 1 / dv]
        cv.fillConvexPoly(mask, (uv * 256).round().astype('i4'), 1, shift=8)
    # All five samples across a profile must be on the same pitch.
    mask = cv.erode(mask, np.ones((1, 13), 'u1'), borderValue=0)
    xyz = a + e * u[None, :, None] + n * v[:, None, None]
    pos = ((xyz - BOUNDS[:2]) / RES - .5).astype('f4')
    pixels = np.mean([cv.remap(image, pos + n.astype('f4') * offset,
                               None, cv.INTER_CUBIC)
                      for offset in (-1.1, 0, 1.1)], 0)
    hp = pixels - gaussian_filter1d(pixels, 4.5, axis=1)
    # Demodulation over 1.7 periods either side of a possible crest.
    phase = np.exp(2j * np.pi * u / PITCH)[None, :]
    local = gaussian_filter1d(hp / phase, .228 / DU, axis=1)
    fit = np.real(phase * local) * 2.
    contrast = np.abs(local) * 2.
    power = gaussian_filter1d(hp * hp, .228 / DU, axis=1)
    signal = contrast / np.sqrt(1.6 + power)
    tracks = []
    for j, row in enumerate(fit):
        cols, _ = find_peaks(row, height=2.7, distance=9)
        ends = {idx for idx, (start, path) in enumerate(tracks)
                if start + len(path) == j}
        for i in cols:
            if not mask[j, i] or signal[j, i] < .74:
                continue
            p, q, r = row[i-1:i+2]
            point = round(float(u[i] + .5 * DU * (p - r) / (p - 2*q + r)) * 1000)
            if ends:
                prev = min(ends, key=lambda k: (abs(tracks[k][1][-1] - point), k))
                if abs(tracks[prev][1][-1] - point) < 71:
                    tracks[prev][1].append(point)
                    ends.remove(prev)
                    continue
            tracks.append((j, [point]))
    tracks = [(j, path) for j, path in tracks if len(path) >= 3]
    sample = [b - a for j in range(len(v))
              for row in [sorted(path[j-start] for start, path in tracks if start <= j < start+len(path))]
              for a, b in zip(row, row[1:]) if .8e3*PITCH < b-a < 1.2e3*PITCH]
    print(key, 'upper' if upper else 'lower', len(tracks),
          'tracks, steps', sum(len(p)-1 for j,p in tracks), 'median mm',
          np.median(sample) if sample else '-')
    return [key, round(v0*1000), round(dv*1000), tracks]


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    image = cv.imread('iprBank.png', cv.IMREAD_GRAYSCALE).astype('f4')
    banks = [measure(key, upper, image)
             for key in ('R1', 'R2', 'R3', 'R4', 'R5', 'Q1', 'Q2')
             for upper in [True, False]]
    args.out.write_text(json.dumps([b for b in banks if b[-1]], separators=(',', ':')) + '\n')
