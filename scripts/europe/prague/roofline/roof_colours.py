"""Roof colour regions, in native image pixels.

These are calibration readings of the three dated camera exposures. They
do not estimate geographic accuracy. In L29 a 6 px horizontal offset of
the first dormer at width 1440 still admits part of the tile background
into its dark cheek sample. Keep the outlier in the reported mean.
Run from the local IPR directory. Pass one or more checks/NNN folders.
"""

import argparse
from pathlib import Path

import cv2 as cv
import numpy as np

boxes = {
    "roof19": {
        "gutter47": [1246, 1957, 1328, 2021],
        "gutter14": [1252, 2169, 1311, 2209],
        "wall": [1375, 2241, 1484, 2295],
        "wash": [1666, 2040, 1748, 2076],
        "shutter": [1629, 2113, 1647, 2180],
        "opening": [1594, 2111, 1609, 2174],
        "cheek": [1552, 1987, 1585, 2008],
        "cheek3": [1350, 2146, 1381, 2175],
        "cover": [1553, 1950, 1621, 1978],
        "pitch": [1674, 1895, 1710, 1939],
        "ridge": [1494, 2009, 1534, 2076],
        "plaster": [1826, 1920, 1889, 1943],
        "stain": [1841, 1986, 1889, 2024],
        "pair": [1630, 1828, 1663, 1877],
        "back": [1715, 1791, 1729, 1835],
        "wall18": [1431, 1816, 1486, 1872],
    },
    "roof29": {
        "pitch": [3191, 3040, 3270, 3091],
        "cheek": [2909, 3170, 2959, 3198],
        "cover": [2933, 3100, 2999, 3152],
        "stain": [3449, 3150, 3516, 3241],
        "plaster": [3496, 2997, 3596, 3033],
        "back": [3297, 2751, 3335, 2837],
        "pair": [3165, 2827, 3237, 2913],
        "right": [3779, 2980, 3816, 3047],
        "wall18": [3031, 2598, 3159, 2702],
    },
    "roof16": {
        "plaster": [1250, 1917, 1343, 1940],
        "stain": [1270, 1969, 1331, 2031],
        "back": [1221, 1810, 1247, 1849],
        "pair": [1152, 1855, 1192, 1903],
        "wall18": [1127, 1766, 1196, 1791],
    },
}
pair = {
    "roof19": {
        "red12": [1318, 2349, 1502, 2426],
        "red10a": [1391, 2483, 1577, 2576],
        "red10b": [1422, 2687, 1684, 2791],
        "hood": [1581, 2632, 1643, 2646],
        "hip": [1858, 2224, 1914, 2342],
        "outer": [1694, 2204, 1761, 2288],
        "stain": [1569, 2356, 1597, 2410],
        "square": [1561, 2412, 1601, 2440],
        "edge10": [1185, 2390, 1219, 2420],
        "edge8": [1170, 2562, 1205, 2632],
        "grey": [1589, 2833, 1622, 2872],
        "step": [1774, 2580, 1851, 2599],
        "parapet": [1221, 2417, 1256, 2470],
    },
    "roof16": {
        "red12": [642, 2401, 819, 2436],
        "red10a": [538, 2548, 784, 2598],
        "red10b": [352, 2793, 553, 2910],
        "red10c": [731, 2721, 876, 2894],
        "hip": [1230, 2170, 1306, 2225],
        "outer": [1074, 2248, 1103, 2317],
        "triple": [1227, 2368, 1316, 2514],
        "rear": [1541, 2168, 1557, 2281],
        "double": [968, 2656, 1033, 2888],
        "doubleTop": [968, 2586, 1030, 2621],
        "white": [854, 2370, 883, 2430],
        "north": [1046, 2649, 1133, 2771],
        "light": [1186, 2631, 1333, 2801],
        "upper": [594, 2891, 625, 2927],
        "shadow": [1064, 2865, 1131, 2918],
        "top1": [306, 2536, 365, 2559],
        "top2": [46, 2776, 110, 2820],
        "shade": [163, 2864, 233, 2959],
        "side": [1253, 2870, 1369, 2913],
    },
}
refs = {"roof19": "v0", "roof16": "l20", "roof29": "l29"}


def between(img, rect):
    a, b, c, d = rect.round().astype(int)
    crop = img[b:d, a:c]
    return np.mean(crop, axis=(0, 1))[::-1].round().astype(int)


def measure(folder, details=False, boxes=boxes):
    for key, rects in boxes.items():
        real = cv.imread("tower/" + refs[key] + ".jpg")
        rendered = cv.imread(str(folder / (key + ".jpg")))
        assert rendered is not None and real is not None
        scale = rendered.shape[1] / real.shape[1]
        assert abs(scale * real.shape[0] - rendered.shape[0]) < 1.2
        delta = []
        for name, rect in rects.items():
            a = between(real, np.array(rect))
            b = between(rendered, np.array(rect) * scale)
            delta.append(abs(a - b))
            if details:
                print(name, a, b, b - a)
        print(
            folder.name,
            key,
            len(delta),
            "regions, absolute mean channel difference",
            round(float(np.mean(delta)), 3),
            "maximum",
            np.max(delta),
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folders", type=Path, nargs="+")
    parser.add_argument("--details", action="store_true")
    parser.add_argument(
        "--pair", action="store_true", help="Use 49/12 and 50/10 foreground rectangles"
    )
    args = parser.parse_args()
    for folder in args.folders:
        measure(folder, args.details, pair if args.pair else boxes)
