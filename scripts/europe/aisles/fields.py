"""Measured glazing divisions and colour studies for missing elevations.

This stage does not publish the reference photographs. It records the
mullion axes, horizontal saddle bars, and a small colour vocabulary with
the location of each observation. The resulting decorative cells are
deliberately schematic, with no copied faces or invented narrative panels.

Use --observe with a local reference directory to repeat the colour
readings. Building the normal WebP only needs the checked measurements.
"""
import argparse
import hashlib
import json
from math import cos, pi, sin
from pathlib import Path

import cv2 as cv
import numpy as np

HERE = Path(__file__).resolve().parent
MEASURES = HERE/'fields.json'
# Scale references to 1,024 high. User-facing source links are in CREDITS.
# Manual measurements in this guide. The outer and inner lights have
# different piercings and transom heights. The gaps between runs are stone.
STUDIES = {
    26: dict(source='of26.jpg', width=192, radius=16,
             sha='d70341a6fb049ec26f5d306797bd4224b0d74b50341c72cf7260d098324c86f8',
             axes=[32, 75, 117, 159], eye=[96, 66, 54, 5],
             outer=[[117, 161, 210, 263, 316, 370, 424, 478, 530, 585, 642, 692, 738, 797, 852, 905, 957, 1009]],
             inner=[[162, 210, 263, 316, 370, 424, 478, 530, 585, 641, 691, 745, 797, 852, 905, 957, 1009]]),
    38: dict(source='ofo38.jpg', width=174, radius=20,
             sha='20b98fce52f4f97c17680a76f028695e184552d5a7cc516b692ba4a92dedf0d1',
             axes=[28, 85, 142],
             outer=[[546, 583], [621, 700, 779, 860, 941, 1019]],
             inner=[[545, 621, 700, 779, 860, 941, 1019]]),
    39: dict(source='of39.jpg', width=180, radius=20,
             sha='7a40d12b6478c1b9de7a363a3d4cc7ddb6b1a9d6f0ed8b39e325580e32677fef',
             axes=[32, 91, 151], eye=[92, 61, 43, 4],
             outer=[[120, 154, 232, 310, 388, 465, 543, 583],
                    [625, 704, 782, 860, 940, 1018]],
             inner=[[155, 232, 310, 388, 465, 503],
                    [546, 625, 704, 782, 860, 940, 1018]])
}
# Shared reduced palette. Values represent transmitted colours, not the
# absolute radiance of any one of the photographs.
PALETTE = np.asarray([
    [32, 24, 27], [62, 44, 41], [93, 68, 56], [134, 97, 67],
    [185, 137, 80], [228, 174, 83], [250, 207, 105], [243, 220, 165],
    [224, 192, 154], [223, 152, 135], [180, 113, 107], [115, 62, 61],
    [106, 23, 37], [161, 24, 42], [198, 38, 43], [226, 75, 52],
    [92, 57, 94], [142, 87, 134], [179, 136, 173], [218, 182, 196],
    [28, 41, 87], [34, 59, 126], [43, 85, 165], [73, 122, 179],
    [109, 158, 208], [143, 179, 209], [167, 186, 199], [209, 215, 203],
    [32, 72, 68], [31, 106, 99], [62, 131, 116], [109, 137, 112],
    [153, 126, 115], [134, 131, 145], [84, 87, 104], [249, 236, 213]
], dtype=np.float32)


def align_carpi(cache, guide):
    # The independent field photograph sees only the lower part of the
    # light. Confirm which vertical registers it spans before sampling.
    photo = cv.imread(str(cache/'rooms/carpi.jpg'))
    photo = cv.resize(photo, (818, 1091), interpolation=cv.INTER_AREA)
    sift = cv.SIFT_create(contrastThreshold=.012)
    a, d = sift.detectAndCompute(photo, None)
    b, e = sift.detectAndCompute(cv.resize(guide, None, fx=1.5, fy=1.5,
                                         interpolation=cv.INTER_CUBIC), None)
    matches = [p for p, q in cv.BFMatcher().knnMatch(d, e, k=2) if p.distance < .79*q.distance]
    x = np.float32([a[m.queryIdx].pt for m in matches])
    y = np.float32([b[m.trainIdx].pt for m in matches])/1.5
    matrix, mask = cv.findHomography(x, y, cv.RANSAC, 4)
    valid = mask.ravel() == 1
    loc = cv.perspectiveTransform(x[valid, None], matrix)[:, 0]
    rms = np.sqrt(np.mean(np.sum((loc-y[valid])**2, axis=1)))
    print('V39, lower exposure:', int(valid.sum()), 'ties, RMS', round(float(rms), 3), 'guide px')
    if valid.sum() < 120 or rms > 3.6:
        raise ValueError('Check the two V39 reference exposures')
    return cv.warpPerspective(photo, matrix, (180, 1024))


def courses(spec):
    for i, x in enumerate(spec['axes']):
        rows = spec['outer' if i in (0, len(spec['axes'])-1) else 'inner']
        for intervals in rows:
            for y0, y1 in zip(intervals, intervals[1:]):
                yield i, x, y0, y1


def tone(rgb):
    return int(np.argmin(np.sum((PALETTE-np.asarray(rgb))**2, axis=1)))


def samples(field, levels):
    # Each reading records a patch centre and one palette index. Weight
    # saturated fragments and reject the darkest portion of the leading.
    h, w = field.shape[:2]
    yy, xx = np.indices((h, w))
    result = []
    for j in range(levels):
        for i in range(4):
            choose = (yy*levels//h == j) & (xx*4//w == i)
            p = field[choose]
            m = p.max(axis=1)
            # Average the most prominent patch of one colour rather
            # than the whole bin (the latter would turn mixed panes grey).
            salience = np.clip((m-31)/157, 0, 1)*(.32+(m-p.min(axis=1))/90)
            dominant = p[np.argmax(salience)]
            nearby = np.sum((p-dominant)**2, axis=1)
            weight = .002+np.exp(-nearby/2800.)*salience
            coord = [int(round(100*np.average((axis[choose]+.5)/d, weights=weight)))
                     for axis, d in ((xx, w), (yy, h))]
            mu = np.average(p, axis=0, weights=weight)
            saturation = np.mean(mu)
            hue = np.clip(saturation+1.26*(mu-saturation), 0, 255)
            # A separate fill factor comes from the area of lit glass
            # inside the sample. Retain deep shadows between registers.
            transmission = np.mean(np.clip((m-45)/162, 0, 1))
            coverage = round(100*np.clip(.21+transmission*1.16, .253, 1.23))
            result.append([*coord, tone(hue), coverage])
    return result


def observe(cache):
    result = {}
    for n, spec in STUDIES.items():
        path = cache/spec['source']
        if hashlib.sha256(path.read_bytes()).hexdigest() != spec['sha']:
            raise ValueError(f'Verify source and dimensions of {path}')
        guide = cv.resize(cv.imread(str(path)), (spec['width'], 1024), interpolation=cv.INTER_LANCZOS4)
        rgb = cv.cvtColor(guide, cv.COLOR_BGR2RGB).astype(np.float32)
        if n == 39:
            secondary = cv.cvtColor(align_carpi(cache, guide), cv.COLOR_BGR2RGB).astype(np.float32)
            # The field exposure clips large areas of white. Use it only
            # for colour, where the channels retained a difference.
            usable = np.ptp(secondary, axis=2) > 39
            usable[:440] = False
            rgb[usable] = .45*rgb[usable]+.55*secondary[usable]
        rgb = np.clip(255*(rgb/255)**(.72 if n == 39 else .81), 0, 255)
        panels = []
        r = spec['radius']
        for _, x, a, b in courses(spec):
            panels.append(samples(rgb[a+2:b-2, x-r+1:x+r-1], max(3, round((b-a)/10))))
        rings = []
        if 'eye' in spec:
            x, y, radius, count = spec['eye']
            for i in range(count*3):
                theta = 2*pi*i/(count*3)
                row = []
                for d in (.14, .47, .72, .91):
                    X = x+int(radius*d*sin(theta))
                    Y = y-int(radius*d*cos(theta))
                    patch = rgb[Y-4:Y+5, X-4:X+5].reshape(-1, 3)
                    luminous = patch[patch.max(axis=1).argsort()[-21:]]
                    row.append(tone(luminous.mean(axis=0)))
                rings.append(row)
        result[n] = dict(panels=panels, rings=rings)
        print('V'+str(n), len(panels), 'panels,', sum(map(len, panels)), 'colour readings')
    MEASURES.write_text(json.dumps(result, separators=(',', ':'))+'\n')


def draw_panel(readings, w, h):
    # Draw facets around measured centres. Only the panel boundaries
    # and saddle bars are traced. Interior lead lines approximate the
    # unresolved spaces between observations.
    sites = np.float32(readings)
    sites[:, 0] *= w/100
    sites[:, 1] *= h/100
    y, x = np.indices((h, w), dtype=np.float32)
    distance = ((x[:, :, None]-sites[:, 0])**2+(y[:, :, None]-sites[:, 1])**2)
    index = np.argmin(distance, axis=2)
    shades = sites[:, 2].astype(np.uint8)[index]
    colour = PALETTE[shades]
    local = np.min(distance, axis=2)
    edge = np.zeros((h, w), dtype=np.float32)
    for axis in (0, 1):
        edge = np.maximum(edge, np.float32(shades != np.roll(shades, 1, axis=axis)))
    lead = cv.GaussianBlur(edge, (5, 5), .8)
    diffuse = .69+.38*np.exp(-local/83)
    fill = sites[:, 3][index]*.01
    panel = colour*(fill*np.clip(diffuse-1.33*lead, .074, 1.04))[:, :, None]
    panel[:2] = panel[-2:] = (14, 14, 16)
    return panel


def draw_eye(canvas, n, spec, rings):
    # Four-fold diamond on V39 and five radial lancets on V26.
    h, w = canvas.shape[:2]
    _, y, radius, lobes = spec['eye']
    cx, cy = w/2, y*h/1024
    r = w*radius/(spec['axes'][1]-spec['axes'][0])/len(spec['axes'])
    sy = (h/1024)/(w/spec['width'])

    def p(t, theta):
        return [round(cx+r*t*sin(theta)), round(cy-r*t*sy*cos(theta))]

    for i, row in enumerate(rings):
        a = 2*pi*i/len(rings)
        d = pi/len(rings)
        for j, (low, high) in enumerate([(.012, .251), (.29, .602), (.621, .808), (.849, .975)]):
            k = .921 if j else .99
            contour = np.int32([p(low, a-k*d), p(low, a+k*d), p(high, a+k*d),
                                p(high+.022, a), p(high, a-k*d)])
            cv.fillConvexPoly(canvas, contour, PALETTE[row[j]].tolist())
    for j in range(lobes):
        if n == 39:
            a = j*pi/2
            vertices = [p(.91, a), p(.36, a+.79), p(.91, a+pi/2)]
        else:
            a = 2*pi*(j+.5)/lobes
            vertices = [p(.81, a-.42), p(.36, a), p(.81, a+.42)]
        cv.polylines(canvas, [np.int32(vertices)], False, (23, 23, 25), 4, cv.LINE_AA)
        if n == 26:
            # White and turquoise quatrefoils in the five lobes.
            x0, y0 = p(.556, a)
            for k in range(4):
                b = a+k*pi/2
                X = x0+round(.117*r*sin(b))
                Y = y0-round(.117*r*sy*cos(b))
                cv.ellipse(canvas, (X, Y), (round(.144*r), round(.144*r*sy)), 0, 0, 360, (106, 178, 166), -1)
                cv.ellipse(canvas, (X, Y), (round(.095*r), round(.095*r*sy)), 0, 0, 360, (221, 231, 227), -1)
    if n == 26:
        cv.ellipse(canvas, (round(cx), round(cy)), (round(.15*r), round(.15*r*sy)), 0, 0, 360, (184, 42, 38), -1)


def study(number, width, height):
    measurements = json.loads(MEASURES.read_text())[str(number)]
    spec = STUDIES[number]
    canvas = np.full((height, width, 3), [12, 14, 19], dtype=np.float32)
    if 'eye' in spec:
        draw_eye(canvas, number, spec, measurements['rings'])
    axes = spec['axes']
    pitch = width/len(axes)
    half = round(pitch*.369)
    for (i, _, a, b), cells in zip(courses(spec), measurements['panels'], strict=True):
        x = round((i+.5)*pitch)
        t, r = round(a*height/1024), round(b*height/1024)
        panel = draw_panel(cells, 2*half, r-t)
        canvas[t:r, x-half:x+half] = panel
        # Small half-rounds above the leaded fields. Draw no guessed
        # narrative or inscription in any of these unresolved openings.
        if a in (117, 120, 155, 162, 545, 546, 621, 625, 691, 738):
            if number == 38 and a == 546:
                continue
            colour = tuple(np.mean(panel[2:11], axis=(0, 1)).tolist())
            height_cap = round(half*.665)
            cv.ellipse(canvas, (x, t), (half-1, height_cap), 0, 180, 360, colour, -1)
            if number == 26 and a == 691:
                continue
            cv.ellipse(canvas, (x, t-height_cap-10), (7, 9), 0, 0, 360, colour, -1)
    return np.clip(canvas, 0, 255)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--observe', type=Path, required=True)
    observe(p.parse_args().observe)
