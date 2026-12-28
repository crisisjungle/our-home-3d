"""Unwrap lead sheets of Sant'Agnese from three registered views.

X left, centre seam, right and Y centre / left / right are in the original
image pixels. The top few courses are foreshortened past the tangent in
Wilfredo's frontal view. Higher courses use the photograph by Jebulon on the northern face.
"""

import cv2
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator

# From the eaves up. Jebulon at 3840 by 3035.
NORTH = [
    [2227, 2374, 2502, 1768, 1760, 1786],
    [2227, 2370, 2497, 1719, 1712, 1734],
    [2226, 2367, 2491, 1675, 1669, 1691],
    [2225, 2363, 2484, 1629, 1623, 1645],
    [2224, 2359, 2476, 1589, 1577, 1604],
    [2220, 2352, 2467, 1546, 1534, 1563],
    [2219, 2344, 2457, 1505, 1494, 1522],
    [2217, 2335, 2444, 1464, 1454, 1484],
    [2214, 2325, 2427, 1425, 1416, 1443],
    [2211, 2316, 2410, 1390, 1382, 1408],
    [2208, 2306, 2392, 1355, 1349, 1376],
    [2205, 2291, 2371, 1324, 1318, 1342],
    [2201, 2278, 2351, 1293, 1287, 1310],
    [2196, 2261, 2327, 1264, 1261, 1280],
    [2191, 2247, 2306, 1240, 1236, 1255],
    [2187, 2236, 2288, 1217, 1215, 1231],
    [2182, 2223, 2272, 1198, 1194, 1209],
    [2179, 2211, 2259, 1184, 1179, 1193],
    [2176, 2206, 2249, 1171, 1168, 1177],
    [2175, 2200, 2243, 1161, 1159, 1166],
    [2174, 2197, 2239, 1150, 1148, 1155],
]
# Raw 8369 by 7774. The lateral rise at each boundary is measured
# separately because a straight screen-space crop bends every lap.
EAST = [
    [4721, 4917, 5135, 2373, 2394, 2398],
    [4721, 4918, 5133, 2307, 2331, 2335],
    [4725, 4919, 5129, 2227, 2255, 2261],
    [4726, 4921, 5125, 2151, 2176, 2180],
    [4732, 4924, 5121, 2075, 2101, 2107],
    [4737, 4925, 5115, 2006, 2034, 2038],
    [4744, 4928, 5106, 1948, 1976, 1980],
    [4751, 4930, 5099, 1896, 1925, 1928],
    [4762, 4933, 5091, 1846, 1873, 1876],
    [4776, 4935, 5079, 1801, 1829, 1832],
    [4791, 4938, 5070, 1768, 1791, 1794],
    [4804, 4941, 5054, 1742, 1766, 1766],
    [4823, 4944, 5041, 1723, 1742, 1741],
    [4838, 4948, 5023, 1710, 1726, 1724],
    [4851, 4949, 5010, 1698, 1713, 1710],
    [4859, 4951, 5001, 1686, 1700, 1698],
]
# Jean-Pol Grandmont at 3888 by 2592, same front in oblique light.
SOUTH = [
    [1728, 1834, 1949, 1033, 1039, 1039],
    [1731, 1836, 1948, 1008, 1015, 1016],
    [1734, 1838, 1946, 981, 990, 989],
    [1738, 1840, 1944, 956, 964, 963],
    [1743, 1842, 1942, 929, 936, 937],
    [1749, 1844, 1939, 904, 911, 912],
    [1756, 1846, 1937, 883, 890, 890],
    [1763, 1849, 1934, 863, 869, 871],
    [1771, 1852, 1930, 845, 852, 851],
    [1781, 1856, 1928, 827, 833, 833],
    [1790, 1859, 1921, 813, 819, 817],
    [1800, 1862, 1917, 801, 807, 806],
    [1808, 1866, 1913, 790, 795, 793],
    [1817, 1870, 1910, 780, 785, 784],
    [1826, 1873, 1907, 770, 775, 773],
    [1837, 1876, 1904, 761, 766, 764],
    [1845, 1879, 1901, 753, 757, 756],
]
# Valley between the raised profiles. Central seams stay below the caps.
RIB = [
    [2037, 2128, 2220, 1754, 1753, 1754],
    [2039, 2128, 2218, 1715, 1711, 1711],
    [2040, 2128, 2218, 1669, 1664, 1664],
    [2041, 2128, 2217, 1624, 1619, 1618],
    [2043, 2128, 2213, 1580, 1576, 1576],
    [2046, 2128, 2210, 1537, 1532, 1533],
    [2049, 2128, 2208, 1495, 1491, 1492],
    [2052, 2128, 2205, 1456, 1451, 1452],
    [2055, 2128, 2202, 1415, 1412, 1413],
    [2059, 2128, 2200, 1380, 1378, 1378],
    [2062, 2128, 2197, 1348, 1346, 1346],
    [2066, 2128, 2194, 1317, 1314, 1316],
    [2069, 2128, 2190, 1285, 1282, 1284],
    [2075, 2128, 2186, 1258, 1255, 1256],
    [2079, 2128, 2181, 1231, 1231, 1230],
    [2085, 2128, 2178, 1211, 1209, 1208],
    [2088, 2128, 2174, 1195, 1192, 1192],
    [2092, 2128, 2171, 1178, 1176, 1176],
    [2096, 2128, 2168, 1163, 1163, 1164],
    [2099, 2128, 2166, 1152, 1151, 1150],
    [2101, 2128, 2164, 1142, 1142, 1142],
]


def rectify(pic, control, corner, w, tint):
    # Lighting adjustment preserves the measured oxide spots, streaks,
    # clips and central seam whilst suppressing a broad stripe of sunset.
    control = np.array(control, float)
    n = len(control) - 1
    # Centre of the roll is between the shadow edge and its return.
    if corner[0] == 2160:
        control[:, 1] = [
            2374,
            2374,
            2372,
            2369,
            2365,
            2360,
            2354,
            2346,
            2337,
            2327,
            2317,
            2305,
            2294,
            2281,
            2268,
            2254,
            2241,
            2230,
            2221,
            2211,
            2202,
        ]
    row = (1 - (np.arange(n * 40) + 0.5) / (n * 40)) * n
    l, m, r, y, lo, hi = PchipInterpolator(np.arange(n + 1), control)(row).T[:, :, None]
    t = np.linspace(-1, 1, w)[None, :]
    X = m + np.where(t < 0, m - l, r - m) * t - corner[0]
    Y = y + np.where(t < 0, lo - y, hi - y) * t**2 - corner[1]
    a = cv2.remap(np.asarray(pic), X.astype("f"), Y.astype("f"), cv2.INTER_CUBIC)
    gray = a.astype("f") @ np.array([0.299, 0.587, 0.114], "f")
    smooth = cv2.GaussianBlur(gray, (0, 0), max(9, w / 9), sigmaY=82)
    neutral = np.median(smooth[410:730])
    ratio = gray / np.maximum(16, smooth * 0.78 + neutral * 0.22)
    shade = np.exp(-(((20 - row) / 3.2) ** 2))
    gain = np.maximum(0.45, 1 + (ratio - 1) * (0.72 if n < 20 else 0.77))
    value = gain[:, :, None] * np.asarray(tint)[None, None, :]
    value *= 1 - 0.18 * shade[:, None, None]
    return Image.fromarray(np.clip(value, 16, 240).round().astype("uint8"))


def separate_agnese(images):
    separate_portals(images)
    for key, points, origin, width, tint in [
        ("ferriA", EAST, (4700, 1660), 400, [151, 149, 149]),
        ("piomboA", NORTH, (2160, 1135), 320, [164, 157, 153]),
        ("piomboB", SOUTH, (1719, 746), 240, [162, 161, 161]),
        ("costaA", RIB, (2020, 1128), 192, [175, 172, 172]),
    ]:
        images[key] = rectify(images[key], points, origin, width, tint)


def separate_portals(images):
    """Remove foreground iron and lanterns where the geometry is separate.

    The lower blind strips of both timber doors take their mouldings from
    adjacent panels. Retain the two distinct papal shields. On the south
    wall, only the strip occupied by the lamp uses the opposite return.
    """
    # Remove the deep shadow cast by the grille across the second
    # riser. Keep the dark lips and the stone's granular contrast.
    for key, mean in [("agNose", 112), ("agApron", 123)]:
        src = np.asarray(images[key], np.float32)
        flat = cv2.GaussianBlur(src, (25, 7), 9)
        amount = 0.36 if key == "agNose" else 0.61
        src = src - flat + (flat - mean) * amount + mean
        images[key] = Image.fromarray(np.clip(src, 19, 218).astype("uint8"))
    door = np.array(images["agDoor"])
    side = np.array(images["agSide"])
    # Panel below the dove finial. Reuse the opposite stile.
    door[1250:1341, 390:435] = door[1250:1341, 171:216][:, ::-1]
    door[1312:1355, 212:292] = door[1312:1355, 216:296]
    for im, wall, top, band, foot, x, z in [
        (door, 1247, 982, 1331, 1370, 153, 466),
        (side, 1195, 910, 1274, 1318, 85, 293),
    ]:
        # The unobscured vertical stone returns are directly above the fence.
        h = len(im)
        for lo, hi in [(0, x), (z, im.shape[1])]:
            im[wall:, lo:hi] = im[top : top + h - wall, lo:hi]
        # Lower door rail and plain skirting. No extra painted ornament.
        im[band:foot, x:z] = im[band - 1 : band - (foot - band) - 1 : -1, x:z]
        # The narrow lower rubboard is in the shadow of a grille. Blend
        # a low-frequency wood value with the grain of the rail above.
        strip = im[top : top + h - foot, x:z].astype(np.float32)
        field = strip - cv2.GaussianBlur(strip, (11, 11), 4)
        tone = cv2.GaussianBlur(np.mean(strip, axis=0, keepdims=True), (25, 1), 15)
        toe = (0.65 * tone + 0.35 * strip.mean(axis=(0, 1)))[0]
        im[foot:, x:z] = np.clip(
            field + toe[None, :, :] * np.linspace(0.78, 0.6, h - foot)[:, None, None], 0, 255
        )
    images["agDoor"] = Image.fromarray(door)
    images["agSide"] = Image.fromarray(side)
    front = np.array(images["navona"])
    # At 40 per cent of the raw plate. Matching the garland, tablet and
    # oculus individually keeps the adjacent pair of pilasters intact.
    for y in range(302, 1068):
        off = np.interp(y, [302, 432, 583, 815, 1067], [1975, 1981, 1987, 1987, 1990])
        for col in range(557, 702):
            t = min(1, (col - 557) / 15, (701 - col) / 15, (y - 302) / 14)
            front[y, col] = (1 - t) * front[y, col] + t * front[y, round(off - col)]
    stone = np.asarray(images["agStair"].resize((448, 1139), Image.Resampling.LANCZOS), float)
    # The low overview also supplies the distant simplified front.
    for left, right in [(248, 550), (705, 875), (1107, 1285), (1427, 1682)]:
        front[976:, left:right] = stone[58:150, : right - left]
    for left, right, stamp in [(550, 705, "agSide"), (875, 1107, "agDoor"), (1285, 1427, "agSide")]:
        src = images[stamp].resize((right - left, 589), Image.Resampling.LANCZOS)
        front[931:, left:right] = np.asarray(src)[-137:]
    images["navona"] = Image.fromarray(front)
