"""Read the stonework in the sight line of Zairon's southern plate."""

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares

from baseline import PITCH, QA, STEP, homogeneous, image, stats, write


def observe(H, im):
    result = []
    for axis in (0, 1):
        t = np.linspace(-0.354, 0.354, 255)
        a = np.linspace(-0.235, 0.235, 49)
        sites = [
            (x, y + 0.5)
            for y in range(11)
            for x in range(1, 12)
            if x % 2 == 0 or y < 4 or y > 7 or 4 <= x <= 8
        ]
        if axis:
            sites = [
                (x + 0.5, y)
                for y in range(1, 12)
                for x in range(12)
                if y < 5 or y >= 8 and (y < 11 or not 4 <= x <= 7) or 4 <= x <= 7 and y < 11
            ]
        # A suspended street cable cuts across the upper register.
        if axis:
            sites = [(x, y) for x, y in sites if y != 9]
        q = np.asarray(sites)
        uv = (
            q[:, None, None, :]
            + np.stack(np.meshgrid(t, a, indexing="ij"), -1)[None, :, :, :: 1 - 2 * axis]
        )
        ij = homogeneous(H, uv)
        G = cv.remap(im, np.float32(ij.reshape(-1, len(a), 2)), None, cv.INTER_LINEAR)
        b = np.median(G.reshape(*ij.shape[:3]), axis=2)
        for cell, line in zip(q, b):
            if not axis:
                w = np.clip((gaussian_filter1d(line, 1.2) - 52.0) / 129.0, 0, 1)
                m = (w * t).sum() / max(w.sum(), 1e-4)
                if w.sum() < 8:
                    continue
            else:
                g = gaussian_filter1d(line, 2.6)
                w = np.maximum(g - gaussian_filter1d(line, 18), 0) * np.exp(-0.5 * (t / 0.144) ** 2)
                n = np.argmax(w)
                if w[n] < 3.2:
                    continue
                w *= np.exp(-0.5 * ((t - t[n]) / 0.043) ** 2)
                m = (w * t).sum() / w.sum()
            site = cell + np.eye(2)[axis] * m
            first, end = homogeneous(H, np.asarray([site, site + np.eye(2)[1 - axis]]))
            d = end - first
            result.append([axis, *cell, *first, *([1, -1] * d[::-1] / np.linalg.norm(d))])
    return np.asarray(result)


def survey():
    src = image(51)
    G = cv.cvtColor(src, cv.COLOR_BGR2GRAY)
    uv = np.float32([[196, 1089], [589, 1086], [581, 622], [212, 632]]) * G.shape[1] / 800
    H = cv.getPerspectiveTransform(np.float32([[0, 0], [12, 0], [12, 10], [0, 10]]), uv)
    for i in range(4):
        obs = observe(H, G)
        train = np.arange(len(obs)) % 5 != 3

        def err(x, obs=obs):
            return np.sum(
                (homogeneous(np.r_[x, 1.0].reshape(3, 3), obs[:, 1:3]) - obs[:, 3:5]) * obs[:, 5:7], axis=1
            )

        result = least_squares(
            lambda x, train=train, err=err: err(x)[train], H.ravel()[:8], loss="soft_l1", f_scale=1.1
        )
        H = np.r_[result.x, 1.0].reshape(3, 3)
        print("profiles", i, stats(err(result.x)[train]), stats(err(result.x)[~train]))
    return src, H, stats(err(result.x)[train]), stats(err(result.x)[~train])


def proof(im, H, z, lo, name):
    x, y = np.meshgrid(
        (np.arange(1000) + 0.5 - 500) / 100.0, z - (np.arange(round(100 * (z - lo))) + 0.5) / 100.0
    )
    q = np.stack([6 - x / PITCH, y / STEP], axis=2)
    pts = homogeneous(H, q)
    frame = cv.remap(im, np.float32(pts), None, cv.INTER_LANCZOS4)
    cv.imwrite(str(QA / (name + ".jpg")), frame, [1, 97])


def rim(im, H):
    # Exterior plate 2. Fit four edges of the main moulding. The camera
    # looks upward and the outer stone is not coplanar with the glass.
    # The apparent ellipse is used to estimate the uncertainty.
    t = np.arange(720) * np.pi / 360
    r = np.linspace(355, 420, 261)
    x = 496.0 + np.cos(t[:, None]) * r
    y = 511.0 + np.sin(t[:, None]) * r
    xy = np.stack([x, y], axis=-1)
    coord = np.stack([6 - (x - 500) / 100 / PITCH, (23.0 - y / 100) / STEP], axis=-1)
    uv = homogeneous(H, coord)
    gray = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    pix = cv.remap(gray, np.float32(uv), None, cv.INTER_LINEAR)
    gradient = gaussian_filter1d(pix.astype(float), 4, axis=1, order=1) * 4
    rings = []
    for target, sign in [(373, 1), (382, -1), (390, 1), (399, -1)]:
        m = np.argmax(gradient * sign * np.exp(-0.5 * ((r - target) / 6.0) ** 2), axis=1)
        v = (gradient * sign)[np.arange(len(m)), m] > 18
        p = xy[np.arange(len(m))[v], m[v]]

        def errs(x, p=p):
            x0, y0, a, b = x
            return np.sqrt(((p[:, 0] - x0) * b / a) ** 2 + (p[:, 1] - y0) ** 2) - b

        fit = least_squares(errs, [496, 511, target, target], loss="cauchy", f_scale=1.25)
        x0, y0, u, v = fit.x
        n = int(np.sum(np.abs(fit.fun) < 2.0))
        assert n > 200 and abs(u - v) < 10
        rings.append(
            {
                "x": round((x0 - 500) * 0.01, 5),
                "height": round(23.0 - y0 * 0.01, 5),
                "rx": round(u * 0.01, 5),
                "ry": round(v * 0.01, 5),
                "within2cm": n,
            }
        )
    print("Main wheel, exterior", rings)
    return rings


if __name__ == "__main__":
    im, M, train, hold = survey()
    proof(im, M, 23, 11.2, "crown51")
    proof(im, M, 10, 4, "canopy51")
    assert len(train) == 4 and hold[1] < 1.65
    write(
        "masonry",
        {
            "matrix": M.round(10).tolist(),
            "training_px": train.tolist(),
            "reserved_px": hold.tolist(),
            "rim": rim(im, M),
        },
    )
