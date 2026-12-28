"""Re-estimate the two street poses from local OSM vertices and the two source frames.

Coordinates are local metres, pixel measurements refer to vi1-hi at 1280x960
and vi2 at 960x720. Unweighted residuals include low-confidence landmarks,
in particular the foreground figures. The first pass recovers two approximate
cornice heights. Freeze them and fit the final pose to nine individual OSM
sculpture locations, surveyed rim vertices and the observed railing.
"""

import json
from pathlib import Path

import numpy as np
from rome_views import residual
from scipy.optimize import least_squares


def fit(q, sd, size, controls):
    def error(cam):
        m = np.array(controls(cam))
        return np.r_[(cam - q) / sd, (residual(m[:, :5], size, cam[:6]) / m[:, 5:6]).reshape(-1)]

    p = least_squares(error, np.array(q), loss="soft_l1", f_scale=1.81 if controls is fountain else 2).x
    m = np.array(controls(p))
    r = residual(m[:, :5], size, p[:6])
    x, y, z, a, v, f = p[:6]
    d = 40 if size[0] > 970 else 10
    pose = [
        x,
        y,
        z,
        x + d * np.cos(a),
        y + d * np.tan(v),
        z + d * np.sin(a),
        np.degrees(2 * np.arctan(size[1] / (2 * f))),
    ]
    print("parameters", p.round(4))
    print("pose", np.round(pose, 4).tolist())
    print(np.rint(np.c_[m[:, 3:5], r]).astype(int))
    print("RMS", np.sqrt(np.mean(np.sum(r**2, axis=1))))
    return pose


def north(p):
    # Preliminary registration used before the individual groups were modelled.
    h, k, s = p[6:]
    return [
        [-24.48, 0.3, 140.41, 335, 560, 14],
        [-24.48, h, 140.41, 344, 50, 8],
        [-40.04, 0.3, 142.8, 891, 553, 14],
        [-40.04, h, 142.8, 885, 64, 8],
        [-24.48, s, 140.41, 337, 376, 8],
        [-40.04, s, 142.8, 889, 384, 8],
        [-45.96, 0, 153.77, 1047, 551, 18],
        [-45.96, k, 153.77, 1045, 154, 11],
        [-49.54, k, 151.31, 1116, 139, 12],
        [-49.54, k * 0.414, 151.31, 1121, 376, 16],
        [-28.79, 1.169, 116.76, 630, 589, 32],
        [-28.79, 1.169, 105.601, 630, 660, 32],
        [-23.99, 1.169, 111.25, 146, 616, 11],
        [-33.787, 1.169, 111.13, 1116, 616, 11],
        [-28.79, 5.21, 111.13, 648, 312, 68],
        [-27.785, 5.915, 111.17, 553, 248, 68],
    ]


def fountain(_):
    survey = json.loads(
        (Path(__file__).resolve().parents[3] / "web/europe/place/navona/site.json").read_text()
    )
    d = north([0] * 6 + [14.896, 15.353, 6.038])[:10]
    for key, u, v, e, p, sd in [
        ("nettuno", -0.205, -0.45, 4.077, [652, 317], 12),
        ("nettuno", 0.833, -0.266, 4.722, [550, 247], 8),
        ("horseSouth", -0.117, -0.05, 2.773, [633, 428], 11),
        ("horseSouth", -0.444, -0.017, 2.079, [695, 544], 11),
        ("horseSouth", -0.351, -1.082, 1.114, [682, 650], 14),
        ("nereidWest", 0.165, 0.103, 2.628, [321, 467], 11),
        ("nereidEast", -0.067, 0.153, 2.643, [937, 471], 12),
        ("maskSE", 0, 0, 2.056, [957, 532], 12),
        ("maskSW", 0, 0, 2.066, [291, 521], 12),
        ("fishNE", 0, 0, 2.049, [828, 533], 17),
        ("fishNW", 0, 0, 2.022, [445, 534], 17),
    ]:
        x, z = survey["objects"][key]["at"]
        d.append([x + u, e, z + v, *p, sd])
    for j, px, py, sd in [
        [0, 630, 589, 19],
        [23, 631, 661, 9],
        [26, 316, 650, 14],
        [20, 953, 650, 14],
        [11, 1116, 616, 11],
        [34, 146, 616, 11],
    ]:
        x, z = survey["rim"]["path"][j]
        d.append([x, 1.168, z, px, py, sd])
    for j, px, py in [(26.21, 1059, 845), (32.57, 203, 845)]:
        a = int(j)
        t = j - a
        x, z = (1 - t) * np.array(survey["fence"]["path"][a]) + t * np.array(survey["fence"]["path"][a + 1])
        d.append([x, 0.793, z, px, py, 24])
    return d


def shop(p):
    width, h = p[6:]
    marks = []
    for a, b, t, v in [
        [0.12, 101, 224, 547],
        [0.37, 301, 205, 552],
        [0.617, 542, 185, 553],
        [0.865, 806, 166, 554],
    ]:
        z = 142.8 + width * a * 0.9992
        x = -40.082 - width * a * 0.039
        marks.extend([[x, h * 0.737, z, b, t, 6], [x, 0.104, z, b, v, 7]])
    for a, b, t, v in [[0, 0, 114, 549], [1, 953, 5, 554]]:
        z = 142.8 + width * a * 0.9992
        x = -40.082 - width * a * 0.039
        marks.extend([[x, h, z, b, t, 7], [x, 0.104, z, b, v, 7]])
    return marks


if __name__ == "__main__":
    fit(
        [-27.1, 1.7, 95.5, 1.68, 0.045, 1580, 18.443, 17.276, 6.1],
        [4, 0.045, 4, 0.2, 0.11, 235, 1.84, 1.32, 0.913],
        [1280, 960],
        north,
    )
    fit([-26.808, 1.768, 93.043, 1.685, 0.033, 1803], [4, 0.31, 3, 0.19, 0.114, 285], [1280, 960], fountain)
    fit(
        [-48.61, 1.64, 149.2, -0.249, 0.048, 782, 10.14, 4.343],
        [0.22, 0.147, 2, 0.3, 0.2, 271, 4, 0.21],
        [960, 720],
        shop,
    )
