"""The 1786 meridian, using Monti's survey and Alaexis's May 2024 photo.

Read 'meridiana-del-duomo.pdf' pp.45,53–58,72 for the coordinate
transformation, elevations and zodiac entry points. The reference photos
are the licensed sources in north.json. The other eight floor symbols
are reduced drawings of the silhouettes, not photographs.
"""
import argparse
import json
from math import atan2, cos, degrees, radians, sin, tan
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from project import read

# Grid coordinates of foot I relative to the cathedral axis G. Account
# for convergence and scale before translating to the local east/south axes.
GAMMA = radians(8/60 + 10/3600)
NORTH = -26.56/.999603
EAST = -90.44/.999603
X = 97.6 + EAST*cos(GAMMA) + NORTH*sin(GAMMA)
Z = -NORTH*cos(GAMMA) + EAST*sin(GAMMA)
# Horizontal pose and projection for an 818-pixel guide. Positive D heads
# towards the north end. Local origin is the line between Gemini and Leo.
CAM = [-.4184679, 1.2171489, -.7869304, .4881589, .9587539, -.0799579,
       937.509631, 407.789285, 544.517006, .1733294, .2650904, .0104169, 1.5768631]


def projection(c):
    x, y, z, yaw, pitch, roll, f, cx, cy = c[:9]
    distance = np.array([sin(yaw), -cos(yaw), -x*sin(yaw)-z*cos(yaw)])
    horizontal = np.array([-cos(yaw), -sin(yaw), x*cos(yaw)-z*sin(yaw)])
    vertical = np.array([0, 0, y*cos(pitch)])-distance*sin(pitch)
    depth = distance*cos(pitch) + np.array([0, 0, y*sin(pitch)])
    return np.array([(horizontal*cos(roll)+vertical*sin(roll))*f + depth*cx,
                     (-horizontal*sin(roll)+vertical*cos(roll))*f + depth*cy,
                     depth])


def controls(c):
    w, h, r, D = c[9:13]
    return [((r, 0), (403, 522)), ((r+w, 0), (315, 475)),
            ((r, h), (308, 643)), ((r+w, h), (214, 590)),
            ((-r, 0), (415, 530)), ((-r, -h), (494, 426)),
            ((-r-w, -h), (582, 470)), ((r, -D), (742, 94)),
            ((r+w, -D), (675, 71)), ((r, h-D), (703, 144)),
            ((r+w, h-D), (634, 120))]


def at(m, x, y):
    p = m @ [x, y, 1]
    return p[:2]/p[2]


def deviation(c):
    p = projection(c)
    return np.array([at(p, *u)-v for u, v in controls(c)])


def refit():
    from scipy.optimize import least_squares

    def residual(c):
        x, y, z, yaw, pitch, roll, f, cx, cy, w, h, r, D, edge = c
        obs = [(f-962)/130, x+.57, (y-1.42)/.3, roll/.059,
               (cx-409)/11, (cy-545.33)/11, (w-.19)/.045,
               (h-.29)/.055, (r-.009)/.003, (D-1.58)/.056, (edge-.186)/.047]
        obs.extend(deviation(c).ravel()/2)
        q = np.linalg.inv(projection(c))
        for u, v, a in [(813, 0, 0), (188, 463, edge), (411, 527, 0)]:
            obs.append((at(q, u, v)[0]-a)/.006)
        # Luminous ellipse. Approximate angular size of the Sun: 31.65'.
        Xs, Ds = at(q, 562, 558)
        for u, v in [(486, 552), (540, 488), (638, 545),
                     (572, 621), (507, 599), (612, 507)]:
            xx, ss = at(q, u, v)
            obs.append(((xx-Xs)**2/.123**2+(ss-Ds)**2/.137**2-1)/.14)
        return obs
    start = [-.51, 1.34, -1.021, .596, .917, 0, 960,
             409, 545, .19, .29, .009, 1.58, .185]
    fit = least_squares(residual, start, loss='soft_l1', f_scale=1.4)
    return fit.x[:13]


def describe(c):
    x, y, z, a, b, roll, f, cx, cy = c[:9]
    right = np.array([-cos(a), 0, sin(a)])
    up = np.array([sin(a)*sin(b), cos(b), cos(a)*sin(b)])
    print('11 corners, RMS per point',
          np.sqrt(np.mean(np.sum(deviation(c)**2, axis=1))).round(4), 'px at 818')
    print('Eye', np.round([X+x, y, Z-11.21+z], 6),
          'target', np.round([X+x+sin(a)*y/tan(b), 0, Z-11.21+z+cos(a)*y/tan(b)], 6))
    print('Up', np.round(up*cos(roll)+right*sin(roll), 6),
          'vertical FOV', round(degrees(2*atan2(818*2/3, f)), 5))
    print('Floor (east,north)', at(np.linalg.inv(projection(c)), 562, 558).round(4))
    print(c.round(7))


def paving_phase(cache):
    """Estimate local origin, repeats and rotation on either side of the brass.

    Exclude the inlaid strip and the solar image. Use both intensity and
    red/blue contrast to distinguish the dark insets from the red petals.
    Coordinates are for one photographed bay, not a global floor survey.
    """
    from scipy.optimize import minimize

    directory = Path(__file__).resolve().parent
    frame = read(cache, 'floor17', json.loads((directory/'north.json').read_text()))
    atlas = cv.cvtColor(cv.imread(str(directory.parents[2]/'web/europe/inside/intarsia.webp')), cv.COLOR_BGR2RGB)
    u, v = np.meshgrid(np.arange(4, 815, 7), np.arange(5, 1085, 7))
    samples = np.column_stack([u.ravel(), v.ravel(), np.ones(u.size)])
    points = np.linalg.inv(projection(CAM)) @ samples.T
    e, d = points[:2]/points[2]
    keep = (abs(e) > .206) & ((e+.235)**2+(d+.08)**2 > .159**2)
    x = (X+e[keep]).astype('float32')
    z = (Z-11.21-d[keep]).astype('float32')
    pos = (samples[keep, :2]*frame.shape[1]/818).astype(int)

    def signal(values):
        levels = np.column_stack([values.mean(axis=1)/60, (values[:, 2]-values[:, 0])/42])
        return levels-levels.mean(axis=0)

    target = signal(frame[pos[:, 1], pos[:, 0], :].astype('float32'))

    def error(params, blurred):
        x0, z0, px, pz, angle = params
        dx, dz = x-x0, z-z0
        s, c = sin(angle), cos(angle)
        U = .75+(dz*c+dx*s)/(2*pz)
        V = .75+(-dx*c+dz*s)/(2*px)
        sampled = cv.remap(blurred, (U*atlas.shape[1]).astype('float32')[:, None],
                           (V*atlas.shape[0]).astype('float32')[:, None],
                           cv.INTER_LINEAR, borderMode=cv.BORDER_WRAP)
        return np.sqrt(np.mean(np.log1p((signal(sampled.reshape(-1, 3))-target)**2)))

    base = [6.83, 14.48, 1.75, 1.75, 0]
    for sigma in (31, 16, 8, 4, 2):
        blurred = cv.GaussianBlur(atlas.astype('float32'), (0, 0), sigma)
        fit = minimize(error, base, args=(blurred,), method='Powell',
                       bounds=[(6.6, 7.1), (14.15, 14.7), (1.59, 1.94), (1.59, 1.94), (-.06, .06)],
                       options={'xtol': .0002})
        base = fit.x
    print('Local paving origin X,Z, half-period X,Z, rotation', base.round(6))


def dial_images(cache, manifest):
    c = CAM
    matrix = projection(c)
    frame = read(cache, 'floor17', manifest)
    matrix[:2] *= frame.shape[1]/818.

    def tile(x0, x1, y0, y1, w=312, h=204):
        d, u = np.meshgrid(np.linspace(y0, y1, w), np.linspace(x0, x1, h))
        b = matrix @ np.array([u.ravel(), d.ravel(), u.ravel()*0+1])
        maps = [a.reshape(u.shape).astype('float32') for a in b[:2]/b[2]]
        return cv.remap(frame, *maps, interpolation=cv.INTER_LANCZOS4)
    w, h, r, D = c[9:]
    gemini = tile(-r, -r-w, -h, 0)
    leo = tile(r+w, r, h, 0)
    cancer = tile(r+w, r, h-D, -D)
    # Replace the overexposed edge below the chin with undecorated white
    # marble. Keep the face as observed. The solar image is projected in
    # the viewer and must not be printed onto the floor.
    exposed = np.all(gemini > 246, axis=2)
    gemini[exposed] = [209, 215, 210]
    # A separate engraved brass strip runs over this continuous marble
    # band. Where the three markers interrupt it sample the other edge.
    stem = tile(.192, -.192, .623, -1.87, 1556, 240)
    for a, b, match in [(208, 410, 627), (360, 594, 738), (1196, 1420, 839)]:
        m = np.minimum(np.clip(np.arange(b-a)/16., 0, 1),
                       np.clip((b-a-1-np.arange(b-a))/16., 0, 1))
        stem[:, a:b] = stem[:, a:b] * (1-m[None, :, None]) + stem[:, match:match+b-a] * m[None, :, None]
    # The last corner leaves the field of view. Reflect a neighbouring
    # strip of unmarked pavement up to the joint, with a soft seam.
    transition = np.linspace(0., 1., 24)[None, :, None]
    stem[:, 1360:1384] = stem[:, 1360:1384]*(1-transition) + stem[:, 1034:1010:-1]*transition
    stem[:, 1384:] = stem[:, 1010:838:-1]
    stem[:, :12] = stem[:, -12:]*(1-transition[:, ::2]) + stem[:, :12]*transition[:, ::2]
    # The wall terminal comes from Dall'Orto 6849, not the photograph
    # of the floor. The separate metal insert covers the vertical joint.
    wall = read(cache, 'da302', manifest)
    quad = np.array([[70, 32], [391, 48], [49, 386], [435, 385]], np.float32)
    m = cv.getPerspectiveTransform(quad*wall.shape[1]/478.,
                                   np.float32([[0, 0], [596, 0], [0, 596], [596, 596]]))
    cap = cv.warpPerspective(wall, m, (596, 596), flags=cv.INTER_LANCZOS4)
    out = {'leo': leo, 'gemini': gemini, 'cancer': cancer, 'solstice': cap, 'meridian': stem}
    yield from ((k, Image.fromarray(img)) for k, img in out.items())
    yield from figures()


def figures():
    # Simplified profiles and Roman dates from the 1976 placement sheet,
    # p.57. Neither the profile drawings nor the stone are source scans.
    s = 3
    dims = (312*s, 204*s)
    table = [('taurus', '19·IV'), ('virgo', '23·VIII'), ('aries', '20·III'),
             ('libra', '22·IX'), ('pisces', '19·II'), ('scorpio', '23·X'),
             ('aquarius', '20·I'), ('sagittarius', '22·XI')]
    for index, (name, date) in enumerate(table):
        board = Image.new('RGB', dims, (215, 215, 208))
        draw = ImageDraw.Draw(board)
        ink = (32, 33, 38)
        ivory = (214, 215, 208)

        def points(coords):
            return [(x*s, y*s) for x, y in zip(coords[::2],coords[1::2])]

        def fill(*coords, col=ink):
            draw.polygon(points(coords), fill=col)

        def line(*coords, width=3, col=ink):
            draw.line(points(coords), fill=col, width=round(width*s), joint='curve')

        def oval(x, y, rx, ry, col=ink):
            draw.ellipse(((x-rx)*s,(y-ry)*s,(x+rx)*s,(y+ry)*s), fill=col)

        def curve(x, y, rx, ry, start, end, width=3, col=ink):
            draw.arc(((x-rx)*s,(y-ry)*s,(x+rx)*s,(y+ry)*s), start, end, fill=col, width=width*s)

        if name == 'taurus':
            oval(151, 86, 61, 40)
            oval(97, 107, 28, 31)
            oval(204, 70, 36, 46)
            fill(82, 87, 117, 47, 157, 23, 200, 24, 182, 70, 141, 118, 106, 119)
            fill(221, 38, 254, 56, 242, 81, 228, 99, 207, 91, 204, 54)
            fill(231, 46, 255, 45, 269, 33, 266, 49, 247, 59)
            fill(237, 40, 247, 22, 247, 43)
            line(190, 86, 217, 110, 212, 119, 196, 117, width=9)
            line(186, 95, 202, 126, 184, 143, 178, 142, width=9)
            line(86, 113, 76, 138, 103, 162, 108, 179, width=11)
            line(111, 99, 117, 131, 144, 136, 156, 165, width=9)
            line(84, 113, 56, 121, 47, 107, 60, 73, 55, 62, 42, 49, width=4)
            fill(60, 73, 43, 65, 37, 48, 58, 57)
            oval(232, 65, 4, 3, ivory)
            for x in (178, 186, 195):
                curve(x, 64, 13, 21, 122, 255, col=ivory)
        elif name == 'virgo':
            oval(150, 72, 45, 49)
            fill(112, 40, 98, 67, 88, 80, 96, 82, 99, 112, 123, 115, 125, 147, 157, 125, 184, 78)
            for j in range(7):
                m=9*j
                line(130+m, 28, 187+m*.37, 39, 204-m*.18, 73, 183-m*.54, 131,
                     167-m*.6, 163, 164-m, 183, width=9)
                line(138+m, 30, 185-m*.36, 52, 198-m*.26, 72,
                     167-m*.37, 131, 159-m, 173, width=2, col=ivory)
            line(99, 68, 112, 63, 102, 71, col=ivory)
            curve(150, 79, 14, 19, 30, 334, col=ivory)
        elif name == 'aries':
            oval(129, 94, 74, 38)
            for j in range(7):
                oval(77+j*17, 112, 14, 22)
                line(72+j*17, 115, 70+j*17, 127, width=2, col=ivory)
            fill(185, 62, 207, 34, 231, 40, 246, 56, 252, 85, 235, 84, 198, 124, 168, 107)
            curve(202, 40, 24, 22, 0, 333, 9)
            oval(238, 58, 2, 3, ivory)
            fill(229, 36, 250, 23, 243, 44)
            for x in (75, 90, 173, 186):
                line(x, 109, x-4, 146, x+13, 170, x+20, 172, width=7)
            line(72, 75, 56, 96, 57, 136, 42, 143, width=4)
        elif name == 'libra':
            curve(153, 45, 14, 16, 0, 360, 5)
            curve(166, 51, 16, 14, 0, 360, 5)
            fill(51, 60, 142, 45, 169, 48, 254, 61, 241, 69, 175, 60, 152, 76, 135, 58, 59, 68)
            for x, h in [(68, 153), (242, 141)]:
                curve(x, 64, 7, 12, 40, 330)
                for xx in [-45,0,45]:
                    line(x, 68, x+xx, h, width=2)
                oval(x, h, 47, 9)
                draw.pieslice(((x-47)*s, (h-28)*s, (x+47)*s, (h+28)*s),0,180,fill=ink)
                curve(x, h, 47, 12, 0, 180, 2, ivory)
        elif name == 'pisces':
            for x,y,d in [(205, 67, 1),(106, 42,-1)]:
                oval(x,y,41,22)
                fill(x+36*d,y-12,x+d*61,y-2,x+28*d,y,x+51*d,y+5,x+d*37,y+14)
                curve(154, 113, 45, 72, 160 if d==1 else 260,271 if d==1 else 455,30)
                oval(x+18*d,y-5,6,6,ivory)
                oval(x+18*d,y-5,3,3)
                line(x-17*d,y-15,x-9*d,y,x-22*d,y+16,width=2,col=ivory)
            fill(132, 142, 94, 174, 43, 163, 85, 142, 80, 121)
            fill(181, 141, 161, 178, 217, 181, 204, 150, 188, 134)
            line(146, 66, 155, 105, 142, 147, width=3, col=ivory)
        elif name == 'scorpio':
            for j in range(9):
                oval(104+14*j,94+7*j,23-j*2,30-j*2)
                curve(91+14*j,92+7*j,25-j,35-j*2,307,420,2,ivory)
            line(208,145,244,141,267,119,269,85,260,54,width=7)
            fill(265,69,245,49,256,31,257,45,275,41)
            for j in range(4):
                x=96+16*j
                line(x,94+j*6,x+j*5,54+j*7,x-4+j*6,31+j*6,width=5)
                line(x,110+j*6,x-6-j*2,142+j*4,x-25,151+j*4,width=5)
            line(105,75,76,52,78,25,52,13,width=9)
            line(92,112,49,134,32,123,width=9)
            for x,y in [(48,21),(34,114)]:
                curve(x,y,21,17,0,278,9)
        elif name == 'aquarius':
            fill(38, 108, 79, 88, 93, 48, 157, 28, 175, 51, 182, 80,
                 142, 113, 103, 115, 64, 146, 47, 149)
            oval(45,129,16,22)
            oval(158,55,25,33)
            curve(192,55,36,39,102,384,6)
            for j in range(3):line(84+j*8,74,95+j*8,98,110+j*7,112,col=ivory)
            for j in range(5):
                line(157,59,202,69+j*5,220,100+j*5,226+j*7,142+j*3,241+j*6,169,width=5)
        else:
            oval(178,96,55,31)
            oval(224,84,25,30)
            oval(122,38,14,17)
            fill(112,55,137,50,157,87,174,117,129,102)
            line(142,60,160,42,125,42,74,48,width=7)
            line(128,57,113,71,76,63,width=7)
            line(64,12,75,62,72,92,width=3)
            curve(81,53,26,42,96,262,4)
            line(51,45,157,45,width=3)
            fill(38,45,55,40,55,51)
            for x,y in [(143,93),(162,95),(213,93),(229,84)]:
                line(x,y,x+10,125,x+4,158,x-7,164,width=8)
            for j in range(4):line(238,68,258+j*3,57,264+j*4,75,279+j*4,100+j*3,width=4)
        font = ImageFont.truetype('Times New Roman.ttf', 16*s)
        draw.text(((8 if index%2==0 else 304)*s, (8 if index%2==0 else 196)*s),
                  date, font=font, fill=ink, anchor='lt' if index%2==0 else 'rb')
        yield name, board.resize((312,204), Image.Resampling.LANCZOS)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--phase', type=Path, help='Fit local floor phase using this photo directory')
    args = parser.parse_args()
    result = refit()
    describe(result)
    if np.max(np.abs(result-CAM)) > .006:
        raise ValueError('Check the camera calibration')
    if args.phase:
        paving_phase(args.phase)
