"""Reconstruct the exposed southern cheek of the lower waterfall.

Run in the survey directory containing refs/native/{83,84}.jpg. Both
sources are Joe deSousa, CC0. This chart uses the relative downstream
cameras that locate the existing cascade, not the separate east bank
datum. Projective masks on 1920 x 1080 centre crops exclude moving
water and the foreground. Unsupported geometry returns to a hand-fit
envelope. Only mutually visible stationary features contribute colour.
"""
import argparse
import json
import math
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import distance_transform_edt, gaussian_filter, median_filter

ROOT = Path(__file__).resolve().parents[3]
MASKS = [
    [(92, 490), (135, 498), (205, 508), (260, 525), (290, 554), (315, 564),
     (340, 579), (354, 602), (412, 615), (412, 639), (449, 649), (468, 659),
     (476, 683), (472, 891), (295, 897), (272, 752), (252, 721), (192, 715),
     (197, 649), (157, 632), (94, 622), (76, 600), (82, 568)],
    [(173, 558), (340, 614), (385, 633), (412, 649), (420, 661), (418, 672),
     (451, 683), (481, 702), (483, 731), (508, 740), (540, 765), (547, 795),
     (538, 929), (157, 944)]
]
PITCH = .033


def camera(pose):
    east, north, height, x, y, z, fov, *roll = pose
    origin = np.array([east, north, height])
    d = np.array([x, y, z]) - origin
    d /= np.linalg.norm(d)
    right = np.cross(d, [0, 0, 1])
    right /= np.linalg.norm(right)
    up = np.cross(right, d)
    rot = roll[0] if roll else 0
    cs, sn = math.cos(rot), math.sin(rot)
    axes = np.stack([right * cs + up * sn, right * sn - up * cs, d]).T
    focal = 1080 / np.tan(np.deg2rad(fov) * .5)

    def project(xyz):
        p = (xyz - origin) @ axes
        return (p[..., :2] / p[..., 2, None] * focal + [1920, 1080]).astype('f')
    return project


def sources():
    poses = json.loads((ROOT / 'scripts/iceland/compare/views.json').read_text())
    for k, polygon in zip([83, 84], MASKS):
        raw = Image.open(f'refs/native/{k}.jpg')
        image = np.array(ImageOps.fit(raw, (3840, 2160), method=Image.Resampling.LANCZOS))[:, :1500]
        mask = cv.fillPoly(np.zeros(image.shape[:2], np.uint8), [np.int32(polygon) * 2], 255)
        yield camera(poses[f'wall{k}'][0]), image, mask


def surface(e, step=PITCH):
    h, n = np.mgrid[8.5:2.4:-step, -7.2:-1.5:step]
    return np.stack([np.broadcast_to(e, n.shape), n, h], -1)


def sample(src, uv):
    return cv.remap(src, uv, None, cv.INTER_LINEAR)


def ncc(a, b, w):
    def filt(x):
        return cv.boxFilter(x, -1, (w, w))
    da, db = filt(a), filt(b)
    va = np.maximum(0., filt(a * a) - da * da)
    vb = np.maximum(0., filt(b * b) - db * db)
    return (filt(a * b) - da * db) / np.sqrt((va + .39) * (vb + .39))


def sweep(pair):
    gray = [np.log(6. + cv.cvtColor(im, cv.COLOR_RGB2GRAY).astype('f')) * 22.
            for _, im, _ in pair]
    scores = []
    planes = np.arange(60., 67., .036)
    for east in planes:
        p = surface(east)
        uv = [project(p) for project, _, _ in pair]
        a, b = [sample(src, xy) for src, xy in zip(gray, uv)]
        ma, mb = [sample(mask, xy) for (_, _, mask), xy in zip(pair, uv)]
        score = .55 * ncc(a, b, 5) + .45 * ncc(a, b, 11)
        scores.append(np.where((ma > 150) & (mb > 150), score, -1))
    scores = np.stack(scores)
    depth = planes[scores.argmax(0)]
    best = scores.max(0)
    far = np.abs(planes[:, None, None] - depth) > .31
    second = np.where(far, scores, -1).max(0)
    reliable = (best > .51) & (best - second > .057)
    trust = reliable & (abs(median_filter(depth, 3) - depth) < .172)
    return depth, best, trust


def rise(x, a, b):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def fit(depth, score, trust):
    p = surface(0)
    n, h = p[:, :, 1], p[:, :, 2]
    # North, east and height of the estimated crest. Suppress foreground
    # plants and occlusions. In deep shadow do not extrapolate fine relief.
    nx, x0, cap = np.array([
        (-7.2, 65.11, 7.83), (-6.72, 65.62, 7.94), (-5.91, 65.24, 7.87),
        (-5.36, 64.68, 7.81), (-4.84, 64.63, 7.69), (-4.34, 63.90, 7.29),
        (-4.02, 63.88, 7.02), (-3.78, 63.86, 6.81), (-3.53, 63.69, 6.59),
        (-3.31, 63.42, 6.52), (-3.15, 63.24, 6.48), (-2.91, 62.99, 6.42),
        (-2.74, 62.82, 6.13), (-2.48, 62.69, 5.98), (-2.17, 62.65, 5.89),
        (-2.0, 62.54, 5.75), (-1.79, 62.18, 5.16), (-1.50, 62.11, 4.88)
    ]).T
    top = np.interp(n, nx, cap)
    prior = np.interp(n, nx, x0) - .58 * rise(5.4 - h, 0, 2.64)
    residual = depth - prior
    weight = trust * rise(score, .52, .84) * (1 - rise(abs(residual), .26, .67))
    weight *= 1 - rise(h - top, -.15, .19)
    blend = gaussian_filter(weight * residual, 2.4) / (.045 + gaussian_filter(weight, 2.4))
    weight *= 1 - rise(abs(residual - blend), .08, .27)
    offset = gaussian_filter(residual * weight, 1.32) / (.025 + gaussian_filter(weight, 1.32))
    print('reliable samples above 0.15', np.count_nonzero(weight > .15))
    return gaussian_filter(prior + offset, .8), gaussian_filter(weight, 3.7), top


def export(pair, dest):
    depth, confidence, top = fit(*sweep(pair))

    def grid(src, h, w, step):
        t = np.mgrid[:h, :w].transpose(1, 2, 0)[:, :, ::-1].astype('f') * step / PITCH
        return cv.remap(src, t, None, cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE)

    # Geometry in centimetres. Sample from N -7.2, H 8.5 on a 12.5 cm lattice.
    offsets = grid(depth, 53, 47, .125)
    crest = grid(top, 53, 47, .125)
    data = dict(cm=np.rint((offsets - 60) * 100).astype(int).tolist(),
                top=np.rint(crest[0] * 100).astype(int).tolist())
    (dest / 'spill-face.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')

    p = surface(0, .01)
    h, w = p.shape[:2]
    p[:, :, 0] = grid(depth, h, w, .01)
    trust = grid(confidence, h, w, .01)
    uv = [project(p) for project, _, _ in pair]
    a, b = [sample(src, xy).astype(float) for (_, src, _), xy in zip(pair, uv)]
    ma, mb = [sample(mask, xy) for (_, _, mask), xy in zip(pair, uv)]
    agree = 1 - rise(np.linalg.norm(np.log((a + 10) / (b + 10)), axis=2), .29, 1.31)
    interior = distance_transform_edt((ma > 225) & (mb > 225))
    sharp = rise(trust, .002, .19) * rise(interior, .8, 7.)
    opacity = sharp * (.46 + .54 * agree)
    valid = opacity > .05
    # View 83 has higher sampling. Lift deep shadows for runtime lighting,
    # then dilate the valid colours so mip filtering cannot import spray.
    tone = a * .78 + b * .22
    c = np.clip(tone * 1.21 + 14, 19, 156)
    g = cv.GaussianBlur(c, (13, 13), 1.37)
    c = np.clip(1.6 * c - .6 * g, 12, 182)
    i, j = distance_transform_edt(~valid, return_distances=False, return_indices=True)
    alpha = np.uint8(np.rint(opacity * 31) * 255 / 31)
    result = np.uint8(np.dstack([c[i, j], alpha]))
    # Crop to N [-6, -1.6] and H [2.6, 8.4] in the runtime shader.
    chart = Image.fromarray(result[10:590, 120:560])
    chart.save(dest / 'spill-face.webp', quality=86, method=6)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=ROOT / 'web/iceland')
    export(list(sources()), parser.parse_args().out)
