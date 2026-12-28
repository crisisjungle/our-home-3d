"""Visible stone and carved figures of the upper west piers.

west-returns.py PLATES --front FRONT [--check]. Uses only glass2.jpg
and Wwheel-1920.jpg by Ribeiro plus the frontal CC0 overview. See CREDITS.
Source pixels for each pier are ordered by the *absolute* distance from
the centre of the front. The two sides keep their own individual surfaces.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np

MILAN = Path(__file__).resolve().parents[3] / 'web/europe/milan'
DIGESTS = [
    '0a7be40c465a99a1a9c3c50626abbe2f0d3e01b3387c54f2cdb2e476318cf72c',
    'f4cb10c08f3867193c4ff8292bb9326eca4b4cad215639a441cf27272fd3abc8',
    '56f25c90cc8ab4315164a249071a91f74981b41cb60ab64fa4fba14b8c7bf3d1',
]
# Horizontal joints in metres, corresponding rows in Wglass, and in
# Skarkkai's wider view used beyond the two edges of the telephoto.
LEVELS = [
    [47.286, 54, 279], [45.244, 144, 308], [42.87, 258, 345],
    [41.104, 337, 371], [40.56, 368, 387], [39.496, 417, 405],
    [37.535, 510, 438], [37.241, 527, 442], [35.508, 605, 473],
    [32.415, 753, 525], [30.636, 846, 557], [29.013, 927, 586],
    [26.961, 1023, 619], [26.138, 1064, 635], [25.325, 1102, 650],
    [23.655, 1193, 683],
]
# Positions of the two outer slots and the centres of the three panels
# at the top and bottom of each paired pier. No rear side in that photo.
UPPER = [
    ([234, 159, 86, 10, -64], [226, 153, 78, 1, -77]),
    ([709, 771, 842, 918, 992], [704, 767, 844, 918, 1002]),
]
WIDE = [
    ([822, 794, 766, 737, 715], [826, 796, 764, 733, 706]),
    ([1004, 1030, 1058, 1087, 1115], [1006, 1034, 1065, 1096, 1126]),
]
AXES = [4.65, 6.125, 7.644, 9.175, 10.685]


def load(path, digest):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, path
    return cv.imread(str(path), cv.IMREAD_GRAYSCALE).astype(np.float32)


def sample(src, u, v):
    return cv.remap(src, np.float32(u), np.float32(v), cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)


def interp(x, y, top, bottom):
    return np.interp(x, AXES, top) + (47.286-y)/23.631*(np.interp(x, AXES, bottom)-np.interp(x, AXES, top))


def pier_maps(index, x, y):
    lift, close, wide = np.array(LEVELS)[::-1].T
    # The lower fillet is at y=1098 on the left and y=1113 at the
    # right of Wglass. Adjacent upper and lower courses, unlike a rigid
    # pixel offset, still put both statue feet at ~30.5% of this panel.
    # Compensate that local stretch on the stone, not on the statues.
    rows = [1191, 1098, 1064, 1021, 920, 846, 753] if not index else [
        1200, 1113, 1075, 1032.5, 934, 847, 755]
    close[:len(rows)] = rows
    return (interp(x, y, *UPPER[index]), np.interp(y, lift, close),
            interp(x, y, *WIDE[index]), np.interp(y, lift, wide))


def extend(close, front, index):
    # The edge of the telephoto clips only one side of each northern
    # outer figure. Match its crown, belt and feet to the CC0 overview.
    v, col = np.mgrid[:1220, -110:1100]
    f = (v-54)/1139
    left = UPPER[index]
    right = WIDE[index]
    def register(pair, k):
        return pair[0][k]+f*(pair[1][k]-pair[0][k])
    xc = register(left, 3)
    xf = register(right, 3)
    scale = (xf-register(right, 1))/(xc-register(left, 1))
    vy = np.interp(v, np.array(LEVELS)[:, 1], np.array(LEVELS)[:, 2])
    extension = sample(front, xf+scale*(col-xc), vy)
    edge = np.clip(np.minimum(col, 959-col)/4, 0, 1)
    return (1-edge)*extension+edge*sample(close, col, v)

# Absolute pixel coordinates in Wglass. First row of each tuple gives
# the figure's local axis, top and foot rows. Separate parts share the
# same UV registration. Each part lists the centre offset and half-depth
# in centimetres, followed by the visible outline and any drapery folds.
UPPER_FIGURES = [
    (8, 417, 511, [
        ['body', 0, 19, [[417, 6, 11], [419, 4, 13], [426, 4, 14], [431, 5, 12],
            [434, -1, 20], [440, -4, 22], [456, -6, 19], [466, -4, 19], [491, -3, 20],
            [507, -2, 20], [511, -3, 20]], [[3, 3, 3, 464, 9, 478, 17, 502]]],
        ['arm', 14, 8, [[442, 18, 22], [448, 0, 24], [452, -5, 20], [458, -4, 16], [461, 2, 12]]],
    ]),
    (159, 416, 509, [
        ['body', 0, 21, [[416, 156, 161], [420, 153, 166], [430, 153, 168], [436, 148, 171],
            [445, 146, 172], [454, 149, 175], [467, 150, 174], [483, 146, 172],
            [488, 148, 170], [500, 150, 168], [509, 148, 167]],
            [[2, 3, 156, 422, 164, 422, 169, 433], [3, 3, 151, 466, 158, 464, 170, 455],
             [3, 3.4, 149, 480, 157, 477, 168, 467]]],
        ['veil', 8, 8, [[421, 164, 166], [433, 164, 171], [439, 166, 177],
            [445, 169, 181], [451, 171, 178], [466, 170, 177], [475, 170, 174]]],
        ['arm', 16, 8, [[442, 147, 151], [449, 145, 163], [451, 144, 175],
            [455, 148, 174], [458, 160, 169]]],
        ['foot', 4, 10, [[490, 166, 174], [493, 164, 179], [504, 160, 181], [509, 160, 180]]],
    ]),
    (776, 415, 510, [
        ['body', 0, 20, [[415, 773, 779], [418, 771, 782], [428, 770, 781], [433, 766, 787],
            [447, 765, 790], [456, 767, 789], [464, 768, 786], [485, 767, 786],
            [496, 767, 784], [505, 766, 783], [510, 765, 784]],
            [[2, 2, 767, 435, 774, 442, 786, 433], [2.7, 3, 783, 452, 775, 477, 767, 488]]],
        ['arm', 12, 9, [[435, 786, 789], [443, 789, 795], [448, 786, 797], [454, 788, 793]]],
        ['arm', 17, 8, [[440, 765, 769], [448, 763, 776], [452, 766, 782], [456, 770, 776]]],
    ]),
    (933, 412, 510, [
        ['body', 0, 20, [[412, 932, 936], [417, 926, 940], [425, 926, 941],
            [430, 924, 944], [447, 924, 950], [454, 922, 949], [467, 924, 950],
            [482, 925, 949], [493, 928, 944], [498, 928, 937], [510, 928, 933]],
            [[2.5, 3.4, 928, 420, 934, 418, 939, 422, 941, 448],
             [3, 2.3, 926, 466, 934, 461, 944, 457], [3, 2.7, 929, 487, 943, 474]]],
        ['arm', 8, 8, [[419, 929, 936], [424, 924, 933], [428, 921, 928],
            [435, 919, 927], [443, 921, 926]]],
        ['arm', 15, 9, [[439, 943, 950], [448, 941, 950], [451, 928, 948], [455, 923, 939], [457, 923, 931]]],
        ['foot', 3, 7, [[483, 938, 946], [500, 937, 944], [510, 937, 945]]],
    ]),
]
LOWER_FIGURES = [
    (0, 919, 1020, [
        ['body', 0, 22, [[919, -3, 4], [928, -7, 6], [939, -7, 7], [944, -12, 13],
            [949, -14, 16], [966, -10, 14], [980, -11, 12], [992, -11, 13], [1014, -5, 13],
            [1020, -5, 14]]],
        ['arm', 14, 10, [[941, 7, 13], [947, 7, 16], [953, 8, 21], [962, 12, 17], [988, 11, 15], [997, 12, 14]]],
        ['tablet', 17, 7, [[949, -20, -17], [953, -23, 14], [959, -22, 10], [963, -14, 6]]],
    ]),
    (153, 921, 1022, [
        ['body', 0, 19, [[921, 154, 158], [926, 151, 161], [937, 151, 161],
            [940, 146, 163], [952, 144, 165], [968, 143, 165], [987, 141, 166],
            [1004, 140, 166], [1007, 144, 160], [1019, 144, 160], [1022, 143, 161]],
            [[2, 3, 149, 956, 147, 980, 146, 1003], [2, 2.6, 156, 962, 155, 998]]],
        ['arm', 9, 8, [[941, 146, 150], [952, 143, 148], [967, 137, 147], [974, 136, 143], [977, 140, 144]]],
        ['staff', 4, 5, [[931, 175, 177], [936, 171, 177], [952, 170, 173],
            [963, 166, 175], [980, 166, 173], [991, 166, 170], [1022, 164, 168]]],
        ['arm', 15, 8, [[946, 161, 169], [951, 145, 172], [957, 144, 168], [960, 148, 157]]],
    ]),
    (775, 934, 1033, [
        ['body', 0, 22, [[934, 772, 778], [938, 769, 781], [948, 767, 784], [954, 763, 787],
            [967, 761, 788], [980, 763, 791], [991, 767, 794], [1003, 766, 789],
            [1021, 765, 786], [1027, 763, 786], [1033, 763, 789]],
            [[2.4, 3.5, 774, 943, 777, 938, 782, 947, 784, 954],
             [2.9, 3.6, 765, 1019, 780, 1007, 787, 997]]],
        ['arm', 12, 9, [[950, 765, 771], [965, 763, 773], [972, 763, 781],
            [976, 765, 784], [981, 777, 784]]],
        ['tablet', 18, 8, [[952, 795, 807], [957, 791, 806], [972, 785, 804],
            [982, 780, 799], [986, 792, 798]]],
    ]),
    (931, 933, 1032, [
        ['body', 0, 22, [[933, 930, 935], [939, 927, 940], [948, 926, 941], [954, 921, 946],
            [970, 917, 949], [981, 917, 947], [998, 920, 946], [1015, 925, 947],
            [1027, 927, 948], [1032, 923, 948]],
            [[2.7, 3, 926, 983, 936, 998, 944, 1003], [2.7, 2.5, 921, 984, 932, 1013, 942, 1018]]],
        ['cloth', 12, 8, [[959, 912, 916], [966, 910, 921], [971, 913, 931],
            [983, 915, 949], [988, 915, 920], [1002, 915, 918]]],
        ['arm', 17, 8, [[966, 912, 918], [973, 916, 932], [979, 931, 947], [984, 942, 950]]],
    ]),
]

# Small outer pier figures. Only the stone silhouette and low-frequency
# material are available from the CC0 photo, well below the resolution
# of the two close cropped views.
OUTER = [
    (545, 582, 618, [
        ['body', 0, 20, [[582, 545, 548], [585, 543, 550], [589, 543, 552],
            [596, 541, 551], [602, 539, 550], [614, 541, 550], [618, 541, 549]]],
    ]),
    (1278, 588, 624, [
        ['body', 0, 20, [[588, 1276, 1279], [594, 1274, 1281], [598, 1273, 1286],
            [604, 1274, 1286], [613, 1275, 1286], [620, 1278, 1285], [624, 1277, 1286]]],
        ['arm', 6, 7, [[595, 1273, 1279], [598, 1269, 1277], [600, 1264, 1274], [601, 1265, 1270]]],
    ]),
]


# Full-frame Skarkkai (1920 wide). Lower and upper openings on G12 and G17.
# Keep only the digitised profile where the face is 2–4 pixels across.
# The side views support a projecting hand at right in both lower openings.
AISLE = [
    (553, 461, 494, [
        ['body', 0, 20, [[461,552.2,554.3], [462,551.8,555.5], [464,552,555.8], [466,552.6,554.8],
            [468,549,557], [473,548,557], [477,548,557], [483,549,557],
            [488,548,556], [491,549,555], [494,549,555]]],
        ['arm', 8, 7, [[468,555.7,556.5], [469,555,558], [470,556,558.6],
                       [470.8,556.5,562], [472,556.8,561.4], [473.4,555.9,559], [474,555,557.1]]]]),
    # Pa8 G12, x=300–309 y=635–664: the shoulder turn lies above
    # the narrowed waist, with a broad edge on the left of the plinth.
    # Sk19 resolves only the outline and the diagonal highlight at y=365.
    (560, 360, 375, [
        ['body', 0, 10, [[360,559.6,560.4], [360.6,559,561], [361.5,559.2,560.9],
            [362,559.4,560.7], [362.9,558.4,561.6], [363.6,558.1,561.8],
            [365,558.1,562.2], [366.3,559,561.6], [368,558.5,561.7],
            [370.5,558.8,561.6], [372.1,559.2,561.3],
            [373.6,558.1,561.6], [375,558,561.8]]]]),
    (1269, 462, 496, [
        ['body', 0, 20, [[462,1268,1270.4], [463,1267.6,1271.5], [465,1267.4,1271.8], [467,1268,1271.1], [468,1268.3,1270.8],
            [470,1265,1273], [474,1265,1273], [480,1266,1275],
            [485,1266,1276], [489,1266,1274], [494,1266,1273], [496,1266,1273]]],
        ['arm', 12, 8, [[469,1265,1267.1], [471,1263.8,1267.6], [475,1263.5,1267],
            [476,1264,1271], [477,1264.5,1276.4], [478,1266,1276.2], [479,1269,1271]]]]),
    # Pa8 G17, x=1719–1733 y=629–666: head offset to the right,
    # first broad horizontal ridge near y=641 and a distinct hem at 664.
    (1263, 358, 376, [
        ['body', 0, 11, [[358,1262.8,1263.7], [358.7,1262.3,1264],
            [360,1262,1264], [361.7,1262.3,1263.8], [362.8,1260.9,1265],
            [364.4,1260.4,1265.8], [365,1260.2,1265.4], [366.8,1260.4,1264.7],
            [368,1261,1265], [370,1261,1265.3], [373.4,1260.9,1264.9],
            [375,1260.8,1265], [376,1260.6,1265.9]]]])]

# Preserve the sampled CC0 cells independently of changes to the 3-D
# profile. The neighbouring face is inpainted at the old one-pixel border.
# No image samples from the higher-resolution check photograph enter here.
UPPER_INK = {
    1: [[360,559,561], [362,559,561], [363,558,562], [365,558,562],
        [368,558,561], [373,559,561], [375,559,561]],
    3: [[358,1262,1264], [361,1262,1264], [363,1261,1265],
        [366,1260,1266], [370,1261,1265], [373,1262,1264], [376,1261,1265]],
}


def generate(plates, front):
    close, north, wide = [load(p, digest) for p, digest in zip(
        [plates/'glass2.jpg', plates/'Wwheel-1920.jpg', front], DIGESTS)]
    panels = [extend(close, wide, i) for i in range(2)]
    target = np.full((600, 2312), 180, np.float32)
    data = {'size': [2312, 600], 'wall': [], 'corner': [], 'figures': [], 'gable': [], 'support': []}

    def put(pic, l, t, w, h, tilt=False):
        x = cv.resize(pic, (w, h), interpolation=cv.INTER_CUBIC)
        if tilt:
            x = x.T
            w, h = h, w
        target[t-4:t+h+4, l-4:l+w+4] = np.pad(x, 4, mode='edge')
        return [l, t, w, h]

    def stone(p, bias=181):
        # Equalise large, directional cast shadows and keep the narrow
        # grooves. The runtime computes shadows from the new solid ribs.
        g = cv.GaussianBlur(p, (0, 0), 9)
        return np.clip(bias + .42*(g-np.median(g)) + 1.18*(p-g), 65, 235)

    for index in range(2):
        # The two north corners are resolved much better than the
        # intervening west fields. Retain these on separate UV strips.
        x, y = np.meshgrid(np.linspace(4.65, 10.685, 288), np.linspace(47.286, 23.655, 1143))
        def register(y):
            u, v, a, c = pier_maps(index, x, y)
            weight = np.clip(np.minimum(u, 959-u)/5, 0, 1)
            return weight*sample(close, u, v)+(1-weight)*sample(wide, a, c)

        f = register(y)
        # Patch only the part hidden by a projecting sculpture with
        # neighbouring clear stone. The upper niches are real voids.
        for c in [6.125, 9.175]:
            m = (abs(x-c)<.665) & (y>25.746) & (y<29.414)
            use = np.interp(y, [25.746, 27.19, 27.20, 28.308, 28.315, 29.414],
                            [41.21, 42.69, 35.92, 37.076, 29.482, 30.57])
            f[m] = register(use)[m]
        data['wall'].append(put(stone(f), 5, 5+300*index, 288, 1143, True))

    for index in range(2):
        # The lectern and upper finials in the large view help to
        # separate the inner and the outer single piers.
        x, y = np.meshgrid(np.linspace(-1.571, 1.571, 156), np.linspace(32.415, 23.655, 437))
        yy = np.interp(y, [23.655, 25.325, 26.961, 29.013, 30.636, 32.415],
                       [678, 646, 618, 582, 550, 522] if not index else [687, 655, 624, 588, 557, 527])
        cc = (545-.073*(yy-612)) if not index else (1278+.078*(yy-614))
        u = cc+(1 if index else -1)*x*18.42
        f = sample(wide, u, yy)
        # Extend adjacent clear surface through the footprint of each
        # projecting figure. Avoid sampling another console below it.
        coat = np.clip((.748-abs(x))*8, 0, 1)*np.clip((y-25.64)*8, 0, 1)*np.clip((29.536-y)*8, 0, 1)
        stone_l = sample(wide, cc-10, yy)
        stone_r = sample(wide, cc+10, yy)
        blend = np.clip(.5+.81*x*(1 if index else -1), 0, 1)
        f = f*(1-coat)+(stone_l*(1-blend)+stone_r*blend)*coat
        data['wall'].append(put(stone(f), 1160, 5+166*index, 156, 437, True))

    for index, (a, b) in enumerate([(926, 849), (120, 14)]):
        u, v = np.meshgrid(np.linspace(a, b, 117), np.linspace(0, 1, 1012))
        # Follow each vertical return from the head down to the plinth.
        # The upper winding stem is on the edge adjoining the window.
        v = np.interp(v, [0, 1.779/8.76, 7.09/8.76, 1],
                      [115, 311, 883, 1073] if index else [106, 308, 882, 1077])
        u += (v-109)/963*(-8 if index else 8)
        q = stone(sample(north, 2*u, 2*v))
        data['corner'].append(put(q, 1160, 338+129*index, 117, 1012, True))

    # Turning from the single pier into the reveal of the north window.
    # The carved band on the far arris is narrower than the frontal band.
    # Keep the observed offsets of the shaft, leaf and ogee separate.
    # Only this exposed corner is legible. No reflected southern version.
    data['turn'] = []
    for a, b, x, y, w, h, tilt in [(353, 831, 1910, 262, 49, 390, True),
                                   (831, 1100, 2258, 350, 44, 229, False)]:
        u, v = np.meshgrid(np.linspace(0, 1, w), np.linspace(a, b, h))
        u = np.interp(v, [353, 659, 1100], [161, 159, 155]) - 33*u
        q = stone(sample(north, 2*u, 2*v), 186)
        data['turn'].append(put(q, x, y, w, h, tilt))

    u, v = np.meshgrid(np.linspace(196, 117, 69), np.linspace(141, 341, 221))
    q = stone(sample(north, 2*u, 2*v), 184)
    data['turn'].append(put(q, 2182, 350, 67, 221))

    for index, (axis, top, foot, parts) in enumerate(UPPER_FIGURES+LOWER_FIGURES+OUTER):
        side = index//2 % 2
        small = index>=8
        src = wide if small else panels[side]
        x0, y0, width, height = (axis-18, top-3, 37, 45) if small else (axis-36, top-4, 73, 116)
        col = x0 if small else x0+110
        raw = src[y0:y0+height, col:col+width]
        mask = np.zeros(raw.shape, np.uint8)
        for _, _, _, marks, *_ in parts:
            polygon = [[l, y] for y, l, r in marks]+[[r, y] for y, l, r in marks[::-1]]
            cv.fillPoly(mask, [np.int32(polygon)-[x0, y0]], 255)
        px = raw[mask>0]
        q = np.clip(176 + (raw-np.median(px))*min(1.61, 33/(1+px.std())), 69, 231)
        q = cv.inpaint(np.float32(q), 255-mask, 3, cv.INPAINT_NS)
        if small:
            dst = put(q, 1608+(index-8)*63, 167, 50, 75)
        else:
            dst = put(q, 1608+index*86, 5, 77, 142)
        data['figures'].append([[axis, top, foot], parts, [x0, y0, width, height], dst])

    # The four lower brackets have different leaves and shadows.
    # Preserve the return with the matching foot, at the measured scale.
    for i, (axis, _, foot, _) in enumerate(LOWER_FIGURES):
        q = panels[i//2][foot:foot+51, 90+axis:131+axis]
        data['support'].append(put(stone(q), 1607+76*i, 265, 66, 75))

    # Upper and middle triangular returns. These are stone backed, with
    # the real spires rising immediately behind them.
    for index, (u, v) in enumerate([(710, 279), (1003, 279), (527, 436), (1242, 439)]):
        w = 111 if index<2 else 57
        p = wide[v-(47 if index<2 else 49):v+1, u:u+w]
        if index%2==0:
            p = p[:, ::-1]
        data['gable'].append(put(stone(p), 1745+index*135, 169, 126 if index<2 else 56, 80))
    # Keep the actual triangular field above the statues. In the old
    # allocation the two 126 x 80 cells showed the foot of the niches.
    # The same rectangles now hold each crest and its two distinct figures.
    data['aisle'] = []
    for j, (axis, top, foot, parts) in enumerate(AISLE):
        x0, y0, w, h = axis-10, top-2, 21, foot-top+5
        image = wide[y0:y0+h, x0:x0+w]
        ink = np.zeros(image.shape, np.uint8)
        for _, _, _, rows in parts:
            rows = UPPER_INK.get(j, rows)
            shape = [[l,v] for v,l,r in rows]+[[r,v] for v,l,r in rows[::-1]]
            cv.fillPoly(ink,[np.int32(shape)-[x0,y0]],255)
        tone = np.clip((image-np.median(image[ink>0]))*.84+171,78,231)
        patch = cv.inpaint(np.float32(tone), 255-ink, 3, cv.INPAINT_NS)
        rect = put(patch, 2080+135*(j//2)+34*(j%2), 169, 26, 80)
        data['aisle'].append([[axis, top, foot], parts, [x0, y0, w, h], rect])

    col = target[:, :, None]*np.array([.982, .996, 1.021])
    ok, packed = cv.imencode('.webp', np.clip(col, 0, 255).astype('uint8'),
                            [cv.IMWRITE_WEBP_QUALITY, 92])
    assert ok
    return data, packed.tobytes()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plates', type=Path)
    parser.add_argument('--front', type=Path, required=True)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data, packed = generate(args.plates, args.front)
    target, photo = MILAN/'west-returns.json', MILAN/'west-returns.webp'
    if args.check:
        assert data == json.loads(target.read_text())
        assert photo.read_bytes() == packed
    else:
        target.write_text(json.dumps(data, separators=(',', ':'))+'\n')
        photo.write_bytes(packed)
    print(len(data['figures']), 'pier and', len(data['aisle']), 'tower sculptures,', len(packed), 'bytes')
