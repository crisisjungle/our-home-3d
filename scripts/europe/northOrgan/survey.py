"""Manual observations of Virtual Tours TV, cOk9BnCo3ls. Times 39:03
and 39:09, viewport 1107 by 623, coordinates measured from top left.
Looking west, the local coordinates are (-worldZ, Y, worldX).
Rows mark Z, Y, X, x,y, tolerance, optional signed radius for a tangent.
No video frames are used in or distributed with the model.
"""

import json
import numpy as np
from scipy.optimize import least_squares
from study import project, here

# one instrument, two successive positions, fixed lens. Entries mark the
# visible tangent of the shafts, avoid inferring their centres behind ribs.
poses = [
    [
        [9.6, 0, 126.4, 273, 566, 6, 1.71],
        [9.6, 0, 126.4, 37, 562, 9, -1.71],
        [9.6, 1.237, 126.4, 250, 476, 6, 1.31],
        [9.6, 3.11, 126.4, 251, 0, 7, 1.29],
        [9.6, 0, 116.8, 398, 518, 7, 1.71],
        [9.6, 1.21, 116.8, 387, 470, 8, 1.29],
        [19.1, 1.704, 127.65, 919, 425, 7, 0],
        [19.1, 1.704, 129.65, 1031, 420, 7, 0],
        [19.095, 3.404, 129.65, 1017, 212, 11, 0],
        [19.016, 3.49, 127.93, 925, 234, 11, 0],
        [18.986, 1.707, 128.87, 978, 426, 9, 0],
        [12.614, 8.334, 116.1, 437, 134, 9, 0],
        [12.525, 6.99, 116.1, 439, 194, 9, 0],
        [14.4, 1.55, 3.65, 550, 441, 6, 0],
    ],
    [
        [9.6, 0, 126.4, 203, 565, 6, 1.71],
        [9.6, 1.237, 126.4, 169, 471, 7, 1.32],
        [9.6, 3.11, 126.4, 172, 0, 7, 1.29],
        [9.6, 0, 116.8, 368, 516, 7, 1.71],
        [9.6, 1.21, 116.8, 346, 463, 8, 1.29],
        [19.1, 1.704, 127.65, 919, 420, 7, 0],
        [19.1, 1.704, 129.65, 1031, 413, 7, 0],
        [19.095, 3.404, 129.65, 1009, 175, 11, 0],
        [19.016, 3.49, 127.93, 913, 223, 11, 0],
        [18.986, 1.707, 128.87, 966, 416, 9, 0],
        [12.614, 8.334, 116.1, 409, 123, 9, 0],
        [12.525, 7.02, 116.1, 413, 190, 9, 0],
        [14.4, 1.55, 3.65, 553, 436, 6, 0],
    ],
]
meas = np.array(
    [
        [[295, 158], [343, 196], [375, 232], [398, 260], [398, 111]],
        [[222, 140], [287, 190], [333, 229], [362, 256], [362, 87]],
    ]
)


def camera(v, j):
    return np.r_[v[6 * j : 6 * j + 6], v[12:16]]


def tangent(P, Q):
    a = Q.copy()
    q = P[:3] - Q[:, :3]
    r = Q[:, -1]
    t = np.arctan2(q[:, 2], q[:, 0]) - np.arccos(r / np.hypot(q[:, 2], q[:, 0]))
    a[:, 0] += r * np.cos(t)
    a[:, 2] += r * np.sin(t)
    return project(P, a[:, :3])


def loss3(v):
    e = []
    d, h, t, x, w = v[-5:]
    for j in (0, 1):
        a = np.array(poses[j], float)
        p = camera(v, j)
        xy = tangent(p, a)
        delta = (xy - a[:, 3:5]) / a[:, 5:6]
        delta[a[:, 4] == 0, 1] = 0
        e.extend(delta.ravel())
        q = np.array(
            [[d, h, x + w * (0.5 - i / 3)] for i in range(4)] + [[d, t, x - w * 0.5]]
        )
        proj = project(p, q)
        e.extend(((proj - meas[j]) / [6, 5]).ravel())
        e.extend(
            [
                (p[1] - 1.61) / 0.16,
                p[5] / 0.018,
                (p[7] - 553) / 22,
                (p[8] - 311) / 28,
                p[9] / 0.07,
            ]
        )
    e.extend(
        [
            (x - 121.6) / 0.133,
            (w - 7.33) / 0.42,
            (v[1] - v[7]) / 0.05,
            (v[3] - v[9]) / 0.045,
            (v[5] - v[11]) / 0.01,
        ]
    )
    return e


def solve3():
    a = np.r_[
        14.2,
        1.61,
        139.0,
        0.00,
        0.118,
        0.005,
        14.7,
        1.61,
        138.2,
        0.00,
        0.111,
        0.005,
        988,
        553,
        311,
        -0.01,
        11.16,
        5.456,
        8.3,
        121.6,
        7.38,
    ]
    q = least_squares(loss3, a, loss="soft_l1", max_nfev=600).x
    return q


def extract():
    result = solve3()
    d, b, t, x, w = result[-5:]
    controls = []
    residuals = []
    exterior_tips = []
    # The visible free edges of the two older shutters are a separate
    # fit. No detail inside the paintings is resolved in these frames.
    for j, columns in enumerate(poses):
        p = camera(result, j)
        A = np.array(columns, float)
        Q = tangent(p, A)
        error = Q - A[:, 3:5]
        error[A[:, 4] == 0, 1] = 0
        controls.append(np.linalg.norm(error, axis=1))
        face = [[d, b, x + w * (0.5 - k / 3)] for k in range(4)] + [[d, t, x - w * 0.5]]
        e = project(p, face) - meas[j]
        residuals.append(np.linalg.norm(e, axis=1))

        def field(angles):
            return np.array(
                [
                    [
                        11.97 + 2.933 * np.sin(a),
                        9.614,
                        112 + s * (3.343 + 2.933 * np.cos(a)),
                    ]
                    for a, s in zip(angles, [1, -1])
                ]
            )

        exterior_tips.append(project(p, field([0.248, 0.116]))[:, 0])
    errors = np.array(residuals)
    report = {
        "frames": ["39:03", "39:09"],
        "dimensions": [1107, 623],
        "frame_local_axes": ["-Z", "Y", "X"],
        "cameras": [camera(result, j).round(8).tolist() for j in [0, 1]],
        "control_residuals_px": [q.round(3).tolist() for q in controls],
        "fitted_cabinet_rows": "E sill, first support, second support, W sill, W lintel",
        "cabinet_observed_px": meas.tolist(),
        "cabinet_residuals_px": errors.round(3).tolist(),
        "cabinet_median_px": round(float(np.median(errors)), 4),
        "cabinet_maximum_px": round(float(errors.max()), 4),
        "metres": {
            "north": round(float(d), 5),
            "bottom_y": round(float(b), 5),
            "top_y": round(float(t), 5),
            "east_from_door": round(float(x), 5),
            "width": round(float(w), 5),
        },
        "wings": {
            "east_west_radians": [0.248, 0.116],
            "estimated_edge_x_at_sill": [[454, 478], [418, 460]],
            "predicted_edge_x_at_sill": np.array(exterior_tips).round(2).tolist(),
        },
    }
    print(report["metres"], report["cabinet_median_px"], report["cabinet_maximum_px"])
    assert errors.max() < 11, errors
    assert 11.26 < d < 11.54 and 5.21 < b < 5.49 and 8.68 < t < 9.18
    (here / "survey.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    )


if __name__ == "__main__":
    extract()
