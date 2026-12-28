"""Upper V38 (photo 02) and lower V39 (2014). Fit separate clear widths.

The input coordinates are in pixels, x to the viewer's right. Each pair of
coordinates is on a vertical glass edge at the centre of a horizontal bar.
The frame height is inherited from the aisle survey. Glass widths, mullion
axes and cameras are conditional on that scale.
"""

import json
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parents[2] / "web/europe/inside/fonte"
PLANE = -29.311
# Descending guide ordinates. The two plates have different offsets.
SILLS = {38: (16, 5.477, 15.49), 39: (6.4, 5.372, 15.644)}
LEDGES = {
    38: [1020, 941, 861, 781, 701, 621, 543, 465, 386, 309, 233, 155],
    39: [1019, 941, 861, 783, 705, 625, 545, 465, 387, 309, 231, 153],
}
# The pillar cut off the first edge in the 5184 x 3456 exposure.
# Only the inner two corners of course 6 are visible at the bottom.
UPPER = [
    [1014.6, 2401.6, 1055.7, 2433.4, 1147.7, 2501.2, 1186.2, 2529.4, 1277.7, 2595.7],
    [939.5, 2551.6, 983.7, 2582.2, 1080.2, 2651.4, 1120.9, 2679.4, 1217.1, 2746.2],
    [858.3, 2710.0, 905.7, 2743.7, 1005.4, 2811.2, 1051.2, 2842.6, 1150.3, 2910.1],
    [768.2, 2891.5, 815.8, 2926.3, 922.6, 2996.8, 970.3, 3027.4, 1076.4, 3097.9],
    [664.9, 3090.5, 717.7, 3126.5, 831.7, 3198.7, 883.0, 3233.4, 993.8, 3302.9],
    [610.2, 3350.0, 732.9, 3422.8],
]
# Lower source resized to 614 x 818. Final two numbers mark the leftmost
# and rightmost bar elevations. Image measurements only, no texture.
LOWER = [
    [139, 224, 263, 347, 384, 468, 779, 772],
    [144, 225, 259, 340, 376, 453, 628, 623],
    [152, 226, 258, 331, 363, 439, 494, 491],
    [157, 226, 256, 327, 357, 424, 379, 377],
    [162, 227, 255, 321, 349, 411, 277, 279],
    [166, 227, 253, 316, 343, 404, 187, 187],
    [168, 227, 252, 310, 337, 397, 98, 97],
    [172, 227, 251, 304, 332, 387, 28, 27],
]
# Original filename, image size and fitting priors. The first lens is 18 mm
# on an EOS 600D. Effective field of view for the Galaxy is fitted separately.
IMAGES = {
    38: ([5184, 3456], [4104, -0.055], [128, 0.045], 4.15),
    39: ([614, 818], [1280, 0], [395, 0.042], 1.9),
}


def samples(n):
    if n == 38:
        marks = [(11 - i, j) for i in range(5) for j in [1, 2, 3, 4, 5]] + [(6, 2), (6, 3)]
        xy = np.concatenate([np.array(a).reshape(-1, 2) for a in UPPER])
    else:
        marks = [(i, j) for i in range(len(LOWER)) for j in range(6)]
        xy = np.vstack([np.column_stack([r[:6], np.interp(r[:6], [r[0], r[5]], r[6:])]) for r in LOWER])
    return np.array(marks), xy


def world(n, span, glass):
    marks, _ = samples(n)
    i, j = marks.T
    _, b, h = SILLS[n]
    y = b + h * (1 - np.array(LEDGES[n])[i] / 1024)
    x = (j // 2 - 1) * span + (j % 2 - 0.5) * glass
    return np.column_stack([x, y, np.zeros(len(j))])


def project(points, cam):
    m = cv.Rodrigues(cam[3:6])[0]
    rays = (np.asarray(points) - cam[:3]) @ m.T
    d = rays[:, :2] / rays[:, 2:]
    return d * (1 + cam[9] * (d**2).sum(axis=1, keepdims=True)) * cam[6] + cam[7:9]


def pillar_edge(p):
    # A single plane admits several nearly identical reprojections. Photo
    # 02 also records the silhouette of the pier in front of its western
    # light, covering about 11 cm when projected onto the glass plane.
    # Tangent constraint to the eight-lobed shaft in inside/shell.js.
    span, clear, cx, _, cz = p[:5]
    normal = np.array([cz, -span - clear / 2 + 0.109 - cx])
    normal /= np.linalg.norm(normal)
    offset = np.array([11.2 - 16 - cx, -19.2 - PLANE - cz]) @ normal
    profile = [
        1,
        0.996,
        0.972,
        0.929,
        0.883,
        0.865,
        0.87,
        0.891,
        0.879,
        0.865,
        0.883,
        0.929,
        0.972,
        0.996,
    ] * 8
    t = np.arange(len(profile)) * 2 * np.pi / len(profile)
    shaft = np.column_stack([np.cos(t), np.sin(t)]) * np.array(profile)[:, None] * 1.275
    return offset + (shaft @ normal).max()


def fit(n, geometry=None):
    (W, H), (f, rad), (df, dr), sigma = IMAGES[n]
    model = world(n, 0.91, 0.646)
    _, image = samples(n)
    K = np.array([[f, 0, W / 2], [0, f, H / 2], [0.0, 0.0, 1.0]])
    ok, r, t = cv.solvePnP(model, image, K, None)
    assert ok
    center = -cv.Rodrigues(r)[0].T @ t
    start = np.r_[0.91, 0.646, center.ravel(), r.ravel(), f, W / 2, H / 2, rad]

    def residual(p):
        return project(world(n, *p[:2]), p[2:]) - image

    def cost(p):
        c = p[2:]
        prior = np.r_[(c[1] - 1.635) / 0.155, (c[6:] - start[8:]) / [df, W * 0.006, W * 0.006, dr]]
        shape = (p[:2] - [0.91, 0.652]) / [0.052, 0.038]
        edge = pillar_edge(p) / 0.022 if n == 38 else 0.0
        return np.r_[residual(p).ravel() / sigma, prior, shape, edge]

    def unpack(q):
        return q if geometry is None else np.r_[geometry, q]

    result = least_squares(
        lambda q: cost(unpack(q)),
        start if geometry is None else start[2:],
        loss="soft_l1",
        f_scale=1.6,
        x_scale="jac",
    )
    assert result.success
    p = unpack(result.x)
    return p, residual(p)


def write():
    data = {}
    for n in (38, 39):
        estimate, _ = fit(n)
        p, r = fit(n, estimate[:2].round(3))
        rms = float(np.sqrt(np.mean(r * r)))
        span, clear = p[:2]
        print(n, p.round(5), len(r), "ties", rms, "axis rms", np.linalg.norm(r, axis=1).max(), "radial max")
        print(r.round(1))
        data[n] = {"step": span, "clear": clear, "bars": LEDGES[n]}
    (ASSETS / "lights.json").write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    write()
