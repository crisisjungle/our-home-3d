"""Estimate the pose of Chabe01 IT25-7 and the depth of the wall figure.
Positive depth in this file is towards the viewer from z=37.857.
Only the #15 oblique has independent calibration on the adjacent bay.
Depth and camera fit are regularised with priors, not surveyed values.
"""

import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from bake import load
from scipy.optimize import least_squares
from survey import axes, here, render, rms

s = json.loads((here / "survey.json").read_text())
side = np.array(s["views"]["ch15.jpg"]["camera"])


def rays(points, c):
    p = (np.asarray(points) - c[7:9]) / c[6]
    for _ in range(4):
        rr = c[9] * np.sum(p**2, axis=1)
        p = ((np.asarray(points) - c[7:9]) / c[6]) / (1 + rr[:, None])
    f, r, u = axes(c[3:6])
    return f + r * p[:, 0, None] - u * p[:, 1, None]


def plane(points, c, z):
    r = rays(points, c)
    return c[:3] + r * ((np.atleast_1d(z) - c[2]) / r[:, 2])[:, None]


# #7 at 960 x 1280. #15 crop begins at (1800,2243) and is enlarged
# three times for marking. Last two columns give the depth prior (m)
# and a weight for landmarks that are less well seen on the oblique.
marks = [
    ("mitre", 411, 91, 102, 60, 0.726, 3),
    ("nose", 455, 210, 145, 196, 0.802, 5),
    ("chin", 453, 261, 166, 238, 0.754, 5),
    ("ear", 496, 215, 203, 174, 0.663, 6),
    ("collar", 506, 247, 201, 164, 0.571, 7),
    ("clasp", 460, 304, 171, 290, 0.698, 4),
    ("thumb", 287, 374, 55, 462, 0.919, 4),
    ("finger", 313, 421, 81, 507, 0.878, 5),
    ("cuff", 346, 436, 122, 476, 0.76, 6),
    ("book", 576, 386, 207, 448, 0.925, 6),
    ("fist", 609, 342, 258, 361, 0.804, 7),
    ("book2", 656, 344, 269, 381, 0.873, 8),
    ("sleeve", 621, 431, 276, 430, 0.61, 9),
    ("fringe", 546, 565, 248, 604, 0.652, 8),
    ("seam", 442, 565, 181, 614, 0.672, 8),
    ("tunic", 543, 652, 289, 690, 0.54, 7),
    ("fold", 589, 684, 335, 699, 0.489, 6),
    ("cloak", 647, 817, 416, 776, 0.09, 4),
    ("shoe", 535, 718, 300, 787, 0.491, 7),
    ("far", 462, 722, 199, 806, 0.583, 5),
    ("cap", 544, 719, 255, 796, 0.704, 4),
    ("bevel", 506, 772, 254, 860, 0.703, 6),
    ("end", 618, 817, 419, 823, 0.36, 5),
    ("rose", 453, 1025, 348, 1029, 0.401, 5),
]
points = np.array([a[1:] for a in marks])
names = [a[0] for a in marks]
front = points[:, :2]
oblique = (points[:, 2:4] / 3 + [1800, 2243]) / 3
rank = points[:, 5]
zWall = 37.857
witness = points[:, 4]


# wall corners, ch7: left edge 213/240, 120/840. right 845/240, 880/836
def location(cam):
    return np.vstack(
        [plane([[213, 240], [120, 840]], cam, zWall), plane([[845, 240], [880, 836]], cam, zWall - 0.198)]
    )


def stereo(q, log=False):
    c = q[:10]
    z = q[10:]
    w = plane(front, c, zWall - z)
    xy = render(w, side)
    wall = location(c)
    err = [*((xy - oblique).ravel() / np.repeat(rank / 6, 2)), *(z - witness) / 0.136]
    err.extend((c - c0) / [1.58, 0.125, 1.68, 0.19, 0.14, 0.043, 128, 9.3, 9.3, 0.038])
    err.extend((wall[:, 0] - [104.595, 104.595, 102.753, 102.753]) / [0.151, 0.151, 0.181, 0.181])
    err.extend([(wall[0, 0] - wall[1, 0]) / 0.022, (wall[2, 0] - wall[3, 0]) / 0.022])

    def compare(a, b, delta, tol):
        err.extend((w[names.index(a)] - w[names.index(b)] - delta) / tol)

    compare("thumb", "finger", [0.08, 0.119, 0.027], [0.045, 0.048, 0.071])
    compare("mitre", "chin", [0.126, 0.424, 0.064], [0.057, 0.064, 0.072])
    compare("cap", "bevel", [-0.114, 0.12, -0.034], [0.051, 0.058, 0.072])
    compare("cap", "far", [-0.199, -0.021, 0.01], [0.051, 0.051, 0.093])
    compare("shoe", "cap", [0.02, 0.023, 0.123], [0.049, 0.064, 0.08])
    compare("book", "book2", [0.19, -0.098, 0.05], [0.058, 0.057, 0.109])
    compare("chin", "nose", [0.011, -0.134, 0.049], [0.028, 0.056, 0.036])
    compare("ear", "nose", [-0.107, -0.003, 0.14], [0.053, 0.03, 0.06])
    compare("cap", "end", [0.17, 0.055, -0.38], [0.064, 0.042, 0.116])
    compare("rose", "end", [0.41, -0.506, -0.166], [0.061, 0.087, 0.09])
    compare("far", "rose", [-0.023, 0.571, -0.262], [0.061, 0.081, 0.111])
    if log:
        print("frontcam", c.round(5), "wall", wall.round(3), "rms", rms(xy - oblique) * 3)
        for i, n in enumerate(names):
            print("%8s" % n, w[i].round(3), round(z[i], 2), ((xy - oblique)[i] * 3).round(1))
    return err


c0 = np.array([101.97, 1.663, 29.73, 0.166, 0.518, 0.024, 3424, 480, 640, 0.002])


def calc():
    return least_squares(stereo, np.r_[c0, witness], x_scale="jac", loss="soft_l1", f_scale=1.25)


def texture(root, out, c):
    im = load(root, "ch7-960")
    atlas = np.zeros((1024, 1024, 3), np.uint8)
    # Keep the mitre / face / outstretched hand and the downward-facing
    # rosette at native resolution. Use no reflected imagery on the sides.
    rgb = im[64:1088, 256:688]
    atlas[:, :432] = rgb
    v, u = np.mgrid[0:1:1024j, 0:1:576j]
    pts = np.column_stack(
        [(104.434 - u * 1.719).ravel(), (8.979 - 3.858 * v).ravel(), np.full(u.size, zWall)]
    )
    xy = render(pts, c).reshape(*v.shape, 2)
    # The original camera sees the cast shadow on the marble. Reproject
    # it with the wall. In occluded areas use a sample from the same
    # course, below the carving or between the shadow and the west joint.
    edge = np.array(
        [
            [0, 248, 266, 779, 799],
            [88, 232, 372, 500, 823],
            [149, 224, 377, 505, 821],
            [218, 213, 389, 511, 821],
            [264, 208, 398, 540, 821],
            [301, 199, 365, 590, 825],
            [334, 195, 313, 652, 825],
            [354, 192, 299, 669, 829],
            [387, 187, 271, 669, 834],
            [422, 183, 279, 646, 837],
            [480, 171, 286, 649, 837],
            [520, 166, 286, 652, 838],
            [622, 155, 291, 661, 844],
            [686, 145, 303, 663, 848],
            [757, 132, 311, 662, 852],
            [833, 116, 297, 661, 860],
            [876, 111, 302, 642, 861],
            [919, 105, 323, 609, 866],
            [966, 96, 346, 576, 867],
            [1008, 90, 387, 553, 868],
            [1056, 82, 403, 537, 869],
            [1067, 81, 462, 484, 871],
            [1280, 37, 482, 483, 889],
        ]
    )
    x, y = xy.transpose(2, 0, 1)
    left, a, b, right = [np.interp(y, edge[:, 0], row) for row in edge.T[1:]]
    # Follow the veining, including where the left edge is hidden by
    # the adjoining column. Copy only undecorated marble.
    clip = np.where(x < left + 31, left + 31 + (left + 31 - x) * 0.54, x)
    clip = np.where(clip > right - 3, right - 3 - (clip - right + 3) * 0.42, clip)
    ref = np.minimum(a - 5, left + 32 + (clip - left - 32) % np.maximum(9, a - left - 39))
    weight = (
        np.clip((np.minimum(x - a, b - x) + 5) / 7, 0, 1)
        * np.clip((y - 72) / 17, 0, 1)
        * np.clip((1076 - y) / 10, 0, 1)
    )

    def sample(x):
        return cv.remap(im, x.astype("f"), y.astype("f"), cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE)

    plate = sample(clip)
    fill = sample(ref)
    area = cv.GaussianBlur(fill, (0, 0), 2.3)
    back = plate * (1 - weight[:, :, None]) + (0.53 * fill + 0.47 * area) * weight[:, :, None]
    # The spot throws the book and the right edge of the cope onto the
    # veined background. Retain their traced silhouette behind the stone
    # as well to avoid a detached sliver of shadow in oblique views.
    shadow = np.zeros((1280, 960), np.uint8)
    outline = np.int32(
        [
            [416, 238],
            [486, 229],
            [509, 232],
            [536, 240],
            [557, 253],
            [570, 270],
            [572, 280],
            [556, 282],
            [509, 274],
            [557, 329],
            [619, 355],
            [649, 404],
            [689, 461],
            [718, 503],
            [738, 500],
            [765, 519],
            [759, 529],
            [704, 552],
            [691, 739],
            [682, 754],
            [678, 775],
            [681, 847],
            [665, 867],
            [669, 908],
            [626, 947],
            [575, 983],
            [554, 1031],
            [524, 1056],
            [511, 1081],
            [548, 1103],
            [527, 1114],
            [460, 1116],
            [455, 1091],
            [444, 1084],
            [399, 1041],
            [381, 1006],
            [408, 970],
            [404, 897],
            [378, 704],
            [392, 478],
            [335, 447],
            [336, 401],
            [457, 334],
        ]
    )
    cv.fillPoly(shadow, [outline], 255)
    penumbra = cv.GaussianBlur(shadow, (9, 9), 1.3)
    shade = cv.remap(penumbra, x.astype("f"), y.astype("f"), cv.INTER_LINEAR)
    behind = shade / 255.0 * weight
    back = back * (1.0 - 0.657 * behind[:, :, None])
    atlas[:, 448:] = np.clip(back, 0, 255).astype("uint8")
    atlas[:, 432:448] = np.repeat(atlas[:, 448:449], 16, axis=1)
    # Correct for the strong tungsten spot, leaving the warm colour
    # on the front of the cope. Preserve the source lighting direction.
    gray = atlas.mean(-1, keepdims=True)
    atlas = np.clip(gray + (atlas - gray) * 0.744, 0, 255).astype("uint8")
    cv.imwrite(str(out / "bishop.webp"), atlas, [cv.IMWRITE_WEBP_QUALITY, 85])


def generate(root, out):
    sol = calc()
    c = sol.x[:10]
    z = sol.x[10:]
    w = plane(front, c, zWall - z)
    d = (render(w, side) - oblique) * 3
    err = round(rms(d), 3)
    wall = location(c)
    print("IT25-7 camera", c.round(6), "wall", wall.round(3), "RMS on IT25-15", err)
    spec = dict(
        frame=[960, 1280],
        camera=c.round(9).tolist(),
        wall=wall.round(4).tolist(),
        zWall=zWall,
        rms=err,
        points=[
            dict(feature=tag, world=pos.round(4).tolist(), error=delta.round(3).tolist())
            for tag, pos, delta in zip(names, w, d)
        ],
    )
    (here / "bishop.json").write_text(json.dumps(spec, indent=2) + "\n")
    matrix = dict(
        eye=c[:3].round(8).tolist(),
        axis=axes(c[3:6]).round(9).tolist(),
        focal=round(float(c[6]), 7),
        centre=c[7:9].round(7).tolist(),
        distortion=round(float(c[9]), 7),
        wall=zWall,
    )
    (out / "project.json").write_text(json.dumps(matrix, indent=2) + "\n")
    texture(root, out, c)


if __name__ == "__main__":
    generate(*map(Path, sys.argv[1:]))
