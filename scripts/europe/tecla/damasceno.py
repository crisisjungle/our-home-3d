"""V25 at the altar of St Praxedes.

Source photographs 01, 02, 03 from HiMeTop, "Six Physicians Portraits".
See CREDITS.txt in the texture directory. These sources and the resulting
damasceno.webp are licensed under CC BY-SA 3.0. Photograph 3367 is credited
to Giovanni Dall'Orto. The VFD measurements are swatches and line estimates
only. They guide the exposure in places clipped or occluded in HiMeTop.
"""

import json

import cv2 as cv
import numpy as np
from plates import HERE, source
from scipy.optimize import least_squares

WIDTH = 3.04
HEIGHT = 20.98

# n, y at left / centre / right. 02 has narrow outer margins and is
# foreshortened by the camera inclination. A coordinate 1 unit wide on
# this chart spans one light, including half the mullion on either side.
BARS = [
    (2, 779, 774, 769),
    (3, 683, 679, 674),
    (4, 592, 588, 583),
    (5, 505, 502, 498),
    (6, None, 425, None),
    (8, 286, 281, 275),
    (9, 220, 214, 209),
    (10, 157, 150, 145),
    (11, 98, 91, 85),
    (12, 41, 34, 28),
]
# Long view 01. The rightmost opening, behind the altar with the single
# triangular pediment, is V25. The centre window in that photo is V26.
LONG_CENTRES = [
    277.0,
    300.4,
    324.2,
    348.6,
    374.4,
    399.2,
    425.4,
    452.0,
    480.0,
    507.2,
    534.2,
    563.0,
    593.0,
    623.0,
]
# Close crop 03. Correspondences on the lower and upper ends of the
# projecting work, central panel bars, and the six physicians' portraits.
CLINICIANS = [
    (-1, 5.7, 231, 452),
    (0, 5.7, 461, 451),
    (1, 5.7, 698, 445),
    (0, 6.84, 457, 233),
    (-1.019, 6.826, 235, 257),
    (1.014, 6.826, 690, 246),
    (0, 7.865, 453, 27),
    (-1.2, 6.05, 183, 393),
    (-0.8, 6.05, 268, 391),
    (0.8, 6.05, 640, 386),
    (1.2, 6.05, 741, 382),
    (-0.2, 7.15, 411, 177),
    (0.2, 7.15, 513, 173),
]


def vertical():
    v = np.array(LONG_CENTRES)
    h = np.arange(15, 1, -1) * 1.14
    a, b, c = np.linalg.lstsq(np.stack([h, np.ones_like(h), -h * v], axis=1), v, rcond=None)[0]
    print(
        "01, horizontal bars",
        len(v),
        "median residual",
        round(float(np.median(abs((a * h + b) / (c * h + 1) - v))), 3),
        "px; apex estimate",
        round(float((199 - b) / (a - c * 199)), 3),
        "m",
    )
    return a, b, c


def projective(rows):
    points = np.array(rows, dtype=float)
    u, j, x, y = points.T
    H, _ = cv.findHomography(points[:, :2], points[:, 2:])

    def residual(p):
        a, b, c, d, e, f, g, h = p
        scale = 1 + g * u + h * j
        return np.r_[(a * u + b * j + c) / scale - x, (d * u + e * j + f) / scale - y]

    fit = least_squares(residual, H.flatten()[:-1], loss="soft_l1", f_scale=1.35)
    print(
        "Landmarks",
        len(u),
        "mean absolute XY residual",
        np.round(abs(fit.fun.reshape(2, -1)).mean(axis=1), 3),
    )
    return np.r_[fit.x, 1].reshape(3, 3)


def near():
    poses = []
    for k, *heights in BARS:
        for j, y in enumerate(heights):
            if y is None:
                continue
            x = (267 - 0.039 * y, 334 - 0.008 * y, 401 + 0.0233 * y)[j]
            poses.append((j - 1, k * 1.14, x, y))
    return projective(poses)


def sample(img, x, y):
    return np.float32(cv.remap(img, np.float32(x), np.float32(y), cv.INTER_CUBIC))


def blend(a, b, t):
    q = np.float32(np.clip(t, 0, 1))[:, :, None]
    return a + (b - a) * q


def perspective(image, H, x, y):
    u = H[0, 0] * x + H[0, 1] * y + H[0, 2]
    v = H[1, 0] * x + H[1, 1] * y + H[1, 2]
    q = H[2, 0] * x + H[2, 1] * y + H[2, 2]
    return sample(image, u / q, v / q)


def catalogue(image, margin, x, y):
    chips = json.loads((HERE / "measurements.json").read_text())
    for label, record in chips.items():
        # BIVI lists the offering as 6c and also lists a pair of physicians
        # in 6c. In both photographs 02 and 03 the scene is in the central
        # light directly below the upper pair, with a doctor pair at 6c.
        j = 0 if label == "6c" else "abc".index(label[-1]) - 1
        n = int(label[:-1])
        lo, hi = 1.14 * (n - 1), 1.14 * n
        X = np.flatnonzero(abs(x[0] - j) < 0.411)
        Y = np.flatnonzero((y[:, 0] >= lo) & (y[:, 0] < hi))
        ys, xs = slice(Y[0], Y[-1] + 1), slice(X[0], X[-1] + 1)
        patch = image[ys, xs]
        chart = np.array([[list(bytes.fromhex(h))[::-1] for h in row] for row in record["chips"]], "f")
        grid = cv.resize(chart, (len(X), len(Y)), interpolation=cv.INTER_CUBIC)
        grid *= np.float32([1.22, 1.212, 1.132])
        # The undamaged miniature colours help in the overexposed top
        # register. Retain the location and detail of the actual glass.
        gain = 0.178 if n < 13 else 0.33 if n == 13 else 0.67
        z = np.clip(patch.mean(axis=2) / 151, 0.0, 1) * gain
        z += np.clip(margin[ys, xs], 0, 1) * (1 - z)
        tint = blend(patch, grid, z)
        if n >= 14 or n == 3:
            overlay = tint.copy()
            for a, b, c, d in record["bars"]:
                start = (round(a / 160 * len(X)), round(b / 228 * len(Y)))
                end = (round(c / 160 * len(X)), round(d / 228 * len(Y)))
                cv.line(overlay, start, end, (23, 22, 23), 1)
            tint = blend(tint, overlay, np.maximum(z, 0.25))
        image[ys, xs] = tint


def damasceno(work, samples=432):
    x, y = np.meshgrid(
        np.linspace(-1.5, 1.5, samples, dtype="f"),
        np.linspace(HEIGHT, 0, round(samples / WIDTH * HEIGHT), dtype="f"),
    )
    a, b, c = vertical()
    v = (a * y + b) / (1 + c * y)
    gap = (16.0 + 0.0067 * v) * x
    u = 500.95 + v * 0.048 + gap
    far = sample(source(work, "hime1"), u, v - (0.621 - 0.000745 * v) * gap)
    far = 215 * np.power(far / 255.0, 2.83)
    # Highlight roll-off in the four outer panes of rows 14 and 15.
    # These tiny, overexposed parts of 01 have no secure close-up. Avoid
    # suggesting that the original iconography is legible.
    val = np.max(far, axis=2)
    clipped = np.clip((y - 13.228) / 0.877, 0, 1) * np.clip((val - 102) / 84, 0, 1)
    far *= 1 - 0.187 * clipped[:, :, None]
    near_image = perspective(source(work, "hime2"), near(), x, y)
    doctors = perspective(source(work, "hime3"), projective(CLINICIANS), x, y)
    image = blend(far, near_image, np.minimum((y - 1.79) / 0.33, (14.281 - y) / 0.51))
    mask = np.minimum((y - 4.654) / 0.31, (7.944 - y) / 0.283)
    image = blend(image, doctors, mask)
    # The foreground finials cross the lower pair of these photographs.
    # Preserve the dark unobserved field behind the stonework. Only a
    # coloured measurement is used where the foreground masks a panel.
    margin = np.float32((y < 3.552) & ((x < -0.753) | ((x > 0.029) & (x < 0.793))))
    margin *= np.clip((82 - cv.GaussianBlur(image.mean(axis=2), (0, 0), 4)) / 62, 0, 1)
    catalogue(image, margin, x, y)
    # The three coloured roundels are recorded by Dall'Orto in photograph
    # 3367, above Quadro 15. The plane of that photo cuts off immediately
    # before the horizontal hanging beam. No beam belongs in the glass.
    q = x * WIDTH / 3
    U = 691 + 67.8 * q + 1.32 * (y - 19.771)
    V = 262.0 - 39.1 * (y - 19.77) - 6.02 * q
    top = sample(source(work, "quad20"), U, V)
    top = 4.925 * np.sqrt(top) + top * 1.296
    # Mask the edge of the clipped rose in 01. Only 3367 supplies the
    # three central roundels; a horizontal shelf is the canvas suspension.
    image *= 1 - 0.73 * np.clip((y - 18.357) / 0.156, 0, 1)[:, :, None]
    image = blend(image, top, (296 - 7 * q - V) / 8)
    # Attenuate glare around the edges of the long shot. All segments of
    # the shafts sit behind the actual stone mullions.
    diff = abs(x - np.rint(x))
    roll = np.clip((0.448 - diff) / 0.07, 0, 1)
    image *= np.where(y > 18.25, 1, 0.23 + 0.77 * roll)[:, :, None]
    image *= np.float32([1.07, 1.019, 0.995])
    image += 0.28 * (image - cv.GaussianBlur(image, (0, 0), 1.43))
    return np.uint8(np.clip(image, 5, 247))
