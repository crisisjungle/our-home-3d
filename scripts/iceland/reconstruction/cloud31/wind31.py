"""Apparent cloud motion. Fit an effective height and advection using
two flights. These are rendering parameters, not a local weather report."""

import cv2
import numpy as np
from rays31 import W, angles, camera, direction
from scipy.optimize import least_squares


def signal(key):
    raw = cv2.imread(str(W / "sky" / f"{key}.png"))
    y = cv2.cvtColor(raw, cv2.COLOR_BGR2GRAY).astype("f")
    valid = cv2.erode((y > 40).astype("u1"), np.ones((31, 31), "u1"))
    v = y - cv2.GaussianBlur(y, (0, 0), 4.25)
    field = np.uint8(np.clip(131.0 + 11.5 * v, 0, 255))
    return field, valid, (raw[:, :, 2].astype("f") - raw[:, :, 0])


def common(a, b):
    src, ok, da = signal(a)
    dst, good, _db = signal(b)
    features = cv2.goodFeaturesToTrack(src, 350, 0.001, 8.0, mask=ok, blockSize=13)
    options = {"winSize": (23, 23), "maxLevel": 2}
    tracked, status, cost = cv2.calcOpticalFlowPyrLK(
        src, dst, features, None, **options
    )
    back, rev, _error = cv2.calcOpticalFlowPyrLK(dst, src, tracked, None, **options)
    xy = tracked[:, 0]
    u, v = np.int32(np.clip(xy + 0.5, (0, 0), (919, 229))).T
    check = (
        (status[:, 0] * rev[:, 0] * good[v, u] > 0)
        & (cost[:, 0] < 24.0)
        & (np.linalg.norm(back[:, 0] - features[:, 0], axis=1) < 0.94)
    )
    du = features[:, 0][check] + 0.5
    dv = xy[check] + 0.5
    meta = np.column_stack(
        (
            du[:, 0] / 10.0 - 32.0,
            23.0 - du[:, 1] / 10.0,
            (dv - du) * np.array([0.1, -0.1]),
            da[v[check], u[check]],
        )
    )
    c0, c1 = camera(a)[1], camera(b)[1]
    dt = float(b[1:]) - float(a[1:])
    return np.column_stack(
        (meta, np.broadcast_to(np.r_[c0, c1, dt, int(a[0] == "B")], (len(meta), 8)))
    )


def observations():
    q = []
    for fly, n in [("A", 27), ("B", 18)]:
        for span in (6, 10, 15, 21, 26):
            for start in range(1, n + 1 - span, 4):
                q.append(common(f"{fly}{start:03}", f"{fly}{start + span:03}"))
    return np.concatenate(q)


def fit(data, base=(1700.0, 6.0, 0.0)):
    az, alt, dx, dy = data[:, :4].T
    c, d = data[:, 5:8], data[:, 8:11]
    t = data[:, 11:12]
    look = direction(az, alt)

    def residual(x):
        h, u, v = x
        P = look * ((h - c[:, 2]) / look[:, 2])[:, None] + c + t * np.array([u, v, 0.0])
        e, n = angles(P - d)
        return np.column_stack((e - az - dx, n - alt - dy))

    r = least_squares(
        lambda x: residual(x).ravel(),
        base,
        loss="cauchy",
        f_scale=0.068,
        bounds=([380.0, -39.0, -39.0], [9400.0, 39.0, 39.0]),
    )
    err = np.linalg.norm(residual(r.x), axis=1)
    return (
        np.round(r.x, 2).tolist(),
        np.round(np.percentile(err, [25, 50, 75, 90]), 3).tolist(),
        round(np.median(np.hypot(dx, dy)), 3),
    )


if __name__ == "__main__":
    q = observations()
    np.save(W / "flow.npy", q)
    for a, b in [(1, 5), (4, 8), (7, 12), (11, 16), (15, 22), (2, 20), (3, 12)]:
        v = q[(q[:, 1] >= a) & (q[:, 1] < b)]
        print(a, b, len(v), fit(v))
    for i in [0, 1]:
        group = q[q[:, -1] == i]
        print(i, len(group), fit(group))
