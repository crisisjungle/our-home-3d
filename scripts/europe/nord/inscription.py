"""Giuseppe Archinto floor slab. Rectify the slant by lines on the
border and inscription. Only a small part of the close-up overlaps the
longer exposure. Keep the nine lines of the second photograph intact.
"""

import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

web = Path(__file__).resolve().parents[3] / "web/europe/inside/nord"

horiz = np.array(
    [
        [262, 386, 668, 485],
        [369, 116, 565, 189],
        [424, 583, 576, 586],
        [173, 605, 750, 678],
        [255, 693, 700, 737],
        [213, 775, 733, 804],
        [161, 858, 763, 871],
        [163, 952, 771, 937],
        [231, 1038, 729, 1010],
        [257, 1127, 724, 1079],
        [229, 1224, 746, 1152],
        [528, 4, 752, 99],
    ],
    float,
)
vert = np.array(
    [
        [149, 15, 138, 1175],
        [102, 43, 79, 1148],
        [711, 238, 799, 1112],
        [744, 281, 822, 1067],
        [774, 250, 859, 1075],
        [169, 552, 158, 885],
    ],
    float,
)


def deform(v):
    h = np.array([[v[0], v[1], 0], [v[2], 1.0, 0], [v[3], v[4], 1.0]])

    def toflat(x):
        y0 = np.atleast_2d(x) - [480, 640]
        x0 = y0 / (1 + v[5] * np.sum(y0 * y0, axis=1)[:, None] / 1e6)
        y = np.c_[x0, np.ones(len(x0))] @ h.T
        return y[:, :2] / y[:, 2:]

    def inv(x):
        y = np.c_[x, np.ones(len(x))] @ np.linalg.inv(h).T
        b = y[:, :2] / y[:, 2:]
        p = b
        for _ in range(5):
            p = b * (1 + v[5] * np.sum(p * p, axis=1)[:, None] / 1e6)
        return p + [480, 640]

    return toflat, inv


def err(v, show=False):
    u, _ = deform(v)
    A = u(horiz[:, :2])
    B = u(horiz[:, 2:])
    s = B[:, 1] - A[:, 1]
    X = u(vert[:, :2])
    Y = u(vert[:, 2:])
    q = Y[:, 0] - X[:, 0]
    d = np.r_[
        s / np.array([9, 10, 35, 4, 3, 3, 2.3, 3, 4, 4, 4, 7]),
        q / [2, 2, 2, 3, 3, 15],
        (v[0] - 1) / 0.16,
        (v[5] + 0.04) / 0.052,
    ]
    if show:
        print(v, np.c_[A, B, s].round(2))
        print(np.c_[X, Y, q].round(2))
    return d


def stations():
    sol = least_squares(err, [1.0, 0.0, -0.095, 0.00034, 0.0001, -0.04], x_scale="jac", loss="soft_l1")
    v = sol.x
    R = np.linalg.inv([[v[0], v[1], 0], [v[2], 1, 0], [v[3], v[4], 1]])
    f = np.sqrt(-np.dot(R[:2, 0], R[:2, 1]) / (R[2, 0] * R[2, 1]))
    R[2] *= f
    fw, fh = np.linalg.norm(R, axis=0)[:2]
    print("Focal estimate on 960x1280, h/w", f, fh * 1374 / (fw * 661))
    assert 1.42 < fh * 1374 / (fw * 661) < 1.55
    return deform(v)


def fitcrest(x, y):
    # Shared outline: scrolls, six tassels, oval, points, beak and claws.
    detail = np.float32(
        [
            [276, 224],
            [427, 72],
            [572, 170],
            [782, 131],
            [914, 267],
            [1038, 361],
            [665, 251],
            [688, 626],
            [730, 721],
            [759, 941],
            [284, 773],
            [1102, 825],
            [318, 640],
            [1073, 707],
            [462, 861],
            [1007, 891],
            [228, 274],
            [1068, 422],
            [616, 850],
            [867, 878],
        ]
    )
    whole = np.float32(
        [
            [170, 158],
            [233, 85],
            [293, 169],
            [398, 106],
            [452, 170],
            [495, 228],
            [321, 174],
            [325, 333],
            [324, 373],
            [324, 450],
            [160, 397],
            [490, 399],
            [164, 330],
            [485, 332],
            [213, 422],
            [435, 424],
            [149, 223],
            [493, 228],
            [266, 422],
            [391, 422],
        ]
    )
    T, _ = cv.findHomography(whole, detail, cv.LMEDS)
    return cv.perspectiveTransform(np.dstack([x, y]).astype(np.float32), T)


def marble(src):
    long = cv.imread(str(src / "bur3-960.jpg"))
    crest = cv.imread(str(src / "bur2-1280.jpg"))
    assert long.shape[:2] == (1280, 960)
    assert crest.shape[:2] == (960, 1280)
    _, inv = stations()
    w, h = 648, 960
    y, x = np.indices((h, w))
    loc = inv(np.c_[(x.ravel() + 0.5) / w * 661 - 318, (y.ravel() + 0.5) / h * 1374 - 778]).reshape(h, w, 2)
    flat = cv.remap(long, loc.astype(np.float32), None, cv.INTER_LANCZOS4)
    # Compensate the pew's shadow across the final three lines. The
    # photographed number, punctuation, irregular stems and cracks stay.
    q = flat.astype(np.float32)
    white = (q[:, :, 1] * 0.75 + q[:, :, 2] * 0.25 > 54) & (x > 88) & (x < 559)
    band = np.minimum(np.maximum(y, 0), 908)
    target = np.array([178, 202, 218])
    samples = np.array(
        [
            np.percentile(line[ok], 81, axis=0) if np.any(ok) else [112, 127, 137]
            for line, ok in zip(q, white)
        ]
    )
    samples[:451] = np.median(samples[131:680], axis=0)
    light = cv.GaussianBlur(samples[:, None, :], (1, 27), 5)[:, 0][band]
    light = np.maximum(light, [50, 32, 32])
    out = q * target / light
    # The upper left corner and a narrow edge of the lower surround
    # are outside the photograph. Use only the adjacent stone border.
    top = np.clip((6 - loc[:, :, 1]) / 7, 0, 1)
    top *= np.clip((326 - x) / 8, 0, 1)
    out = out * (1 - top[..., None]) + out[:, ::-1] * top[..., None]
    clean = out.copy()
    mask = (y < 9) & (x > 322)
    clean[mask] = out[np.clip(y[mask] + 10, 0, 19), x[mask]]
    clean[:12] = clean[12:24][::-1]
    clean[:3] = clean[3:6]
    # The red frame is a fillet over the inscription. Keep all writing
    # above the last dark horizontal rail.
    for k in range(2):
        xs = slice(0, 138) if k == 0 else slice(510, 648)
        dst = out[822:, xs]
        q = clean[:138, xs][::-1]
        amount = np.clip(np.linspace(-2, 2, len(q)), 0, 1)[:, None, None]
        dst[:] = dst * (1 - amount) + q * amount
    # Only a fragment of the dark lower fillet is visible. Continue the
    # marble band from that strip, not the heraldic cuts at the top.
    strip = clean[37:55, 106:181]
    edge = clean[49:57, 150:219]
    stone = clean[1:23, 121:195]
    for j in range(138, 510):
        out[912:921, j] = edge[np.arange(9) % len(edge), j % edge.shape[1]]
        out[921:941, j] = strip[np.arange(20) % len(strip), j % strip.shape[1]]
        out[941:, j] = stone[:19, j % stone.shape[1]]
    for j in range(58, 590):
        out[910:916, j] = edge[:6, j % edge.shape[1]]
    out[952:] = out[944:952]
    out[:24] = clean[:24]
    # Resolve the gilding and variegated stone of the heraldic device
    # from the brighter macro. Suppress the edge adjoining the inscription.
    at = fitcrest(x + 7, y - 2)
    small = cv.remap(crest, at, None, cv.INTER_LANCZOS4)
    gate = np.minimum.reduce([at[:, :, 0] - 55, 1200 - at[:, :, 0], at[:, :, 1] - 11, 936 - at[:, :, 1]])
    ellipse = np.hypot((x - 324) / 83, (y - 254) / 106)
    weight = np.clip((1.02 - ellipse) * 8, 0, 1)
    pale = np.percentile(small[gate > 60], 91, axis=0)
    small = small * target / pale
    out = out * (1 - weight[:, :, None]) + small * weight[:, :, None]
    return np.uint8(np.clip(out[19:950], 0, 255))


if __name__ == "__main__":
    src = Path(sys.argv[1])
    table = marble(src)
    assert cv.imwrite(str(web / "archinto.webp"), table, [cv.IMWRITE_WEBP_QUALITY, 91])
