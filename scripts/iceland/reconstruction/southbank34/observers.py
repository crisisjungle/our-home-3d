"""Crop calibrated, undistorted source stills in the rendered camera frame.

All views use the common lower-bank gauge. Off-centre projections are
expressed as a fraction of the destination, not the uncropped sensor.
"""

import json

import cv2
import numpy as np
from geo import decompose
from geometry34 import RIG, centre, dims, image, radial
from rig34 import matrices
from ties import W

CROPS = {
    83: (16, 355, 865),
    84: (16, 446, 886),
    68: (146, 135, 865),
    35: (19, 354, 918),
    137: (20, 380, 861),
    23: (40, 256, 812),
    106: (21, 456, 725),
    114: (45, 538, 941),
}


def capture(k, region, width):
    x0, y0, size = region
    a = matrices()[k]
    K, R = cv2.decomposeProjectionMatrix(a)[:2]
    K /= K[2, 2]
    c = centre(a)
    w, h = dims(k)
    height = width * 9 // 16
    pitch = w / 1920.0
    origin = np.array([pitch * x0, pitch * (y0 - 540) + h * 0.5])
    extent = np.array([size * pitch, size * pitch * 9 / 16])
    fov = np.degrees(2 * np.arctan(extent[1] * 0.5 / K[1, 1]))
    pose = np.r_[c, c + 27.0 * R[2], fov, -decompose(R)[2], (K[:2, 2] - origin) / extent - 0.5]
    j, i = np.mgrid[:height, :width].astype("f")
    xy = (np.dstack([i, j]) + 0.5) * (w * size / 1920.0 / width) + origin
    mapped = radial(k, RIG[k], xy).astype("f") - 0.5
    img = cv2.remap(image(k), mapped, None, cv2.INTER_LANCZOS4)
    return pose, img


def make(width=1536):
    destination = W / "real"
    destination.mkdir(exist_ok=True)
    views = {}
    for k, crop in CROPS.items():
        for mode, roi in [("sod", crop), ("bankwide", (0, 0, 1920))]:
            pose, img = capture(k, roi, width)
            key = mode + str(k)
            views[key] = [pose.tolist(), pose.tolist(), 4 if k == 137 else 2]
            cv2.imwrite(str(destination / (key + ".jpg")), img, [cv2.IMWRITE_JPEG_QUALITY, 98])
    (W / "stations.json").write_text(json.dumps(views, indent=1) + "\n")


if __name__ == "__main__":
    cv2.setNumThreads(3)
    make()
