"""Check the stepped ridge and tile spacing of Mostecká 52/6.

Run beside height.npz and tower/l20.jpg. The light at the top of each
cap is visible in the 2016 tower photograph, the two ends of the join
are not. IPR's 2009 gutter and street corners remain the fixed boundary.
"""

import hashlib
from pathlib import Path

import cv2 as cv
import numpy as np
from angles import PLATE16
from hearth import v20
from scipy.optimize import least_squares
from scipy.signal import find_peaks

a = np.array([-361.85, -92.4])
b = np.array([-361.25, -108.7])
u = b - a
u /= np.linalg.norm(u)
d = u[::-1] * [-1, 1]


def point(p, q, h):
    l = a + np.asarray(p)[..., None] * u + np.asarray(q)[..., None] * d
    return np.stack((l[..., 0], 0 * l[..., 0] + h, l[..., 1]), -1)


def section(top):
    p = np.array(
        [
            1.43,
            2.19,
            2.94,
            3.70,
            4.46,
            5.21,
            5.97,
            6.72,
            7.48,
            8.23,
            8.99,
            9.75,
            10.5,
            11.26,
            12.77,
            14.28,
        ]
    )
    t = np.arange(-0.66, 0.845, 0.034)
    xyz = point(p[:, None], t[None, :], 0.0)
    h = cv.remap(
        top,
        ((xyz[..., [0, 2]] + [466, 153]) / 0.034 - 0.5).astype("f4"),
        None,
        cv.INTER_LINEAR,
    )
    peak = h.max(1)
    d = np.array([t[row >= m - 0.043].mean() for row, m in zip(h, peak)])
    print("2023 ridge and raised panel", np.array([p, d, peak]).T.round(3))
    assert np.max(peak) > 20.57 and np.max(peak[:8]) < 20.26


def terrace(im):
    # Rectified at 6 mm per sample along and 5 mm down the east pitch.
    t = np.arange(11.4, 15.9, 0.006)
    y = np.arange(-0.116, 1.55, 0.005)
    x, z = np.meshgrid(t, y)

    def uv(x, z):
        pts = point(
            x,
            0.329 - 0.047 * (x - 11.4) + z * 0.687,
            19.966 - 0.009 * (x - 11.4) - z * 0.727,
        )
        return v20(pts.reshape(-1, 3)).reshape(*x.shape, 2)

    pix = cv.remap(im, uv(x, z).astype("f4"), None, cv.INTER_LINEAR)
    strength = pix[103:124].mean(0)
    peaks, _ = find_peaks(-strength, distance=26, prominence=2.1)
    rows, _ = find_peaks(255 - pix[:, 385:579].mean(1), distance=46, prominence=23)
    print("horizontal", peaks, "vertical", rows)
    pitch = np.diff(peaks[:21]).mean() * 0.006
    lap = np.diff(rows[1:4]).mean() * 0.005
    print("width / course", round(pitch, 4), round(lap, 4))
    assert 0.178 < pitch < 0.195 and 0.33 < lap < 0.362
    corners = uv(
        np.array([377.0, 593.0, 597.8, 381.8]) * 0.006 + 11.4,
        np.array([91.0, 88.0, 226.0, 229.0]) * 0.005 - 0.116,
    )
    print("7 × 2 sample", corners.round(2))
    # The cap rolls are bright on the sunward edge and darkest below.
    x = np.arange(1385, 1844, 31)
    y = np.rint(2954 - 0.44 * (x - 1382)).astype(int)
    for i, (col, row) in enumerate(zip(x, y)):
        sample = im[row - 21 : row + 23, col - 2 : col + 3].mean(1)
        y[i] += round((np.argmax(sample[:25]) + 22 + np.argmin(sample[22:39])) / 2) - 21

    def normal(p):
        X, Y = v20(point(np.array([11.0, 16.31]), np.array([0.367, 0.112]), p)).T
        return y - np.interp(x, X, Y)

    fit = least_squares(normal, [20.0, 20.0], loss="soft_l1")
    print(
        "2016 raw fit",
        fit.x.round(3),
        "difference at IPR-constrained join",
        np.round(normal([19.963, 19.942]), 1),
    )


if __name__ == "__main__":
    path = Path("tower/l20.jpg")
    assert hashlib.sha256(path.read_bytes()).hexdigest() == PLATE16["sha256"]
    terrace(cv.imread(str(path), 0))
    section(np.load("height.npz")["y"].astype("f4") * 0.001)
