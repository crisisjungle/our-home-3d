"""Plate isolation for the Navona frontage, starting from the licensed
photographs named in navona_sources.json in the temporary work directory.
The first homography is a coarse alignment. Follow each actual sill and
window centreline to remove residual lens curvature. U = 0 at the central
range, V follows ledger lines in the adjacent JS geometry. People, lamps,
vehicle posters and the foreground fountain are excluded from the plate.
"""

import hashlib
import json
from itertools import pairwise
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[3] / "web/europe/domes/navona"
META = json.loads(Path(__file__).with_name("navona_sources.json").read_text())


def read(key):
    p = Path(key + ".jpg")
    if hashlib.sha256(p.read_bytes()).hexdigest() != META[key]["sha256"]:
        raise ValueError(f"Unexpected input {p}. Download the exact size from {META[key]['url']}")
    return cv2.imread(str(p))


def fit(name, pts, source, show=False):
    q = np.float64(pts)
    M, _ = cv2.findHomography(q[:, :2].copy(), q[:, 2:].copy(), 0)
    v = cv2.perspectiveTransform(q[:, :2].copy()[None], M)[0]
    err = v - q[:, 2:]
    if show:
        print(np.int32(np.c_[q[:, :2], v, err]))
    Q = cv2.warpPerspective(
        source, M, (605 * 2, 625 * 2), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
    )
    if show:
        cv2.imwrite(name + ".png", cv2.resize(Q, (605, 625), interpolation=cv2.INTER_AREA))
    return Q


# Screen at 1/2 size of 3840x2560 photo.
# Cornice front wire at top y215; sill y343. Ground 687.
N = 29


def fitD(show):
    m = read("d3-hi")
    src = [
        [103, 431, 54, 238],
        [208, 457, 141, 238],
        [302, 485, 242, 238],
        [394, 509, 347, 238],
        [474, 538, 451, 238],
        [545, 572, 550, 240],
        [100, 523, 54, 343],
        [200, 550, 141, 343],
        [291, 569, 242, 343],
        [387, 599, 347, 343],
        [470, 633, 451, 343],
        [541, 656, 550, 343],
        [100, 744, 54, 474],
        [191, 761, 141, 474],
        [284, 784, 242, 474],
        [376, 807, 347, 474],
        [453, 824, 451, 474],
        [529, 811, 550, 474],
        [97, 849, 54, 555],
        [180, 857, 141, 555],
        [456, 890, 451, 555],
        [522, 917, 550, 542],
    ]
    # Material height reference spans y=62 to 687, principal moulding approx. y=188.
    pts = np.array([[2 * a, 2 * b, 2 * (c - N), 2 * (d - 62)] for a, b, c, d in src])
    return fit("fallaner", pts, m, show)


def fitP(show):
    m = read("pm2-hi")[180:]
    src = [
        [100, 259, 54, 238],
        [258, 290, 141, 238],
        [419, 324, 242, 238],
        [581, 354, 347, 238],
        [727, 382, 451, 238],
        [853, 412, 550, 240],
        [78, 411, 54, 343],
        [230, 436, 141, 343],
        [400, 462, 242, 343],
        [563, 490, 347, 343],
        [707, 517, 451, 343],
        [847, 535, 550, 343],
        [27, 597, 54, 474],
        [196, 620, 141, 474],
        [355, 646, 242, 474],
        [532, 662, 347, 474],
        [700, 687, 451, 474],
        [835, 704, 550, 474],
        [170, 740, 141, 555],
        [528, 777, 347, 555],
        [690, 802, 451, 555],
        [829, 832, 550, 561],
        [343, 961, 242, 687],
        [686, 979, 451, 687],
        [922, 989, 623, 687],
    ]
    pts = np.array([[a, b, 2 * (c - N), 2 * (d - 62)] for a, b, c, d in src])
    return fit("chernov", pts, m, show)


# All sampling coordinates are points in the 605 x 625 working image.
def grid(q, xout, xin, bands, lo, hi):
    y, x = np.mgrid[lo:hi:0.5, 0:590:0.5]
    u = np.interp(x, xout, xin)
    v = np.zeros_like(y)
    for (y0, b0), (y1, b1) in pairwise(bands):
        a = np.interp(x, xout, b0)
        b = np.interp(x, xout, b1)
        v += np.where((y >= y0) & (y < y1), a + (b - a) * (y - y0) / (y1 - y0), 0)
    assert np.min(v) > 0
    return cv2.remap(
        q, np.float32(2 * u), np.float32(2 * v), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
    )


def palace():
    f = fitD(False)
    c = fitP(False)
    center = [0, 22, 112, 212, 315, 419, 520, 590]
    # Sill lines, roof parapet and oculus band. The attic is set back.
    top = grid(
        f,
        center,
        [0, 22, 114, 215, 318, 422, 522, 585],
        [
            (128, [147, 147, 147, 147, 147, 146, 146, 146]),
            (148, [169, 169, 169, 169, 169, 168, 168, 168]),
            (282, [292, 292, 291, 290, 288, 285, 281, 280]),
            (410, [417, 417, 415, 412, 410, 406, 403, 402]),
            (440, [444, 444, 441, 439, 436, 433, 428, 427]),
        ],
        128,
        440,
    )
    attic = grid(
        c,
        [0, 43, 128, 215, 309, 403, 492, 590],
        [8, 43, 128, 215, 309, 403, 492, 568],
        [
            (0, [6, 6, 6, 6, 6, 6, 6, 5]),
            (82, [90, 90, 90, 90, 88, 87, 86, 86]),
            (128, [119, 119, 119, 119, 118, 118, 118, 117]),
        ],
        0,
        128,
    )
    # The old balcony itself is a separate mesh. Clear the two-dimensional
    # rail using the neighbouring horizontal stretches on the same facade.
    mid = np.vstack([attic, top])
    mid[800:816, 288:600] = mid[784:800, 288:600]
    mid[818:862, 288:600] = np.tile(mid[818:862, 624:702], (1, 4, 1))
    # Stone at the first bay concealed by the deep central range.
    mid[:161, :188] = mid[:161, 365:553]
    mid[12:162, 188:354] = mid[12:162, 363:529]
    # Neutralise hard attic contrast using the pale north wing.
    mid[:173] = cv2.convertScaleAbs(mid[:173], alpha=0.94, beta=10)
    # Use the unoccluded opening at the right of the 2016 entrance for the
    # bays hidden by a visitor and the edge of the frame. No person is tiled.
    ground = grid(
        c,
        center,
        [0, 18, 106, 209, 316, 422, 524, 593],
        [(440, [438] * 8), (621, [621] * 8), (625, [624] * 8)],
        440,
        625,
    )
    clean = ground.copy()
    ground[:, 0:102] = clean[:, 798:900]
    ground[160:, 170:278] = clean[160:, 577:685]
    ground[189:, 166:190] = clean[189:, 691:715]
    ground[160:, 278:321] = clean[160:, 686:729]
    ground[199:, 480:598] = np.fliplr(ground[199:, 251:369])
    ground[198:, 564:604] = clean[198:, 689:729]
    ground[283:, 369:480] = clean[174:261, 369:480]
    ground[277:, 935:1143] = np.tile(clean[277:, 680:784], (1, 2, 1))
    ground[:, 1167:] = clean[:, 931:944]
    # The thin strips below the opening represent the plinth and threshold.
    ground[-21:] = ground[-42:-21]
    mid = np.clip(mid.astype("f4") * [1.015, 1.0, 0.991], 0, 255).astype("u1")
    ground = np.clip(ground.astype("f4") * [1.008, 0.924, 0.855], 0, 255).astype("u1")
    img = np.vstack([mid, ground])
    cv2.imwrite(str(ROOT / "pamphiljWing.webp"), img, [cv2.IMWRITE_WEBP_QUALITY, 95])
    cv2.imwrite("palace.jpg", cv2.resize(img, (590, 625), interpolation=cv2.INTER_AREA), [1, 98])


def rectify(pic, quad, w, h):
    m = cv2.getPerspectiveTransform(np.float32(quad), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    return cv2.warpPerspective(pic, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def agonale():
    street = read("vi2")
    # A pedestrian obscures the lower right-hand part of number 8. Replace
    # just the affected glass with a patch of the adjacent display at 6.
    windows = rectify(street, [(0, 114), (953, 5), (951, 554), (0, 549)], 1024, 480)
    windows[286:, 815:1001] = windows[286:, 558:744]
    windows[301:, 1001:] = np.tile(windows[269:301, 1001:], (6, 1, 1))[:179]
    return windows


def cinque_lune():
    # Fiat 500e, public fountain photograph. Four upper planes of the
    # Agonale corner, then the separate bay *above* the covered passage
    # photographed almost straight on by Sailko. No labels or pedestrians.
    shot = read("n55-hi")[585:, 2799:]

    def section(quad, width):
        return rectify(shot, np.asarray(quad) / 0.696, width, 736)

    brick = section([(82, 463), (179, 371), (179, 792), (82, 824)], 384)
    a = section([(181, 364), (265, 259), (265, 849), (181, 851)], 300)
    b = section([(266, 254), (414, 223), (414, 852), (266, 856)], 246)
    c = section([(418, 232), (546, 271), (546, 851), (418, 854)], 256)
    passetto = read("n35-hi")
    d = rectify(passetto, np.array([(48, 156), (188, 153), (191, 481), (51, 481)]) / 0.34, 288, 736)
    # Reconstruct the narrow strip blocked by the wall-mounted streetlight
    # from the unobstructed opening on this same wall.
    brick[523:, 187:374] = brick[523:, :187]
    # Straighten the iron rails before modelling the balcony separately.
    c[702:, :] = c[658:692, :]
    b[683:, :30] = b[634:687, 7:37]
    return np.hstack([a, b, c, d, brick])


def red_front():
    # Palazzo, Piazza Navona 58. Rectify the masonry, projecting balcony
    # and paired openings next to the higher French school. The trident,
    # sea god and a bird obscure the central bays in the reference.
    m = read("n35-hi")
    red = rectify(m, np.array([(188, -44), (694, -165), (699, 716), (199, 716)]) / 0.34, 584, 873)
    grand = read("npN_3")
    back = rectify(grand, np.array([(375, 62), (600, 4), (603, 411), (384, 417)]) * 1.92, 584, 873)
    red = red.astype("f4")
    back = np.clip((back.astype("f4") - 23) * 1.82 + 21, 0, 255)
    back[140:312, 10:161] = back[140:312, 222:373]
    back[140:312, :51] = back[140:312, 356:407]
    red[:312] = back[:312]
    red[:312] = np.clip(red[:312] * [0.998, 1.066, 1.083] + [7, 8, 16], 0, 255)
    # Restore the left border from the facing brick strip, avoiding the
    # trident, then use the left hand base units to infill the other bays.
    red[312:530, 119:401] = back[312:530, 286:386].take(np.arange(282) % 100, axis=1)
    red[312:530, 117:173] = np.fliplr(red[312:530, 61:117])
    red[312:530, 165:375] = np.tile(red[312:530, 61:166], (1, 2, 1))
    red[312:533, 375:402] = red[312:533, 401:428]
    red[533:655, 156:426] = red[533:655, 51:156].take(np.arange(270) % 105, axis=1)
    red[533:655, 374:426] = np.fliplr(red[533:655, 38:90])
    red[650:784, 121:424] = red[650:784, 25:129].take(np.arange(303) % 104, axis=1)
    # The street-level returns are hidden by spectators. Preserve a strip
    # below the two visible headers. The openings continue in geometry.
    red[708:, 24:441] = (
        red[655:698, 31:144].take(np.arange(165) % 43, axis=0).take(np.arange(417) % 113, axis=1)
    )
    red[732:, 442:] = red[668:709, 442:].take(np.arange(141) % 41, axis=0)
    red[657:, :25] = red[652:696, 26:51].take(np.arange(216) % 44, axis=0)
    red[736:, 62:158] = [33, 36, 42]
    red[737:, 454:547] = [37, 37, 35]
    red[250:306, 159:171] = red[250:306, 165:177]
    red[193:305, 18:69] = red[193:305, 356:407]
    red[286:341, 431:587] = back[286:341, 431:587] + [8, 14, 19]
    red[:171, 71:151] = back[:171, 178:258]
    return red.astype("u1")


def north_elevation():
    # Arnaud 25 records the unobstructed ground floor before the later
    # awning in Fallaner's photo. Keep the shrine immediately above it.
    orig = rectify(read("vi1-hi"), [(347, 27), (887, 43), (891, 559), (335, 574)], 560, 530)
    hi = rectify(read("n176-hi"), np.array([[280, 73], [700, 89], [708, 482], [275, 494]]) * 4, 1120, 1060)

    # Restore the strip hidden by the streetlamp behind Neptune's head.
    def patch(x, y, u, v, r, s, flip=False):
        q = hi[2 * s : 2 * (s + v - y), 2 * r : 2 * (r + u - x)].copy()
        hi[2 * y : 2 * v, 2 * x : 2 * u] = np.fliplr(q) if flip else q

    patch(247, 147, 324, 258, 327, 147)
    patch(175, 225, 236, 257, 335, 225)
    patch(203, 256, 240, 349, 362, 256)
    patch(240, 257, 331, 345, 321, 257)
    patch(245, 279, 258, 343, 387, 279)
    patch(220, 341, 326, 349, 298, 341)
    patch(227, 348, 331, 397, 156, 347, True)
    patch(238, 391, 323, 488, 159, 391)
    patch(218, 464, 258, 490, 173, 464)
    patch(314, 409, 329, 479, 135, 409)
    patch(308, 416, 328, 465, 156, 416, True)
    patch(217, 340, 315, 346, 112, 340)
    patch(325, 255, 333, 342, 238, 255)
    # 2013 sign above the gelateria and its wall, behind the later shade.
    old = cv2.resize(orig, (1120, 1060), interpolation=cv2.INTER_CUBIC)
    hi[689:904, :308] = old[689:904, :308]
    hi[904:932, 58:262] = [54, 51, 48]
    # Nobody from the crowd or the sculpture belongs on the wall.
    patch(0, 440, 28, 493, 142, 440)
    patch(532, 416, 560, 489, 502, 416)
    patch(133, 452, 156, 466, 132, 397)
    patch(319, 460, 333, 488, 384, 431)
    patch(530, 418, 540, 487, 503, 416)
    for l, r in [(0, 29), (131, 164), (232, 246), (314, 434), (507, 560)]:
        hi[2 * 472 : 2 * 522, 2 * l : 2 * r] = np.tile(old[760:810, 20:260], (2, 1, 1))[:, : 2 * (r - l)]
    hi[2 * 469 : 2 * 490, 2 * 336 : 2 * 384] = old[755:797, 296:392]
    for l, r, base in [(29, 131, 463), (164, 232, 467), (246, 314, 460), (434, 507, 473)]:
        hi[2 * base : 2 * 522, 2 * l : 2 * r] = [54, 51, 48]
    hi[700:795, 454:666] = np.tile(old[700:795, 234:326], (1, 3, 1))[:, :212]
    patch(303, 397, 329, 454, 151, 397, True)
    hi[-18:, :] = np.tile(old[774:792, 20:180], (1, 7, 1))
    return hi


if __name__ == "__main__":
    palace()
    for name, img in [
        ("navonaNorth", north_elevation()),
        ("agonale", agonale()),
        ("cinqueLune", cinque_lune()),
        ("palazzo58", red_front()),
    ]:
        cv2.imwrite(str(ROOT / (name + ".webp")), img, [cv2.IMWRITE_WEBP_QUALITY, 96])
