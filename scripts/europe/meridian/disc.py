"""Recover the hard overexposed solar contour before removing the camera glare.

The edge of the white core varies with exposure and is smaller than the projected
solar image. The geometrical disc and penumbra use the angle of the Sun and
aperture instead. Arguments are paths to Alaexis's 1920 x 2560 file.
"""

from pathlib import Path
import argparse
import cv2 as cv
import numpy as np
from survey import projection, CAM, survey


def measure(img, limit=244):
    p = projection(CAM)
    p[:2] *= img.shape[1] / 818
    white = (img.min(axis=2) >= limit).astype(np.uint8)
    loops, _ = cv.findContours(white, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_NONE)
    edge = max(loops, key=cv.contourArea)[:, 0, :]
    q = np.linalg.inv(p) @ np.stack([edge[:, 0], edge[:, 1], np.ones(len(edge))])
    xyz = (q[:2] / q[2]).T
    # The previous six-limb fit is only an outlier gate. Remove bright
    # marble islands connected to the saturated area through compression.
    rho = np.hypot((xyz[:, 0] + 0.235) / 0.123, (xyz[:, 1] + 0.080) / 0.136)
    kept = xyz[(rho > 0.90) & (rho < 1.12)]
    centre, dims, tilt = cv.fitEllipse((kept * 1000).astype(np.float32))
    return len(edge), len(kept), np.array(centre), np.array(dims), tilt


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    im = cv.imread(str(parser.parse_args().file))
    assert im.shape[:2] == (2560, 1920)
    for level in [234, 239, 244, 249]:
        n, m, a, b, t = measure(im, level)
        print(level, m, "/", n, "points, centre in mm", np.round(a, 3), "axes", np.round(b, 2))
        assert np.max(np.abs(a - np.array(survey["gemini"]) * 1000)) < 0.36
