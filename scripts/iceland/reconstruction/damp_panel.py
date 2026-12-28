"""Separate wet basalt and yellow-green moss behind two summer jets.

An orthographic *material* map for the east face of the upper chute. The
reference is Lee Vilenski's #32, CC BY-SA 4.0. It is the single useful
low-water exposure here. Other views verify the presence of a cleft and
show it at high water. No height is inferred from the colours. Re-run
thread-scan.cjs if the stone changes. Coordinates are east/north/up metres.
"""

import cv2
import numpy as np
from chute_cloud import image, raw, uv
from depth import triangle_depth
from nose_check import crop_camera
from scipy.ndimage import distance_transform_edt
from thread_fit import D, face, projection
from tooth_registration import calibrated

# Six dry or damp islands in the 960 x 540 #32 detail crop. Leave
# clearance around falling spray, the submerged floor and the near wing.
ISLANDS = [
    [
        (168, 284),
        (179, 276),
        (196, 274),
        (215, 272),
        (239, 273),
        (236, 298),
        (237, 313),
        (248, 325),
        (244, 357),
        (249, 382),
        (252, 414),
        (249, 449),
        (240, 474),
        (218, 481),
        (203, 481),
        (201, 456),
        (191, 420),
        (198, 402),
        (182, 387),
        (180, 369),
        (172, 346),
        (177, 331),
        (159, 317),
    ],
    [(175, 343), (183, 354), (182, 388), (174, 378)],
    [(250, 280), (263, 285), (279, 292), (278, 320), (265, 316), (246, 312)],
    [(275, 345), (284, 351), (293, 386), (293, 416), (279, 394)],
    [(110, 416), (121, 430), (129, 451), (133, 474), (137, 536), (112, 535)],
    [
        (142, 444),
        (162, 430),
        (177, 426),
        (195, 436),
        (204, 476),
        (213, 492),
        (241, 494),
        (257, 496),
        (261, 536),
        (189, 536),
        (170, 492),
        (156, 487),
    ],
]
W, H = 160, 344
N0, TOP = -11.095, 19.365
RATE = 96.0


def ramp(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def material():
    yy, xx = np.mgrid[0:H, 0:W]
    n = N0 + (xx + 0.5) / RATE
    h = TOP - (yy + 0.5) / RATE
    e = face(n, h)
    xyz = np.stack([e, n, h], -1).reshape(-1, 3)
    xy = uv(32, xyz)
    _, o, s = crop_camera(calibrated()[32], [1.84, -6.85, 18.91], 5.24)
    q = raw(32, o + (s * 1.5) * xy)
    photo = (
        cv2.remap(
            image(32), (q.reshape(H, W, 2) - 0.5).astype("f"), None, cv2.INTER_CUBIC
        ).astype("f")
        / 255.0
    )
    region = np.zeros((540, 960), np.uint8)
    for mask in ISLANDS:
        cv2.fillPoly(region, [np.array(mask, "i")], 255)
    t = (xy.reshape(H, W, 2) - 0.5).astype("f")
    outline = cv2.remap(region, t, None, cv2.INTER_LINEAR) / 255.0
    # Also reject samples hidden by the wing or the upper caps.
    tri = np.fromfile(D / "rocks.bin", "<f4").reshape(-1, 3, 3)
    depth = triangle_depth(tri, projection, 1440, 810)
    visible = cv2.remap(
        depth, ((t + 0.5) * 1.5 - 0.5).astype("f"), None, cv2.INTER_NEAREST
    )
    hidden = (xyz @ projection[2, :3] + projection[2, 3]).reshape(H, W) - visible
    b, g, r = np.moveaxis(photo, 2, 0)
    luminance = 0.68 * g + 0.22 * r + 0.10 * b
    green = g - b
    usable = (
        (outline > 0.59)
        & (hidden < 0.039)
        & (abs(e - 1.54) < 0.67)
        & (((green > 0.034) & (luminance < 0.81)) | ((b < g + 0.033) & (g < 0.347)))
    )
    inside = cv2.distanceTransform(usable.astype("u1"), cv2.DIST_L2, 5)
    # Remove hard white rims. Normalize the direct incidence and
    # exposure independently in GLSL, alongside nearby unmeasured rock.
    confidence = ramp(0.34, 3.15, inside)
    _dist, nearest = distance_transform_edt(confidence < 0.28, return_indices=True)
    fill = photo[tuple(nearest)]
    local = cv2.GaussianBlur(fill, (0, 0), 1.64)
    rgb = np.clip(0.019 + 0.935 * fill + 0.23 * (fill - local), 0.012, 0.94)
    alpha = confidence
    panel = np.uint8(np.rint(np.dstack([rgb, alpha]) * 255))
    return panel


def paint_damp(atlas):
    atlas[5:349, 646:806] = material()
    return atlas


if __name__ == "__main__":
    panel = material()
    cv2.imwrite(str(D / "damp.png"), panel)
    print("Damp area", np.count_nonzero(panel[..., 3] > 128) / RATE**2, "square metres")
