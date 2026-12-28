"""Sea-facing column edges and the two fans below the northern buttress.

The two CC0 photographs by Mustang Joe show the spur from the sea in
June 2018. Cloud illumination, the blue veil and exposure differ greatly.
Use the change in chroma *within* each camera and the short-range texture
energy. Keep the 93 view for validation. Positive values mean exposed
basalt, negative values are dun-coloured debris on the two runouts.
This is a cover estimate, not a classification of individual minerals.
"""

from pathlib import Path

import cv2
import numpy as np
from albedo import ramp, terrain_poses
from crest_lines import sample
from depth import centre, depth, frontal
from geo import Ground
from west import blur

# Unused alpha below the apron. The top-left texel points north.
BOX = (1592, 3192, 540, 880, 36., 2348., .85)
SHAPE = {94: (6016, 4016), 78: (5992, 4000)}


def source(k):
    m = next(r for r in terrain_poses() if r['id'] == k)
    rgb = cv2.imread(f'refs/native/{k}.jpg')
    if rgb is None or rgb.shape[1::-1] != SHAPE[k]:
        raise ValueError(f'Expected unscaled native frame {k}')
    # The phase difference on the foreground vs. the registered preview
    # is below 0.01 px. Restrict decoding work to the visible mountain.
    P = np.diag([rgb.shape[1]/3840, rgb.shape[0]/2563, 1.]) @ np.array(m['P'])
    l, t, r, b = (1916, 1790, 4536, 3700) if k == 94 else (1850, 1728, 4808, 3560)
    P[:2] -= np.array([[l], [t]]) * P[2]
    return P, rgb[t:b, l:r, ::-1].astype('f')


def observe(k, land, xyz, norm):
    P, image = source(k)
    H, W = image.shape[:2]
    Z = depth(land, P, W, H)
    c = centre(P)
    eye = c - xyz
    cos = np.sum(eye*norm, -1) / np.linalg.norm(eye, axis=-1)
    q = xyz @ P[:, :3].T + P[:, 3]
    x, y, z = q.transpose(2, 0, 1)
    uv = np.dstack([x/z - .5, y/z - .5]).astype('f')
    delta = abs(z-cv2.remap(Z, uv, None, cv2.INTER_NEAREST))
    support = ramp(.018, .47, cos)*ramp(4., .6, delta)*ramp(1.25, .16, delta*np.maximum(.09, cos))
    margin = np.minimum.reduce([uv[..., 0], W-uv[..., 0], uv[..., 1], H-uv[..., 1]])
    support *= ramp(5., 22., margin)
    avg = blur(image, 2.9)
    mid = blur(avg, 5.4)
    hi = blur(abs((image-avg).mean(2)), 3.3)
    med = blur(abs((avg-mid).mean(2)), 3.1)
    r, g, b, fine, broad = cv2.remap(np.dstack([avg, hi, med]), uv, None, cv2.INTER_LINEAR).transpose(2, 0, 1)
    lower = ramp(343., 129., xyz[..., 2])
    # Compare against local reference patches on the same part of the
    # slope, accounting for the weaker blue cast lower down.
    if k == 94:
        cool = b-g-16. + lower*11.
        grass = g-r-14. + lower*3.
        grain = .35*(fine-4.7)+.56*(broad-1.7)
        ochre = ramp(15., 3.3, g-r)*ramp(8., -3.2, b-g)
    else:
        cool = b-g-7. + lower*21.
        grass = g-r-5.
        grain = .48*(fine-2.44)+.63*(broad-1.47)
        ochre = ramp(9., -.8, g-r)*ramp(-6., -24., b-g)
    # A bright line of stressed vegetation can mimic a rock edge. Require
    # short dark-light jointing, weak chlorophyll or a very steep surface.
    slope = ramp(.83, .18, norm[..., 2])
    crisp = np.tanh(.56*grain)
    neutral = (np.tanh(.091*cool)+np.tanh(-.128*grass))*.5
    rock = ramp(-.49, .67, neutral+.36*crisp+.59*(slope-.52))
    warmth = ochre*(1.-ramp(.78, 2.2, grain))
    return support.astype('f'), rock, warmth


def recover(g):
    G = g.points(-245, 849, 1060, 2491, .5)[::-1].astype('f')
    xyz = sample(g, BOX)
    normal = frontal(xyz)
    e, n, h = xyz.transpose(2, 0, 1)
    a, b = (observe(k, G, xyz, normal) for k in (94, 78))
    wa, wb = a[0], b[0]
    normalizer = np.maximum(.009, wa + wb)
    mask = np.maximum(wa, wb)
    both = (np.minimum(wa, wb)>.31) & (h>52) & (h<436)
    print('north slope samples', int((mask>.31).sum()), 'two-view', int(both.sum()),
          'rock correlation', round(float(np.corrcoef(a[1][both], b[1][both])[0, 1]), 4))
    solid = (wa*a[1] + wb*b[1])/normalizer
    earth = (wa*a[2] + wb*b[2])/normalizer
    strength = ramp(.02, .68, mask)*ramp(22., 60., h)*ramp(458., 424., h)
    strength *= ramp(1610., 1715., n)
    # The exposed fans start immediately below the dark headwall.
    edge = ramp(197., 156., h)*ramp(39., 79., h)*ramp(2009., 2112., n)
    fans = edge*ramp(.116, .79, earth)*ramp(.36, .76, normal[..., 2])
    dark = ramp(.18, .86, solid)*(1.-.87*fans)
    result = strength*(dark - fans)
    return np.clip(.33*result+.67*blur(result,.85), -1., 1.)


if __name__ == '__main__':
    cv2.setNumThreads(3)
    val = recover(Ground(True))
    print('areas m²', ((val>.45).sum()*.85**2).round(), ((val<-.35).sum()*.85**2).round())
    Path('work/crags').mkdir(parents=True,exist_ok=True)
    np.save('work/crags/north-cover.npy',val)

