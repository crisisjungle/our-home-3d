"""Joint radial fit, rectification and dense left-right check."""

from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R

from world28 import G, centre, photo, project, projection


def cam(c, Rx, K):
    return K @ Rx @ np.column_stack([np.eye(3), -c])


def direction(a):
    return np.asarray([-1, a[0], a[1]]) / np.linalg.norm([1, a[0], a[1]])


def features(k):
    img = cv2.imread(str(photo(k)), 0)
    sift = cv2.SIFT_create(30000, nOctaveLayers=3, contrastThreshold=0.021)
    kp, des = sift.detectAndCompute(img, None)
    return np.float32([f.pt for f in kp]), np.sqrt(des / des.sum(axis=1, keepdims=True))


def pairs(k, l):
    name = Path(f"{k}-{l}.npz")
    if not name.exists():
        X, U = features(k)
        Y, W = features(l)
        fl = cv2.FlannBasedMatcher(dict(algorithm=1, trees=5), dict(checks=128))
        forw = fl.knnMatch(U, W, k=2)
        back = fl.knnMatch(W, U, k=1)
        cand = [
            [m.queryIdx, m.trainIdx, m.distance / n.distance]
            for m, n in forw
            if n.distance > 1e-5
            and m.distance < 0.85 * n.distance
            and back[m.trainIdx][0].trainIdx == m.queryIdx
        ]
        ii, jj, score = np.asarray(cand).T
        p = X[ii.astype(int)]
        q = Y[jj.astype(int)]
        np.savez(name, u=p, v=q, score=score)
    d = np.load(name)
    return d["u"].astype(float), d["v"].astype(float), d["score"].astype(float)


def back(P, u):
    return np.column_stack((u, np.ones(len(u)))) @ np.linalg.inv(P[:, :3]).T


def tri(P, Q, x, y):
    h = cv2.triangulatePoints(P, Q, x.T, y.T).T
    return h[:, :3] / h[:, 3:]


def epi(P, Q, x, y):
    a, b = back(P, x), back(Q, y)
    t = centre(Q) - centre(P)
    t /= np.linalg.norm(t)
    p = np.cross(a, t)
    q = np.cross(t, b)
    return np.sum(p * b, axis=1) * 2810 / np.sqrt((p * p + q * q).sum(axis=1))


CC = np.array([1632.0, 1224.0])


def rad(uv, w):
    d = (uv - CC) / 2810
    r = (d * d).sum(axis=-1, keepdims=True)
    return uv + d * r * (w[0] + r * (w[1] + r * w[2]))


def inverse(uv, w):
    a = uv.copy()
    for i in range(3):
        a += uv - rad(a, w)
    return a


def relocated(P, Cnew):
    q = P.copy()
    q[:, 3] = -q[:, :3] @ np.asarray(Cnew)
    return q


def solution(eye=(1294.0, -462.0, 8.90), base=3.2, inspect=False, three=172):
    P0 = projection(170)
    Q = projection(172)
    p0 = centre(P0)
    x, y, s = pairs(170, three)
    ka, r, *_ = cv2.decomposeProjectionMatrix(P0)
    kb, q, *_ = cv2.decomposeProjectionMatrix(Q)
    near = (x[:, 1] > 2070) & (y[:, 1] > 1660) & (s < 0.80) & (x[:, 0] < 2270)
    far = (x[:, 1] > 1090) & (x[:, 1] < 1770) & (s < 0.76)
    a = x[far]
    b = y[far]
    ia = x[near]
    ib = y[near]
    n = np.random.default_rng(2812)
    fit = n.random(len(ia)) > 0.2
    origins = np.arange(880, 2400, 7)
    rays = back(P0, a)
    marks = p0 + rays[:, None, :] * origins[None, :, None]
    ok = G.height(*marks[:, :, :2].transpose(2, 0, 1)) >= marks[..., 2]
    idx = np.where(ok.any(axis=1), ok.argmax(axis=1), 135)
    depths = origins[idx, None]

    def decode(v):
        u = direction(v)
        S = R.from_rotvec(v[2:5] / 2810).as_matrix()
        A = ka.copy()
        A[0, 0] += v[5]
        A[1, 1] += v[5]
        B = kb.copy()
        B[0, 0] += v[6]
        B[1, 1] += v[6]
        return cam(p0, r, A), cam(p0 + u * base, S @ q, B), v[7:10]

    def residual(v):
        P, B, w = decode(v)
        pts = p0 + back(P, rad(a, w)) * depths
        ef = (project(B, pts) - rad(b, w)).reshape(-1)
        en = epi(P, B, rad(ia[fit], w), rad(ib[fit], w))
        return np.concatenate(
            [
                ef * 1.6,
                en,
                np.repeat(v[2:7] / np.array([18.0, 18.0, 18.0, 5.0, 5.0]), 6),
                np.repeat(w / [60.0, 220.0, 300.0], 2),
            ]
        )

    init = np.array([0.01, -0.03, -1.5, -6.6, 10.0, 0.0, -3.0, 20.0, 0.0, 0.0])
    for sc in [2.0, 0.75, 0.37]:
        sol = least_squares(residual, init, loss="cauchy", f_scale=sc, max_nfev=80)
        init = sol.x
    P, B, w = decode(init)
    B = relocated(B, centre(B) - centre(P) + eye)
    P = relocated(P, eye)
    a0, b0 = rad(ia, w), rad(ib, w)
    er = epi(P, B, a0, b0)
    X = tri(P, B, a0, b0)
    good = (abs(er) < 0.95) & (X[:, 2] > -1.2) & (X[:, 2] < 6.8)
    if inspect:
        print(
            "solution",
            np.round(init, 3),
            "relative",
            np.round(centre(B) - centre(P), 3),
        )
        print("held |epi|", np.percentile(np.abs(er[~fit]), [10, 50, 80, 90]))
        print(
            "far delta",
            np.percentile(
                np.abs(project(B, eye + back(P, rad(a, w)) * depths) - rad(b, w)),
                [10, 50, 90],
            ),
        )
        for i in range(0, 2140, 240):
            t = (ia[:, 0] > i) & (ia[:, 0] < i + 240)
            if t.sum():
                print(
                    i,
                    t.sum(),
                    np.percentile(er[t], [10, 50, 90]).round(2),
                    np.percentile(X[t, 2], [10, 50, 90]).round(2),
                )
    return P, B, w, a0[good], b0[good], X[good]


def realign(P, Q, w):
    # Global position is not solved by the essential matrix. Use the second
    # station GNSS cluster, the historic channel and the 2 m DEM as priors.
    c0 = centre(P)
    old = projection(170)
    K0, R0, *_ = cv2.decomposeProjectionMatrix(P)
    x, y, s = pairs(170, 172)
    use = (x[:, 1] < 1770) & (s < 0.64)
    uv = x[use]
    source = centre(old) + back(old, uv) * 1840.0
    c = np.array([1296.25, -461.75, 9.05])

    def loss(rv):
        p = cam(c, R.from_rotvec(rv / 2810).as_matrix() @ R0, K0)
        return (project(p, source) - rad(uv, w)).ravel()

    res = least_squares(loss, np.zeros(3), loss="soft_l1", f_scale=1.3)
    A = R.from_rotvec(res.x / 2810).as_matrix()
    J = (R0.T @ A @ R0).T
    alpha = 0.989

    def adjust(X):
        return (X - c0) @ J.T * alpha + c

    def rotate(S):
        m = S[:, :3] @ J.T
        return np.column_stack([m, -m @ adjust(centre(S))])

    print("far", res.x, "fit median", np.median(np.abs(res.fun)), alpha)
    return rotate(P), rotate(Q), adjust


def basis(P, Q):
    x = centre(P) - centre(Q)
    x /= np.linalg.norm(x)
    z = np.cross([0.0, 0.0, 1.0], x)
    z /= np.linalg.norm(z)
    return np.array([x, np.cross(z, x), z])


def rectified(P, w, F, W, H, key):
    im = cv2.imread(str(photo(key)))
    D = np.linalg.inv(F) @ np.eye(3)
    hom = P[:, :3] @ D
    out = np.zeros((H, W, 3), "uint8")
    for i in range(0, H, 64):
        u, v = np.meshgrid(np.arange(W), np.arange(i, min(i + 64, H)))
        p = np.stack((u, v, u * 0 + 1), axis=-1) @ hom.T
        pts = inverse(p[:, :, :2] / p[:, :, 2:], w)
        out[i : i + 64] = cv2.remap(im, np.float32(pts), None, cv2.INTER_LINEAR)
    return out


def match(P, Q, w, save=True):
    focal = 1920.0
    A = basis(P, Q)
    cx = 4420
    cy = -95
    W = 5000
    H = 704
    F = np.array([[focal, 0, cx], [0, focal, cy], [0, 0, 1.0]]) @ A
    a = rectified(Q, w, F, W, H, 172)
    b = rectified(P, w, F, W, H, 170)
    if save:
        for name, img in [("q", a), ("p", b)]:
            cv2.imwrite(f"rect-{name}.jpg", img)
    x, y = [cv2.cvtColor(m, cv2.COLOR_BGR2GRAY) for m in (a, b)]

    def disp(x, y, start):
        return (
            cv2.StereoSGBM_create(
                minDisparity=start,
                numDisparities=240,
                blockSize=5,
                P1=180,
                P2=1120,
                disp12MaxDiff=1,
                preFilterCap=35,
                uniquenessRatio=11,
                speckleWindowSize=50,
                speckleRange=2,
                mode=cv2.STEREO_SGBM_MODE_SGBM_3WAY,
            )
            .compute(x, y)
            .astype("f")
            / 16
        )

    delta = disp(x, y, 45)
    rev = disp(y, x, -285)
    j, i = np.indices((H, W))
    v = np.int32(np.rint(i - delta)).clip(0, W - 1)
    tex = cv2.GaussianBlur((cv2.Laplacian(x, cv2.CV_32F) ** 2), (7, 7), 2)
    ok = (
        (delta > 46)
        & (abs(rev[j, v] + delta) < 0.85)
        & (x > 20)
        & (y[j, v] > 20)
        & (tex > 65)
    )
    d = focal * np.linalg.norm(centre(P) - centre(Q)) / np.maximum(delta[ok], 1.0)
    M = (
        centre(Q)
        + np.stack((i[ok], j[ok], d * 0 + 1), axis=-1) @ np.linalg.inv(F).T * d[:, None]
    )
    ul = project(Q, M)
    ur = project(P, M)
    k = (
        (M[:, 2] > 0.05 - 2.5)
        & (M[:, 2] < 6.25)
        & (ur[:, 1] > 2090)
        & (ul[:, 1] > 1740)
        & (M[:, 0] < 1316)
        & (M[:, 1] < -340)
    )
    if save:
        c = np.zeros((H, W, 3), "uint8")
        c[ok] = np.uint8(np.clip(127 + M[:, 2, None] * [-36, 27, 17], 0, 255))
        cv2.imwrite("rect-z.jpg", c)
    print("Matches", k.sum(), np.percentile(M[k], [1, 50, 99], axis=0))
    return M[k], a[ok][k], ul[k], ur[k]
