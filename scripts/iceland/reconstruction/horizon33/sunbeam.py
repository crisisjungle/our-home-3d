"""Fit the sloping break in the shadows above the east side of the fjord.
Use the first two flight paths at their published pinhole camera poses.
Retain the other two paths for separate image-space comparison.
"""

import numpy as np
from scipy.optimize import least_squares
from scipy.special import expit
from transect import KEYS, load


def clouds():
    points = []
    for key in KEYS[:9]:
        q = load(key, coarse=True)
        a = q["measured"]
        points.append(np.c_[q["points"][a], q["ref"][a]])
    p = np.concatenate(points).astype("d")
    e, n, h, _r, g, b = p.T
    use = (
        (e > 4210)
        & (e < 7500)
        & (h > 34)
        & (n > 6650)
        & (n < 8600)
        & (g < 125)
        & (b < 146)
    )
    return p[use]


def sun(P, x):
    e, n, h = P.T[:3]
    u = (e - 6000.0) * 0.001
    v = (n - 7500.0) * 0.001
    head, hx, hy, hxx, r0, r1, width, skew, w0, w1, amp = x
    layer = head + hx * u + hy * v + hxx * u * u
    soft = expit((e - r0) / w0) * expit((r1 - e) / w1)
    spread = width * (1 + skew * np.clip(u, -1, 1))
    return amp * soft * np.exp(-0.5 * ((h - layer) / spread) ** 2)


if __name__ == "__main__":
    a = clouds()[::3]
    obs = np.power((a[:, 3] / 255.0 + 0.055) / 1.055, 2.4) - 0.043
    print("samples", len(a))
    x0 = [201.0, 76.0, 0.0, 0.0, 5175.0, 6640.0, 38.0, 0.0, 52.0, 54.0, 0.168]
    lo = [159.0, -20.0, -100.0, -130.0, 4975.0, 6260.0, 18.0, -0.62, 16.0, 16.0, 0.091]
    hi = [251.0, 153.0, 100.0, 130.0, 5740.0, 7030.0, 106.0, 0.62, 310.0, 310.0, 0.273]
    solution = least_squares(
        lambda x: sun(a, x) - obs,
        x0,
        bounds=(lo, hi),
        loss="cauchy",
        f_scale=0.024,
        x_scale="jac",
        max_nfev=128,
    )
    print(solution.nfev, solution.message, solution.x.round(4))
    model = sun(a, solution.x)
    print("err", np.mean(np.abs(obs - model)), np.corrcoef(model, obs)[0, 1])
    light = np.power((a[:, 3:] / 255.0 + 0.055) / 1.055, 2.4)
    for z in np.arange(0, 0.2, 0.025):
        take = (model >= z) & (model < z + 0.025)
        if take.sum():
            print(
                take.sum(),
                np.median(model[take]).round(3),
                np.median(light[take], 0).round(4),
            )
