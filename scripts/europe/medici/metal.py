"""The gilded crucifix seen left of the altar in Darafsh 183.
Colour silhouette from Zairon's 2018 near-frontal view. The crown,
central relief and side figures have separate depth cues from 2025.
Contours and estimates, not photogrammetric faces or reverse views.
"""

import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.ndimage import distance_transform_edt

from glass import axes, render
from patches import p, read, view, web


def mask_object(img):
    a = img.astype("f")
    b, g, r = cv.split(a)
    crop = np.zeros(a.shape[:2], "uint8")

    def mark(points, v=1):
        cv.fillPoly(crop, [np.array(points, "i").reshape(-1, 2)], v)

    mark(
        [
            193,
            116,
            201,
            101,
            214,
            102,
            215,
            88,
            233,
            88,
            242,
            104,
            254,
            110,
            253,
            129,
            246,
            133,
            266,
            148,
            266,
            182,
            269,
            190,
            281,
            201,
            301,
            186,
            307,
            212,
            297,
            218,
            308,
            232,
            321,
            216,
            340,
            219,
            355,
            231,
            378,
            227,
            392,
            241,
            414,
            246,
            410,
            255,
            399,
            260,
            388,
            258,
            383,
            273,
            365,
            276,
            346,
            270,
            337,
            273,
            322,
            268,
            306,
            287,
            290,
            294,
            276,
            296,
            281,
            319,
            271,
            324,
            284,
            339,
            272,
            375,
            256,
            394,
            267,
            406,
            260,
            418,
            280,
            438,
            298,
            443,
            314,
            436,
            309,
            405,
            315,
            397,
            310,
            357,
            331,
            327,
            345,
            321,
            355,
            331,
            363,
            364,
            358,
            400,
            364,
            429,
            353,
            445,
            357,
            470,
            345,
            488,
            313,
            510,
            282,
            521,
            246,
            545,
            230,
            572,
            217,
            585,
            198,
            581,
            176,
            553,
            156,
            535,
            141,
            527,
            108,
            512,
            101,
            503,
            62,
            481,
            52,
            443,
            54,
            420,
            68,
            410,
            63,
            349,
            73,
            327,
            81,
            309,
            103,
            313,
            116,
            344,
            116,
            390,
            110,
            403,
            117,
            419,
            111,
            439,
            118,
            449,
            128,
            434,
            140,
            447,
            144,
            431,
            153,
            434,
            160,
            419,
            150,
            405,
            167,
            397,
            176,
            407,
            184,
            394,
            170,
            383,
            154,
            361,
            156,
            337,
            167,
            325,
            150,
            304,
            146,
            293,
            126,
            295,
            118,
            274,
            111,
            266,
            91,
            275,
            75,
            280,
            57,
            267,
            38,
            264,
            26,
            240,
            39,
            229,
            55,
            230,
            75,
            207,
            94,
            222,
            112,
            211,
            133,
            219,
            131,
            195,
            143,
            190,
            152,
            200,
            166,
            180,
            182,
            165,
            177,
            140,
            194,
            134,
        ]
    )
    mark([117, 434, 117, 417, 117, 403, 107, 401, 104, 415, 94, 420, 85, 441, 108, 454], 0)
    mark([64, 409, 78, 406, 78, 358, 60, 356], 0)
    mark([107, 383, 111, 391, 133, 393, 134, 379], 0)
    mark([122, 406, 124, 436, 151, 440, 172, 420, 154, 396], 0)
    mark([146, 299, 165, 321, 166, 295], 0)
    mark([224, 388, 238, 392, 249, 390, 261, 377, 257, 366, 233, 364], 0)
    mark([142, 498, 131, 522, 117, 532, 109, 507], 0)
    mark([269, 302, 287, 284, 305, 291, 285, 313], 0)
    mark([323, 361, 329, 369, 331, 385, 337, 387, 348, 388, 348, 335, 340, 332], 1)
    mark([282, 447, 330, 426, 329, 451, 286, 467], 0)
    mark([312, 411, 331, 414, 332, 363, 310, 365], 0)
    mask = np.uint8((r - b > 11) & (r > 37) & (r - g > 0) & (b < 181))
    mask = cv.morphologyEx(mask, cv.MORPH_CLOSE, cv.getStructuringElement(cv.MORPH_ELLIPSE, (5, 5)))
    mask = mask * crop
    _, c, stats, _ = cv.connectedComponentsWithStats(mask)
    mask = np.uint8((stats[c, cv.CC_STAT_AREA] > 13) & (c != 0))
    crop = mask
    mark([213, 246, 210, 229, 218, 226, 226, 228, 235, 233, 231, 253, 225, 254, 216, 254, 213, 245])
    mark([212, 215, 220, 209, 233, 224, 224, 230, 217, 228, 213, 230])
    mark(
        [
            212,
            231,
            224,
            230,
            233,
            235,
            240,
            241,
            323,
            244,
            352,
            245,
            357,
            258,
            249,
            256,
            228,
            254,
            224,
            265,
            215,
            265,
            213,
            253,
            126,
            251,
            126,
            239,
            211,
            241,
        ]
    )
    mark([212, 252, 208, 217, 218, 171, 224, 158, 230, 168, 230, 243, 231, 250])
    mark([178, 230, 208, 229, 210, 240, 183, 237], 0)
    mark(
        [
            197,
            248,
            217,
            264,
            224,
            254,
            253,
            245,
            239,
            260,
            225,
            269,
            232,
            299,
            225,
            316,
            225,
            361,
            213,
            369,
            208,
            346,
            210,
            276,
            193,
            259,
        ]
    )
    mark(
        [
            202,
            136,
            198,
            120,
            218,
            116,
            221,
            96,
            228,
            96,
            231,
            98,
            231,
            111,
            242,
            115,
            249,
            118,
            237,
            122,
            233,
            138,
            229,
            166,
            216,
            166,
            216,
            121,
            209,
            130,
        ]
    )
    mark(
        [
            320,
            413,
            317,
            352,
            327,
            344,
            338,
            339,
            336,
            332,
            338,
            325,
            346,
            323,
            349,
            331,
            348,
            338,
            355,
            345,
            356,
            413,
            354,
            417,
            321,
            417,
        ]
    )
    mark(
        [
            321,
            416,
            322,
            431,
            329,
            435,
            331,
            442,
            320,
            459,
            302,
            453,
            314,
            497,
            328,
            496,
            344,
            482,
            351,
            460,
            354,
            419,
        ]
    )
    mark(
        [
            75,
            393,
            73,
            365,
            66,
            348,
            77,
            340,
            83,
            337,
            83,
            327,
            85,
            322,
            87,
            318,
            94,
            318,
            96,
            327,
            94,
            334,
            102,
            337,
            108,
            347,
            108,
            365,
            104,
            403,
            80,
            405,
        ]
    )
    mark(
        [
            194,
            478,
            189,
            450,
            195,
            429,
            194,
            410,
            201,
            400,
            198,
            391,
            198,
            379,
            210,
            377,
            213,
            382,
            213,
            390,
            227,
            408,
            218,
            428,
            217,
            454,
            232,
            461,
            216,
            484,
        ]
    )
    mark([196, 504, 194, 474, 219, 481, 222, 509, 218, 520, 211, 529, 198, 525])
    mark([71, 346, 61, 349, 67, 368, 77, 373, 73, 358], 0)
    mark([349, 336, 349, 323, 365, 333, 366, 346], 0)
    mark([149, 332, 159, 333, 158, 366, 144, 370], 0)
    mark([161, 361, 165, 367, 157, 375], 0)
    mark([147, 372, 162, 390, 156, 395], 0)
    mark([226, 372, 237, 376, 236, 380, 225, 381], 0)
    mark([98, 325, 110, 322, 111, 331], 0)
    mark([248, 248, 277, 245, 279, 242, 307, 245, 333, 247, 350, 252, 296, 256, 268, 255, 249, 251])
    mask = crop
    _, c, stats, _ = cv.connectedComponentsWithStats(mask)
    mask = np.uint8((stats[c, cv.CC_STAT_AREA] > 23) & (c != 0))
    # A small number of light shadows belong to the wall, not the arms.
    crop = mask
    mark([356, 419, 352, 405, 356, 385, 362, 381, 362, 424], 0)
    mark([320, 416, 320, 399, 317, 399, 317, 421], 0)
    mark([139, 367, 143, 345, 167, 349, 162, 370], 0)
    mark([66, 359, 75, 355, 74, 339, 62, 341], 0)
    mark([219, 121, 229, 111, 223, 96, 222, 110, 216, 124])
    mark([209, 110, 204, 126, 207, 133, 197, 125, 201, 121])
    mask = cv.morphologyEx(crop, cv.MORPH_CLOSE, np.ones((2, 2), "u1"))[1:, 1:]
    return np.pad(mask, ((0, 1), (0, 1)))


def project(photo, pixels, plane):
    c = view(photo)
    delta = pixels - c[7:9]
    v = delta / c[6]
    for _ in range(6):
        v = delta / c[6] / (1 + c[9] * (v * v).sum(axis=1))[:, None]
    ray = np.c_[np.ones(len(v)), v[:, 0], -v[:, 1]].dot(axes(c[3:6]))
    return c[:3] + ray * ((plane - c[2]) / ray[:, 2])[:, None]


def measure(positions):
    # Oblique check. Some landmarks also constrained camera recovery,
    # so this is a cross-view residual, not an independent validation.
    pts = [
        (221, 248, 269, 260),
        (224, 93, 275, 104),
        (36, 243, 84, 278),
        (406, 251, 478, 233),
        (207, 578, 245, 637),
        (89, 409, 131, 448),
        (338, 416, 391, 427),
        (210, 447, 245, 483),
        (216, 289, 259, 307),
        (345, 332, 403, 338),
        (91, 326, 135, 356),
        (208, 384, 241, 405),
    ]
    pts = np.array(pts)
    anchor = np.argmin(((positions[:, None, :2] - pts[None, :, :2]) ** 2).sum(axis=2), axis=0)
    points = positions[anchor]
    projected = render(points[:, 2:], view("tr37"))
    print("Side-view runout (px)", np.round(np.linalg.norm(projected - pts[:, 2:], axis=1), 1).tolist())
    xyz = np.c_[pts[:, :2], points[:, 2:], pts[:, 2:], projected]
    np.savetxt(
        web.parents[3] / "scripts/europe/medici/crucifix.csv",
        xyz,
        delimiter=",",
        header="u36,v36,x,y,d,u37,v37,pred_u37,pred_v37",
        comments="",
        fmt="%.4f",
    )


def die(img, detail):
    mask = mask_object(img)
    # Extend edge colours by 3px for minified filtered views. Remove the
    # grey stone immediately outside the silhouette from the texture.
    # The 500-pixel reference is used only for the calibration and mask.
    # Project the same frame at 1920 px for gilding, faces and drapery.
    detail = cv.resize(detail, (1250, 1685), interpolation=cv.INTER_AREA)
    high = cv.resize(mask.astype("f"), (1250, 1685), interpolation=cv.INTER_LINEAR) > 0.46
    b, g, r = cv.split(detail.astype("f"))
    valid = (r - b > 9) | (np.maximum.reduce([b, g, r]) < 73) | (np.minimum.reduce([b, g, r]) > 178)
    ok = cv.morphologyEx(
        np.uint8(valid & high), cv.MORPH_CLOSE, cv.getStructuringElement(cv.MORPH_ELLIPSE, (5, 5))
    )
    dist, nearest = distance_transform_edt(1 - ok, return_indices=True)
    q = detail[nearest[0], nearest[1]].astype("f")
    q = (0.04 + 0.913 * (q / 255) ** 0.778) * 247
    q[dist > 18] = [28, 85, 132]
    z = q[210:1470, 60:1040]
    assert cv.imwrite(str(web / "cross.webp"), np.uint8(z), [cv.IMWRITE_WEBP_QUALITY, 92])
    h = cv.distanceTransform(mask, cv.DIST_L2, 5)
    y, x = np.indices((253, 197), dtype="f")
    x = 24 + x * 2
    y = 588 - y * 2

    def sample(field):
        return cv.remap(field, x, y, cv.INTER_LINEAR)

    # Broaden filamentary leaves a fraction of a sample so that both
    # adjacent triangles can survive the cut at the smallest branches.
    cover = sample(cv.GaussianBlur(mask.astype("f"), (5, 5), 0.886))
    keep = cover > 0.343
    r = sample(h)

    def bump(cx, cy, w, h):
        return np.clip(1 - ((x - cx) / w) ** 2 - ((y - cy) / h) ** 2, 0, 1) ** 0.5

    side = np.maximum(bump(88, 371, 26, 66), bump(338, 378, 29, 69))
    base = bump(208, 440, 121, 89)
    upper = bump(215, 299, 23, 68)
    middle = bump(208, 426, 39, 61)
    thickness = np.maximum.reduce(
        [np.minimum(0.0053 * r + 0.006, 0.044), 0.083 * side, 0.065 * base, 0.078 * middle, 0.038 * upper]
    )
    plane = 0.012 + np.clip((y - 331) / 100, 0, 1) * 0.054 * np.clip((566 - y) / 75, 0, 1)
    plane += np.maximum.reduce([0.055 * upper, 0.058 * side, 0.048 * middle])
    # The statuettes sit ahead of a common stem. The circular rear of
    # their support is gilt, without reusing the front photographed faces.
    front = plane + thickness
    back = plane - thickness
    active = np.column_stack([x[keep], y[keep]])
    pts = project("tr36", active, p.stem + front[keep])
    measure(np.c_[active, pts])
    # Store only vertical strips which contribute triangles to the model.
    # The JS side also closes all boundary edges of the surviving cuts.
    table = np.zeros((*x.shape, 4), dtype="<i2")
    table[keep, :2] = np.rint((pts[:, :2] - [p.centre, p.axis]) * 10000)
    table[keep, 2] = np.rint(front[keep] * 10000)
    table[keep, 3] = np.rint(back[keep] * 10000)
    tiles = []
    for j in range(0, 252, 12):
        for i in range(0, 196, 14):
            values = table[j : j + 13, i : i + 15]
            if values.any():
                tiles.extend([np.array([i, j], dtype="<i2").tobytes(), values.tobytes()])
    (web / "bronze.bin").write_bytes(b"".join(tiles))
    print("Tiles", len(tiles) // 2, "Vertices", keep.sum())


if __name__ == "__main__":
    die(read(Path(sys.argv[1]), "tr36"), read(Path(sys.argv[1]), "tr36L"))
