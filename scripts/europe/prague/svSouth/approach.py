"""Check the western corner against KR and the summer sheet, and fit V90.
The east and west edges of the guard are not included in camera fitting.
Run --ipr in the temporary Prague survey directory with zps/ and Prah_*.zip.
"""

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares
from scipy.signal import find_peaks

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
WEST = HERE.parents[3] / "web/europe/westgate"

# Local westgate [U,H,D] and pixels of the 1920x2560 Dezidor original.
# Four door corners, pediment, lower and upper window, plinth, column.
LANDMARKS = np.array(
    [
        [9.71, 0.01, 0.973, 328, 2284],
        [11.71, 0.01, 0.973, 446, 2280],
        [9.71, 4.32, 0.973, 359, 1944],
        [11.71, 4.32, 0.973, 480, 1937],
        [10.71, 5.44, 1.161, 424, 1852],
        [9.67, 5.45, 0.996, 374, 1853],
        [11.695, 5.45, 0.996, 483, 1840],
        [9.684, 8.967, 0.997, 411, 1592],
        [11.67, 8.959, 0.997, 520, 1575],
        [10.64, 9.45, 0.997, 464, 1545],
        [9.75, 12.395, 0.427, 468, 1361],
        [11.79, 12.395, 0.427, 562, 1334],
        [9.75, 16.38, 0.427, 493, 1117],
        [11.79, 16.38, 0.427, 579, 1087],
        [15.364, 0.803, 1.559, 717, 2207],
        [14.085, 0.803, 1.559, 623, 2200],
        [5.965, 0.89, 1.421, 90, 2210],
    ]
)


def rotation(v):
    a, b, c = v[3:6]
    u, w, p, q, x, y = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    return np.array([[x, -y, 0], [y, x, 0], [0, 0, 1]]) @ np.array(
        [[u, 0, -w], [-w * q, -p, -u * q], [-w * p, q, -u * p]]
    )


def project(v, q):
    r = (q - v[:3]) @ rotation(v).T
    return r[..., :2] * (v[6] / r[..., 2, None]) + [960, 1280]


def world(point):
    u, y, d = point
    cs, ss = np.cos(np.deg2rad(1.65)), np.sin(np.deg2rad(1.65))
    return np.array([-625.27 - u * ss - d * cs, 18.55 + y, -163.36 + u * cs - d * ss])


def camera():
    def error(v):
        # Weak regularisation for the almost planar set of observations.
        return np.r_[
            (project(v, LANDMARKS[:, :3]) - LANDMARKS[:, 3:]).ravel(),
            (v[1] + 0.31) * 38,
            (v[6] - 1700) * 0.029,
        ]

    start = np.array([26.0, -0.6, 17.0, 0.5, 0.4, 0.0, 1700.0])
    v = least_squares(error, start, loss="soft_l1", f_scale=12.0, max_nfev=10000).x
    rot = rotation(v)
    eye = world(v[:3])
    target = world(v[:3] + rot[2] * 37.1)
    up = world(v[:3] - rot[1]) - eye
    rms = np.linalg.norm(error(v)[:-2]) / np.sqrt(len(LANDMARKS))
    print("V90", len(LANDMARKS), "marks RMS", round(rms, 2), "px")
    print(
        json.dumps(
            {
                "eye": eye.tolist(),
                "target": target.tolist(),
                "up": up.tolist(),
                "fov": 2 * np.rad2deg(np.arctan(1280 / v[-1])),
                "w": 960,
                "h": 1280,
                "night": True,
            }
        )
    )
    residuals = []
    for i in range(10):
        d = 1.63 + 0.333 * i - 0.093
        y = -0.135 - 0.1754 * i
        uv = project(v, np.array([[10.71 + u, y, d + min(0, 1.357 - u)] for u in (1.29, 3.03)]))
        residuals.append(np.linalg.norm(uv - [[335, 2398], [552, 2397]]) / np.sqrt(2))
        if i == 6:
            print("Feet at", uv.round(1).tolist())
    print("Guard candidate RMS, pixels", np.round(residuals, 2))
    assert np.argmin(residuals) == 6 and rms < 18


def glazing():
    gray = cv2.imread(str(WEST / "upper.webp"), 0)
    u = np.arange(1580, 1830) / 64 - 16
    y = 37 - np.arange(1200, 1660) / 64
    section = gray[1200:1660, 1580:1830].astype(float)
    # Centreline of the dark wrought-iron transoms on W79's elevation.
    profile = section[:, (u > 9.85) & (u < 11.72)].mean(1)
    troughs = find_peaks(-profile, distance=31, prominence=10)[0]
    observed = sorted(y[t] for t in troughs if 13 < y[t] < 16.2)
    assert len(observed) == 4 and np.allclose(observed, [13.172, 14.078, 14.984, 15.875], atol=0.02)
    # W57, threshold plane. Eleven exposed staves and the last, partly
    # behind the stone on the right. The three rails share the same pitch.
    x0, y0, w, h = json.loads((WEST / "windows.json").read_text())["regions"]["south"]
    plate = cv2.imread(str(WEST / "front.webp"), 0)[y0 : y0 + h, x0 : x0 + w]
    u = (np.arange(w) / w - 0.5) * 5
    y = (1 - np.arange(h) / h) * 10.1
    peaks = find_peaks(plate[(y > 5.78) & (y < 8.75)].mean(0), distance=9, prominence=5)[0]
    pitch = np.diff(u[peaks][abs(u[peaks]) < 1.05]).mean()
    print("W79 transoms", np.round(observed, 3), "W57 pitch", round(pitch, 3), "m")
    assert abs(pitch - 0.17) < 0.008


def survey():
    from mala_zps import rows
    from ortho import mosaic
    from shapely import LineString
    from shapely.ops import linemerge

    box = (-635, -157, -625, -144)
    walk, road = 1000423769731, 1000423761736
    opl = {int(i): g for _, i, g, _ in rows("OPL", box, ["walk", "road"])}
    kr = {int(i): g for _, i, g, _ in rows("KR", box, ["curbs"])}
    line = linemerge([kr[i] for i in [100021799424, 100021799423, 100021799422]])
    stations = np.asarray(line.coords)[:8]
    edge = LineString(stations[:, :2])
    for ident in [walk, road]:
        assert edge.difference(opl[ident].boundary.buffer(0.002)).length < 0.003
    print("KR stations X Z Y", stations.round(5).tolist())
    # Sample the bright bands between the shadow and the lamp at the corner.
    x, z = -634.0, -151.0
    px = 0.025
    rgb, valid = mosaic((x, z, -626, -145), px, 1)
    assert valid.all()
    im = cv2.cvtColor(rgb, cv2.COLOR_BGR2GRAY)
    Z, X = np.indices(im.shape)
    Z = Z * px + z + px / 2
    X = X * px + x + px / 2
    across = (X > -631.47) & (X < -628.87) & (abs(Z + 148.31) < 0.3)
    leg = (Z > -147.4) & (Z < -146.3) & (abs(X + 627.95) < 0.27)
    for m, q, v in [(across, Z, -148.307), (leg, X, -627.955)]:
        bright = m & (im > 192)
        assert abs(np.median(q[bright]) - v) < 0.072
        print("Band centre", round(np.median(q[bright]), 3), "m, bright pixels", bright.sum())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--ipr", action="store_true")
    camera()
    glazing()
    if parser.parse_args().ipr:
        survey()
