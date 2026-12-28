"""Window V30, distinct from V14. Darafsh, Interior (67), 50 mm / APS-C.
Coordinates relative to [588,97] within 1920 x 2899. Y against each
saddle bar and at the foot of the four lights. The crossband is taller
than a single panel. Do not mirror the five florets around the centre.
"""

from archinto import axes, render, rms
import numpy as np
from scipy.optimize import least_squares
import cv2 as cv

shelf = 6.2425
width, height = 3.86, 22.19
dx = 0.9655
clear = 0.7533
pitch = 1.2098
bounds = [
    [41, 2557, 133, 2560, 157, 2562, 247, 2563, 273, 2564, 363, 2566, 389, 2566, 479, 2569],
    [46, 2411, 136, 2412, 161, 2413, 251, 2414, 278, 2416, 367, 2417, 392, 2418, 484, 2421],
    [51, 2263, 141, 2264, 164, 2265, 256, 2266, 281, 2267, 370, 2268, 395, 2269, 485, 2270],
    [55, 2119, 145, 2120, 169, 2121, 259, 2121, 283, 2122, 374, 2125, 398, 2126, 486, 2128],
    [63, 1975, 151, 1977, 174, 1978, 265, 1979, 288, 1981, 375, 1981, 401, 1983, 489, 1984],
    [68, 1833, 157, 1835, 181, 1835, 267, 1837, 292, 1839, 380, 1840, 404, 1840, 492, 1841],
    [None, 0, None, 0, 186, 1696, 271, 1699, 295, 1699, 382, 1701, None, 0, None, 0],
    [84, 1418, 171, 1419, 194, 1420, 281, 1422, 304, 1423, 391, 1424, 412, 1424, 497, 1426],
    [90, 1284, 175, 1285, 197, 1285, 285, 1288, 307, 1288, 394, 1290, 417, 1290, 501, 1292],
    [94, 1151, 180, 1152, 205, 1154, 288, 1156, 312, 1155, 396, 1156, 419, 1159, 503, 1159],
    [100, 1019, 185, 1021, 209, 1022, 293, 1024, 316, 1025, 399, 1027, 423, 1027, 506, 1029],
    [105, 890, 191, 891, 214, 892, 296, 892, 319, 893, 404, 897, 426, 897, 509, 898],
    [110, 764, 194, 765, 216, 765, 301, 766, 324, 768, 406, 769, 429, 770, 513, 771],
    [115, 637, 198, 638, 221, 638, 303, 640, 328, 640, 410, 643, 433, 644, 514, 645],
    [119, 513, 203, 513, 225, 515, 307, 516, 330, 518, 413, 519, 435, 520, 517, 521],
]
first = np.r_[0.0, 1.624, 46.0, np.pi, 0.313, -0.023, 6039, 372, 1352, 0.014]


def levels(v):
    return np.r_[np.arange(7) * v[1], v[0] + np.arange(8) * v[2]]


def obs(v):
    z = levels(v)
    world = []
    px = []
    for q, row in enumerate(bounds):
        for i, x in enumerate(row[::2]):
            if x is None:
                continue
            world.append([(i // 2 - 1.5) * v[3] + (0.5 if i % 2 else -0.5) * v[4], shelf + z[q], 0])
            px.append([x, row[2 * i + 1]])
    return np.array(world), np.array(px)


def err(v, show=False):
    xyz, p = obs(v)
    c = v[5:]
    diff = render(xyz, c) - p
    top = render(np.array([[0, shelf + height, 0.0]]), c)[0]
    if show:
        print("pitch", v[:5], "levels", levels(v), "camera", c, "top", top)
        print("rms", rms(diff), len(p), diff.reshape(-1, 2).round(1)[::8])
    return np.r_[
        (diff / 2.1).ravel(),
        (top - [330, 61]) / 4,
        (c - first) / [10, 0.12, 4, 0.28, 0.125, 0.046, 135, 11, 11, 0.032],
        (v[0] - 9.414) / 0.281,
        (v[1] - pitch) / 0.015,
        (v[2] - pitch) / 0.019,
        (v[3] - dx) / 0.019,
        (v[4] - 0.73) / 0.014,
    ]


def fit():
    return least_squares(
        err, np.r_[9.45, 1.21, 1.201, dx, clear, first], x_scale="jac", loss="soft_l1", f_scale=1.7
    ).x


def readpts(c, xy):
    s = np.array(xy)
    a = (s - c[7:9]) / c[6]
    b = a
    for _ in range(4):
        b = a / (1 + c[-1] * np.sum(b * b, axis=1)[:, None])
    ray = np.c_[np.ones(len(a)), b[:, 0], -b[:, 1]] @ axes(c[3:6])
    return (c[:3] - c[2] * ray / ray[:, 2:])[:, :2] - [0, shelf]


if __name__ == "__main__":
    v = fit()
    err(v, True)
    print(
        readpts(
            v[5:],
            [
                (167, 319),
                (268, 390),
                (373, 390),
                (478, 316),
                (327, 228),
                (327, 155),
                (326, 114),
                (142, 257),
                (323, 346),
                (337, 155),
                (270, 234),
                (311, 163),
                (330, 68),
                (120, 1694),
                (230, 1558),
                (339, 1561),
                (449, 1702),
            ],
        )
    )


def texture(aisle, web):
    photo = cv.imread(str(aisle / "sg63-1920.jpg"))
    assert photo.shape[:2] == (2899, 1920)
    values = fit()
    c = values[5:].copy()
    y, x = np.indices((2944, 512))
    world = np.c_[
        width * ((x.ravel() + 0.5) / 512 - 0.5),
        shelf + height * (1.0 - (y.ravel() + 0.5) / 2944),
        np.zeros(y.size),
    ]
    pixels = render(world, c) + [588, 97]
    a = cv.remap(photo, pixels.astype("f").reshape(*x.shape, 2), None, cv.INTER_LANCZOS4)
    b = np.clip((a.astype("f") - 6) / 249, 0, 1)
    white = np.max(b, axis=-1)[:, :, None]
    # Compress only the bright end, preserving the photographed legibility
    # of the Latin strip. The clipped coloured lights at the head stay pale.
    out = b * (221.0 - 32.0 * white) + 5
    out = np.maximum(0, out + 0.274 * (out - cv.GaussianBlur(out, (0, 0), 1.6)))
    cv.imwrite(str(web / "siena.webp"), np.uint8(np.clip(out, 0, 255)), [cv.IMWRITE_WEBP_QUALITY, 93])
    return values
