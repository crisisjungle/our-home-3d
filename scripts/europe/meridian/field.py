"""Measure the adjacent fields of inlaid marble in the two photographs.
Pass Alaexis at 1920 × 2560 and the 1280 × 1707 Kamaras thumbnail.
"""

from survey import CAM, KAM, projection, web
import cv2 as cv, numpy as np, sys
from scipy.optimize import minimize
from math import sin, cos

atlas = cv.imread(str(web.parent / "intarsia.webp"))
K = np.array(KAM)


def sample(cam, s, low, high):
    src = cv.imread(sys.argv[1 if s == "ala" else 2]).astype("float32")
    P = projection(cam)
    if s == "ala":
        P[:2] *= src.shape[1] / 818
    U, V = np.meshgrid(np.arange(8, src.shape[1] - 6, 16), np.arange(10, src.shape[0] - 5, 16))
    Q = np.linalg.inv(P) @ np.stack([U.ravel(), V.ravel(), np.ones(U.size)])
    xx, dd = Q[:2] / Q[2]
    pick = (
        (dd >= low)
        & (dd <= high)
        & (np.abs(xx) > 0.20)
        & (xx > -2.58)
        & (xx < 2.53)
        & ((xx + 0.235) ** 2 + (dd + 0.08) ** 2 > 0.158**2)
    )
    return xx[pick].astype(np.float32), dd[pick].astype(np.float32), src[V.ravel()[pick], U.ravel()[pick]]


def pattern(c, atlas, x, d):
    x0, z0, px, pz, angle = c
    u = x - x0
    v = z0 - d
    ox = 0.75 + (v * cos(angle) + u * sin(angle)) / (2 * pz)
    oy = 0.75 + (-u * cos(angle) + v * sin(angle)) / (2 * px)
    if x.ndim == 1:
        ox = ox[:, None]
        oy = oy[:, None]
    return cv.remap(
        atlas,
        (ox * atlas.shape[1] - 0.5).astype(np.float32),
        (oy * atlas.shape[0] - 0.5).astype(np.float32),
        cv.INTER_LINEAR,
        borderMode=cv.BORDER_WRAP,
    )


def fitphase(data):
    x, d, target = data

    def signal(q):
        v = np.column_stack([q.mean(axis=1) / 60, (q[:, 2] - q[:, 0]) / 42])
        return v - v.mean(axis=0)

    target = signal(target)

    def cost(c, im):
        q = signal(pattern(c, im, x, d).reshape(-1, 3))
        return np.sqrt(np.mean(np.log1p((q - target) ** 2)))

    params = np.array([-0.2152, 0.70204, 1.733, 1.752, -0.013767])
    for sigma in [24, 12, 6, 3]:
        blur = cv.GaussianBlur(atlas.astype(np.float32), (0, 0), sigma)
        res = minimize(
            cost,
            params,
            args=(blur,),
            method="Powell",
            bounds=[(-0.36, -0.05), (0.49, 0.86), (1.6, 1.88), (1.6, 1.88), (-0.08, 0.08)],
            options={"xtol": 0.0001},
        )
        params = res.x
    print(x.size, params, cost(params, blur))
    return params


if __name__ == "__main__":
    south = sample(CAM, "ala", -2.7, 0.7)
    north = sample(K, "kam", 0.7, 4.99)
    for q in [south, north]:
        fitphase(q)
