"""Register separate carved, gilded, painted and wooden surfaces.
The seven archival views have distinct focal lengths and exposures.
Locations in this file are relative to the altar axis (83.20).
"""

import json
from pathlib import Path
import cv2 as cv
import numpy as np
from archinto import A, B, D, E, F, G, here, names, frames, unpack, render

web = here.parents[2] / "web/europe/inside/nord"


class Field:
    def __init__(self, root, solution):
        self.root = Path(root)
        self.p, self.c = unpack(solution.copy())
        self.c[:, 3] += np.pi
        self.src = [cv.imread(str(self.root / (f + ".jpg"))) for f in names]
        for a, b in zip(self.src, frames):
            assert tuple(a.shape[:2][::-1]) == tuple(b)

    def project(self, key, x, y, z):
        c = self.c[key]
        X, Y, D = np.broadcast_arrays(x, y, z)
        point = np.c_[X.ravel() + self.p.axis, Y.ravel(), D.ravel()]
        pts = render(point, c)
        a = self.src[key]
        uv = pts.reshape(*Y.shape, 2).astype("f")
        mask = np.minimum.reduce(
            [uv[:, :, 0], uv[:, :, 1], a.shape[1] - 1 - uv[:, :, 0], a.shape[0] - 1 - uv[:, :, 1]]
        )
        return cv.remap(a, uv, None, cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE).astype("f"), mask

    def cut(self, key, x, X, y, Y, d, w, h):
        t, s = np.indices((h, w))
        u = x + (s + 0.5) * (X - x) / w
        v = Y - (t + 0.5) * (Y - y) / h
        return self.project(key, u, v, d)


def crossfade(a, b, k):
    t = np.clip(k, 0, 1)[:, :, None]
    return a + (b - a) * t


def grade(image, darkpoint, white, ceiling=223, gamma=0.83):
    a = np.maximum(0.0, (image.astype("f") - darkpoint) / (np.array(white) - darkpoint))
    a = np.minimum(1.09, a) ** gamma
    return np.minimum(252, 6 + ceiling * a)


def main(field):
    cuts = []
    traces = []
    exposure = [
        (3, [196, 222, 232]),
        (6, [150, 220, 248]),
        (5, [143, 217, 236]),
        (3, [101, 116, 160]),
        (7, [153, 183, 203]),
        (8, [151, 178, 191]),
        (6, [225, 221, 253]),
    ]
    for q in range(7):
        a, m = field.cut(q, -1.6, 1.6, 1.58, 5.88, 0.47, 960, 1290)
        cuts.append(grade(a, *exposure[q], 225, 0.784 if q in [E, F] else 0.857))
        traces.append(m)
    y, x = np.indices((1290, 960))
    main = cuts[B]
    main = crossfade(main, cuts[A], np.clip((y - 122) / 30, 0, 0.37))
    main = crossfade(main, cuts[G], np.minimum((traces[G] - 4) / 18, np.clip((y - 259) / 35, 0, 0.78)))
    main = crossfade(main, cuts[E], np.minimum((traces[E] - 6) / 17, np.clip((y - 374) / 31, 0, 1)))
    main = crossfade(main, cuts[F], (traces[F] - 7) / 19)
    # Keep the crest, two top statuettes and openwork under one exposure.
    main = crossfade(main, cuts[B], np.clip((219 - y) / 22, 0, 1))
    upper = ((x < 211) | (x > 737)) & (y < 283)
    main[upper] = cuts[B][upper]
    return main


def lower(field):
    A1, _ = field.cut(A, -1.84, 1.84, 0.12, 1.78, 1.8176, 920, 415)
    A2, _ = field.cut(A, -1.84, 1.84, 0.12, 1.78, 0.88, 920, 415)
    D1, m = field.cut(D, -1.84, 1.84, 0.12, 1.78, 0.88, 920, 415)
    B1, q = field.cut(B, -1.84, 1.84, 0.12, 1.78, 0.88, 920, 415)
    G1, r = field.cut(G, -1.84, 1.84, 0.12, 1.78, 0.88, 920, 415)
    y, x = np.indices((415, 920))
    wall = crossfade(grade(A2, 1, [202, 215, 225], 216, 0.86), grade(D1, 5, [104, 104, 143]), m / 11)
    wall = crossfade(wall, grade(B1, 4, [150, 220, 248]), np.minimum(q / 7, (132 - y) / 19))
    wall = crossfade(wall, grade(G1, 4, [222, 215, 245], 220, 0.99), r / 9)
    panel = grade(A1, 2, [154, 144, 159], 214, 0.85)
    return panel, wall


def niche(field):
    src = []
    for q in [B, E, G]:
        a, m = field.cut(q, 1.52, 2.48, 1.52, 3.66, 0.255, 240, 535)
        src.append((a, m))
    b = grade(src[0][0], 5, [160, 224, 254])
    g = grade(src[2][0], 5, [211, 210, 243])
    e = grade(src[1][0], 7, [121, 165, 175], 201, 0.75)
    y, x = np.indices(m.shape)
    mask = np.minimum.reduce([(src[2][1] - 7) / 11, (263 - y) / 13, (x - 59) / 6])
    base = crossfade(b, g, mask)
    return crossfade(base, e, np.minimum.reduce([(253 - y) / 16, (x - 67) / 9, (src[1][1] - 21) / 9]))


def wood(field):
    a, m = field.cut(A, -3.079, -1.953, 0.006, 2.405, 0.186, 180, 380)
    b, q = field.cut(B, -3.079, -1.953, 0.006, 2.405, 0.186, 180, 380)
    d, t = field.cut(D, -3.079, -1.953, 0.006, 2.405, 0.186, 180, 380)
    back = grade(d, 2, [47, 53, 68], 129, 0.87)
    dark = grade(a, 0, [128, 120, 123], 137, 0.9)
    pale = grade(b, 0, [88, 108, 118], 144, 0.95)
    y, x = np.indices((380, 180))
    # The passer-by masks the lower right of 3356. Keep the right leaf
    # in 3472 and reserve the earlier photograph for the bottom left.
    base = crossfade(back, dark, (x - 90) / 9)
    w = np.minimum.reduce([(295 - y) / 26, (89 - x) / 4, (119 - x - y * 0.15) / 9])
    return crossfade(base, pale, w)


def erase(img, polygon, limit):
    # Extend only unpainted stone into the parts hidden by the figures.
    m = np.zeros(img.shape[:2], np.uint8)
    cv.fillPoly(m, [np.int32(polygon)], 255)
    x, y, X, Y = limit
    item = img[y:Y, x:X]
    mask = m[y:Y, x:X]
    moving = item.copy()
    for j in range(len(mask)):
        line = np.where(mask[j] > 0)[0]
        if not len(line):
            continue
        lo, hi = int(line[0]), int(line[-1]) + 1
        l = max(0, lo - 7)
        r = min(X - x, hi + 7)
        a = np.mean(item[j, l:lo], 0) if lo > l else np.mean(item[j, hi:r], 0)
        b = np.mean(item[j, hi:r], 0) if hi < r else a
        if np.isnan(a).any():
            a = b = np.array([25.0, 23.0, 19.0])
        moving[j, lo:hi] = np.linspace(a, b, hi - lo)
    return crossfade(
        moving, cv.GaussianBlur(moving, (0, 0), 6), cv.GaussianBlur(mask, (0, 0), 2).astype("f") / 255.0
    )


def bake(field):
    base = main(field)
    tab = niche(field)
    panel, altar = lower(field)
    cab = wood(field)
    atlas = np.zeros((1536, 1600, 3), "u1")
    index = {}
    values = []

    def press(key, item, x, y, depth=None):
        H, W = item.shape[:2]
        assert 5 <= x <= 1595 - W and 5 <= y <= 1531 - H
        atlas[y - 4 : y + H + 4, x - 4 : x + W + 4] = np.pad(
            np.clip(item, 0, 255).astype("u1"), [(4, 4), (4, 4), (0, 0)], mode="edge"
        )
        index[key] = [
            round(x / 1600, 9),
            round(1 - (y + H) / 1536, 9),
            round(W / 1600, 9),
            round(H / 1536, 9),
        ]
        if depth:
            c, r, extent = depth
            m = cv.cvtColor(item.astype("f"), cv.COLOR_BGR2GRAY)
            m = cv.resize(m, (c + 1, r + 1), interpolation=cv.INTER_AREA)
            b = cv.GaussianBlur(m, (0, 0), 1.75)
            inner = np.minimum(np.linspace(0, c, c + 1), np.linspace(c, 0, c + 1))
            edge = np.clip(inner * 0.58, 0, 1)[None, :]
            shape = np.clip(m * 0.0033 + (m - b) * 0.0032 + 0.007, 0.0, 1.0) * edge
            index[key].extend([c, r, extent, len(values)])
            values.extend(np.uint8(shape * 255).ravel().tolist())

    press("front", base, 8, 8)
    press("predella", altar[:98], 8, 1310, (140, 13, 0.035))
    press("apron", panel[131:363, 180:740], 984, 8, (77, 29, 0.029))
    press("wall", tab, 984, 254, (26, 50, 0.064))
    press("leaves", cab, 1238, 254)
    press("pier", altar[135:357, 78:178], 1434, 254, (12, 22, 0.028))
    press("frame", base[463:1110, 336:633], 984, 805, (39, 72, 0.025))
    # Only the hidden robe area is extended from the adjacent patches.
    # The cross, halo, lily and angels remain in their photographed positions.
    central = erase(
        base,
        [
            (453, 600),
            (483, 598),
            (495, 627),
            (504, 663),
            (516, 687),
            (535, 713),
            (532, 739),
            (522, 753),
            (529, 863),
            (503, 895),
            (504, 914),
            (488, 917),
            (422, 908),
            (429, 850),
            (430, 804),
            (417, 778),
            (421, 759),
            (407, 748),
            (400, 733),
            (396, 701),
            (398, 677),
            (411, 654),
            (430, 652),
            (447, 619),
        ],
        (388, 506, 592, 1070),
    )
    # In a lateral view, the hand and heart move with respect to the
    # sky. Keep the red detail on the carved surface only.
    cleaned = erase(
        base,
        [(410, 633), (426, 632), (433, 641), (428, 659), (410, 665), (404, 652), (405, 640)],
        (388, 506, 592, 1070),
    )
    central[127:153, 13:45] = cleaned[127:153, 13:45]
    press("sky", central, 1293, 801)
    press("six", base[1128:1243, 69:895], 8, 1416, (104, 14, 0.047))
    cv.imwrite(str(web / "sienaRelief.webp"), atlas, [cv.IMWRITE_WEBP_QUALITY, 92])
    (web / "regions.json").write_text(json.dumps(index, indent=2) + "\n")
    (web / "sienaRelief.bin").write_bytes(bytes(values))
    return atlas


if __name__ == "__main__":
    import sys

    root = Path(sys.argv[1])
    bundle = json.loads((here / "survey.json").read_text())
    bake(Field(root, np.array(bundle["solution"])))
