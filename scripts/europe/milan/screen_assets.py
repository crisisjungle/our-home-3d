"""Calibrated falconatura carvings, drapery and north roof courses.

All sampled regions are from Zairon and Josef Moser, CC BY-SA 4.0.
See web/europe/milan/CREDITS.txt. Outlines use (row, left, right)
in an unscaled crop. Clothing swatches deliberately stop before faces.
The inverse-lightness term gives only an estimate of relative carving
depth. Neither the underlying originals nor the large working crops are
required by the renderer.
"""
import json
from pathlib import Path

import cv2 as cv
import numpy as np


OUT = Path(__file__).resolve().parents[3] / 'web/europe/milan/terrace-relief.json'
NAME = 'Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Falconatura_'
DAC = 'Mail%C3%A4nder_Dom_Dachaufgang_c.jpg'
COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/'
SOURCES = [
    ('Roof39-full.jpg', COMMONS+'3/34/'+NAME+'2.jpg',
     'a2477c143970b919c4a12f5a7a4a8c830f7b8ddf96f48953708336c7564d178d'),
    ('Roof40-full.jpg', COMMONS+'7/7c/'+NAME+'3.jpg',
     '81cf6e8f90e1cf149cf8de107d2d5ccf50e54110d28be850f5c011afe49a7c67'),
    ('Roof42-full.jpg', COMMONS+'3/3f/'+NAME+'5.jpg',
     'c5bb1ce3cdc8a5d7ce84625f752ba3cc8f674cf3bcf4bb398c88dd2542648126'),
    ('Roof43-full.jpg', COMMONS+'2/24/'+NAME+'6.jpg',
     'c6b3116ea62274685ac329f421158a5941ef4cb7889d9aebf52ccb0d32ca61e9'),
    ('Roof_details126-full.jpg', COMMONS+'5/5f/Mail%C3%A4nder_Dom_Dachaufgang_d.jpg',
     'b283a684962a512d85ddee7bc0a17a6d6a38794892395a1b73f816a92fe6aa15'),
    ('Roof_details125-full.jpg', COMMONS+'a/a6/'+DAC,
     'aedb61df28c2288e9a83cde26207404e641e20e1a9de7cd269efd99aaad50246')
]

CROSS = [
    (57,132,157),(69,129,160),(79,111,181),(88,97,190),(99,94,193),
    (111,98,190),(120,111,188),(126,126,163),(175,123,164),(179,122,164),
    (182,51,230),(188,51,235),(201,57,227),(212,52,233),(224,63,221),
    (236,52,232),(250,53,231),(264,62,221),(271,75,209),(273,119,169),
    (283,117,169),(326,117,171)
]
APRON = [
    (59,138,161),(78,114,191),(90,90,225),(106,56,242),(122,65,237),
    (147,79,220),(159,97,205),(167,115,193),(176,115,192),(217,98,214),
    (225,128,188),(250,124,192),(266,117,199),(275,87,219),(285,66,245),
    (303,66,245),(315,82,223),(324,101,204),(334,143,171)
]
PALM = [
    (72,202,217),(83,187,228),(104,182,238),(127,178,244),
    (133,177,265),(140,176,277),(145,148,283),(157,134,289),
    (177,133,290),(195,145,283),(203,127,294),(216,117,305),
    (232,115,308),(247,122,311),(261,106,319),(285,99,322),
    (302,108,291),(320,121,301),(332,130,293),(348,147,274),
    (362,156,270),(372,163,259),(389,174,254),(396,162,249),(405,174,231)
]
REVERSE = [
    (18,112,221),(32,104,219),(71,99,210),(101,112,175),
    (124,112,175),(135,39,251),(147,34,264),(174,36,264),
    (199,49,246),(206,24,264),(224,13,270),(243,15,271),
    (263,35,244),(275,13,262),(296,6,277),(318,26,278),
    (338,60,237),(353,31,213),(383,31,209),(401,63,197)
]
CROCKET = [
    (39,107,113),(45,65,112),(54,63,121),(64,69,123),
    (74,74,128),(84,78,123),(92,85,113),(103,86,98)
]
GARMENTS = {
    'lowRobe': [(149,71,123),(193,73,147),(228,113,171),
                (294,108,187),(328,95,189),(405,117,220),
                (488,138,217),(554,145,211),(582,157,208)],
    'lowCloak': [(208,155,198),(224,135,212),(243,126,219),
                 (293,119,214),(327,102,214),(346,135,207),
                 (396,166,209),(470,171,202),(526,164,204),(585,156,192)],
    'lowShawl': [(147,192,223),(171,182,240),(206,180,238),
                 (239,166,228),(256,173,215),(274,178,212),
                 (301,161,223),(348,165,217),(389,170,217),(419,179,212)]
}


def patch(atlas, pos, picture, silhouette, info, name, shape=(25, 15)):
    x, y, w, h = pos
    v, u = np.mgrid[0:h, 0:w]
    rows, lo, hi = np.array(silhouette).T
    t = rows[0]+v*(rows[-1]-rows[0])/(h-1)
    left, right = np.interp(t, rows, lo), np.interp(t, rows, hi)
    px = left+(right-left)*(.016+.968*u/(w-1))
    g = cv.remap(picture, px.astype('f'), t.astype('f'), cv.INTER_CUBIC)
    luminance = cv.cvtColor(g, cv.COLOR_BGR2GRAY).astype('f')
    # Attenuate lighting across each crop, leaving smaller veins and curls.
    smooth = cv.GaussianBlur(luminance, (0, 0), min(h, w)*.083)
    broad = cv.GaussianBlur(luminance, (0, 0), min(h, w)*.25)
    height = np.tanh((luminance-smooth)*.031+(smooth-broad)*.012)
    tone = 173.+45.*height+(luminance-smooth)*.143
    tint = (g.astype('f')-luminance[:, :, None])*.189
    pixels = np.clip(tone[:, :, None]+tint, 50, 250).astype('uint8')
    atlas[y-4:y+h+4, x-4:x+w+4] = cv.copyMakeBorder(pixels, 4, 4, 4, 4, cv.BORDER_REPLICATE)
    info[name] = {'rect': pos}
    if not shape:
        return
    n, m = shape
    half = max(hi-lo)*.5
    t = np.linspace(rows[0], rows[-1], n)
    widths = (np.interp(t, rows, hi)-np.interp(t, rows, lo))/(2*half)
    info[name]['span'] = np.round(widths, 4).tolist()
    info[name]['rise'] = np.int16(np.round(98.*cv.resize(height, (m,n), interpolation=cv.INTER_AREA))).tolist()


def north_roof(atlas, frame):
    # Moser c. Four corner traces from the 4128 x 3096 plate. Two visible
    # courses and a narrow band touching the apron. The second course
    # runs off the lower edge, so use the visible strip of each tile.
    region = frame[2470:, 574:3200].astype('f')
    a = [74,164,260,354,438,547,630,742,834,902,999,1111,1234]
    b = [0,105,211,311,392,504,601,726,829,905,1006,1135,1260]
    c = [0,105,211,311,412,531,626,747,847,928,1027,1162,1273]
    v, u = np.mgrid[0:116, 0:124]
    u = .057+.886*u/123
    def rect(x, y):
        px = x*2626/1308
        py = y*2626/1308
        raw = cv.remap(region, px.astype('f'), py.astype('f'), cv.INTER_CUBIC,
                       borderMode=cv.BORDER_REPLICATE)
        lum = cv.cvtColor(raw, cv.COLOR_BGR2GRAY)
        # The scene is in heavy shade. Correct the blue cast and preserve
        # variation along each stone, including the small round dark mark.
        mean = cv.GaussianBlur(lum, (0,0), 23)
        fine = np.arcsinh((lum-mean)*.161)
        base = 146.+.44*(lum-36.)+19.*fine
        white = raw-raw.mean(axis=(0,1))
        tile = base[:, :, None]+(white-white.mean(axis=2)[:, :, None])*.45
        return np.uint8(np.clip(tile, 38, 216))
    for i in range(12):
        upper = a[i]+u*(a[i+1]-a[i])
        lower = b[i]+u*(b[i+1]-b[i])
        t = .037+.914*v/115
        x = upper*(1-t)+lower*t
        y = (100.+.064*x)*(1-t)+(207.+.073*x)*t
        atlas[1032:1148, 8+i*124:132+i*124] = rect(x,y)
        x = c[i]+u*(c[i+1]-c[i])
        t = v/115
        y = (211.+.073*x)*(1-t)+309.*t
        x -= .0042*t*(680.-x)
        atlas[1148:1264, 8+i*124:132+i*124] = rect(x,y)
    v, u = np.mgrid[0:72, 0:1472]
    x = 92.+u*(1118./1471.)
    y = 65.+x*.064+v*.452
    atlas[1272:1344, 8:1480] = rect(x,y)


def hanging_leaf(atlas, source):
    # Moser d. The two whorls share a central rib. Discard the sky and
    # surrounding wall so unobserved areas keep the local stone material.
    sample = source[1655:2095,1016:1476]
    g = cv.cvtColor(sample, cv.COLOR_BGR2GRAY).astype('f')
    mask = np.zeros_like(g)
    outline = np.int32([[74,181],[88,152],[132,122],[181,101],[217,94],
                        [262,106],[294,132],[292,157],[279,181],[353,148],
                        [393,195],[375,230],[345,246],[395,258],[422,292],
                        [429,350],[408,365],[352,408],[310,412],[259,387],
                        [212,348],[175,387],[114,412],[53,402],[53,359],
                        [80,309],[127,279],[184,247],[108,227],[85,208]])
    cv.fillPoly(mask, [outline], 1)
    mean = cv.GaussianBlur(g, (0,0), 12)
    high = np.arcsinh((g-mean)*.079)
    detail = 29.*high+27.*np.tanh((mean-56.)/38.)
    weight = cv.GaussianBlur(cv.erode(mask, np.ones((5,5),'f')), (0,0), 2.5)
    relief = np.clip(177.+detail*weight, 43, 235).astype('uint8')
    atlas[1668:2018,112:460] = cv.resize(relief, (348,350), interpolation=cv.INTER_AREA)[:, :, None]


def add(atlas, base, obtain):
    info = {}
    north, cross, main, other, leaf, moser = [obtain(base, *source) for source in SOURCES]
    north_roof(atlas, moser)
    hanging_leaf(atlas, leaf)
    patch(atlas, (8,1360,194,290), cross[1440:1805,1790:2070], CROSS, info, 'cross', (49,19))
    patch(atlas, (218,1360,211,290), north[2780:3137,1856:2136], APRON, info, 'apron', (37,17))
    patch(atlas, (445,1360,241,364), main[242:679,2457:2824], PALM, info, 'palm')
    raw = other[184:857,3320:3738]
    m = cv.getPerspectiveTransform(np.float32([[0,178],[345,99],[418,510],[79,598]]),
                                   np.float32([[0,0],[320,0],[320,420],[0,420]]))
    patch(atlas, (701,1360,271,364), cv.warpPerspective(raw,m,(320,420)),
          REVERSE, info, 'reverse')
    patch(atlas, (8,1664,90,97), cross[1997:2287,1905:2135], CROCKET, info, 'crocket', (11,7))
    shots = [north[1432:2118,70:340], north[1340:2050,4150:4400], moser[1580:2100,2860:3120]]
    for i, (name, points) in enumerate(GARMENTS.items()):
        patch(atlas, (992+168*i,1360,152,480), shots[i], points, info, name, None)
    OUT.write_text(json.dumps(info, separators=(',',':'))+'\n')
